-- Careers openings managed from the admin panel (2026-11-29). The careers page reads the active
-- rows (public GET /api/v1/careers/openings) and falls back to content/site.ts when the API is
-- unavailable. Applications keep their own copy of slug + title, so editing or removing an opening
-- never changes past applications. Seeded with the openings published in content/site.ts.
CREATE TABLE job_opening (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL,
    title VARCHAR(200) NOT NULL,
    title_ar VARCHAR(200) NULL,
    location VARCHAR(120) NOT NULL,
    location_ar VARCHAR(120) NULL,
    employment_type VARCHAR(60) NOT NULL,
    employment_type_ar VARCHAR(60) NULL,
    category ENUM('Functional','Technical','Redwood UI') NOT NULL,
    active BOOLEAN NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    CONSTRAINT uq_job_opening_slug UNIQUE (slug),
    INDEX ix_job_opening_active_sort (active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO job_opening (slug, title, title_ar, location, location_ar, employment_type, employment_type_ar, category, sort_order) VALUES
('senior-hcm-functional-consultant', 'Senior Oracle Fusion HCM Functional Consultant (Core HR & Payroll)', 'مستشار وظيفي أول في Oracle Fusion HCM (الموارد البشرية الأساسية والرواتب)', 'Chennai, India', 'تشيناي، الهند', 'Full-Time', 'دوام كامل', 'Functional', 10),
('hcm-technical-developer', 'Oracle Fusion HCM Technical Developer (HDL, Fast Formulas & OTBI)', 'مطور تقني في Oracle Fusion HCM (HDL وFast Formulas وOTBI)', 'Chennai, India', 'تشيناي، الهند', 'Full-Time', 'دوام كامل', 'Technical', 20),
('redwood-vbs-specialist', 'Redwood UI & VBS Specialist (Oracle HCM Extensions)', 'متخصص Redwood UI وVBS (امتدادات Oracle HCM)', 'Madurai, India', 'مادوراي، الهند', 'Full-Time', 'دوام كامل', 'Redwood UI', 30),
('orc-talent-specialist', 'Oracle Recruiting Cloud (ORC) & Talent Specialist', 'متخصص Oracle Recruiting Cloud (ORC) والمواهب', 'Madurai, India', 'مادوراي، الهند', 'Full-Time', 'دوام كامل', 'Functional', 40);
