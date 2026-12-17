package com.corporate.inquiry.careers;

import com.corporate.inquiry.CaptchaVerifier;
import com.corporate.inquiry.careers.CareersController.ApplicationForm;
import com.corporate.inquiry.common.ApiFailure;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stores a job application and its CV, and queues the recruiting email (outbox) in the same
 * transaction. Only openings that are active in the admin panel (job_opening) accept NEW
 * applications.
 *
 * <p>Idempotency mirrors the inquiry flow (InquiryFacade/InquiryService): a retry with the same
 * Idempotency-Key and the same form + CV returns the original receipt (201, same reference), even
 * if the opening was closed in the meantime, because the key is looked up BEFORE the opening is
 * checked. The same key with a changed form is rejected with 422 ("Idempotency key belongs to a
 * different application."). Two concurrent attempts with one key race on the unique key
 * uq_job_app_idempotency_key: exactly one row and one outbox event are committed, and the loser's
 * transaction (including its CV bytes, which live in the same row) is rolled back before it
 * returns the winner's receipt.
 */
@Service
public class JobApplicationService {
    private static final Logger log = LoggerFactory.getLogger(JobApplicationService.class);
    static final int MAX_RESUME_BYTES = 5 * 1024 * 1024;
    static final String PDF = "application/pdf";
    static final String DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    static final String UNKNOWN_POSITION = "Unknown position.";
    static final String KEY_CONFLICT = "Idempotency key belongs to a different application.";
    private static final int MAX_ATTEMPTS = 3;

    private final JobApplications applications;
    private final TransactionTemplate tx;
    private final JobOpenings openings;
    private final CvScanner scanner;
    private final CaptchaVerifier captcha;

    public JobApplicationService(JobApplications applications, TransactionTemplate tx, JobOpenings openings, CvScanner scanner,
                                 CaptchaVerifier captcha) {
        this.applications = applications;
        this.tx = tx;
        this.openings = openings;
        this.scanner = scanner;
        this.captcha = captcha;
    }

    public UUID submit(UUID key, ApplicationForm form, MultipartFile resume) {
        // Honeypot: absorb bots silently with a synthetic receipt; nothing is stored or emailed.
        if (clean(form.website()) != null) {
            log.info("Careers honeypot triggered; absorbed without persisting.");
            return UUID.randomUUID();
        }
        Resume cv = Resume.of(resume);
        byte[] hash = hash(form, cv);

        // 1. Replay first: an application already accepted under this key keeps its receipt even if
        //    the opening has been closed since (a client retry after a lost response must not fail).
        var existing = replay(key, hash);
        if (existing.isPresent()) {
            log.info("Idempotent job application replay returned for key={}", key);
            return existing.get();
        }

        // 2. Only active openings (admin panel, job_opening) accept new applications; a closed or unknown slug is rejected (audit R-06).
        String jobTitle = openings.activeTitle(form.jobSlug()).orElse(null);
        if (jobTitle == null || jobTitle.isBlank()) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, UNKNOWN_POSITION);

        // Same CAPTCHA check as the inquiry API (a no-op until inquiry.captcha.* is configured). It runs
        // after the replay check because a CAPTCHA token is single-use and a retry must still get its receipt.
        captcha.verify(form.captchaToken());

        scanner.check(cv.bytes()); // optional ClamAV scan before anything is stored or emailed (audit R-20)

        // 3. Durable first: application (with the CV bytes) and outbox event in one transaction.
        for (int attempt = 1; ; attempt++) {
            UUID reference = UUID.randomUUID();
            var row = new JobApplications.NewApplication(reference, key, hash, form.jobSlug(), jobTitle, clean(form.candidateName()),
                clean(form.email()).toLowerCase(Locale.ROOT), clean(form.phone()), clean(form.linkedinUrl()), clean(form.coverNotes()),
                clean(form.privacyNoticeVersion()), cv.filename(), cv.contentType(), cv.bytes(), clean(form.sourcePath()));
            try {
                tx.executeWithoutResult(status -> applications.insertWithOutbox(row));
                // No PII in logs.
                log.info("Job application stored with reference={}, position={}", reference, form.jobSlug());
                return reference;
            } catch (DuplicateKeyException race) {
                // A concurrent attempt with the same key committed first: answer with its receipt
                // (or 422 if that attempt carried a different form). This attempt was rolled back.
                var winner = replay(key, hash);
                if (winner.isPresent()) return winner.get();
                if (attempt >= MAX_ATTEMPTS) throw race;
            } catch (TransientDataAccessException contention) {
                if (attempt >= MAX_ATTEMPTS) throw contention;
            }
        }
    }

    /** The original reference for this key, or 422 when the key was used for a different application. */
    private Optional<UUID> replay(UUID key, byte[] hash) {
        return applications.byIdempotencyKey(key).map(stored -> {
            if (!MessageDigest.isEqual(hash, stored.requestHash())) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, KEY_CONFLICT);
            return stored.reference();
        });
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
