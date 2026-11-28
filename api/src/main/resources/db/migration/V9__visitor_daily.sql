-- Footer visitor counter (2026-11-29): one row per day with the number of distinct visitors.
-- No identifiers are stored: distinct visitors are tracked in memory with a salted hash whose
-- salt rotates daily and is never persisted, so a stored count cannot be linked to anyone.
CREATE TABLE visitor_daily (
    visit_day DATE NOT NULL PRIMARY KEY,
    visitors INT UNSIGNED NOT NULL DEFAULT 0,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
