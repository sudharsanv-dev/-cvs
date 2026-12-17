package com.corporate.inquiry.retention;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Storage limitation (audit R-10): deletes personal data older than the retention periods.
 * OFF by default (retention.enabled=false) because it permanently deletes rows; enable it only
 * after the owner/legal confirm the periods and the privacy notice states them.
 * Periods in days, overridable per environment:
 *   inquiries       730  (2 years after the last follow-up, else after receipt)
 *   applications    183  (6 months after submission; CV BLOB and activity rows go with it)
 *   audit log       730
 * Outbox events for deleted rows are removed too (their payloads copy contact details).
 * Logs counts only, never personal data.
 */
@Component
public class RetentionPurger {
    private static final Logger log = LoggerFactory.getLogger(RetentionPurger.class);

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;
    private final boolean enabled;
    private final int inquiryDays;
    private final int applicationDays;
    private final int auditDays;

    public RetentionPurger(JdbcTemplate jdbc, TransactionTemplate tx,
                           @Value("${retention.enabled:false}") boolean enabled,
                           @Value("${retention.inquiry-days:730}") int inquiryDays,
                           @Value("${retention.application-days:183}") int applicationDays,
                           @Value("${retention.audit-days:730}") int auditDays) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.clock = Clock.systemUTC();
        this.enabled = enabled;
        this.inquiryDays = inquiryDays;
        this.applicationDays = applicationDays;
        this.auditDays = auditDays;
    }

    /** Daily at 03:15 server time. No-op unless retention.enabled=true. */
    @Scheduled(cron = "${retention.cron:0 15 3 * * *}")
    public void scheduled() {
        if (!enabled) return;
        Result r = purge(Instant.now(clock));
        log.info("Retention purge: {} inquiries, {} applications, {} audit entries, {} outbox events deleted.",
            r.inquiries(), r.applications(), r.auditEntries(), r.outboxEvents());
    }

    public record Result(int inquiries, int applications, int auditEntries, int outboxEvents) {}

    /** Rows deleted per transaction, so a large first run never holds long locks or a huge undo log. */
    static final int BATCH = 500;
    /** Applications carry CVs (up to 5 MB each), so they go in much smaller batches. */
    static final int APPLICATION_BATCH = 25;

    /**
     * Deletes everything older than the configured periods, relative to {@code now}, in batches of
     * {@link #BATCH} rows per transaction. A record whose notification email is still PENDING is kept
     * (with its activity and outbox rows) until delivery finishes.
     */
    public Result purge(Instant now) {
        Timestamp inquiryCutoff = Timestamp.from(now.minus(Duration.ofDays(inquiryDays)));
        Timestamp applicationCutoff = Timestamp.from(now.minus(Duration.ofDays(applicationDays)));
        Timestamp auditCutoff = Timestamp.from(now.minus(Duration.ofDays(auditDays)));
        int inquiries = 0, applications = 0, audit = 0, outbox = 0;

        while (true) {
            List<Long> ids = jdbc.queryForList("SELECT id FROM inquiry WHERE GREATEST(created_at, COALESCE(follow_up_updated_at, created_at)) < ? "
                + "AND NOT EXISTS (SELECT 1 FROM outbox_event o WHERE o.aggregate_type = 'Inquiry' AND o.aggregate_id = inquiry.id AND o.status = 'PENDING') "
                + "ORDER BY id LIMIT " + BATCH, Long.class, inquiryCutoff);
            if (ids.isEmpty()) break;
            int[] n = deleteBatch(ids, "Inquiry", "inquiry_activity", "inquiry");
            outbox += n[0];
            inquiries += n[1];
            if (ids.size() < BATCH) break;
        }

        while (true) {
            List<Long> ids = jdbc.queryForList("SELECT id FROM job_application WHERE created_at < ? "
                + "AND NOT EXISTS (SELECT 1 FROM outbox_event o WHERE o.aggregate_type = 'JobApplication' AND o.aggregate_id = job_application.id AND o.status = 'PENDING') "
                + "ORDER BY id LIMIT " + APPLICATION_BATCH, Long.class, applicationCutoff);
            if (ids.isEmpty()) break;
            // application_activity rows go with ON DELETE CASCADE.
            int[] n = deleteBatch(ids, "JobApplication", null, "job_application");
            outbox += n[0];
            applications += n[1];
            if (ids.size() < APPLICATION_BATCH) break;
        }

        while (true) {
            int deleted = jdbc.update("DELETE FROM admin_audit_log WHERE created_at < ? ORDER BY id LIMIT " + BATCH, auditCutoff);
            audit += deleted;
            if (deleted < BATCH) break;
        }
        return new Result(inquiries, applications, audit, outbox);
    }

    /**
     * One transaction: the batch's finished outbox events, its activity rows, then the records. A record
     * whose email was re-queued since the SELECT (admin replay) is skipped, so a PENDING event never
     * outlives its record. Table and column names are constants from this class, never input.
     * Returns {outbox events deleted, records deleted}.
     */
    private int[] deleteBatch(List<Long> ids, String aggregateType, String activityTable, String recordTable) {
        String in = "(" + String.join(",", Collections.nCopies(ids.size(), "?")) + ")";
        // Derived table, so MySQL allows reading outbox_event while deleting from it.
        String pending = "(SELECT aggregate_id FROM (SELECT aggregate_id FROM outbox_event WHERE aggregate_type = '"
            + aggregateType + "' AND status = 'PENDING') p)";
        Object[] args = ids.toArray();
        return tx.execute(status -> {
            Object[] outboxArgs = new Object[args.length + 1];
            outboxArgs[0] = aggregateType;
            System.arraycopy(args, 0, outboxArgs, 1, args.length);
            int outbox = jdbc.update("DELETE FROM outbox_event WHERE aggregate_type = ? AND status <> 'PENDING' AND aggregate_id IN "
                + in + " AND aggregate_id NOT IN " + pending, outboxArgs);
            if (activityTable != null) {
                jdbc.update("DELETE FROM " + activityTable + " WHERE inquiry_id IN " + in + " AND inquiry_id NOT IN " + pending, args);
            }
            int records = jdbc.update("DELETE FROM " + recordTable + " WHERE id IN " + in + " AND id NOT IN " + pending, args);
            return new int[] {outbox, records};
        });
    }
}
