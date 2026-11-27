-- Online job applications from /careers (2026-11-27). Additive: existing tables are unchanged.
-- The CV is stored with the application and emailed to recruiting through the outbox
-- (event JOB_APPLICATION_NOTIFY), like inquiry notifications.
CREATE TABLE job_application (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id BINARY(16) NOT NULL,
    idempotency_key CHAR(36) NOT NULL,
    request_hash BINARY(32) NOT NULL,
    job_slug VARCHAR(80) NOT NULL,
    job_title VARCHAR(150) NOT NULL,
    candidate_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(32),
    linkedin_url VARCHAR(255),
    cover_notes TEXT,
    privacy_notice_version VARCHAR(20) NOT NULL,
    resume_filename VARCHAR(120) NOT NULL,
    resume_content_type VARCHAR(100) NOT NULL,
    resume_size INT UNSIGNED NOT NULL,
    resume_data MEDIUMBLOB NOT NULL,
    status ENUM('NEW','REVIEWING','INTERVIEW','REJECTED','OFFER') NOT NULL DEFAULT 'NEW',
    source_path VARCHAR(500),
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_job_app_public_id (public_id),
    UNIQUE KEY uq_job_app_idempotency_key (idempotency_key),
    KEY idx_job_app_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
