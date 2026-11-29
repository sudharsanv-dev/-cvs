package com.corporate.inquiry.admin;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Component;

/**
 * Creates the first administrator from ADMIN_BOOTSTRAP_EMAIL + ADMIN_BOOTSTRAP_PASSWORD, only when
 * no active ADMIN account exists. The password is hashed immediately and never logged; the account
 * is flagged so the panel asks for a new password at first sign-in. Remove both variables after the
 * first sign-in (DEPLOYMENT.md, "Admin sign-in").
 *
 * Also warns at startup about staff-cookie settings that cause sign-in loops.
 */
@Component
public class AdminBootstrap {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AdminAccounts accounts;
    private final AdminPasswords passwords;
    private final AdminAuditLog audit;
    private final String email;
    private final String password;
    private final String name;
    private final boolean cookieSecure;
    private final String redirectUri;

    /** Local development only (see bootstrap()); field-injected so existing constructor callers are unchanged. */
    @Value("${admin.bootstrap.allow-weak-password:false}")
    private boolean allowWeakPassword;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private org.springframework.core.env.Environment environment;

    public AdminBootstrap(
        AdminAccounts accounts, AdminPasswords passwords, AdminAuditLog audit,
        @Value("${admin.bootstrap.email:}") String email,
        @Value("${admin.bootstrap.password:}") String password,
        @Value("${admin.bootstrap.name:Administrator}") String name,
        @Value("${server.servlet.session.cookie.secure:true}") boolean cookieSecure,
        @Value("${staff.oidc.redirect-uri:}") String redirectUri
    ) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.audit = audit;
        this.email = email == null ? "" : email.trim();
        this.password = password == null ? "" : password;
        this.name = name == null || name.isBlank() ? "Administrator" : name.trim();
        this.cookieSecure = cookieSecure;
        this.redirectUri = redirectUri == null ? "" : redirectUri.trim();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        checkCookie();
        bootstrap();
    }

    /** Runs the bootstrap; returns true when an administrator was created. */
    public boolean bootstrap() {
        if (email.isEmpty() && password.isEmpty()) return false;
        if (email.isEmpty() || password.isEmpty()) {
            log.warn("ADMIN_BOOTSTRAP skipped: set both ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD.");
            return false;
        }
        if (!email.matches("[^@\\s]{1,64}@[^@\\s]{1,189}\\.[^@\\s]{2,}") || email.length() > 254) {
            log.error("ADMIN_BOOTSTRAP skipped: ADMIN_BOOTSTRAP_EMAIL is not a valid email address.");
            return false;
        }
        if (accounts.countActive(AdminRole.ADMIN) > 0) {
            log.info("ADMIN_BOOTSTRAP ignored: an active administrator already exists. Remove ADMIN_BOOTSTRAP_* from the environment.");
            return false;
        }
        String problem = PasswordPolicy.problem(password, email);
        // Local development only: a short temporary password may be accepted, because the account is
        // created with must_change_password and the panel forces a policy-compliant password at first
        // sign-in. Never honoured under the production profile.
        boolean production = environment == null || environment.acceptsProfiles(org.springframework.core.env.Profiles.of("production"));
        if (problem != null && allowWeakPassword && !production) {
            log.warn("ADMIN_BOOTSTRAP: temporary password accepted although it does not meet the policy ({}); "
                + "change it at first sign-in. ADMIN_BOOTSTRAP_ALLOW_WEAK_PASSWORD is ignored in production.", problem);
            problem = null;
        }
        if (problem != null) {
            log.error("ADMIN_BOOTSTRAP skipped: ADMIN_BOOTSTRAP_PASSWORD does not meet the password policy ({})", problem);
            return false;
        }
        if (accounts.findPasswordAccount(email).isPresent()) {
            log.error("ADMIN_BOOTSTRAP skipped: a (deactivated or non-admin) account already uses this email; reactivate it instead.");
            return false;
        }
        try {
            var created = accounts.createPassword(email, name, AdminRole.ADMIN, passwords.hash(password), true);
            audit.record(null, "ADMIN_BOOTSTRAPPED", "admin_user", created.id(), Map.of("role", "ADMIN"));
            log.info("ADMIN_BOOTSTRAP created the first administrator ({}). Sign in at /admin/login, change the password, "
                + "then remove ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD.", masked(email));
            return true;
        } catch (DuplicateKeyException raced) {
            log.info("ADMIN_BOOTSTRAP: another API instance created the administrator first.");
            return false;
        }
    }

    private void checkCookie() {
        boolean httpsRedirect = redirectUri.startsWith("https://");
        boolean httpNonLocal = redirectUri.startsWith("http://") && !redirectUri.matches("http://(localhost|127\\.0\\.0\\.1)(:\\d+)?/.*");
        if (!cookieSecure && httpsRedirect) {
            log.warn("STAFF_COOKIE_SECURE=false while the site uses HTTPS: the staff session cookie can leak over plain HTTP. "
                + "Use STAFF_COOKIE_SECURE=true for every HTTPS environment.");
        }
        if (cookieSecure && httpNonLocal) {
            log.warn("STAFF_COOKIE_SECURE=true on a plain-HTTP preview host: browsers drop the session cookie and sign-in loops. "
                + "Set STAFF_COOKIE_SECURE=false only for that http preview (see DEPLOYMENT.md).");
        }
    }

    static String masked(String email) {
        int at = email.indexOf('@');
        return at <= 1 ? "***" + email.substring(Math.max(at, 0)) : email.charAt(0) + "***" + email.substring(at);
    }
}
