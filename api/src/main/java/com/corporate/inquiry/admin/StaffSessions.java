package com.corporate.inquiry.admin;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.DelegatingSecurityContextRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;

/**
 * The staff session (CVS_STAFF_SESSION cookie): one security-context repository shared by the
 * staff filter chain, company sign-in and password sign-in.
 */
@Component
public class StaffSessions {
    private final SecurityContextRepository repository = new DelegatingSecurityContextRepository(
        new RequestAttributeSecurityContextRepository(), new HttpSessionSecurityContextRepository());

    public SecurityContextRepository repository() {
        return repository;
    }

    /** Starts a password session: new session id (no fixation), principal saved, CSRF token rotated. */
    public void signIn(AdminPrincipal principal, HttpServletRequest req, HttpServletResponse res) {
        if (req.getSession(false) != null) req.changeSessionId();
        save(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.role().authorities()), req, res);
        // The next GET /api/v1/admin/me issues a fresh XSRF-TOKEN cookie.
        res.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from("XSRF-TOKEN", "").path("/").maxAge(0).build().toString());
    }

    public void save(Authentication authentication, HttpServletRequest req, HttpServletResponse res) {
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        repository.saveContext(context, req, res);
    }

    public void end(HttpServletRequest req) {
        SecurityContextHolder.clearContext();
        HttpSession session = req.getSession(false);
        if (session != null) session.invalidate();
    }
}
