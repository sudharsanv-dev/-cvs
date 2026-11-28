-- Who changed a career application's status, and when (mirrors inquiry_activity). Append-only.
-- Rows are removed together with their application (ON DELETE CASCADE), so deleting a CV under a
-- retention rule also deletes its history.
CREATE TABLE application_activity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    application_id BIGINT UNSIGNED NOT NULL,
    actor_subject VARCHAR(255) NOT NULL,
    action ENUM('STATUS_CHANGED') NOT NULL,
    from_value VARCHAR(255),
    to_value VARCHAR(255),
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_app_activity_application (application_id, id),
    CONSTRAINT fk_app_activity_application FOREIGN KEY (application_id) REFERENCES job_application (id) ON DELETE CASCADE,
    CONSTRAINT fk_app_activity_actor FOREIGN KEY (actor_subject) REFERENCES staff_member (subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
