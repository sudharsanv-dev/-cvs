-- Phase 2 readiness (2026-11-28): schema for editing site content and media from the admin panel.
-- Additive only. Nothing on the public website reads these tables yet; content still comes from
-- content/site.ts + content/site.ar.ts. See docs/production-readiness/phase-2-content-editing.md.
-- (admin_audit_log, the fourth Phase 2 table, was created in V5 because sign-in already uses it.)

-- One editable block of site content per key, language and status. content_key is the dotted path
-- of a subtree of the exported `site` object in content/index.ts (e.g. 'home.hero', 'careersPage');
-- section is its first segment ('home'). For 'ar' the value is a partial overlay that is merged over
-- English exactly like site.ar.ts. At most one DRAFT and one PUBLISHED row per key + language.
CREATE TABLE site_content (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    content_key VARCHAR(160) NOT NULL,
    locale ENUM('en','ar') NOT NULL,
    section VARCHAR(60) NOT NULL,
    value JSON NOT NULL,
    version INT UNSIGNED NOT NULL DEFAULT 1,
    status ENUM('DRAFT','PUBLISHED') NOT NULL DEFAULT 'DRAFT',
    updated_by VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    UNIQUE KEY uq_site_content (content_key, locale, status),
    KEY idx_site_content_section (section, locale, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Every saved version (draft saves, publishes, rollbacks). Append-only; kept when a block is removed.
CREATE TABLE site_content_revision (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    content_key VARCHAR(160) NOT NULL,
    locale ENUM('en','ar') NOT NULL,
    section VARCHAR(60) NOT NULL,
    value JSON NOT NULL,
    version INT UNSIGNED NOT NULL,
    status ENUM('DRAFT','PUBLISHED') NOT NULL,
    action ENUM('DRAFT_SAVED','PUBLISHED','ROLLED_BACK') NOT NULL,
    changed_by VARCHAR(255) NULL,
    changed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY idx_site_content_revision (content_key, locale, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Uploaded images and documents. Only metadata lives here; the bytes are in object storage under
-- storage_key (for example an S3 key). Soft-deleted with deleted_at so published pages never break.
CREATE TABLE media_asset (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id BINARY(16) NOT NULL,
    storage_key VARCHAR(512) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    byte_size BIGINT UNSIGNED NOT NULL,
    width INT UNSIGNED NULL,
    height INT UNSIGNED NULL,
    alt_en VARCHAR(500) NULL,
    alt_ar VARCHAR(500) NULL,
    sha256 BINARY(32) NOT NULL,
    uploaded_by VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    deleted_at DATETIME(3) NULL,
    UNIQUE KEY uq_media_asset_public_id (public_id),
    UNIQUE KEY uq_media_asset_storage_key (storage_key),
    KEY idx_media_asset_sha256 (sha256),
    KEY idx_media_asset_created (deleted_at, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
