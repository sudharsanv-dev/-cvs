package com.corporate.inquiry;

import com.corporate.inquiry.admin.AdminAccounts;
import com.corporate.inquiry.admin.AdminPasswords;
import com.corporate.inquiry.admin.AdminRole;
import com.corporate.inquiry.admin.PasswordLogin;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Admin profile (/api/v1/admin/profile) and user management (/api/v1/admin/users). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "admin.password.bcrypt-strength=4",
    "admin.login.max-failures=3",
    "admin.login.rate-per-minute=25",
    "staff.oidc.issuer-uri=",
    "staff.oidc.client-id="
})
@AutoConfigureMockMvc
class AdminProfileAndUsersIntegrationTest {
    static final String PASSWORD = "Correct-Horse-42";
    static final String NEW_PASSWORD = "Better-Battery-77";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired AdminAccounts accounts;
    @Autowired AdminPasswords passwords;
    @Autowired PasswordLogin login;

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM admin_audit_log");
        sql.update("DELETE FROM admin_user");
        sql.update("DELETE FROM staff_member WHERE (subject LIKE 'local:%' OR subject = 'sso-sam') AND subject NOT IN (SELECT owner_subject FROM inquiry WHERE owner_subject IS NOT NULL)");
        login.clearThrottles();
    }

    /** Real double-submit CSRF token (cookie from /auth/options echoed in the header). */
    RequestPostProcessor xsrf() throws Exception {
        Cookie cookie = mvc.perform(get("/api/v1/auth/options")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        return request -> {
            request.setCookies(cookie);
            request.addHeader("X-XSRF-TOKEN", cookie.getValue());
            return request;
        };
    }

    AdminAccounts.Account account(String email, AdminRole role) {
        return accounts.createPassword(email, "Test " + role, role, passwords.hash(PASSWORD), false);
    }

    ResultActions signIn(String email, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/password-login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    MockHttpSession session(String email) throws Exception {
        return (MockHttpSession) signIn(email, PASSWORD).andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    ResultActions putJson(String path, MockHttpSession session, String json) throws Exception {
        return mvc.perform(put(path).session(session).with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    ResultActions postJson(String path, MockHttpSession session, String json) throws Exception {
        var request = post(path).session(session).with(xsrf());
        return mvc.perform(json == null ? request : request.contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void profileNameEmailAndPassword() throws Exception {
        account("manager@example.com", AdminRole.MANAGER);
        var session = session("manager@example.com");
        mvc.perform(get("/api/v1/admin/profile").session(session))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("manager@example.com"))
            .andExpect(jsonPath("$.authSource").value("PASSWORD"))
            .andExpect(jsonPath("$.nameEditable").value(true))
            .andExpect(jsonPath("$.canNotifyApplications").value(true));

        putJson("/api/v1/admin/profile", session, "{\"displayName\":\"Maya M.\",\"email\":\"manager@example.com\"}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.displayName").value("Maya M."));
        mvc.perform(get("/api/v1/admin/me").session(session)).andExpect(jsonPath("$.name").value("Maya M."));
        assertThat(sql.queryForObject("SELECT display_name FROM staff_member WHERE subject LIKE 'local:%'", String.class)).isEqualTo("Maya M.");

        // A new email needs the current password.
        putJson("/api/v1/admin/profile", session, "{\"displayName\":\"Maya M.\",\"email\":\"maya@example.com\"}").andExpect(status().is(422));
        putJson("/api/v1/admin/profile", session, "{\"displayName\":\"Maya M.\",\"email\":\"maya@example.com\",\"currentPassword\":\"" + PASSWORD + "\"}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("maya@example.com"));

        String change = "{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}";
        postJson("/api/v1/admin/profile/password", session, change.formatted("wrong-current", NEW_PASSWORD)).andExpect(status().is(422));
        postJson("/api/v1/admin/profile/password", session, change.formatted(PASSWORD, "weak")).andExpect(status().is(422))
            .andExpect(jsonPath("$.detail").value("Use at least 12 characters."));
        postJson("/api/v1/admin/profile/password", session, change.formatted(PASSWORD, NEW_PASSWORD))
            .andExpect(status().isOk()).andExpect(jsonPath("$.mustChangePassword").value(false));
        signIn("maya@example.com", PASSWORD).andExpect(status().isUnauthorized());
        signIn("maya@example.com", NEW_PASSWORD).andExpect(status().isOk());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'PASSWORD_CHANGED'", Integer.class)).isEqualTo(1);
    }

    @Test
    void aTemporaryPasswordOnlyAllowsTheProfileUntilItIsChanged() throws Exception {
        accounts.createPassword("temp@example.com", "Temp Admin", AdminRole.ADMIN, passwords.hash(PASSWORD), true);
        var session = session("temp@example.com");

        mvc.perform(get("/api/v1/admin/inquiries").param("view", "unassigned").session(session))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("password_change_required"));
        mvc.perform(get("/api/v1/admin/users").session(session)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/me").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/profile").session(session))
            .andExpect(status().isOk()).andExpect(jsonPath("$.mustChangePassword").value(true));

        postJson("/api/v1/admin/profile/password", session, "{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(PASSWORD, NEW_PASSWORD))
            .andExpect(status().isOk()).andExpect(jsonPath("$.mustChangePassword").value(false));
        mvc.perform(get("/api/v1/admin/inquiries").param("view", "unassigned").session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/users").session(session)).andExpect(status().isOk());
    }

    @Test
    void changingThePasswordEndsTheAccountsOtherSessions() throws Exception {
        account("two@example.com", AdminRole.STAFF);
        var laptop = session("two@example.com");
        var stolen = session("two@example.com");

        postJson("/api/v1/admin/profile/password", laptop, "{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(PASSWORD, NEW_PASSWORD))
            .andExpect(status().isOk());

        // The session that changed the password stays signed in; the other one is ended.
        mvc.perform(get("/api/v1/admin/me").session(laptop)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/me").session(stolen))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("signed_out"));
    }

    @Test
    void notificationPreferencesFollowTheRole() throws Exception {
        account("staff@example.com", AdminRole.STAFF);
        account("manager@example.com", AdminRole.MANAGER);
        var staff = session("staff@example.com");
        putJson("/api/v1/admin/profile/notifications", staff, "{\"notifyInquiries\":true,\"notifyApplications\":true}").andExpect(status().is(422));
        putJson("/api/v1/admin/profile/notifications", staff, "{\"notifyInquiries\":true,\"notifyApplications\":false}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.notifyInquiries").value(true));
        var manager = session("manager@example.com");
        putJson("/api/v1/admin/profile/notifications", manager, "{\"notifyInquiries\":false,\"notifyApplications\":true}").andExpect(status().isOk());

        assertThat(accounts.notificationEmails(false)).containsExactly("staff@example.com");
        assertThat(accounts.notificationEmails(true)).containsExactly("manager@example.com");
        // A deactivated person stops receiving notifications.
        accounts.updateActive(accounts.findPasswordAccount("staff@example.com").orElseThrow().id(), false);
        assertThat(accounts.notificationEmails(false)).isEmpty();
    }

    @Test
    void ssoUsersHaveIdpManagedNameAndEmail() throws Exception {
        var sam = oidcLogin().idToken(t -> t.subject("sso-sam").claim("name", "Sam SSO").claim("email", "Sam@Example.com"))
            .authorities(new SimpleGrantedAuthority("ROLE_STAFF"), new SimpleGrantedAuthority("ROLE_MANAGER"));
        mvc.perform(get("/api/v1/admin/profile").with(sam))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.authSource").value("SSO"))
            .andExpect(jsonPath("$.role").value("MANAGER"))
            .andExpect(jsonPath("$.email").value("sam@example.com"))
            .andExpect(jsonPath("$.emailEditable").value(false))
            .andExpect(jsonPath("$.passwordChangeable").value(false));
        mvc.perform(put("/api/v1/admin/profile").with(sam).with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"Other\",\"email\":\"other@example.com\"}"))
            .andExpect(status().is(422));
        mvc.perform(put("/api/v1/admin/profile/notifications").with(sam).with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"notifyInquiries\":true,\"notifyApplications\":true}"))
            .andExpect(status().isOk());
        assertThat(accounts.notificationEmails(true)).containsExactly("sam@example.com");
        // Deactivating an SSO account ends its session on the next request.
        accounts.updateActive(accounts.findBySubject("sso-sam").orElseThrow().id(), false);
        mvc.perform(get("/api/v1/admin/me").with(sam)).andExpect(status().isUnauthorized());
    }

    @Test
    void onlyAdministratorsManageUsers() throws Exception {
        account("manager@example.com", AdminRole.MANAGER);
        var manager = session("manager@example.com");
        mvc.perform(get("/api/v1/admin/users").session(manager)).andExpect(status().isForbidden());
        postJson("/api/v1/admin/users", manager,
            "{\"email\":\"x@example.com\",\"displayName\":\"X\",\"role\":\"ADMIN\",\"temporaryPassword\":\"" + PASSWORD + "\"}")
            .andExpect(status().isForbidden());
    }

    @Test
    void administratorsAddChangeAndDeactivateUsers() throws Exception {
        var self = account("admin@example.com", AdminRole.ADMIN);
        var admin = session("admin@example.com");
        String newUser = "{\"email\":\"%s\",\"displayName\":\"New Person\",\"role\":\"%s\",\"temporaryPassword\":\"%s\"}";

        postJson("/api/v1/admin/users", admin, newUser.formatted("new@example.com", "STAFF", "short")).andExpect(status().is(422));
        var created = postJson("/api/v1/admin/users", admin, newUser.formatted("New@Example.com", "STAFF", PASSWORD))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.email").value("new@example.com"))
            .andExpect(jsonPath("$.mustChangePassword").value(true))
            .andReturn();
        long id = Long.parseLong(created.getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1"));
        postJson("/api/v1/admin/users", admin, newUser.formatted("new@example.com", "STAFF", PASSWORD)).andExpect(status().isConflict());

        // The new person signs in with the temporary password and is asked to change it.
        signIn("new@example.com", PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.mustChangePassword").value(true));

        putJson("/api/v1/admin/users/" + id + "/role", admin, "{\"role\":\"MANAGER\"}").andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("MANAGER"));
        // Safety rules: not yourself, and never the last active administrator.
        putJson("/api/v1/admin/users/" + self.id() + "/role", admin, "{\"role\":\"STAFF\"}").andExpect(status().is(422));
        postJson("/api/v1/admin/users/" + self.id() + "/deactivate", admin, null).andExpect(status().is(422));
        var second = account("second@example.com", AdminRole.ADMIN);
        accounts.updateActive(self.id(), false);
        var secondSession = session("second@example.com");
        putJson("/api/v1/admin/users/" + self.id() + "/role", secondSession, "{\"role\":\"STAFF\"}").andExpect(status().isOk());
        accounts.updateActive(self.id(), true);

        postJson("/api/v1/admin/users/" + id + "/deactivate", secondSession, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(false));
        signIn("new@example.com", PASSWORD).andExpect(status().isUnauthorized());
        postJson("/api/v1/admin/users/" + id + "/activate", secondSession, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(true));
        postJson("/api/v1/admin/users/999999/activate", secondSession, null).andExpect(status().isNotFound());

        mvc.perform(get("/api/v1/admin/users").session(secondSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(3))
            .andExpect(jsonPath("$[?(@.email == 'second@example.com')].self").value(true));
        assertThat(sql.queryForList("SELECT DISTINCT action FROM admin_audit_log", String.class))
            .contains("USER_CREATED", "USER_ROLE_CHANGED", "USER_DEACTIVATED", "USER_ACTIVATED");
        assertThat(second.role()).isEqualTo(AdminRole.ADMIN);
    }
}
