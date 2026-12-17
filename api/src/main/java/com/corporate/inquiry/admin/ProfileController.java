package com.corporate.inquiry.admin;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.*;

/**
 * The signed-in person's own settings (every staff role):
 *   GET  /api/v1/admin/profile                 profile + notification preferences
 *   PUT  /api/v1/admin/profile                 display name and email (password accounts; email change needs the current password)
 *   POST /api/v1/admin/profile/password        change password (current + new, strength-checked)
 *   PUT  /api/v1/admin/profile/notifications   new-inquiry / new-application emails
 * SSO accounts: name and email are managed by the company identity provider (read-only here).
 */
@RestController
@RequestMapping(StaffSecurityConfiguration.ADMIN + "/profile")
public class ProfileController {
    public record Profile(String displayName, String email, String role, String authSource, boolean nameEditable,
                          boolean emailEditable, boolean passwordChangeable, boolean notifyInquiries, boolean notifyApplications,
                          boolean canNotifyApplications, boolean mustChangePassword, Instant lastLoginAt) {}
    public record Details(@NotBlank @Size(max = 150) String displayName, @NotBlank @Email @Size(max = 254) String email,
                          @Size(max = 256) String currentPassword) {}
    public record PasswordChange(@NotNull @Size(max = 256) String currentPassword, @NotNull @Size(max = 256) String newPassword) {}
    public record Notifications(@NotNull Boolean notifyInquiries, @NotNull Boolean notifyApplications) {}

    private final AdminAccounts accounts;
    private final AdminPasswords passwords;
    private final StaffDirectory directory;
    private final StaffSessions sessions;
    private final AdminAuditLog audit;
    private final int maxFailures;
    private final int lockoutMinutes;

