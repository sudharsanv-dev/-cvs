package com.corporate.inquiry.admin;

import com.corporate.inquiry.common.ProblemDetail;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Keeps existing staff sessions in step with admin_user on every staff request:
 *  - a password session whose account was deactivated or removed is ended (401);
 *  - a password session whose password changed since it signed in is ended (401), so a password
 *    change signs out every other session (the session that changed it is re-issued);
 *  - a password session picks up role / name / email changes immediately;
 *  - while the account still has a temporary password, only /me, /profile and sign-out are allowed
 *    (403 code=password_change_required);
 *  - an SSO session whose account an administrator deactivated is ended (401);
 *  - an SSO session older than staff.oidc.max-session-minutes (counted from the ID token's issue
 *    time) is ended (401), so a role removed at the identity provider stops working within that time.
 * If the database cannot be reached the request continues; the inbox query then fails on its own.
 */
public class AdminSessionGuard extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AdminSessionGuard.class);

    private final AdminAccounts accounts;
    private final StaffSessions sessions;
    private final ObjectMapper json;
    private final java.time.Duration maxSsoSession;

    public AdminSessionGuard(AdminAccounts accounts, StaffSessions sessions, ObjectMapper json, java.time.Duration maxSsoSession) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.json = json;
        this.maxSsoSession = maxSsoSession;
    }

    /** True when the SSO sign-in (ID token issue time) is older than the configured maximum. */
    boolean ssoSessionExpired(OidcUser user, java.time.Instant now) {
        var issuedAt = user.getIdToken() == null ? null : user.getIdToken().getIssuedAt();
        return issuedAt != null && maxSsoSession != null && !maxSsoSession.isZero() && issuedAt.plus(maxSsoSession).isBefore(now);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        try {
            if (auth != null && auth.getPrincipal() instanceof AdminPrincipal principal) {
                var account = accounts.findById(principal.id()).orElse(null);
                if (account == null || !account.active() || account.source() != AdminAccounts.Source.PASSWORD) {
                    signedOut(req, res, chain);
                    return;
                }
                var current = account.principal();
                if (!current.credentialStamp().equals(principal.credentialStamp())) {
                    // A request that started before this very session changed the password carries the old
                    // principal, but the session already holds the re-issued one: continue with that.
                    if (storedStamp(req).equals(current.credentialStamp())) {
                        sessions.save(UsernamePasswordAuthenticationToken.authenticated(current, null, current.role().authorities()), req, res);
                    } else {
                        signedOut(req, res, chain);
                        return;
                    }
                }
                if (!current.equals(principal)) {
                    sessions.save(UsernamePasswordAuthenticationToken.authenticated(current, null, current.role().authorities()), req, res);
                }
                if (account.mustChangePassword() && !allowedWithTemporaryPassword(req)) {
                    passwordChangeRequired(req, res);
                    return;
                }
            } else if (auth != null && auth.getPrincipal() instanceof OidcUser user) {
                if (ssoSessionExpired(user, java.time.Instant.now()) || accounts.ssoDeactivated(user.getSubject())) {
                    signedOut(req, res, chain);
                    return;
                }
            }
        } catch (DataAccessException unavailable) {
            log.warn("ADMIN_SESSION_CHECK_SKIPPED category={}", unavailable.getClass().getSimpleName());
        }
        chain.doFilter(req, res);
    }

    /** The requests a user with a temporary password needs to change it (and to leave). */
    static boolean allowedWithTemporaryPassword(HttpServletRequest req) {
        String path = req.getServletPath();
        String admin = com.corporate.inquiry.staff.StaffSecurityConfiguration.ADMIN;
        String auth = com.corporate.inquiry.staff.StaffSecurityConfiguration.AUTH;
        return path.equals(admin + "/me") || path.equals(admin + "/profile") || path.startsWith(admin + "/profile/")
            || path.startsWith(auth + "/");
    }

    private void passwordChangeRequired(HttpServletRequest req, HttpServletResponse res) throws IOException {
        res.setStatus(HttpStatus.FORBIDDEN.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setHeader("Cache-Control", "no-store");
        var body = ProblemDetail.of(HttpStatus.FORBIDDEN, "Change your temporary password before using the staff panel.",
            req.getRequestURI(), List.of());
        body.setProperty("code", "password_change_required");
        json.writeValue(res.getOutputStream(), body);
    }

    /** The credential stamp of the principal currently stored in this request's session ("" if none). */
    private static String storedStamp(HttpServletRequest req) {
        var session = req.getSession(false);
        Object stored = session == null ? null
            : session.getAttribute(org.springframework.security.web.context.HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        if (stored instanceof org.springframework.security.core.context.SecurityContext context
            && context.getAuthentication() != null && context.getAuthentication().getPrincipal() instanceof AdminPrincipal p
            && p.credentialStamp() != null) {
            return p.credentialStamp();
        }
        return "";
    }

    /**
     * Ends the session. Staff API requests get 401 code=signed_out; sign-in endpoints (/api/v1/auth/**)
     * continue as an anonymous request, so the login page and a new sign-in work on the first try.
     */
    private void signedOut(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws IOException, ServletException {
        sessions.end(req);
        if (req.getServletPath().startsWith(com.corporate.inquiry.staff.StaffSecurityConfiguration.AUTH + "/")) {
            chain.doFilter(req, res);
            return;
        }
        res.setStatus(HttpStatus.UNAUTHORIZED.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setHeader("Cache-Control", "no-store");
        var body = ProblemDetail.of(HttpStatus.UNAUTHORIZED, "Your session has ended. Sign in again.", req.getRequestURI(), List.of());
        body.setProperty("code", "signed_out");
        json.writeValue(res.getOutputStream(), body);
    }
}
