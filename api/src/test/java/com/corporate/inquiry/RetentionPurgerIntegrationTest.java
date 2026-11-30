package com.corporate.inquiry;

import static org.assertj.core.api.Assertions.assertThat;

import com.corporate.inquiry.retention.RetentionPurger;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

/** Audit R-10: old personal data is deleted, recent data and pending emails are kept. */
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0"
})
class RetentionPurgerIntegrationTest {
    @Autowired RetentionPurger purger;
    @Autowired JdbcTemplate sql;

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry_activity");
        sql.update("DELETE FROM inquiry");
        sql.update("DELETE FROM job_application");
        sql.update("DELETE FROM admin_audit_log WHERE action = 'RETENTION_TEST'");
    }

    long inquiry(int ageDays) {
        sql.update("INSERT INTO inquiry (public_id, idempotency_key, request_hash, inquiry_type, full_name, email, message, privacy_notice_version, created_at) "
            + "VALUES (UUID_TO_BIN(UUID()), ?, UNHEX(SHA2('x', 256)), 'general', 'Test', 't@example.com', 'm', '2026-11', NOW(3) - INTERVAL ? DAY)",
            UUID.randomUUID().toString(), ageDays);
        return sql.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    long application(int ageDays) {
        sql.update("INSERT INTO job_application (public_id, idempotency_key, request_hash, job_slug, job_title, candidate_name, email, privacy_notice_version, "
            + "resume_filename, resume_content_type, resume_size, resume_data, created_at) "
            + "VALUES (UUID_TO_BIN(UUID()), ?, UNHEX(SHA2('x', 256)), 'j', 'Job', 'Test', 't@example.com', '2026-11', 'cv.pdf', 'application/pdf', 1, X'25', NOW(3) - INTERVAL ? DAY)",
            UUID.randomUUID().toString(), ageDays);
        return sql.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
    }

    void outbox(String type, long id, String status) {
        sql.update("INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload, status) VALUES (?, ?, 'TEST', JSON_OBJECT(), ?)", type, id, status);
    }

    int count(String query, Object... args) {
        return sql.queryForObject(query, Integer.class, args);
    }

    @Test
    void deletesExpiredRowsAndKeepsRecentOrPendingOnes() {
        long oldInquiry = inquiry(800);
        outbox("Inquiry", oldInquiry, "SENT");
        long recentInquiry = inquiry(10);
        long oldButPending = inquiry(800);
        outbox("Inquiry", oldButPending, "PENDING");
        long oldApplication = application(200);
        outbox("JobApplication", oldApplication, "SENT");
        long recentApplication = application(30);
        sql.update("INSERT INTO admin_audit_log (action, created_at) VALUES ('RETENTION_TEST', NOW(3) - INTERVAL 800 DAY), ('RETENTION_TEST', NOW(3))");

        RetentionPurger.Result result = purger.purge(Instant.now());

        assertThat(result.inquiries()).isEqualTo(1);
        assertThat(result.applications()).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM inquiry WHERE id IN (?, ?)", recentInquiry, oldButPending)).isEqualTo(2);
        assertThat(count("SELECT COUNT(*) FROM inquiry WHERE id = ?", oldInquiry)).isZero();
        assertThat(count("SELECT COUNT(*) FROM job_application WHERE id = ?", recentApplication)).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM job_application WHERE id = ?", oldApplication)).isZero();
        assertThat(count("SELECT COUNT(*) FROM outbox_event WHERE status = 'SENT'")).isZero();
        assertThat(count("SELECT COUNT(*) FROM outbox_event WHERE status = 'PENDING'")).isEqualTo(1);
        assertThat(count("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'RETENTION_TEST'")).isEqualTo(1);
    }

    @Test
    void scheduledRunIsANoOpWhileDisabled() {
        long old = inquiry(800);
        purger.scheduled(); // retention.enabled defaults to false
        assertThat(count("SELECT COUNT(*) FROM inquiry WHERE id = ?", old)).isEqualTo(1);
    }
}
