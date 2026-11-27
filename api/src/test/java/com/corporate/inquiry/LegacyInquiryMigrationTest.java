package com.corporate.inquiry;

import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Inquiries stored before V2 (no service interest, no follow-up columns) must stay readable.
 * Rebuilds the isolated test database at V1, stores an inquiry the old way, upgrades to the
 * latest migration and reads it through the staff inbox API.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0"
})
@AutoConfigureMockMvc
class LegacyInquiryMigrationTest {
    static final String LEGACY = "0b5f1d6e-1111-4c2a-9b7e-2a1f0c3d4e5f";

    @Autowired DataSource dataSource;
    @Autowired JdbcTemplate sql;
    @Autowired MockMvc mvc;

    Flyway flyway(String target) {
        var config = Flyway.configure().dataSource(dataSource).locations("classpath:db/migration").cleanDisabled(false);
        return (target == null ? config : config.target(target)).load();
    }

    @AfterEach
    void latest() {
        flyway(null).migrate();
        sql.update("DELETE FROM inquiry_activity");
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry");
    }

    @Test
    void inquiriesStoredBeforeTheInboxRemainReadable() throws Exception {
        var v1 = flyway("1");
        v1.clean();
        v1.migrate();
        // Exactly the columns the V1 application wrote.
        sql.update("""
            INSERT INTO inquiry (public_id, idempotency_key, request_hash, inquiry_type, full_name, email, phone, company,
              message, privacy_notice_version, marketing_consent, source_path, created_at)
            VALUES (UUID_TO_BIN(?), '6b1f0f6e-2222-4c2a-9b7e-2a1f0c3d4e5f', UNHEX(SHA2('legacy', 256)), 'Core HR & Global Workforce',
              'Legacy Customer', 'legacy@example.com', NULL, 'Old Co', 'Submitted before the staff inbox existed.', '2026-11', 0,
              '/contact', '2026-11-20 09:30:00.000')
            """, LEGACY);
        sql.update("""
            INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload, status)
            SELECT 'Inquiry', id, 'INQUIRY_EMAIL_NOTIFY', JSON_OBJECT('referenceId', ?), 'SENT' FROM inquiry
            """, LEGACY);

        flyway(null).migrate();

        var staff = oidcLogin().idToken(t -> t.subject("alice-sub").claim("name", "Alice Staff"))
            .authorities(new SimpleGrantedAuthority("ROLE_STAFF"));
        mvc.perform(get("/api/v1/admin/inquiries").with(staff))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].reference").value(LEGACY))
            .andExpect(jsonPath("$[0].company").value("Old Co"))
            .andExpect(jsonPath("$[0].status").value("NEW"))
            .andExpect(jsonPath("$[0].owner").doesNotExist())
            .andExpect(jsonPath("$[0].serviceInterest").doesNotExist())
            .andExpect(jsonPath("$[0].emailDelivery").value("SENT"));
        mvc.perform(get("/api/v1/admin/inquiries/" + LEGACY).with(staff))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.message").value("Submitted before the staff inbox existed."))
            .andExpect(jsonPath("$.activity.length()").value(0));
        // Upgraded past V1 (to the latest migration).
        assertThat(sql.queryForObject("SELECT version FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1", String.class))
            .isNotEqualTo("1");
    }
}
