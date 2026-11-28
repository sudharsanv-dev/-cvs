package com.corporate.inquiry.admin;

import com.corporate.inquiry.common.RateLimiter;
import com.corporate.inquiry.staff.StaffDirectory;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Email + password sign-in rules.
 *
 * - Rate limit per client IP (its own RateLimiter instance, so sign-in attempts never use up the
 *   contact form's budget).
 * - Lockout: after {@code admin.login.max-failures} wrong passwords the account is locked for
 *   {@code admin.login.lockout-minutes}. Unknown emails are tracked the same way in memory, so
 *   "locked" never reveals whether an email has an account.
 * - Constant work: every attempt does exactly one bcrypt comparison, and the same generic answer
 *   ("invalid") is used for an unknown email, a wrong password and a deactivated account.
 */
@Service
public class PasswordLogin {
    public enum Code { OK, INVALID, LOCKED, RATE_LIMITED }

    public record Result(Code code, AdminAccounts.Account account, long retryAfterSeconds) {}

    private final AdminAccounts accounts;
    private final AdminPasswords passwords;
    private final StaffDirectory directory;
    private final AdminAuditLog audit;
    private final RateLimiter perIp;
    private final int maxFailures;
    private final int lockoutMinutes;
    private final Map<String, Unknown> unknownEmails = new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Unknown> eldest) {
            return size() > 10_000;
        }
    };

    private record Unknown(int failures, Instant lockedUntil) {}

    public PasswordLogin(
        AdminAccounts accounts, AdminPasswords passwords, StaffDirectory directory, AdminAuditLog audit,
        @Value("${admin.login.max-failures:5}") int maxFailures,
        @Value("${admin.login.lockout-minutes:15}") int lockoutMinutes,
        @Value("${admin.login.rate-per-minute:10}") int perMinute,
        @Value("${admin.login.rate-per-hour:60}") int perHour
    ) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.directory = directory;
        this.audit = audit;
        this.maxFailures = maxFailures;
        this.lockoutMinutes = lockoutMinutes;
        this.perIp = new RateLimiter(perMinute, perHour);
    }

    public Result attempt(String rawEmail, String password, String clientIp) {
        Instant now = Instant.now();
        var decision = perIp.checkAndRecord(clientIp, now);
        if (!decision.allowed()) return new Result(Code.RATE_LIMITED, null, decision.retryAfterSeconds());

        String email = AdminAccounts.normalizeEmail(rawEmail);
        var account = accounts.findPasswordAccount(email).orElse(null);
        boolean matches = passwords.matches(password, account == null ? null : account.passwordHash());

        if (account == null) return unknown(email, now);
        if (account.locked()) {
            audit.record(null, "LOGIN_REFUSED_LOCKED", "admin_user", account.id(), null);
            return new Result(Code.LOCKED, null, lockoutMinutes * 60L);
        }
        if (!account.active()) {
            audit.record(null, "LOGIN_REFUSED_INACTIVE", "admin_user", account.id(), null);
            return new Result(Code.INVALID, null, 0);
        }
        if (!matches) {
            boolean locked = accounts.recordFailure(account.id(), maxFailures, lockoutMinutes);
            audit.record(null, locked ? "LOGIN_LOCKED" : "LOGIN_FAILED", "admin_user", account.id(), null);
            return locked ? new Result(Code.LOCKED, null, lockoutMinutes * 60L) : new Result(Code.INVALID, null, 0);
        }
        accounts.recordSuccess(account.id());
        directory.upsert(new StaffDirectory.Staff(account.subject(), account.displayName(), account.email(),
            account.role().atLeast(AdminRole.MANAGER), account.role() == AdminRole.ADMIN));
        audit.record(account.subject(), "LOGIN_SUCCEEDED", "admin_user", account.id(), Map.of("method", "password"));
        return new Result(Code.OK, account, 0);
    }

    /** Same lockout behaviour for emails without an account (kept in memory, keyed by a hash). */
    private synchronized Result unknown(String email, Instant now) {
        String key = sha256(email == null ? "" : email);
        var entry = unknownEmails.get(key);
        if (entry != null && entry.lockedUntil() != null && entry.lockedUntil().isAfter(now)) {
            return new Result(Code.LOCKED, null, lockoutMinutes * 60L);
        }
        int failures = (entry == null || entry.lockedUntil() != null ? 0 : entry.failures()) + 1;
        if (failures >= maxFailures) {
            unknownEmails.put(key, new Unknown(0, now.plusSeconds(lockoutMinutes * 60L)));
            return new Result(Code.LOCKED, null, lockoutMinutes * 60L);
        }
        unknownEmails.put(key, new Unknown(failures, null));
        return new Result(Code.INVALID, null, 0);
    }

    public synchronized void clearThrottles() {
        unknownEmails.clear();
        perIp.clear();
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
