package com.corporate.inquiry;

import com.corporate.inquiry.admin.AdminRole;
import com.corporate.inquiry.admin.PasswordPolicy;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffInboxController;
import com.corporate.inquiry.staff.StaffInboxService;
import com.corporate.inquiry.staff.StaffSso;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Password rules, role hierarchy and the friendly company sign-in errors (no database). */
class AdminAuthUnitTest {
    @Test
    void passwordPolicy() {
        assertThat(PasswordPolicy.problem("Correct-Horse-42", "owner@example.com")).isNull();
        assertThat(PasswordPolicy.problem("Short-1a", null)).contains("12");
        assertThat(PasswordPolicy.problem("alllowercaseletters", null)).contains("three");
        assertThat(PasswordPolicy.problem("Password1234", null)).contains("common");
        assertThat(PasswordPolicy.problem("Owner-Secret-99", "owner@example.com")).contains("email");
        assertThat(PasswordPolicy.problem("Aa1!" + "x".repeat(70), null)).contains("72");
        assertThat(PasswordPolicy.problem(" Leading-Space-1", null)).contains("spaces");
    }

    @Test
    void rolesIncludeTheOnesBelow() {
        assertThat(AdminRole.STAFF.authorities()).extracting(Object::toString).containsExactly("ROLE_STAFF");
        assertThat(AdminRole.MANAGER.authorities()).extracting(Object::toString).containsExactly("ROLE_STAFF", "ROLE_MANAGER");
        assertThat(AdminRole.ADMIN.authorities()).extracting(Object::toString).containsExactly("ROLE_STAFF", "ROLE_MANAGER", "ROLE_ADMIN");
        assertThat(AdminRole.ADMIN.atLeast(AdminRole.MANAGER)).isTrue();
        assertThat(AdminRole.STAFF.atLeast(AdminRole.MANAGER)).isFalse();
    }

    @Test
    void companySignInProblemsLandOnTheLoginPage() throws Exception {
        var sso = mock(StaffSso.class);
        var controller = new StaffInboxController(mock(StaffInboxService.class), mock(StaffDirectory.class), sso);

        var notConfigured = new MockHttpServletResponse();
        controller.login(notConfigured);
        assertThat(notConfigured.getRedirectedUrl()).isEqualTo("/admin/login?error=setup");

        when(sso.configured()).thenReturn(true);
        var idpDown = new MockHttpServletResponse();
        controller.login(idpDown);
        assertThat(idpDown.getRedirectedUrl()).isEqualTo("/admin/login?error=unavailable");

        when(sso.available()).thenReturn(true);
        var ok = new MockHttpServletResponse();
        controller.login(ok);
        assertThat(ok.getRedirectedUrl()).isEqualTo("/api/v1/auth/oauth2/authorization/staff");
        assertThat(ok.getHeader("Cache-Control")).isEqualTo("no-store");
    }

    @Test
    void unreachableIdentityProviderIsReportedUnavailable() {
        var sso = new StaffSso("http://127.0.0.1:9/unreachable", "client", "secret", "http://localhost/cb", "openid",
            "groups", "cvs-staff", "cvs-managers", "", "");
        assertThat(sso.configured()).isTrue();
        assertThat(sso.available()).isFalse();
    }
}
