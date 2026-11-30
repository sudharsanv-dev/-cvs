package com.corporate.inquiry.staff;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The staff XSRF-TOKEN cookie: Secure follows STAFF_COOKIE_SECURE, always SameSite=Lax, readable by
 * the SPA (audit SEC-F03). SameSite is a servlet cookie attribute; Tomcat writes it into Set-Cookie.
 */
class StaffCsrfCookieTest {
    @Test
    void secureCookieWhenStaffCookiesAreSecure() {
        Cookie cookie = issue(true);
        assertThat(cookie.getSecure()).isTrue();
        assertThat(cookie.getAttribute("SameSite")).isEqualTo("Lax");
        assertThat(cookie.isHttpOnly()).isFalse();
        assertThat(cookie.getPath()).isEqualTo("/");
    }

    @Test
    void plainHttpHostsKeepSameSiteButDropSecure() {
        Cookie cookie = issue(false);
        assertThat(cookie.getSecure()).isFalse();
        assertThat(cookie.getAttribute("SameSite")).isEqualTo("Lax");
        assertThat(cookie.isHttpOnly()).isFalse();
    }

    private static Cookie issue(boolean secure) {
        var repository = StaffSecurityConfiguration.csrfCookies(secure);
        var request = new MockHttpServletRequest();
        var response = new MockHttpServletResponse();
        repository.saveToken(repository.generateToken(request), request, response);
        return response.getCookie("XSRF-TOKEN");
    }
}
