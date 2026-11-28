-- Honest email status (2026-11-28): when mail sending is switched off (INQUIRY_MAIL_ENABLED=false)
-- the outbox row becomes SKIPPED instead of SENT, so the admin panel can show "Not sent (mail
-- disabled)". Adding an ENUM value at the end is metadata-only on InnoDB; existing rows are unchanged.
ALTER TABLE outbox_event
    MODIFY COLUMN status ENUM('PENDING','SENT','FAILED','SKIPPED') NOT NULL DEFAULT 'PENDING';
