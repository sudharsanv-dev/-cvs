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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Lockout with a configured proxy hop count, where the resolved address identifies one client:
 * a lock cannot keep the real user out of their usual network, while wrong passwords stay refused.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "admin.password.bcrypt-strength=4",
    "admin.login.max-failures=3",
    "admin.login.rate-per-minute=25",
    "inquiry.trusted-proxies.hops=1",
    "staff.oidc.issuer-uri=",
    "staff.oidc.client-id="
})
@AutoConfigureMockMvc
class AdminLockoutKnownNetworkIntegrationTest {
    static final String PASSWORD = "Correct-Horse-42";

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
        sql.update("DELETE FROM staff_member WHERE subject LIKE 'local:%' AND subject NOT IN (SELECT owner_subject FROM inquiry WHERE owner_subject IS NOT NULL)");
        login.clearThrottles();
    }

    @Test
    void aLockCannotKeepTheRealUserOutFromTheirUsualNetwork() throws Exception {
        accounts.createPassword("admin@example.com", "Test ADMIN", AdminRole.ADMIN, passwords.hash(PASSWORD), false);
        RequestPostProcessor office = from("10.20.30.40");
        RequestPostProcessor attacker = from("10.99.99.99");
        signInFrom(office, "admin@example.com", PASSWORD).andExpect(status().isOk());

        // Someone else locks the account with wrong passwords.
        for (int i = 1; i <= 3; i++) signInFrom(attacker, "admin@example.com", "wrong-" + i);
        signInFrom(attacker, "admin@example.com", PASSWORD).andExpect(status().is(423));
        // Wrong passwords from the usual network are still refused while locked...
        signInFrom(office, "admin@example.com", "wrong-again").andExpect(status().is(423));
        // ...a loopback/proxy address never counts as a known network...
        signInFrom(from("127.0.0.1"), "admin@example.com", PASSWORD).andExpect(status().is(423));
        // ...but the real user, with the right password from where they signed in before, gets in.
        signInFrom(office, "admin@example.com", PASSWORD).andExpect(status().isOk());
    }

    static RequestPostProcessor from(String ip) {
        return request -> { request.setRemoteAddr(ip); return request; };
    }

    ResultActions signInFrom(RequestPostProcessor network, String email, String password) throws Exception {
        Cookie cookie = mvc.perform(get("/api/v1/auth/options")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        return mvc.perform(post("/api/v1/auth/password-login")
            .with(request -> { request.setCookies(cookie); request.addHeader("X-XSRF-TOKEN", cookie.getValue()); return request; })
            .with(network).contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }
}
