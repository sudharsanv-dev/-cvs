package com.corporate.inquiry;

import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Career applications in the panel: who sees them, and the status audit trail (application_activity). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0"
})
@AutoConfigureMockMvc
class ApplicationActivityIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    String reference;

    static RequestPostProcessor as(String subject, String name, String... roles) {
        var authorities = new SimpleGrantedAuthority[roles.length];
        for (int i = 0; i < roles.length; i++) authorities[i] = new SimpleGrantedAuthority("ROLE_" + roles[i]);
        return oidcLogin().idToken(t -> t.subject(subject).claim("name", name)).authorities(authorities);
    }

    @BeforeEach
    void application() {
        clean();
        reference = UUID.randomUUID().toString();
        sql.update("""
            INSERT INTO job_application (public_id, idempotency_key, request_hash, job_slug, job_title, candidate_name, email,
              privacy_notice_version, resume_filename, resume_content_type, resume_size, resume_data)
            VALUES (UUID_TO_BIN(?), ?, UNHEX(SHA2(?, 256)), 'senior-hcm-functional-consultant', 'Senior Consultant', 'Activity Candidate',
              'candidate@example.com', '2026-11', 'cv.pdf', 'application/pdf', 4, 'cv!!')
            """, reference, UUID.randomUUID().toString(), reference);
    }

    @AfterEach
    void clean() {
        sql.update("DELETE FROM application_activity");
        sql.update("DELETE FROM job_application WHERE candidate_name = 'Activity Candidate'");
        sql.update("DELETE FROM staff_member WHERE subject IN ('ada-admin', 'maya-manager')");
    }

    @Test
    void statusChangesAreRecordedWithActorAndTime() throws Exception {
        var admin = as("ada-admin", "Ada Admin", "STAFF", "MANAGER", "ADMIN");
        mvc.perform(get("/api/v1/admin/applications").with(admin))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].reference").value(reference))
            .andExpect(jsonPath("$[0].emailDelivery").value("NONE"));
        mvc.perform(post("/api/v1/admin/applications/" + reference + "/status").with(admin).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"expected\":\"NEW\",\"status\":\"REVIEWING\"}"))
            .andExpect(status().isNoContent());
        var manager = as("maya-manager", "Maya Manager", "STAFF", "MANAGER");
        mvc.perform(post("/api/v1/admin/applications/" + reference + "/status").with(manager).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"expected\":\"REVIEWING\",\"status\":\"INTERVIEW\"}"))
            .andExpect(status().isNoContent());
        // A stale expectation is a conflict and records nothing.
        mvc.perform(post("/api/v1/admin/applications/" + reference + "/status").with(manager).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"expected\":\"NEW\",\"status\":\"OFFER\"}"))
            .andExpect(status().isConflict());

        mvc.perform(get("/api/v1/admin/applications/" + reference + "/activity").with(manager))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].actor").value("Ada Admin"))
            .andExpect(jsonPath("$[0].action").value("STATUS_CHANGED"))
            .andExpect(jsonPath("$[0].from").value("NEW"))
            .andExpect(jsonPath("$[0].to").value("REVIEWING"))
            .andExpect(jsonPath("$[0].at").exists())
            .andExpect(jsonPath("$[1].actor").value("Maya Manager"))
            .andExpect(jsonPath("$[1].to").value("INTERVIEW"));
        mvc.perform(get("/api/v1/admin/applications/" + UUID.randomUUID() + "/activity").with(manager)).andExpect(status().isNotFound());
    }

    @Test
    void ordinaryStaffNeverSeeApplications() throws Exception {
        var staff = as("alice-staff", "Alice Staff", "STAFF");
        mvc.perform(get("/api/v1/admin/applications").with(staff)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/applications/" + reference + "/activity").with(staff)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/applications/" + reference + "/resume").with(staff)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/applications/" + reference + "/status").with(staff).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"expected\":\"NEW\",\"status\":\"REVIEWING\"}"))
            .andExpect(status().isForbidden());
        assertThat(sql.queryForObject("SELECT status FROM job_application WHERE public_id = UUID_TO_BIN(?)", String.class, reference)).isEqualTo("NEW");
    }
}
