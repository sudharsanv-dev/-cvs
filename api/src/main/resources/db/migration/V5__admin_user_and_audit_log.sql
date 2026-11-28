-- Admin accounts with email + password sign-in (owner decision 2026-11-28), and an append-only
-- audit log of admin actions. Additive: no existing table changes.
--
-- admin_user holds every person who can use /admin:
--   * PASSWORD accounts sign in with email + bcrypt password (POST /api/v1/auth/password-login).
--   * SSO accounts are recorded at their first company sign-in (OpenID Connect) so they have
--     notification preferences and can be deactivated; their name, email and role stay IdP-managed.
-- subject is the identity used by staff_member / inquiry ownership / activity rows:
--   PASSWORD = 'local:<uuid>', SSO = the IdP's `sub` claim (unchanged from before).
CREATE TABLE admin_user (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    subject VARCHAR(255) NOT NULL,
    auth_source ENUM('PASSWORD','SSO') NOT NULL DEFAULT 'PASSWORD',
    -- Stored lower-case. Unique per sign-in method, so one person may have a password account and an SSO account.
    email VARCHAR(254) NULL,
    display_name VARCHAR(150) NOT NULL,
    -- bcrypt ($2a$/$2b$, 60 chars). NULL for SSO accounts.
    password_hash VARCHAR(100) NULL,
    role ENUM('ADMIN','MANAGER','STAFF') NOT NULL DEFAULT 'STAFF',
    active BOOLEAN NOT NULL DEFAULT 1,
    failed_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    locked_until DATETIME(3) NULL,
    last_login_at DATETIME(3) NULL,
    -- Set for temporary passwords (new users, bootstrap admin); the panel asks the user to change it.
    must_change_password BOOLEAN NOT NULL DEFAULT 0,
    notify_inquiries BOOLEAN NOT NULL DEFAULT 0,
    notify_applications BOOLEAN NOT NULL DEFAULT 0,
    -- Reserved for TOTP multi-factor sign-in (not used yet; must be stored encrypted when it is).
    totp_secret VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_admin_user_subject (subject),
    UNIQUE KEY uq_admin_user_email (auth_source, email),
    KEY idx_admin_user_role (role, active),
    CONSTRAINT chk_admin_user_password CHECK (auth_source <> 'PASSWORD' OR (password_hash IS NOT NULL AND email IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Who did what in the admin panel (sign-ins, user and profile changes, test emails, content drafts).
-- Append-only; actor_subject is NULL for anonymous events (e.g. a failed sign-in for an unknown email).
-- Never holds passwords, tokens or message bodies.
CREATE TABLE admin_audit_log (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_subject VARCHAR(255) NULL,
    action VARCHAR(60) NOT NULL,
    entity_type VARCHAR(40) NULL,
    entity_id VARCHAR(120) NULL,
    detail JSON NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_admin_audit_created (created_at, id),
    KEY idx_admin_audit_actor (actor_subject, id),
    KEY idx_admin_audit_entity (entity_type, entity_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
