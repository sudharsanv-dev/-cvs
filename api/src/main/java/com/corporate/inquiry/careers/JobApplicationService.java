package com.corporate.inquiry.careers;

import com.corporate.inquiry.careers.CareersController.ApplicationForm;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.outbox.OutboxRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.Locale;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stores a job application and its CV, and queues the recruiting email (outbox) in the same
 * transaction. Positions are configured as careers.jobs.&lt;slug&gt;=&lt;title&gt; (application.properties).
 */
@Service
public class JobApplicationService {
    private static final Logger log = LoggerFactory.getLogger(JobApplicationService.class);
    static final int MAX_RESUME_BYTES = 5 * 1024 * 1024;
    static final String PDF = "application/pdf";
    static final String DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Environment environment;
    private final JobOpenings openings;

    public JobApplicationService(JdbcTemplate jdbc, TransactionTemplate tx, Environment environment, JobOpenings openings) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.environment = environment;
        this.openings = openings;
    }

    public UUID submit(UUID key, ApplicationForm form, MultipartFile resume) {
        // Honeypot: absorb bots silently with a synthetic receipt; nothing is stored or emailed.
        if (clean(form.website()) != null) {
            log.info("Careers honeypot triggered; absorbed without persisting.");
            return UUID.randomUUID();
        }
        // Openings managed in the admin panel (job_opening); careers.jobs.* properties stay as a fallback.
        String jobTitle = openings.activeTitle(form.jobSlug()).orElseGet(() -> environment.getProperty("careers.jobs." + form.jobSlug()));
        if (jobTitle == null || jobTitle.isBlank()) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Unknown position.");

        Resume cv = Resume.of(resume);
        byte[] hash = hash(form, cv);

        var existing = replay(key, hash);
        if (existing != null) return existing;

        UUID reference = UUID.randomUUID();
        try {
            tx.executeWithoutResult(status -> {
                jdbc.update("""
                    INSERT INTO job_application (public_id, idempotency_key, request_hash, job_slug, job_title, candidate_name, email,
                      phone, linkedin_url, cover_notes, privacy_notice_version, resume_filename, resume_content_type, resume_size,
                      resume_data, source_path)
                    VALUES (UUID_TO_BIN(?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    reference.toString(), key.toString(), hash, form.jobSlug(), jobTitle, clean(form.candidateName()),
                    clean(form.email()).toLowerCase(Locale.ROOT), clean(form.phone()), clean(form.linkedinUrl()), clean(form.coverNotes()),
                    clean(form.privacyNoticeVersion()), cv.filename(), cv.contentType(), cv.bytes().length, cv.bytes(), clean(form.sourcePath()));
                jdbc.update("""
                    INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload)
                    VALUES ('JobApplication', LAST_INSERT_ID(), ?, JSON_OBJECT('reference', ?))
                    """, OutboxRepository.JOB_APPLICATION_EMAIL, reference.toString());
            });
        } catch (DuplicateKeyException race) {
            var winner = replay(key, hash);
            if (winner != null) return winner;
            throw race;
        }
        // No PII in logs.
        log.info("Job application stored with reference={}, position={}", reference, form.jobSlug());
        return reference;
    }

    private UUID replay(UUID key, byte[] hash) {
        return jdbc.query("SELECT BIN_TO_UUID(public_id), request_hash FROM job_application WHERE idempotency_key = ?", rs -> {
            if (!rs.next()) return null;
            if (!MessageDigest.isEqual(hash, rs.getBytes(2))) {
                throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Idempotency key belongs to a different application.");
            }
            return UUID.fromString(rs.getString(1));
        }, key.toString());
    }

    private static byte[] hash(ApplicationForm f, Resume cv) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            for (String part : new String[] { f.jobSlug(), clean(f.candidateName()), clean(f.email()), clean(f.phone()), clean(f.linkedinUrl()),
                clean(f.coverNotes()), clean(f.privacyNoticeVersion()), cv.filename() }) {
                digest.update(String.valueOf(part).getBytes(StandardCharsets.UTF_8));
                digest.update((byte) 0);
            }
            digest.update(cv.bytes());
            return digest.digest();
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    static String clean(String value) {
        if (value == null || value.isBlank()) return null;
        return Normalizer.normalize(value.strip().replace("\r\n", "\n").replace('\r', '\n'), Normalizer.Form.NFC);
    }

    /** A CV that is really a PDF or a Word (.docx) document, judged by its content, not its name or declared type. */
    record Resume(String filename, String contentType, byte[] bytes) {
        static Resume of(MultipartFile file) {
            if (file == null || file.isEmpty()) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Attach your CV (PDF or Word .docx).");
            if (file.getSize() > MAX_RESUME_BYTES) throw new ApiFailure(HttpStatus.PAYLOAD_TOO_LARGE, "The CV must be 5 MB or smaller.");
            byte[] bytes;
            try {
                bytes = file.getBytes();
            } catch (IOException unreadable) {
                throw new ApiFailure(HttpStatus.BAD_REQUEST, "The CV could not be read.");
            }
            String name = safeName(file.getOriginalFilename());
            String lower = name.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".pdf") && startsWith(bytes, "%PDF-")) return new Resume(name, PDF, bytes);
            if (lower.endsWith(".docx") && isDocx(bytes)) return new Resume(name, DOCX, bytes);
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "The CV must be a PDF or Word (.docx) document.");
        }

        private static boolean startsWith(byte[] bytes, String magic) {
            byte[] m = magic.getBytes(StandardCharsets.US_ASCII);
            if (bytes.length < m.length) return false;
            for (int i = 0; i < m.length; i++) if (bytes[i] != m[i]) return false;
            return true;
        }

        /**
         * A .docx is a ZIP containing word/document.xml. Only the central directory (entry names) is read;
         * nothing is inflated, so a zip bomb costs no CPU.
         */
        private static boolean isDocx(byte[] bytes) {
            if (!startsWith(bytes, "PK\u0003\u0004") || bytes.length < 22) return false;
            int eocd = -1;
            for (int i = bytes.length - 22, stop = Math.max(0, bytes.length - 22 - 65535); i >= stop; i--) {
                if (u32(bytes, i) == 0x06054b50L) { eocd = i; break; }
            }
            if (eocd < 0) return false;
            int entries = Math.min(u16(bytes, eocd + 10), 200);
            long pos = u32(bytes, eocd + 16);
            byte[] target = "word/document.xml".getBytes(StandardCharsets.US_ASCII);
            for (int n = 0; n < entries; n++) {
                if (pos < 0 || pos + 46 > bytes.length || u32(bytes, (int) pos) != 0x02014b50L) return false;
                int p = (int) pos;
                int nameLen = u16(bytes, p + 28), extraLen = u16(bytes, p + 30), commentLen = u16(bytes, p + 32);
                if (p + 46 + nameLen > bytes.length) return false;
                if (java.util.Arrays.equals(bytes, p + 46, p + 46 + nameLen, target, 0, target.length)) return true;
                pos = (long) p + 46 + nameLen + extraLen + commentLen;
            }
            return false;
        }

        private static int u16(byte[] b, int i) {
            return (b[i] & 0xff) | (b[i + 1] & 0xff) << 8;
        }

        private static long u32(byte[] b, int i) {
            return ((long) u16(b, i)) | ((long) u16(b, i + 2)) << 16;
        }

        /** Base name only, safe characters, bounded length (used as the email attachment name). */
        private static String safeName(String original) {
            String base = original == null ? "cv" : original.replace('\\', '/');
            base = base.substring(base.lastIndexOf('/') + 1);
            base = Normalizer.normalize(base, Normalizer.Form.NFC).replaceAll("[^\\p{L}\\p{N} ._()-]", "_").strip();
            if (base.isEmpty()) base = "cv";
            return base.length() > 100 ? base.substring(base.length() - 100) : base;
        }
    }
}
