package com.corporate.inquiry.careers;

import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Careers openings (table job_opening, Flyway V10). */
@Repository
public class JobOpenings {
    public record Opening(long id, String slug, String title, String titleAr, String location, String locationAr,
                          String type, String typeAr, String category, boolean active, int sortOrder) {}

    public record Draft(String slug, String title, String titleAr, String location, String locationAr,
                        String type, String typeAr, String category, boolean active, int sortOrder) {}

    private static final String COLUMNS = "id, slug, title, title_ar, location, location_ar, employment_type, employment_type_ar, category, active, sort_order";
    private static final RowMapper<Opening> ROW = (rs, i) -> new Opening(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
        rs.getString(5), rs.getString(6), rs.getString(7), rs.getString(8), rs.getString(9), rs.getBoolean(10), rs.getInt(11));

    private final JdbcTemplate jdbc;

    public JobOpenings(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Opening> all() {
        return jdbc.query("SELECT " + COLUMNS + " FROM job_opening ORDER BY sort_order, id", ROW);
    }

    public List<Opening> active() {
        return jdbc.query("SELECT " + COLUMNS + " FROM job_opening WHERE active = 1 ORDER BY sort_order, id", ROW);
    }

    public Optional<Opening> byId(long id) {
        return jdbc.query("SELECT " + COLUMNS + " FROM job_opening WHERE id = ?", ROW, id).stream().findFirst();
    }

    /** Title of an active opening, used to validate applications. */
    public Optional<String> activeTitle(String slug) {
        return jdbc.queryForList("SELECT title FROM job_opening WHERE slug = ? AND active = 1", String.class, slug).stream().findFirst();
    }

    public long create(Draft d) {
        jdbc.update("INSERT INTO job_opening (slug, title, title_ar, location, location_ar, employment_type, employment_type_ar, category, active, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?)",
            d.slug(), d.title(), d.titleAr(), d.location(), d.locationAr(), d.type(), d.typeAr(), d.category(), d.active(), d.sortOrder());
        return jdbc.queryForObject("SELECT id FROM job_opening WHERE slug = ?", Long.class, d.slug());
    }

    public boolean update(long id, Draft d) {
        return jdbc.update("UPDATE job_opening SET slug = ?, title = ?, title_ar = ?, location = ?, location_ar = ?, employment_type = ?, employment_type_ar = ?, category = ?, active = ?, sort_order = ? WHERE id = ?",
            d.slug(), d.title(), d.titleAr(), d.location(), d.locationAr(), d.type(), d.typeAr(), d.category(), d.active(), d.sortOrder(), id) == 1;
    }

    public boolean delete(long id) {
        return jdbc.update("DELETE FROM job_opening WHERE id = ?", id) == 1;
    }
}
