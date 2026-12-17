package com.corporate.inquiry.admin;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

import static org.assertj.core.api.Assertions.assertThat;

class AdminSessionGuardTest {
    static final Instant NOW = Instant.parse("2026-12-17T10:00:00Z");

    static OidcUser signedInAt(Instant issuedAt) {
        var token = OidcIdToken.withTokenValue("id-token").subject("alice").issuedAt(issuedAt)
            .expiresAt(issuedAt.plusSeconds(3600)).build();
        return new DefaultOidcUser(AdminRole.STAFF.authorities(), token, "sub");
    }

    @Test
    void ssoSessionsEndAfterTheConfiguredAge() {
        var guard = new AdminSessionGuard(null, null, null, Duration.ofMinutes(120));
        assertThat(guard.ssoSessionExpired(signedInAt(NOW.minus(Duration.ofMinutes(119))), NOW)).isFalse();
        assertThat(guard.ssoSessionExpired(signedInAt(NOW.minus(Duration.ofMinutes(121))), NOW)).isTrue();
    }

    @Test
    void zeroMeansNoLimit() {
        var guard = new AdminSessionGuard(null, null, null, Duration.ZERO);
        assertThat(guard.ssoSessionExpired(signedInAt(NOW.minus(Duration.ofDays(2))), NOW)).isFalse();
    }
}
