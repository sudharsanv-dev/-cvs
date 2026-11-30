package com.corporate.inquiry.retention;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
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

    /** Deletes everything older than the configured periods, relative to {@code now}. */
    public Result purge(Instant now) {
        Timestamp inquiryCutoff = Timestamp.from(now.minus(Duration.ofDays(inquiryDays)));
        Timestamp applicationCutoff = Timestamp.from(now.minus(Duration.ofDays(applicationDays)));
        Timestamp auditCutoff = Timestamp.from(now.minus(Duration.ofDays(auditDays)));
        return tx.execute(status -> {
            String oldInquiries = "SELECT id FROM inquiry WHERE GREATEST(created_at, COALESCE(follow_up_updated_at, created_at)) < ?";
            int outbox = jdbc.update("DELETE o FROM outbox_event o JOIN (" + oldInquiries + ") x ON o.aggregate_id = x.id "
                + "WHERE o.aggregate_type = 'Inquiry' AND o.status <> 'PENDING'", inquiryCutoff);
            jdbc.update("DELETE a FROM inquiry_activity a JOIN (" + oldInquiries + ") x ON a.inquiry_id = x.id", inquiryCutoff);
            int inquiries = jdbc.update("DELETE FROM inquiry WHERE GREATEST(created_at, COALESCE(follow_up_updated_at, created_at)) < ? "
                + "AND NOT EXISTS (SELECT 1 FROM outbox_event o WHERE o.aggregate_type = 'Inquiry' AND o.aggregate_id = inquiry.id AND o.status = 'PENDING')",
                inquiryCutoff);

            outbox += jdbc.update("DELETE o FROM outbox_event o JOIN job_application a ON o.aggregate_id = a.id "
                + "WHERE o.aggregate_type = 'JobApplication' AND o.status <> 'PENDING' AND a.created_at < ?", applicationCutoff);
            int applications = jdbc.update("DELETE FROM job_application WHERE created_at < ? "
                + "AND NOT EXISTS (SELECT 1 FROM outbox_event o WHERE o.aggregate_type = 'JobApplication' AND o.aggregate_id = job_application.id AND o.status = 'PENDING')",
                applicationCutoff);

            int audit = jdbc.update("DELETE FROM admin_audit_log WHERE created_at < ?", auditCutoff);
            return new Result(inquiries, applications, audit, outbox);
        });
    }
}
