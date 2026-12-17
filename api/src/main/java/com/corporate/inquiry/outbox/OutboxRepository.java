package com.corporate.inquiry.outbox;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.support.TransactionTemplate;

@Repository
public class OutboxRepository {
    private static final Logger log = LoggerFactory.getLogger(OutboxRepository.class);

    /** A claimed event. eventType routes delivery (inquiry notification or job application). */
    public record Claim(long id, long aggregateId, int attempts, String eventType) {
        public Claim(long id, long aggregateId, int attempts) {
            this(id, aggregateId, attempts, INQUIRY_EMAIL);
        }
    }

    public static final String INQUIRY_EMAIL = "INQUIRY_EMAIL_NOTIFY";
    public static final String JOB_APPLICATION_EMAIL = "JOB_APPLICATION_NOTIFY";

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public OutboxRepository(JdbcTemplate jdbc, TransactionTemplate tx) {
        this.jdbc = jdbc;
        this.tx = tx;
    }

    public List<Claim> claim() {
        return tx.execute(status -> {
            var rows = jdbc.query("""
                SELECT id, aggregate_id, attempts, event_type FROM outbox_event
                WHERE status = 'PENDING' AND event_type IN ('INQUIRY_EMAIL_NOTIFY', 'JOB_APPLICATION_NOTIFY') AND next_attempt_at <= UTC_TIMESTAMP(3)
                ORDER BY next_attempt_at, id LIMIT 10 FOR UPDATE SKIP LOCKED
                """, (rs, i) -> new Claim(rs.getLong(1), rs.getLong(2), rs.getInt(3) + 1, rs.getString(4)));
            for (var row : rows) {
                jdbc.update("""
                    UPDATE outbox_event SET attempts = ?, next_attempt_at = UTC_TIMESTAMP(3) + INTERVAL 5 MINUTE
                    WHERE id = ?
                    """, row.attempts(), row.id());
            }
            return rows;
        });
    }

    /**
     * Claim a single pending outbox event for processing. Used by the claim-one-deliver-one
     * pattern in OutboxDispatcher to guarantee each delivery fits within the
     * 5-minute lease window (worst-case single SMTP delivery = 40s &lt;&lt; 300s).
     *
     * @return the claimed event, or null if no pending events are due
     */
    public Claim claimOne() {
        return tx.execute(status -> {
            var rows = jdbc.query("""
                SELECT id, aggregate_id, attempts, event_type FROM outbox_event
                WHERE status = 'PENDING' AND event_type IN ('INQUIRY_EMAIL_NOTIFY', 'JOB_APPLICATION_NOTIFY') AND next_attempt_at <= UTC_TIMESTAMP(3)
                ORDER BY next_attempt_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
                """, (rs, i) -> new Claim(rs.getLong(1), rs.getLong(2), rs.getInt(3) + 1, rs.getString(4)));
            if (rows.isEmpty()) return null;
            var row = rows.get(0);
            jdbc.update("""
                UPDATE outbox_event SET attempts = ?, next_attempt_at = UTC_TIMESTAMP(3) + INTERVAL 5 MINUTE
                WHERE id = ?
                """, row.attempts(), row.id());
            return row;
        });
    }

    public boolean sent(Claim row) {
        int updated = jdbc.update("""
            UPDATE outbox_event SET status = 'SENT', last_error = NULL
            WHERE id = ? AND attempts = ? AND status = 'PENDING'
            """, row.id(), row.attempts());
        if (updated == 0) {
            log.warn("OUTBOX_LEASE_LOST: Event id={} aggregateId={} attempts={} was overtaken or already finalized.",
                row.id(), row.aggregateId(), row.attempts());
            return false;
        }
        return true;
    }

    /** Mail sending is switched off: the event is closed as SKIPPED (never reported as SENT). */
    public boolean skipped(Claim row) {
        return jdbc.update("""
            UPDATE outbox_event SET status = 'SKIPPED', last_error = 'MAIL_DISABLED'
            WHERE id = ? AND attempts = ? AND status = 'PENDING'
            """, row.id(), row.attempts()) > 0;
    }

    /** Admin panel email readout: queue counts and the latest success / failure (category only). */
    public record DeliverySummary(long pending, long failed, long skipped, java.time.Instant lastSentAt,
                                  java.time.Instant lastFailureAt, String lastFailureCategory) {}

