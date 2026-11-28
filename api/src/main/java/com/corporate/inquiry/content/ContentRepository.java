package com.corporate.inquiry.content;

import com.corporate.inquiry.common.ApiFailure;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Phase 2 content storage (V8): site_content (current DRAFT / PUBLISHED block per key + language),
 * site_content_revision (every saved version) and media_asset (metadata only). Read by the
 * admin API; nothing on the public website reads it yet.
 */
@Repository
public class ContentRepository {
    public record Summary(String key, String locale, String section, String status, int version, String updatedBy, Instant updatedAt) {}
    public record Entry(String key, String locale, String section, String status, int version, String value, String updatedBy, Instant updatedAt) {}
    public record Revision(long id, int version, String status, String action, String value, String changedBy, Instant changedAt) {}
    public record Media(String id, String storageKey, String filename, String contentType, long byteSize, Integer width, Integer height,
                        String altEn, String altAr, String uploadedBy, Instant createdAt) {}

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public ContentRepository(JdbcTemplate jdbc, TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.tx = tx;
    }

    public List<Summary> list(String section, String locale, String status) {
        var where = new ArrayList<String>();
        var args = new ArrayList<Object>();
        if (section != null) { where.add("section = ?"); args.add(section); }
        if (locale != null) { where.add("locale = ?"); args.add(locale); }
        if (status != null) { where.add("status = ?"); args.add(status); }
        String sql = "SELECT content_key, locale, section, status, version, updated_by, updated_at FROM site_content"
            + (where.isEmpty() ? "" : " WHERE " + String.join(" AND ", where)) + " ORDER BY section, content_key, locale, status LIMIT 1000";
        return jdbc.query(sql, (rs, i) -> new Summary(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
            rs.getInt(5), rs.getString(6), rs.getTimestamp(7).toInstant()), args.toArray());
    }

    /** DRAFT and/or PUBLISHED rows of one block. */
    public List<Entry> get(String key, String locale) {
        return jdbc.query("""
            SELECT content_key, locale, section, status, version, CAST(value AS CHAR), updated_by, updated_at
            FROM site_content WHERE content_key = ? AND locale = ? ORDER BY status
            """, this::entry, key, locale);
    }

    public List<Revision> history(String key, String locale) {
        return jdbc.query("""
            SELECT id, version, status, action, CAST(value AS CHAR), changed_by, changed_at
            FROM site_content_revision WHERE content_key = ? AND locale = ? ORDER BY id DESC LIMIT 100
            """, (rs, i) -> new Revision(rs.getLong(1), rs.getInt(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getTimestamp(7).toInstant()), key, locale);
    }

    /**
     * Saves the DRAFT of a block. Optimistic locking: expectedVersion must be the current draft's
     * version (or null / 0 when no draft exists yet); otherwise 409. Each save adds a revision row.
     */
    public Entry saveDraft(String key, String locale, String section, String valueJson, Integer expectedVersion, String actor) {
        try {
            tx.executeWithoutResult(status -> {
                var current = jdbc.query("""
                    SELECT version FROM site_content WHERE content_key = ? AND locale = ? AND status = 'DRAFT' FOR UPDATE
                    """, (rs, i) -> rs.getInt(1), key, locale).stream().findFirst();
                int version;
                if (current.isEmpty()) {
                    if (expectedVersion != null && expectedVersion != 0) throw conflict();
                    Integer latest = jdbc.queryForObject(
                        "SELECT COALESCE(MAX(version), 0) FROM site_content_revision WHERE content_key = ? AND locale = ?",
                        Integer.class, key, locale);
                    version = (latest == null ? 0 : latest) + 1;
                    jdbc.update("""
                        INSERT INTO site_content (content_key, locale, section, value, version, status, updated_by)
                        VALUES (?, ?, ?, CAST(? AS JSON), ?, 'DRAFT', ?)
                        """, key, locale, section, valueJson, version, actor);
                } else {
                    if (expectedVersion == null || expectedVersion.intValue() != current.get()) throw conflict();
                    version = current.get() + 1;
                    jdbc.update("""
                        UPDATE site_content SET value = CAST(? AS JSON), version = ?, updated_by = ?
                        WHERE content_key = ? AND locale = ? AND status = 'DRAFT'
                        """, valueJson, version, actor, key, locale);
                }
                jdbc.update("""
                    INSERT INTO site_content_revision (content_key, locale, section, value, version, status, action, changed_by)
                    VALUES (?, ?, ?, CAST(? AS JSON), ?, 'DRAFT', 'DRAFT_SAVED', ?)
                    """, key, locale, section, valueJson, version, actor);
            });
        } catch (DuplicateKeyException raced) {
            throw conflict();
        }
        return draft(key, locale).orElseThrow();
    }

    public Optional<Entry> draft(String key, String locale) {
        return jdbc.query("""
            SELECT content_key, locale, section, status, version, CAST(value AS CHAR), updated_by, updated_at
            FROM site_content WHERE content_key = ? AND locale = ? AND status = 'DRAFT'
            """, this::entry, key, locale).stream().findFirst();
    }

    public List<Media> media(int page, int size) {
        return jdbc.query("""
            SELECT BIN_TO_UUID(public_id), storage_key, filename, content_type, byte_size, width, height, alt_en, alt_ar,
                   uploaded_by, created_at
            FROM media_asset WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
            """, (rs, i) -> new Media(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getLong(5),
                (Integer) rs.getObject(6, Integer.class), (Integer) rs.getObject(7, Integer.class), rs.getString(8), rs.getString(9),
                rs.getString(10), rs.getTimestamp(11).toInstant()), size, (long) Math.max(0, page) * size);
    }

    private Entry entry(ResultSet rs, int i) throws SQLException {
        return new Entry(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getInt(5), rs.getString(6),
            rs.getString(7), rs.getTimestamp(8).toInstant());
    }

    private static ApiFailure conflict() {
        return new ApiFailure(HttpStatus.CONFLICT, "This content changed in the meantime. Reload it and try again.");
    }
}
