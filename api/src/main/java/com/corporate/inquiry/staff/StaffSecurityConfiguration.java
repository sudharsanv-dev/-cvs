package com.corporate.inquiry.staff;

import com.corporate.inquiry.admin.AdminAccounts;
import com.corporate.inquiry.admin.AdminRole;
import com.corporate.inquiry.admin.AdminSessionGuard;
import com.corporate.inquiry.admin.StaffSessions;
import com.corporate.inquiry.common.ProblemDetail;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import tools.jackson.databind.ObjectMapper;

/**
 * Private staff inbox security (checked first; the public, stateless chain in
 * common.SecurityConfiguration handles everything else, including POST /api/v1/inquiries).
 *
 * - Sign-in, two ways, both ending in the same CVS_STAFF_SESSION session:
 *   email + password (admin_user, POST /api/v1/auth/password-login) and, when configured,
 *   company SSO through OpenID Connect (StaffSso).
 * - Roles (admin.AdminRole): ROLE_STAFF for staff; + ROLE_MANAGER for managers; + ROLE_ADMIN for
 *   administrators. Password accounts take the role stored in admin_user; SSO accounts take it from
 *   an IdP claim and anyone without a staff value is refused at sign-in.
 * - Every admin read and write requires ROLE_STAFF; reassigning, the staff list and career
 *   applications need ROLE_MANAGER (so ADMIN sees them too; ordinary STAFF never see CVs).
 *   Ownership rules (claim, status) are enforced again in StaffInboxService.
 * - Sessions: HttpOnly, SameSite=Lax cookie (application.properties); AdminSessionGuard ends a
 *   session at once when its account is deactivated. CSRF: double-submit token (XSRF-TOKEN cookie
 *   echoed in the X-XSRF-TOKEN header) on every state-changing request, password sign-in included.
 * - Unauthenticated API calls get 401 JSON (never a login redirect); wrong role gets 403 JSON.
 */
@Configuration
public class StaffSecurityConfiguration {
    private static final Logger log = LoggerFactory.getLogger(StaffSecurityConfiguration.class);
    public static final String ADMIN = "/api/v1/admin";
    public static final String AUTH = "/api/v1/auth";

