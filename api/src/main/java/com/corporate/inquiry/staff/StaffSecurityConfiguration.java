package com.corporate.inquiry.staff;

import com.corporate.inquiry.common.ProblemDetail;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import tools.jackson.databind.ObjectMapper;

/**
 * Private staff inbox security (checked first; the public, stateless chain in
 * common.SecurityConfiguration handles everything else, including POST /api/v1/inquiries).
 *
 * - Sign-in: OpenID Connect against the company IdP (StaffSso). Roles come from an IdP claim:
 *   ROLE_STAFF for staff, ROLE_STAFF + ROLE_MANAGER for managers; anyone else is refused at login.
 * - Every admin read and write requires ROLE_STAFF; reassigning and the staff list need ROLE_MANAGER.
 *   Ownership rules (claim, status) are enforced again in StaffInboxService.
 * - Sessions: HttpOnly, SameSite=Lax cookie (application.properties). CSRF: double-submit token
 *   (XSRF-TOKEN cookie echoed in the X-XSRF-TOKEN header) on every state-changing request.
 * - Unauthenticated API calls get 401 JSON (never a login redirect); wrong role gets 403 JSON.
 */
@Configuration
public class StaffSecurityConfiguration {
    public static final String ADMIN = "/api/v1/admin";
    public static final String AUTH = "/api/v1/auth";

    @Bean
    @Order(1)
    public SecurityFilterChain staffInbox(HttpSecurity http, StaffSso sso, StaffDirectory directory, ObjectMapper json) throws Exception {
        http.securityMatcher(ADMIN + "/**", AUTH + "/**")
            .csrf(csrf -> csrf.spa())
            .cors(cors -> cors.disable())
            .httpBasic(basic -> basic.disable())
            .formLogin(form -> form.disable())
            .requestCache(cache -> cache.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
            .authorizeHttpRequests(rules -> rules
                .requestMatchers(HttpMethod.GET, AUTH + "/login").permitAll()
                .requestMatchers(AUTH + "/oauth2/**", AUTH + "/login/oauth2/**").permitAll()
                .requestMatchers(HttpMethod.POST, AUTH + "/logout").authenticated()
                .requestMatchers(HttpMethod.POST, ADMIN + "/inquiries/*/assign").hasRole("MANAGER")
                .requestMatchers(HttpMethod.GET, ADMIN + "/staff").hasRole("MANAGER")
                .requestMatchers(ADMIN + "/applications", ADMIN + "/applications/**").hasRole("MANAGER")
                .requestMatchers(ADMIN + "/**").hasRole("STAFF")
                .anyRequest().denyAll())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> problem(json, req, res, HttpStatus.UNAUTHORIZED, "Sign in with your company account."))
                .accessDeniedHandler((req, res, ex) -> problem(json, req, res, HttpStatus.FORBIDDEN, "You do not have permission for this action.")))
            .logout(logout -> logout
                .logoutUrl(AUTH + "/logout")
                .deleteCookies("CVS_STAFF_SESSION")
                .logoutSuccessHandler((req, res, auth) -> res.setStatus(HttpServletResponse.SC_NO_CONTENT)))
            .headers(h -> h.referrerPolicy(p -> p.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .cacheControl(cache -> {}));

        if (sso.configured()) {
            http.oauth2Login(login -> login
                .clientRegistrationRepository(sso.repository())
                .authorizationEndpoint(a -> a.baseUri(AUTH + "/oauth2/authorization"))
                .redirectionEndpoint(r -> r.baseUri(AUTH + "/login/oauth2/code/*"))
                .userInfoEndpoint(u -> u.oidcUserService(staffUsers(sso)))
                .successHandler((req, res, auth) -> {
                    directory.recordLogin((OidcUser) auth.getPrincipal());
                    res.sendRedirect("/admin");
                })
                .failureHandler((req, res, ex) -> {
                    String code = ex instanceof OAuth2AuthenticationException oauth && "access_denied".equals(oauth.getError().getErrorCode())
                        ? "forbidden" : "signin";
                    res.sendRedirect("/admin?error=" + code);
                }));
        }
        return http.build();
    }

    /** Maps the IdP's role claim to ROLE_STAFF / ROLE_MANAGER and refuses everyone else. */
    static OAuth2UserService<OidcUserRequest, OidcUser> staffUsers(StaffSso sso) {
        var delegate = new OidcUserService();
        return request -> {
            OidcUser user = delegate.loadUser(request);
            var role = sso.roleFor(user.getClaims().get(sso.rolesClaim), user.getEmail());
            if (role == StaffSso.Role.NONE) {
                throw new OAuth2AuthenticationException(new OAuth2Error("access_denied", "Not a member of the staff inbox groups.", null));
            }
            var authorities = new ArrayList<SimpleGrantedAuthority>();
            authorities.add(new SimpleGrantedAuthority("ROLE_STAFF"));
            if (role == StaffSso.Role.MANAGER) authorities.add(new SimpleGrantedAuthority("ROLE_MANAGER"));
            return new DefaultOidcUser(authorities, user.getIdToken(), user.getUserInfo(), "sub");
        };
    }

    private static void problem(ObjectMapper json, HttpServletRequest req, HttpServletResponse res, HttpStatus status, String detail) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(res.getOutputStream(), ProblemDetail.of(status, detail, req.getRequestURI(), List.of()));
    }
}
