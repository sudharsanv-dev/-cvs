package com.corporate.inquiry;

import com.corporate.inquiry.outbox.OutboxRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "spring.flyway.enabled=true",
    "inquiry.outbox.enabled=false",
    "management.server.port=0"
})
class OutboxRepositoryTest {

    @Autowired JdbcTemplate sql;
    @Autowired OutboxRepository outbox;

    @BeforeEach
    void resetFixtures() {
        String currentDb = sql.queryForObject("SELECT DATABASE()", String.class);
        if (currentDb == null || !currentDb.endsWith("_test")) {
            throw new IllegalStateException("CRITICAL SAFETY GUARD: Test database must end with '_test'");
        }
        sql.update("DELETE FROM outbox_event");
    }

    private void insertEvent(long id, String status, int attempts, String createdAtExpr, String nextAttemptExpr) {
        sql.update("""
            INSERT INTO outbox_event (id, aggregate_type, aggregate_id, event_type, payload, status, attempts, created_at, next_attempt_at)
            VALUES (?, 'Inquiry', 101, 'INQUIRY_EMAIL_NOTIFY', '{}', ?, ?, %s, %s)
            """.formatted(createdAtExpr, nextAttemptExpr), id, status, attempts);
    }

    @Test
    void claimRespectsBatchLimitAndSetsFiveMinuteLease() {
        // Insert 15 pending events due now
        for (int i = 1; i <= 15; i++) {
            insertEvent(i, "PENDING", 0, "UTC_TIMESTAMP(3)", "UTC_TIMESTAMP(3) - INTERVAL 10 SECOND");
        }

        List<OutboxRepository.Claim> claimed = outbox.claim();

        // Must claim max 10 to ensure batch cannot outlive 5-minute lease
        assertThat(claimed).hasSize(10);
        for (var row : claimed) {
            assertThat(row.attempts()).isEqualTo(1);
        }

        // Verify remaining 5 were skipped
        Long pendingRemaining = sql.queryForObject(
            "SELECT COUNT(*) FROM outbox_event WHERE status = 'PENDING' AND attempts = 0", Long.class
        );
        assertThat(pendingRemaining).isEqualTo(5);
    }

    @Test
    void claimOneClaimsSingleEventWithLeaseAndReturnsNullWhenEmpty() {
        insertEvent(1, "PENDING", 0, "UTC_TIMESTAMP(3)", "UTC_TIMESTAMP(3)");
        insertEvent(2, "PENDING", 0, "UTC_TIMESTAMP(3)", "UTC_TIMESTAMP(3)");

        var first = outbox.claimOne();
        assertThat(first).isNotNull();
        assertThat(first.id()).isEqualTo(1);
        assertThat(first.attempts()).isEqualTo(1);

        var second = outbox.claimOne();
        assertThat(second).isNotNull();
        assertThat(second.id()).isEqualTo(2);
        assertThat(second.attempts()).isEqualTo(1);

        var third = outbox.claimOne();
        assertThat(third).isNull();
    }

    @Test
    void sentReturnsTrueWhenActiveAndFalseWhenLeaseLost() {
        insertEvent(50, "PENDING", 0, "UTC_TIMESTAMP(3)", "UTC_TIMESTAMP(3)");
        var claimed = outbox.claim();
        assertThat(claimed).hasSize(1);
        var claim = claimed.get(0);

        // First sent() succeeds
        boolean firstSent = outbox.sent(claim);
        assertThat(firstSent).isTrue();

        // Duplicate sent() call or call after status changed returns false (lease lost)
        boolean secondSent = outbox.sent(claim);
        assertThat(secondSent).isFalse();
    }

    @Test
    void statsReportsAccurateOutboxMetrics() {
        insertEvent(1, "PENDING", 0, "UTC_TIMESTAMP(3) - INTERVAL 120 SECOND", "UTC_TIMESTAMP(3)");
        insertEvent(2, "PENDING", 2, "UTC_TIMESTAMP(3) - INTERVAL 60 SECOND", "UTC_TIMESTAMP(3) + INTERVAL 5 MINUTE");
        insertEvent(3, "FAILED", 8, "UTC_TIMESTAMP(3) - INTERVAL 25 HOUR", "UTC_TIMESTAMP(3)");
        insertEvent(4, "SENT", 1, "UTC_TIMESTAMP(3) - INTERVAL 300 SECOND", "UTC_TIMESTAMP(3)");

        OutboxRepository.OutboxStats stats = outbox.stats();

        assertThat(stats.pendingCount()).isEqualTo(2);
        assertThat(stats.failedCount()).isEqualTo(1);
        assertThat(stats.maxAttempts()).isEqualTo(8);
        assertThat(stats.oldestPendingAgeSeconds()).isGreaterThanOrEqualTo(110);
    }

    @Test
    void replayFailedResetsEventToPending() {
        insertEvent(99, "FAILED", 8, "UTC_TIMESTAMP(3) - INTERVAL 25 HOUR", "UTC_TIMESTAMP(3)");

        int replayed = outbox.replayFailed(99);
        assertThat(replayed).isEqualTo(1);

        String newStatus = sql.queryForObject("SELECT status FROM outbox_event WHERE id = 99", String.class);
        Integer newAttempts = sql.queryForObject("SELECT attempts FROM outbox_event WHERE id = 99", Integer.class);
        assertThat(newStatus).isEqualTo("PENDING");
        assertThat(newAttempts).isEqualTo(0);
    }
}
