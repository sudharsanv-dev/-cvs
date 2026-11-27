-- Service interest + private staff inbox (2026-11-26).
-- Every new column is nullable or has a default, so inquiries stored before this migration stay
-- valid and readable: they arrive in the inbox as NEW and unassigned, with no service interest.

ALTER TABLE inquiry
    -- Stable service slug chosen on the contact form (validated against inquiry.services); separate from inquiry_type.
    ADD COLUMN service_interest VARCHAR(60) NULL AFTER inquiry_type,
    -- Site page the visitor came from (e.g. /services/payroll); source_path stays the page that submitted the form.
    ADD COLUMN origin_path VARCHAR(500) NULL AFTER source_path,
    -- Customer follow-up. Independent of email delivery, which stays in outbox_event.status.
    ADD COLUMN follow_up_status ENUM('NEW','CONTACTED','CLOSED') NOT NULL DEFAULT 'NEW',
    ADD COLUMN owner_subject VARCHAR(255) NULL,
    ADD COLUMN follow_up_updated_at DATETIME(3) NULL,
    -- Optimistic-lock counter for owner/status changes.
    ADD COLUMN row_version INT UNSIGNED NOT NULL DEFAULT 0,
    ADD KEY idx_inquiry_inbox (owner_subject, follow_up_status, created_at);

-- Staff who have signed in through company SSO (OIDC). subject = the IdP's stable `sub` claim.
CREATE TABLE staff_member (
    subject VARCHAR(255) NOT NULL PRIMARY KEY,
    email VARCHAR(254),
    display_name VARCHAR(150) NOT NULL,
    is_manager BOOLEAN NOT NULL DEFAULT 0,
    first_login_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    last_login_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE inquiry
    ADD CONSTRAINT fk_inquiry_owner FOREIGN KEY (owner_subject) REFERENCES staff_member (subject);

-- Who changed an inquiry's owner or follow-up status, and when. Append-only.
CREATE TABLE inquiry_activity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    inquiry_id BIGINT UNSIGNED NOT NULL,
    actor_subject VARCHAR(255) NOT NULL,
    action ENUM('CLAIMED','REASSIGNED','UNASSIGNED','STATUS_CHANGED') NOT NULL,
    from_value VARCHAR(255),
    to_value VARCHAR(255),
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_activity_inquiry (inquiry_id, id),
    CONSTRAINT fk_activity_inquiry FOREIGN KEY (inquiry_id) REFERENCES inquiry (id),
    CONSTRAINT fk_activity_actor FOREIGN KEY (actor_subject) REFERENCES staff_member (subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
