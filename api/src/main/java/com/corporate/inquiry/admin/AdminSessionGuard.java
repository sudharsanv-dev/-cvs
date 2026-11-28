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
 *  - a password session picks up role / name / email changes immediately;
 *  - an SSO session whose account an administrator deactivated is ended (401).
 * If the database cannot be reached the request continues; the inbox query then fails on its own.
 */
public class AdminSessionGuard extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AdminSessionGuard.class);

    private final AdminAccounts accounts;
    private final StaffSessions sessions;
    private final ObjectMapper json;

    public AdminSessionGuard(AdminAccounts accounts, StaffSessions sessions, ObjectMapper json) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.json = json;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        try {
            if (auth != null && auth.getPrincipal() instanceof AdminPrincipal principal) {
                var account = accounts.findById(principal.id()).orElse(null);
                if (account == null || !account.active() || account.source() != AdminAccounts.Source.PASSWORD) {
                    signedOut(req, res);
                    return;
                }
                var current = account.principal();
                if (!current.equals(principal)) {
                    sessions.save(UsernamePasswordAuthenticationToken.authenticated(current, null, current.role().authorities()), req, res);
                }
            } else if (auth != null && auth.getPrincipal() instanceof OidcUser user && accounts.ssoDeactivated(user.getSubject())) {
                signedOut(req, res);
                return;
            }
        } catch (DataAccessException unavailable) {
            log.warn("ADMIN_SESSION_CHECK_SKIPPED category={}", unavailable.getClass().getSimpleName());
        }
        chain.doFilter(req, res);
    }

    private void signedOut(HttpServletRequest req, HttpServletResponse res) throws IOException {
        sessions.end(req);
        res.setStatus(HttpStatus.UNAUTHORIZED.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setHeader("Cache-Control", "no-store");
        var body = ProblemDetail.of(HttpStatus.UNAUTHORIZED, "Your session has ended. Sign in again.", req.getRequestURI(), List.of());
        body.setProperty("code", "signed_out");
        json.writeValue(res.getOutputStream(), body);
    }
}