    public ProfileController(AdminAccounts accounts, AdminPasswords passwords, StaffDirectory directory, StaffSessions sessions,
                             AdminAuditLog audit,
                             @org.springframework.beans.factory.annotation.Value("${admin.login.max-failures:5}") int maxFailures,
                             @org.springframework.beans.factory.annotation.Value("${admin.login.lockout-minutes:15}") int lockoutMinutes) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.directory = directory;
        this.sessions = sessions;
        this.audit = audit;
        this.maxFailures = maxFailures;
        this.lockoutMinutes = lockoutMinutes;
    }

    @GetMapping
    public ResponseEntity<Profile> get(Authentication auth) {
        return noStore(profile(account(auth)));
    }

    @PutMapping
    public ResponseEntity<Profile> update(Authentication auth, @Valid @RequestBody Details body,
                                          HttpServletRequest req, HttpServletResponse res) {
        var me = account(auth);
        if (me.source() != AdminAccounts.Source.PASSWORD) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Your name and email are managed by your company account.");
        }
        String email = AdminAccounts.normalizeEmail(body.email());
        boolean emailChanged = !email.equals(me.email());
        if (emailChanged) {
            if (body.currentPassword() == null || !checkCurrent(me, body.currentPassword())) {
                throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Enter your current password to change your email.");
            }
            try {
                accounts.updateEmail(me.id(), email);
            } catch (DuplicateKeyException taken) {
                throw new ApiFailure(HttpStatus.CONFLICT, "Another account already uses this email.");
            }
        }
        accounts.updateDisplayName(me.id(), body.displayName());
        var updated = accounts.findById(me.id()).orElseThrow();
        refreshDirectory(updated);
        sessions.save(UsernamePasswordAuthenticationToken.authenticated(updated.principal(), null, updated.role().authorities()), req, res);
        audit.record(me.subject(), "PROFILE_UPDATED", "admin_user", me.id(), Map.of("emailChanged", emailChanged));
        return noStore(profile(updated));
    }

    @PostMapping("/password")
    public ResponseEntity<Profile> changePassword(Authentication auth, @Valid @RequestBody PasswordChange body,
                                                  HttpServletRequest req, HttpServletResponse res) {
        var me = account(auth);
        if (me.source() != AdminAccounts.Source.PASSWORD) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Your password is managed by your company account.");
        }
        if (!checkCurrent(me, body.currentPassword())) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Your current password is incorrect.");
        }
        String problem = PasswordPolicy.problem(body.newPassword(), me.email());
        if (problem != null) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, problem);
        if (body.newPassword().equals(body.currentPassword())) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Choose a password different from the current one.");
        }
        accounts.updatePassword(me.id(), passwords.hash(body.newPassword()), false);
        audit.record(me.subject(), "PASSWORD_CHANGED", "admin_user", me.id(), null);
        var updated = accounts.findById(me.id()).orElseThrow();
        // Re-issue this session with the new credential stamp: it stays signed in, while every other
        // session of the account no longer matches and is ended by AdminSessionGuard.
        sessions.save(UsernamePasswordAuthenticationToken.authenticated(updated.principal(), null, updated.role().authorities()), req, res);
        return noStore(profile(updated));
    }

    @PutMapping("/notifications")
    public ResponseEntity<Profile> notifications(Authentication auth, @Valid @RequestBody Notifications body) {
        var me = account(auth);
        if (body.notifyApplications() && !me.role().atLeast(AdminRole.MANAGER)) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Career application emails are for managers and administrators.");
        }
        if ((body.notifyInquiries() || body.notifyApplications()) && (me.email() == null || me.email().isBlank())) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Your account has no email address for notifications.");
        }
        accounts.updateNotifications(me.id(), body.notifyInquiries(), body.notifyApplications());
        audit.record(me.subject(), "NOTIFICATIONS_UPDATED", "admin_user", me.id(),
            Map.of("inquiries", body.notifyInquiries(), "applications", body.notifyApplications()));
        return noStore(profile(accounts.findById(me.id()).orElseThrow()));
    }

    /** A wrong current password counts towards the account lockout, like a failed sign-in. */
    private boolean checkCurrent(AdminAccounts.Account me, String password) {
        if (me.locked()) throw new ApiFailure(HttpStatus.LOCKED, "Too many failed attempts. Try again later.");
        if (passwords.matches(password, me.passwordHash())) return true;
        if (accounts.recordFailure(me.id(), maxFailures, lockoutMinutes)) {
            audit.record(me.subject(), "LOGIN_LOCKED", "admin_user", me.id(), Map.of("during", "password-check"));
        }
        return false;
    }

    /** The account behind the session; SSO users get their row on first use (if they signed in before V5). */
    private AdminAccounts.Account account(Authentication auth) {
        if (auth.getPrincipal() instanceof AdminPrincipal p) {
            return accounts.findById(p.id()).orElseThrow(() -> new ApiFailure(HttpStatus.UNAUTHORIZED, "Sign in to continue."));
        }
        var staff = StaffDirectory.current(auth);
        return accounts.findBySubject(staff.subject()).orElseGet(() -> {
            String name = auth.getPrincipal() instanceof OidcUser user ? StaffDirectory.displayName(user) : staff.name();
            accounts.recordSsoLogin(staff.subject(), staff.email(), name, AdminRole.of(auth));
            return accounts.findBySubject(staff.subject()).orElseThrow();
        });
    }

    private void refreshDirectory(AdminAccounts.Account a) {
        directory.upsert(new StaffDirectory.Staff(a.subject(), a.displayName(), a.email(),
            a.role().atLeast(AdminRole.MANAGER), a.role() == AdminRole.ADMIN));
    }

    private static Profile profile(AdminAccounts.Account a) {
        boolean password = a.source() == AdminAccounts.Source.PASSWORD;
        return new Profile(a.displayName(), a.email(), a.role().name(), a.source().name(), password, password, password,
            a.notifyInquiries(), a.notifyApplications(), a.role().atLeast(AdminRole.MANAGER), a.mustChangePassword(), a.lastLoginAt());
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
