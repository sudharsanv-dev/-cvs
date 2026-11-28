package com.corporate.inquiry.staff;

import com.corporate.inquiry.admin.AdminPrincipal;
import com.corporate.inquiry.admin.AdminRole;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory.Staff;
import com.corporate.inquiry.staff.StaffInboxService.Detail;
import com.corporate.inquiry.staff.StaffInboxService.Row;
import com.corporate.inquiry.staff.StaffInboxService.Status;
import com.corporate.inquiry.staff.StaffInboxService.View;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

/**
 * Private staff inbox API (/api/v1/admin) and the company SSO entry point (/api/v1/auth/login).
 * Password sign-in lives in admin.AdminAuthController. Responses are never cached.
 */
@RestController
public class StaffInboxController {
    /** role = STAFF | MANAGER | ADMIN; authSource = PASSWORD | SSO. */
    public record Me(String subject, String name, String email, boolean manager, boolean admin, String role, String authSource) {}
    public record StatusChange(@NotNull Status status, @NotNull Integer version) {}
    public record Assignment(@Size(max = 255) String ownerSubject, @NotNull Integer version) {}

    private final StaffInboxService inbox;
    private final StaffDirectory directory;
    private final StaffSso sso;

    public StaffInboxController(StaffInboxService inbox, StaffDirectory directory, StaffSso sso) {
        this.inbox = inbox;
        this.directory = directory;
        this.sso = sso;
    }

    /**
     * Starts company sign-in (the "Sign in with company account" button on /admin/login links here).
     * Every problem lands back on /admin/login with an error code the page explains.
     */
    @GetMapping(StaffSecurityConfiguration.AUTH + "/login")
    public void login(HttpServletResponse response) throws IOException {
        response.setHeader("Cache-Control", "no-store");
        if (!sso.configured()) {
            response.sendRedirect("/admin/login?error=setup");
            return;
        }
        if (!sso.available()) {
            response.sendRedirect("/admin/login?error=unavailable");
            return;
        }
        response.sendRedirect(StaffSecurityConfiguration.AUTH + "/oauth2/authorization/" + StaffSso.REGISTRATION_ID);
    }

    /** Who is signed in. Reading the CSRF token here also issues the XSRF-TOKEN cookie the inbox echoes back. */
    @GetMapping(StaffSecurityConfiguration.ADMIN + "/me")
    public ResponseEntity<Me> me(Authentication auth, CsrfToken csrf) {
        csrf.getToken();
        Staff me = StaffDirectory.current(auth);
        var role = AdminRole.of(auth);
        return noStore(new Me(me.subject(), me.name(), me.email(), me.manager(), me.admin(),
            role == null ? null : role.name(), auth.getPrincipal() instanceof AdminPrincipal ? "PASSWORD" : "SSO"));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/inquiries")
    public ResponseEntity<List<Row>> list(
        Authentication auth,
        @RequestParam(defaultValue = "unassigned") String view,
        @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "0") int page
    ) {
        View parsed;
        try {
            parsed = View.valueOf(view.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException invalid) {
            throw new ApiFailure(HttpStatus.BAD_REQUEST, "Unknown view.");
        }
        return noStore(inbox.list(StaffDirectory.current(auth), parsed, q, page));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/inquiries/{reference}")
    public ResponseEntity<Detail> detail(@PathVariable String reference) {
        return noStore(inbox.detail(reference));
    }

    @PostMapping(StaffSecurityConfiguration.ADMIN + "/inquiries/{reference}/claim")
    public ResponseEntity<Detail> claim(Authentication auth, @PathVariable String reference) {
        return noStore(inbox.claim(StaffDirectory.current(auth), reference));
    }

    @PostMapping(path = StaffSecurityConfiguration.ADMIN + "/inquiries/{reference}/status", consumes = "application/json")
    public ResponseEntity<Detail> status(Authentication auth, @PathVariable String reference, @Valid @RequestBody StatusChange body) {
        return noStore(inbox.changeStatus(StaffDirectory.current(auth), reference, body.status(), body.version()));
    }

    @PostMapping(path = StaffSecurityConfiguration.ADMIN + "/inquiries/{reference}/assign", consumes = "application/json")
    public ResponseEntity<Detail> assign(Authentication auth, @PathVariable String reference, @Valid @RequestBody Assignment body) {
        return noStore(inbox.assign(StaffDirectory.current(auth), reference, body.ownerSubject(), body.version()));
    }

    /** Manager only: people inquiries can be reassigned to (everyone who has signed in). */
    @GetMapping(StaffSecurityConfiguration.ADMIN + "/staff")
    public ResponseEntity<List<StaffDirectory.Staff>> staff() {
        return noStore(directory.all());
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
