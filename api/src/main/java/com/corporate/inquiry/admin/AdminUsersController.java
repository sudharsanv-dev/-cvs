package com.corporate.inquiry.admin;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Admin users (ADMIN role only; enforced in StaffSecurityConfiguration):
 *   GET  /api/v1/admin/users                 everyone who can use the panel
 *   POST /api/v1/admin/users                 add a password user with a temporary password (changed at first sign-in)
 *   PUT  /api/v1/admin/users/{id}/role       change role (password accounts; SSO roles follow the IdP)
 *   POST /api/v1/admin/users/{id}/deactivate end access (open sessions end on their next request)
 *   POST /api/v1/admin/users/{id}/activate   restore access (also clears a lockout)
 * Safety rules: nobody changes their own role or deactivates themselves, and the last active
 * administrator cannot be demoted or deactivated.
 */
@RestController
@RequestMapping(StaffSecurityConfiguration.ADMIN + "/users")
public class AdminUsersController {
    public record User(long id, String email, String displayName, String role, String authSource, boolean active,
                       boolean locked, boolean mustChangePassword, Instant lastLoginAt, Instant createdAt, boolean self) {}
    public record NewUser(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 150) String displayName,
                          @NotNull AdminRole role, @NotNull @Size(max = 256) String temporaryPassword) {}
    public record RoleChange(@NotNull AdminRole role) {}

    private final AdminAccounts accounts;
    private final AdminPasswords passwords;
    private final AdminAuditLog audit;
    private final org.springframework.transaction.support.TransactionTemplate tx;

    public AdminUsersController(AdminAccounts accounts, AdminPasswords passwords, AdminAuditLog audit,
                                org.springframework.transaction.support.TransactionTemplate tx) {
        this.tx = tx;
        this.accounts = accounts;
        this.passwords = passwords;
        this.audit = audit;
    }

    @GetMapping
    public ResponseEntity<List<User>> list(Authentication auth) {
        String me = StaffDirectory.current(auth).subject();
        return noStore(accounts.all().stream().map(a -> user(a, me)).toList());
    }

    @PostMapping
    public ResponseEntity<User> create(Authentication auth, @Valid @RequestBody NewUser body) {
        String actor = StaffDirectory.current(auth).subject();
        String problem = PasswordPolicy.problem(body.temporaryPassword(), body.email());
        if (problem != null) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Temporary password: " + problem);
        if (accounts.findPasswordAccount(body.email()).isPresent()) {
            throw new ApiFailure(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        try {
            var created = accounts.createPassword(body.email(), body.displayName(), body.role(), passwords.hash(body.temporaryPassword()), true);
            audit.record(actor, "USER_CREATED", "admin_user", created.id(), Map.of("role", body.role().name()));
            return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(user(created, actor));
        } catch (DuplicateKeyException raced) {
            throw new ApiFailure(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<User> role(Authentication auth, @PathVariable long id, @Valid @RequestBody RoleChange body) {
        String actor = StaffDirectory.current(auth).subject();
        var target = target(id);
        if (target.subject().equals(actor)) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "You cannot change your own role.");
        if (target.source() != AdminAccounts.Source.PASSWORD) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "This person's role comes from the company identity provider.");
        }
        tx.executeWithoutResult(status -> {
            if (target.role() == AdminRole.ADMIN && body.role() != AdminRole.ADMIN && target.active() && accounts.lockActiveAdmins() <= 1) {
                throw new ApiFailure(HttpStatus.CONFLICT, "At least one active administrator is required.");
            }
            accounts.updateRole(id, body.role());
        });
        audit.record(actor, "USER_ROLE_CHANGED", "admin_user", id, Map.of("from", target.role().name(), "to", body.role().name()));
        return noStore(user(target(id), actor));
    }

    @PostMapping("/{id}/deactivate")
    public ResponseEntity<User> deactivate(Authentication auth, @PathVariable long id) {
        String actor = StaffDirectory.current(auth).subject();
        var target = target(id);
        if (target.subject().equals(actor)) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "You cannot deactivate your own account.");
        tx.executeWithoutResult(status -> {
            if (target.role() == AdminRole.ADMIN && target.active() && accounts.lockActiveAdmins() <= 1) {
                throw new ApiFailure(HttpStatus.CONFLICT, "At least one active administrator is required.");
            }
            accounts.updateActive(id, false);
        });
        audit.record(actor, "USER_DEACTIVATED", "admin_user", id, null);
        return noStore(user(target(id), actor));
    }

    @PostMapping("/{id}/activate")
    public ResponseEntity<User> activate(Authentication auth, @PathVariable long id) {
        String actor = StaffDirectory.current(auth).subject();
        target(id);
        accounts.updateActive(id, true);
        audit.record(actor, "USER_ACTIVATED", "admin_user", id, null);
        return noStore(user(target(id), actor));
    }

    private AdminAccounts.Account target(long id) {
        return accounts.findById(id).orElseThrow(() -> new ApiFailure(HttpStatus.NOT_FOUND, "User not found."));
    }

    private static User user(AdminAccounts.Account a, String me) {
        return new User(a.id(), a.email(), a.displayName(), a.role().name(), a.source().name(), a.active(), a.locked(),
            a.mustChangePassword(), a.lastLoginAt(), a.createdAt(), a.subject().equals(me));
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
