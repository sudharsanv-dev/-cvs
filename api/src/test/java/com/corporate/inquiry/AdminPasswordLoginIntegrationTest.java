package com.corporate.inquiry;

import com.corporate.inquiry.admin.AdminAccounts;
import com.corporate.inquiry.admin.AdminAuditLog;
import com.corporate.inquiry.admin.AdminBootstrap;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Email + password admin sign-in (POST /api/v1/auth/password-login) against the isolated test
 * database: CSRF, sessions, roles, lockout, rate limit, deactivation and the env bootstrap.
 * Company SSO is NOT configured here, as in a fresh local setup.
 */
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
class AdminPasswordLoginIntegrationTest {
    static final String PASSWORD = "Correct-Horse-42";

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired AdminAccounts accounts;
    @Autowired AdminPasswords passwords;
    @Autowired AdminAuditLog audit;
    @Autowired PasswordLogin login;

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM admin_audit_log");
        sql.update("DELETE FROM admin_user");
        sql.update("DELETE FROM staff_member WHERE subject LIKE 'local:%' AND subject NOT IN (SELECT owner_subject FROM inquiry WHERE owner_subject IS NOT NULL)");
        login.clearThrottles();
    }

    /**
     * Real double-submit CSRF: the XSRF-TOKEN cookie from GET /api/v1/auth/options echoed in the header.
     * (Spring Security test's csrf() would swap in a session-based token store for the whole context.)
     */
    org.springframework.test.web.servlet.request.RequestPostProcessor xsrf() throws Exception {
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
        var result = signIn(email, PASSWORD).andExpect(status().isOk()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void optionsReportSetupAndIssueTheCsrfCookie() throws Exception {
        mvc.perform(get("/api/v1/auth/options"))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            // Header parity with the public chain (audit SEC-F04).
            .andExpect(r -> assertThat(r.getResponse().getHeader("Strict-Transport-Security")).contains("max-age=31536000").contains("includeSubDomains"))
            .andExpect(header().string("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
            // SPA CSRF cookie flags (audit SEC-F03); Secure is covered in staff.StaffCsrfCookieTest.
            .andExpect(r -> assertThat(r.getResponse().getCookie("XSRF-TOKEN").getAttribute("SameSite")).isEqualTo("Lax"))
            .andExpect(jsonPath("$.password").value(true))
            .andExpect(jsonPath("$.sso").value(false))
            .andExpect(jsonPath("$.setupRequired").value(true))
            .andExpect(r -> assertThat(r.getResponse().getCookie("XSRF-TOKEN")).isNotNull());
        account("admin@example.com", AdminRole.ADMIN);
        mvc.perform(get("/api/v1/auth/options")).andExpect(jsonPath("$.setupRequired").value(false));
    }

    @Test
    void signInNeedsTheDoubleSubmitCsrfToken() throws Exception {
        account("admin@example.com", AdminRole.ADMIN);
        String body = "{\"email\":\"admin@example.com\",\"password\":\"" + PASSWORD + "\"}";
        mvc.perform(post("/api/v1/auth/password-login").contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isForbidden());
        // Real double submit: the cookie from /auth/options echoed in the X-XSRF-TOKEN header.
        Cookie xsrf = mvc.perform(get("/api/v1/auth/options")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        mvc.perform(post("/api/v1/auth/password-login").cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.redirect").value("/admin"))
            // The CSRF token is rotated after sign-in.
            .andExpect(r -> assertThat(r.getResponse().getCookie("XSRF-TOKEN").getMaxAge()).isZero());
    }

    @Test
    void adminSeesInquiriesAndApplicationsStaffOnlyInquiries() throws Exception {
        account("Admin@Example.com", AdminRole.ADMIN);
        account("staff@example.com", AdminRole.STAFF);

        var admin = session("  ADMIN@example.com ");
        mvc.perform(get("/api/v1/admin/me").session(admin))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("admin@example.com"))
            .andExpect(jsonPath("$.role").value("ADMIN"))
            .andExpect(jsonPath("$.admin").value(true))
            .andExpect(jsonPath("$.manager").value(true))
            .andExpect(jsonPath("$.authSource").value("PASSWORD"));
        mvc.perform(get("/api/v1/admin/inquiries").session(admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/applications").session(admin)).andExpect(status().isOk());

        var staff = session("staff@example.com");
        mvc.perform(get("/api/v1/admin/inquiries").session(staff)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/admin/applications").session(staff)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/me").session(staff)).andExpect(jsonPath("$.admin").value(false));

        // Password users are in the staff directory (inquiry owners and audit entries reference them).
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM staff_member WHERE subject LIKE 'local:%'", Integer.class)).isEqualTo(2);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'LOGIN_SUCCEEDED'", Integer.class)).isEqualTo(2);
        assertThat(accounts.findPasswordAccount("admin@example.com").orElseThrow().lastLoginAt()).isNotNull();
    }

    @Test
    void wrongPasswordsLockTheAccountAndUnknownEmailsLookTheSame() throws Exception {
        account("admin@example.com", AdminRole.ADMIN);
        signIn("admin@example.com", "wrong-password-1").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("invalid"));
        signIn("admin@example.com", "wrong-password-2").andExpect(status().isUnauthorized());
        signIn("admin@example.com", "wrong-password-3").andExpect(status().is(423)).andExpect(jsonPath("$.code").value("locked"));
        // Locked: even the right password is refused until the lock expires.
        signIn("admin@example.com", PASSWORD).andExpect(status().is(423)).andExpect(header().exists("Retry-After"));

        signIn("nobody@example.com", "x").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("invalid"))
            .andExpect(jsonPath("$.detail").value("Email or password is incorrect."));
        signIn("nobody@example.com", "x").andExpect(status().isUnauthorized());
        signIn("nobody@example.com", "x").andExpect(status().is(423)).andExpect(jsonPath("$.code").value("locked"));

        // An administrator re-activating the account clears the lock.
        long id = accounts.findPasswordAccount("admin@example.com").orElseThrow().id();
        accounts.updateActive(id, true);
        signIn("admin@example.com", PASSWORD).andExpect(status().isOk());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'LOGIN_LOCKED'", Integer.class)).isEqualTo(1);
    }

    @Test
    void behindAnUnconfiguredProxyTheLockHoldsForEveryAddress() throws Exception {
        // hops=0 here: behind a load balancer every request would share its address, so a "known"
        // address proves nothing and the lock must not be bypassed (see ClientIpResolver.identifiesOneClient).
        account("admin@example.com", AdminRole.ADMIN);
        RequestPostProcessor balancer = request -> { request.setRemoteAddr("10.20.30.40"); return request; };
        signInFrom(balancer, "admin@example.com", PASSWORD).andExpect(status().isOk());
        for (int i = 1; i <= 3; i++) signInFrom(balancer, "admin@example.com", "wrong-" + i);
        signInFrom(balancer, "admin@example.com", PASSWORD).andExpect(status().is(423));
    }

    ResultActions signInFrom(RequestPostProcessor network, String email, String password) throws Exception {
        return mvc.perform(post("/api/v1/auth/password-login").with(xsrf()).with(network).contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    @Test
    void signInIsRateLimitedPerClientIp() throws Exception {
        for (int i = 0; i < 25; i++) signIn("probe" + i + "@example.com", "x").andExpect(status().isUnauthorized());
        signIn("probe-last@example.com", "x").andExpect(status().isTooManyRequests())
            .andExpect(jsonPath("$.code").value("rate_limited")).andExpect(header().exists("Retry-After"));
    }

    @Test
    void deactivatedAccountsCannotSignInAndOpenSessionsEnd() throws Exception {
        var account = account("staff@example.com", AdminRole.STAFF);
        var session = session("staff@example.com");
        accounts.updateRole(account.id(), AdminRole.MANAGER);
        // Role changes apply to the open session at once.
        mvc.perform(get("/api/v1/admin/applications").session(session)).andExpect(status().isOk());

        accounts.updateActive(account.id(), false);
        mvc.perform(get("/api/v1/admin/me").session(session))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("signed_out"));
        signIn("staff@example.com", PASSWORD).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("invalid"));
    }

    @Test
    void signOutEndsTheSession() throws Exception {
        account("admin@example.com", AdminRole.ADMIN);
        var session = session("admin@example.com");
        mvc.perform(post("/api/v1/auth/logout").session(session).with(xsrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/me").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void bootstrapCreatesTheFirstAdministratorOnlyOnce() {
        var weak = new AdminBootstrap(accounts, passwords, audit, "owner@example.com", "short", "Owner", true, "");
        assertThat(weak.bootstrap()).isFalse();
        var bootstrap = new AdminBootstrap(accounts, passwords, audit, "Owner@Example.com", PASSWORD, "Owner", true, "");
        assertThat(bootstrap.bootstrap()).isTrue();
        var owner = accounts.findPasswordAccount("owner@example.com").orElseThrow();
        assertThat(owner.role()).isEqualTo(AdminRole.ADMIN);
        assertThat(owner.mustChangePassword()).isTrue();
        assertThat(owner.passwordHash()).startsWith("$2").doesNotContain(PASSWORD);
        // An administrator exists now: a second run (or another API instance) changes nothing.
        assertThat(new AdminBootstrap(accounts, passwords, audit, "second@example.com", PASSWORD, "Second", true, "").bootstrap()).isFalse();
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_user", Integer.class)).isEqualTo(1);
    }
}
