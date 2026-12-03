package com.corporate.inquiry.careers;

import com.corporate.inquiry.outbox.OutboxRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Stored job applications (table job_application, Flyway V3) as seen by the public apply flow.
 * The CV is stored in the same row (resume_data), so a rolled-back insert leaves no file behind.
 */
@Repository
public class JobApplications {
    /** An already accepted application: its public reference and the digest of the submitted form + CV. */
    public record Stored(UUID reference, byte[] requestHash) {}

    /** One row to insert; values are already cleaned/normalized by the service. */
    public record NewApplication(UUID reference, UUID idempotencyKey, byte[] requestHash, String jobSlug, String jobTitle,
                                 String candidateName, String email, String phone, String linkedinUrl, String coverNotes,
                                 String privacyNoticeVersion, String resumeFilename, String resumeContentType, byte[] resumeData,
                                 String sourcePath) {}

    private final JdbcTemplate jdbc;

    public JobApplications(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The application accepted earlier under this Idempotency-Key, if any. */
    public Optional<Stored> byIdempotencyKey(UUID key) {
        return jdbc.query("SELECT BIN_TO_UUID(public_id), request_hash FROM job_application WHERE idempotency_key = ?",
            rs -> rs.next() ? Optional.of(new Stored(UUID.fromString(rs.getString(1)), rs.getBytes(2))) : Optional.<Stored>empty(),
            key.toString());
    }

    /**
     * Inserts the application and its recruiting-email outbox event. Must run inside the caller's
     * transaction, so both rows (and the CV bytes) commit or roll back together. A second insert
     * with the same idempotency key fails with DuplicateKeyException (uq_job_app_idempotency_key).
     */
    public void insertWithOutbox(NewApplication a) {
        jdbc.update("""
            INSERT INTO job_application (public_id, idempotency_key, request_hash, job_slug, job_title, candidate_name, email,
              phone, linkedin_url, cover_notes, privacy_notice_version, resume_filename, resume_content_type, resume_size,
              resume_data, source_path)
            VALUES (UUID_TO_BIN(?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            a.reference().toString(), a.idempotencyKey().toString(), a.requestHash(), a.jobSlug(), a.jobTitle(), a.candidateName(),
            a.email(), a.phone(), a.linkedinUrl(), a.coverNotes(), a.privacyNoticeVersion(), a.resumeFilename(),
            a.resumeContentType(), a.resumeData().length, a.resumeData(), a.sourcePath());
        jdbc.update("""
            INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload)
            VALUES ('JobApplication', LAST_INSERT_ID(), ?, JSON_OBJECT('reference', ?))
            """, OutboxRepository.JOB_APPLICATION_EMAIL, a.reference().toString());
    }
}
