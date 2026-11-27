package com.corporate.inquiry.staff;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.ClientRegistrations;
import org.springframework.stereotype.Component;

/**
 * Company SSO settings for the private staff inbox (OpenID Connect). Everything comes from
 * environment variables (see DEPLOYMENT.md, "Staff inbox SSO"), so any OIDC provider works:
 * Microsoft Entra ID, Okta, Google Workspace, Keycloak, or the local test provider in tools/test-idp.
 *
 * When STAFF_OIDC_ISSUER_URI / CLIENT_ID are not set, staff sign-in is simply unavailable and
 * every admin request is denied; the public inquiry API is unaffected.
 */
@Component
public class StaffSso {
    public static final String REGISTRATION_ID = "staff";

    private final String issuerUri;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final Set<String> scopes;
    final String rolesClaim;
    final Set<String> staffValues;
    final Set<String> managerValues;
    final Set<String> allowedEmailDomains;
    private volatile ClientRegistration registration;

    public StaffSso(
        @Value("${staff.oidc.issuer-uri:}") String issuerUri,
        @Value("${staff.oidc.client-id:}") String clientId,
        @Value("${staff.oidc.client-secret:}") String clientSecret,
        @Value("${staff.oidc.redirect-uri:{baseUrl}/api/v1/auth/login/oauth2/code/{registrationId}}") String redirectUri,
        @Value("${staff.oidc.scopes:openid,profile,email}") String scopes,
        @Value("${staff.oidc.roles-claim:groups}") String rolesClaim,
        @Value("${staff.oidc.staff-values:cvs-staff}") String staffValues,
        @Value("${staff.oidc.manager-values:cvs-managers}") String managerValues,
        @Value("${staff.oidc.allowed-email-domains:}") String allowedEmailDomains
    ) {
        this.issuerUri = issuerUri.trim();
        this.clientId = clientId.trim();
        this.clientSecret = clientSecret.trim();
        this.redirectUri = redirectUri.trim();
        this.scopes = split(scopes);
        this.rolesClaim = rolesClaim.trim();
        this.staffValues = split(staffValues);
        this.managerValues = split(managerValues);
        this.allowedEmailDomains = split(allowedEmailDomains.toLowerCase(Locale.ROOT));
    }

    public boolean configured() {
        return !issuerUri.isEmpty() && !clientId.isEmpty();
    }

    /**
     * Discovery runs on first use (the first sign-in), not at startup, so the API still boots
     * while the identity provider is unreachable. A failed discovery is retried next time.
     */
    public ClientRegistrationRepository repository() {
        return id -> REGISTRATION_ID.equals(id) ? registration() : null;
    }

    private ClientRegistration registration() {
        var current = registration;
        if (current != null) return current;
        synchronized (this) {
            if (registration == null) {
                registration = ClientRegistrations.fromIssuerLocation(issuerUri)
                    .registrationId(REGISTRATION_ID)
                    .clientId(clientId)
                    .clientSecret(clientSecret)
                    .redirectUri(redirectUri)
                    .scope(scopes)
                    .clientName("Company SSO")
                    .build();
            }
            return registration;
        }
    }

    /** Staff role from the configured claim: a string or a list of strings. */
    Role roleFor(Object claim, String email) {
        Collection<?> values = claim instanceof Collection<?> c ? c : claim == null ? List.of() : List.of(claim);
        Set<String> have = values.stream().map(String::valueOf).collect(Collectors.toSet());
        if (!allowedEmailDomains.isEmpty()) {
            String domain = email == null ? "" : email.substring(email.lastIndexOf('@') + 1).toLowerCase(Locale.ROOT);
            if (!allowedEmailDomains.contains(domain)) return Role.NONE;
        }
        if (have.stream().anyMatch(managerValues::contains)) return Role.MANAGER;
        if (have.stream().anyMatch(staffValues::contains)) return Role.STAFF;
        return Role.NONE;
    }

    enum Role { NONE, STAFF, MANAGER }

    private static Set<String> split(String csv) {
        return Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }
}