    @Bean
    @Order(1)
    public SecurityFilterChain staffInbox(HttpSecurity http, StaffSso sso, StaffDirectory directory, AdminAccounts accounts,
                                          StaffSessions sessions, ObjectMapper json,
                                          @Value("${server.servlet.session.cookie.secure:true}") boolean secureCookies,
                                          @Value("${staff.oidc.max-session-minutes:120}") long maxSsoSessionMinutes) throws Exception {
        http.securityMatcher(ADMIN + "/**", AUTH + "/**")
            .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfCookies(secureCookies)))
            .cors(cors -> cors.disable())
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable())
            .requestCache(cache -> cache.disable())
            .securityContext(context -> context.securityContextRepository(sessions.repository()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .authorizeHttpRequests(rules -> rules
                .requestMatchers(HttpMethod.GET, AUTH + "/login", AUTH + "/options").permitAll()
                .requestMatchers(HttpMethod.POST, AUTH + "/password-login").permitAll()
                .requestMatchers(AUTH + "/oauth2/**", AUTH + "/login/oauth2/**").permitAll()
                .requestMatchers(HttpMethod.POST, AUTH + "/logout").authenticated()
                .requestMatchers(HttpMethod.POST, ADMIN + "/inquiries/*/assign").hasRole("MANAGER")
                .requestMatchers(HttpMethod.GET, ADMIN + "/staff").hasRole("MANAGER")
                .requestMatchers(ADMIN + "/applications", ADMIN + "/applications/**").hasRole("MANAGER")
                .requestMatchers(ADMIN + "/users", ADMIN + "/users/**").hasRole("ADMIN")
                .requestMatchers(ADMIN + "/mail/**").hasRole("ADMIN")
                .requestMatchers(ADMIN + "/openings", ADMIN + "/openings/**").hasRole("ADMIN")
                .requestMatchers(ADMIN + "/content", ADMIN + "/content/**", ADMIN + "/media", ADMIN + "/media/**", ADMIN + "/audit").hasRole("ADMIN")
                .requestMatchers(ADMIN + "/**").hasRole("STAFF")
                .anyRequest().denyAll())
            .addFilterBefore(new AdminSessionGuard(accounts, sessions, json, java.time.Duration.ofMinutes(maxSsoSessionMinutes)), AuthorizationFilter.class)
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> problem(json, req, res, HttpStatus.UNAUTHORIZED, "Sign in to continue."))
                .accessDeniedHandler((req, res, ex) -> problem(json, req, res, HttpStatus.FORBIDDEN, "You do not have permission for this action.")))
            .logout(logout -> logout
                .logoutUrl(AUTH + "/logout")
                .deleteCookies("CVS_STAFF_SESSION")
                .logoutSuccessHandler((req, res, auth) -> res.setStatus(HttpServletResponse.SC_NO_CONTENT)))
            .headers(h -> h.referrerPolicy(p -> p.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                // Same as the public chain (audit SEC-F04): HSTS is forced because TLS terminates
                // in front of the app, so it sees plain HTTP.
                .httpStrictTransportSecurity(t -> t.includeSubDomains(true).maxAgeInSeconds(31536000)
                    .requestMatcher(AnyRequestMatcher.INSTANCE))
                .addHeaderWriter((req, res) -> res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
                .cacheControl(cache -> {}));

        if (sso.configured()) {
            http.oauth2Login(login -> login
                .clientRegistrationRepository(sso.repository())
                .authorizationEndpoint(a -> a.baseUri(AUTH + "/oauth2/authorization"))
                .redirectionEndpoint(r -> r.baseUri(AUTH + "/login/oauth2/code/*"))
                .userInfoEndpoint(u -> u.oidcUserService(staffUsers(sso, accounts)))
                .successHandler((req, res, auth) -> {
                    var user = (OidcUser) auth.getPrincipal();
                    directory.recordLogin(user);
                    try {
                        accounts.recordSsoLogin(user.getSubject(), user.getEmail(), StaffDirectory.displayName(user), AdminRole.of(auth));
                    } catch (RuntimeException failure) {
                        log.warn("ADMIN_SSO_RECORD_FAILED category={}", failure.getClass().getSimpleName());
                    }
                    res.sendRedirect("/admin");
                })
                // One sign-in page explains every failure (/admin/login?error=forbidden|signin).
                .failureHandler((req, res, ex) -> {
                    String code = ex instanceof OAuth2AuthenticationException oauth && "access_denied".equals(oauth.getError().getErrorCode())
                        ? "forbidden" : "signin";
                    res.sendRedirect("/admin/login?error=" + code);
                }));
        }
        return http.build();
    }

    /**
     * The SPA double-submit XSRF-TOKEN cookie (readable by the inbox script, so not HttpOnly).
     * Secure follows the session cookie (STAFF_COOKIE_SECURE) and SameSite=Lax matches it (audit SEC-F03).
     */
    static CookieCsrfTokenRepository csrfCookies(boolean secure) {
        var repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookieCustomizer(cookie -> cookie.secure(secure).sameSite("Lax"));
        return repository;
    }

    /**
     * Maps the IdP's role claim to ROLE_STAFF / ROLE_MANAGER / ROLE_ADMIN and refuses everyone else,
     * including SSO accounts an administrator has deactivated in the panel.
     */
    static OAuth2UserService<OidcUserRequest, OidcUser> staffUsers(StaffSso sso, AdminAccounts accounts) {
        var delegate = new OidcUserService();
        return request -> {
            OidcUser user = delegate.loadUser(request);
            AdminRole role = sso.roleFor(user.getClaims().get(sso.rolesClaim), user.getEmail());
            if (role == null) {
                throw new OAuth2AuthenticationException(new OAuth2Error("access_denied", "Not a member of the staff inbox groups.", null));
            }
            // Entra ID and others often omit email_verified; only an explicit "false" is refused.
            if (Boolean.FALSE.equals(user.getEmailVerified())) {
                throw new OAuth2AuthenticationException(new OAuth2Error("access_denied", "The identity provider has not verified this email address.", null));
            }
            if (accounts.ssoDeactivated(user.getSubject())) {
                throw new OAuth2AuthenticationException(new OAuth2Error("access_denied", "This account has been deactivated.", null));
            }
            return new DefaultOidcUser(role.authorities(), user.getIdToken(), user.getUserInfo(), "sub");
        };
    }

    private static void problem(ObjectMapper json, HttpServletRequest req, HttpServletResponse res, HttpStatus status, String detail) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(res.getOutputStream(), ProblemDetail.of(status, detail, req.getRequestURI(), List.of()));
    }
}
