package com.corporate.inquiry.outbox;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Periodic check on outbox health. Logs a warning when pending events are aging
 * or any event has permanently failed. Intended for log-based monitoring/alerting
 * in production (e.g. CloudWatch Log filter → SNS alarm).
 */
@Component
@ConditionalOnProperty(name = "inquiry.outbox.enabled", havingValue = "true", matchIfMissing = true)
public class OutboxMonitor {
    private static final Logger log = LoggerFactory.getLogger(OutboxMonitor.class);

    /** Warn if any pending event is older than 10 minutes (should clear within one lease cycle). */
    private static final long PENDING_AGE_THRESHOLD_SECONDS = 600;

    private final OutboxRepository outbox;

    public OutboxMonitor(OutboxRepository outbox) {
        this.outbox = outbox;
    }

    @Scheduled(fixedDelayString = "${inquiry.outbox.monitor-interval-ms:60000}")
    public void checkHealth() {
        try {
            var stats = outbox.stats();
            if (stats.failedCount() > 0) {
                log.error("OUTBOX_ALERT: {} permanently failed event(s) in outbox. Manual replay required.",
                    stats.failedCount());
            }
            if (stats.pendingCount() > 0 && stats.oldestPendingAgeSeconds() > PENDING_AGE_THRESHOLD_SECONDS) {
                log.warn("OUTBOX_ALERT: {} pending event(s), oldest is {}s old (threshold: {}s). " +
                    "Max attempts seen: {}. Check SMTP connectivity.",
                    stats.pendingCount(), stats.oldestPendingAgeSeconds(),
                    PENDING_AGE_THRESHOLD_SECONDS, stats.maxAttempts());
            }
        } catch (RuntimeException e) {
            log.error("OUTBOX_MONITOR: Failed to query outbox stats: {}", e.getMessage());
        }
    }
}