    public DeliverySummary deliverySummary() {
        var counts = jdbc.queryForMap("""
            SELECT COALESCE(SUM(status = 'PENDING'), 0) AS pending, COALESCE(SUM(status = 'FAILED'), 0) AS failed,
                   COALESCE(SUM(status = 'SKIPPED'), 0) AS skipped,
                   (SELECT MAX(updated_at) FROM outbox_event WHERE status = 'SENT') AS last_sent
            FROM outbox_event
            """);
        var failure = jdbc.query("""
            SELECT updated_at, last_error FROM outbox_event
            WHERE status IN ('PENDING','FAILED') AND last_error IS NOT NULL
            ORDER BY updated_at DESC, id DESC LIMIT 1
            """, (rs, i) -> new Object[] { rs.getTimestamp(1), rs.getString(2) });
        return new DeliverySummary(((Number) counts.get("pending")).longValue(), ((Number) counts.get("failed")).longValue(),
            ((Number) counts.get("skipped")).longValue(), toInstant(counts.get("last_sent")),
            failure.isEmpty() ? null : ((java.sql.Timestamp) failure.get(0)[0]).toInstant(),
            failure.isEmpty() ? null : (String) failure.get(0)[1]);
    }

    /** MySQL Connector/J returns DATETIME as LocalDateTime (session time zone), other drivers as Timestamp. */
    private static java.time.Instant toInstant(Object value) {
        if (value == null) return null;
        if (value instanceof java.sql.Timestamp ts) return ts.toInstant();
        if (value instanceof java.time.LocalDateTime ldt) return java.sql.Timestamp.valueOf(ldt).toInstant();
        if (value instanceof java.time.OffsetDateTime odt) return odt.toInstant();
        return (java.time.Instant) value;
    }

    public record OutboxStats(long pendingCount, long oldestPendingAgeSeconds, long failedCount, int maxAttempts) {}

    public OutboxStats stats() {
        return jdbc.queryForObject("""
            SELECT
                COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0),
                COALESCE(TIMESTAMPDIFF(SECOND, MIN(CASE WHEN status = 'PENDING' THEN created_at END), UTC_TIMESTAMP(3)), 0),
                COALESCE(SUM(CASE WHEN status = 'FAILED' THEN 1 ELSE 0 END), 0),
                COALESCE(MAX(attempts), 0)
            FROM outbox_event
            WHERE status IN ('PENDING', 'FAILED')
            """, (rs, i) -> new OutboxStats(rs.getLong(1), rs.getLong(2), rs.getLong(3), rs.getInt(4)));
    }

    public int replayFailed(long eventId) {
        return jdbc.update("""
            UPDATE outbox_event
            SET status = 'PENDING', next_attempt_at = UTC_TIMESTAMP(3), attempts = 0, last_error = NULL, created_at = UTC_TIMESTAMP(3)
            WHERE id = ? AND status = 'FAILED'
            """, eventId);
    }

    /**
     * Admin recovery: puts every FAILED event (and, when asked, SKIPPED ones from the last 7 days, i.e. events
     * created while mail sending was switched off; older ones are left alone) back in the queue with a fresh attempt budget and 24 h window.
     * Returns the number of events re-queued. The dispatcher sends them on its next run.
     */
    public int replayAll(boolean includeSkipped) {
        return jdbc.update("""
            UPDATE outbox_event
            SET status = 'PENDING', next_attempt_at = UTC_TIMESTAMP(3), attempts = 0, last_error = NULL, created_at = UTC_TIMESTAMP(3)
            WHERE status = 'FAILED' OR (? AND status = 'SKIPPED' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY)
            """, includeSkipped);
    }

    public void failed(Claim row) {
        failed(row, "DELIVERY_FAILED");
    }

    public void failed(Claim row, String category) {
        String safeCategory = (category != null && !category.isBlank()) ? category : "DELIVERY_FAILED";
        int expired = jdbc.update("""
            UPDATE outbox_event SET status = 'FAILED', last_error = ?
            WHERE id = ? AND attempts = ? AND status = 'PENDING'
              AND created_at <= UTC_TIMESTAMP(3) - INTERVAL 24 HOUR
            """, safeCategory, row.id(), row.attempts());
        if (expired > 0) {
            log.error("OUTBOX_FAILED for aggregateId={}", row.aggregateId());
            return;
        }
        int ceilingSeconds = Math.min(3600, 30 << Math.min(row.attempts() - 1, 7));
        int delay = ThreadLocalRandom.current().nextInt(ceilingSeconds / 2, ceilingSeconds + 1);
        jdbc.update("""
            UPDATE outbox_event SET last_error = ?,
                next_attempt_at = LEAST(UTC_TIMESTAMP(3) + INTERVAL ? SECOND, created_at + INTERVAL 24 HOUR)
            WHERE id = ? AND attempts = ? AND status = 'PENDING'
            """, safeCategory, delay, row.id(), row.attempts());
    }
}
