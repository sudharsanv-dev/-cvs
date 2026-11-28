package com.corporate.inquiry.admin;

import com.corporate.inquiry.common.ClientIpResolver;
import com.corporate.inquiry.common.ProblemDetail;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import com.corporate.inquiry.staff.StaffSso;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin sign-in endpoints used by /admin/login:
 *   GET  /api/v1/auth/options         which sign-in methods exist (also issues the XSRF-TOKEN cookie)
 *   POST /api/v1/auth/password-login  email + password (CSRF double-submit like every staff write)
 * Sign-out stays POST /api/v1/auth/logout (StaffSecurityConfiguration).
 */
@RestController
public class AdminAuthController {
    public record Options(boolean password, boolean sso, boolean setupRequired) {}
    public record Credentials(@NotNull @Size(max = 254) String email, @NotNull @Size(max = 256) String password) {}
    public record SignedIn(String redirect, boolean mustChangePassword) {}

    private final PasswordLogin login;
    private final AdminAccounts accounts;
    private final StaffSessions sessions;
    private final StaffSso sso;
    private final ClientIpResolver clientIps;

    public AdminAuthController(PasswordLogin login, AdminAccounts accounts, StaffSessions sessions, StaffSso sso, ClientIpResolver clientIps) {
        this.login = login;
        this.accounts = accounts;
        this.sessions = sessions;
        this.sso = sso;
        this.clientIps = clientIps;
    }

    @GetMapping(StaffSecurityConfiguration.AUTH + "/options")
    public ResponseEntity<Options> options(CsrfToken csrf) {
        csrf.getToken();
        boolean password = accounts.anyActivePasswordAccount();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(new Options(true, sso.configured(), !password && !sso.configured()));
    }

    @PostMapping(path = StaffSecurityConfiguration.AUTH + "/password-login", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> passwordLogin(@Valid @RequestBody Credentials body, HttpServletRequest req, HttpServletResponse res) {
        var result = login.attempt(body.email(), body.password(), clientIps.resolve(req));
        return switch (result.code()) {
            case OK -> {
                sessions.signIn(result.account().principal(), req, res);
                yield ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .body(new SignedIn("/admin", result.account().mustChangePassword()));
            }
            case INVALID -> problem(req, HttpStatus.UNAUTHORIZED, "invalid", "Email or password is incorrect.", 0);
            case LOCKED -> problem(req, HttpStatus.LOCKED, "locked",
                "Too many failed attempts. Try again later or ask an administrator to unlock your account.", result.retryAfterSeconds());
            case RATE_LIMITED -> problem(req, HttpStatus.TOO_MANY_REQUESTS, "rate_limited",
                "Too many sign-in attempts. Please wait and try again.", result.retryAfterSeconds());
        };
    }

    private static ResponseEntity<org.springframework.http.ProblemDetail> problem(
        HttpServletRequest req, HttpStatus status, String code, String detail, long retryAfter) {
        var body = ProblemDetail.of(status, detail, req.getRequestURI(), List.of());
        body.setProperty("code", code);
        var response = ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON).cacheControl(CacheControl.noStore());
        if (retryAfter > 0) response.header(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfter));
        return response.body(body);
    }
}
