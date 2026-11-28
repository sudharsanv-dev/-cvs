package com.corporate.inquiry;

import com.corporate.inquiry.admin.AdminAuditLog;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.content.ContentAdminController;
import com.corporate.inquiry.content.ContentRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Phase 2 content API: ADMIN only, optimistic draft saves with revisions, media and audit reads. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "content.editing.enabled=true"
})
@AutoConfigureMockMvc
class ContentAdminIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired ObjectMapper json;

    static RequestPostProcessor as(String... roles) {
        var authorities = new SimpleGrantedAuthority[roles.length];
        for (int i = 0; i < roles.length; i++) authorities[i] = new SimpleGrantedAuthority("ROLE_" + roles[i]);
        return oidcLogin().idToken(t -> t.subject("content-admin").claim("name", "Content Admin")).authorities(authorities);
    }

    static final RequestPostProcessor ADMIN = as("STAFF", "MANAGER", "ADMIN");

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM site_content");
        sql.update("DELETE FROM site_content_revision");
        sql.update("DELETE FROM media_asset");
        sql.update("DELETE FROM admin_audit_log");
    }

    @Test
    void onlyAdministratorsReachTheContentApi() throws Exception {
        var manager = as("STAFF", "MANAGER");
        for (String path : new String[] {"/api/v1/admin/content", "/api/v1/admin/content/settings", "/api/v1/admin/content/home.hero",
                "/api/v1/admin/media", "/api/v1/admin/audit"}) {
            mvc.perform(get(path).with(manager)).andExpect(status().isForbidden());
        }
        mvc.perform(put("/api/v1/admin/content/home.hero/draft").with(manager).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":{}}"))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/content")).andExpect(status().isUnauthorized());
    }

    @Test
    void draftsAreVersionedWithRevisionsAndAudited() throws Exception {
        mvc.perform(get("/api/v1/admin/content/settings").with(ADMIN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.editingEnabled").value(true))
            .andExpect(jsonPath("$.sections[0]").value("brand"));

        String path = "/api/v1/admin/content/home.hero/draft";
        mvc.perform(put(path).with(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"value\":{\"title\":\"Draft title\"}}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.version").value(1))
            .andExpect(jsonPath("$.section").value("home"))
            .andExpect(jsonPath("$.status").value("DRAFT"));
        mvc.perform(put(path).with(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"value\":{\"title\":\"Second\"},\"expectedVersion\":1}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.version").value(2));
        // Someone saved in between: stale version → 409, nothing written.
        mvc.perform(put(path).with(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"value\":{\"title\":\"Stale\"},\"expectedVersion\":1}"))
            .andExpect(status().isConflict());
        // Arabic is a separate block (a partial overlay, like site.ar.ts).
        mvc.perform(put(path).param("locale", "ar").with(ADMIN).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"value\":{\"title\":\"عنوان\"}}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.locale").value("ar"));

        mvc.perform(get("/api/v1/admin/content/home.hero").with(ADMIN))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(r -> assertThat(json.readTree(json.readTree(r.getResponse().getContentAsString()).get(0).get("value").asString())
                .get("title").asString()).isEqualTo("Second"));
        mvc.perform(get("/api/v1/admin/content/home.hero/history").with(ADMIN))
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].version").value(2))
            .andExpect(jsonPath("$[0].action").value("DRAFT_SAVED"));
        mvc.perform(get("/api/v1/admin/content").param("section", "home").param("locale", "en").with(ADMIN))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].key").value("home.hero"))
            .andExpect(jsonPath("$[0].updatedBy").value("content-admin"));
        mvc.perform(get("/api/v1/admin/audit").with(ADMIN))
            .andExpect(jsonPath("$[0].action").value("CONTENT_DRAFT_SAVED"));
    }

    @Test
    void unknownKeysLocalesAndEmptyValuesAreRejected() throws Exception {
        mvc.perform(get("/api/v1/admin/content/secrets.table").with(ADMIN)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/admin/content/home.hero").param("locale", "fr").with(ADMIN)).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/admin/content").param("section", "nope").with(ADMIN)).andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/admin/content/home.hero/draft").with(ADMIN).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":null}"))
            .andExpect(status().is4xxClientError());
        mvc.perform(put("/api/v1/admin/content/home.hero/draft").with(ADMIN)
                .contentType(MediaType.APPLICATION_JSON).content("{\"value\":{}}"))
            .andExpect(status().isForbidden()); // no CSRF token
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM site_content", Integer.class)).isZero();
    }

    @Test
    void mediaMetadataIsListed() throws Exception {
        sql.update("""
            INSERT INTO media_asset (public_id, storage_key, filename, content_type, byte_size, width, height, alt_en, sha256, uploaded_by)
            VALUES (UUID_TO_BIN(UUID()), 'media/2026/hero.webp', 'hero.webp', 'image/webp', 1234, 1600, 900, 'Hero', UNHEX(SHA2('x', 256)), 'content-admin')
            """);
        mvc.perform(get("/api/v1/admin/media").with(ADMIN))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].storageKey").value("media/2026/hero.webp"))
            .andExpect(jsonPath("$[0].width").value(1600));
    }

    @Test
    void draftSavesAreRefusedWhileTheFeatureFlagIsOff() {
        var controller = new ContentAdminController(mock(ContentRepository.class), mock(AdminAuditLog.class), json, false, "home");
        assertThatThrownBy(() -> controller.saveDraft(null, "home.hero", "en", new ContentAdminController.DraftBody(json.createObjectNode(), null)))
            .isInstanceOfSatisfying(ApiFailure.class, f -> assertThat(f.status).isEqualTo(HttpStatus.FORBIDDEN));
    }
}
