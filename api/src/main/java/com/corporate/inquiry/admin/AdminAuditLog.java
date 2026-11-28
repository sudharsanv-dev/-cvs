package com.corporate.inquiry.admin;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * Append-only admin audit trail (admin_audit_log). Writing an entry never fails the action it
 * describes: a database error is logged and swallowed. Details must never contain passwords,
 * tokens or message bodies.
 */
@Component
public class AdminAuditLog {
    private static final Logger log = LoggerFactory.getLogger(AdminAuditLog.class);

    public record Entry(long id, String actorSubject, String actorName, String action, String entityType, String entityId,
                        String detail, Instant at) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    public AdminAuditLog(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public void record(String actorSubject, String action, String entityType, Object entityId, Map<String, ?> detail) {
        try {
            jdbc.update("INSERT INTO admin_audit_log (actor_subject, action, entity_type, entity_id, detail) VALUES (?, ?, ?, ?, ?)",
                actorSubject, action, entityType, entityId == null ? null : String.valueOf(entityId),
                detail == null || detail.isEmpty() ? null : json.writeValueAsString(detail));
        } catch (RuntimeException failure) {
            log.warn("ADMIN_AUDIT_WRITE_FAILED action={} category={}", action, failure.getClass().getSimpleName());
        }
    }

    public List<Entry> page(int page, int size) {
        return jdbc.query("""
            SELECT l.id, l.actor_subject, s.display_name, l.action, l.entity_type, l.entity_id, CAST(l.detail AS CHAR), l.created_at
            FROM admin_audit_log l LEFT JOIN staff_member s ON s.subject = l.actor_subject
            ORDER BY l.id DESC LIMIT ? OFFSET ?
            """, (rs, i) -> new Entry(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getString(7), rs.getTimestamp(8).toInstant()), size, (long) Math.max(0, page) * size);
    }
}
