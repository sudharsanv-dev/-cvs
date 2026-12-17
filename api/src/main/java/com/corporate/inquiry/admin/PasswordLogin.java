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
 * - Lockout cannot be used to keep the real user out: while an account is locked, the CORRECT
 *   password is still accepted from a client IP that this account signed in from before (remembered
 *   in memory since startup). Wrong passwords from that IP are still refused and counted.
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
    private final com.corporate.inquiry.common.ClientIpResolver clientIps;
    private final int maxFailures;
    private final int lockoutMinutes;
    private final Map<String, Unknown> unknownEmails = new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Unknown> eldest) {
            return size() > 10_000;
        }
    };

    private record Unknown(int failures, Instant lockedUntil) {}

    /** Client IPs each account has signed in from successfully (bounded, in memory). */
    private final Map<Long, Integer> knownNetworkMisses = new java.util.HashMap<>();
    private final Map<Long, java.util.Set<String>> knownIps = new LinkedHashMap<>(64, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<Long, java.util.Set<String>> eldest) {
            return size() > 10_000;
        }
    };

    public PasswordLogin(
        AdminAccounts accounts, AdminPasswords passwords, StaffDirectory directory, AdminAuditLog audit,
        @Value("${admin.login.max-failures:5}") int maxFailures,
        @Value("${admin.login.lockout-minutes:15}") int lockoutMinutes,
        @Value("${admin.login.rate-per-minute:10}") int perMinute,
        @Value("${admin.login.rate-per-hour:60}") int perHour,
        com.corporate.inquiry.common.ClientIpResolver clientIps
    ) {
        this.clientIps = clientIps;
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
        if (account.locked() && !(matches && account.active() && knownIp(account.id(), clientIp))) {
            // Wrong guesses from a known network count too: after max-failures of them the account's
            // known networks are forgotten, and the lock then holds everywhere until it expires.
            if (!matches && knownIp(account.id(), clientIp)) missFromKnownNetwork(account.id());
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
        rememberIp(account.id(), clientIp);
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
        knownIps.clear();
        knownNetworkMisses.clear();
        perIp.clear();
    }

    private synchronized boolean knownIp(long accountId, String clientIp) {
        var ips = knownIps.get(accountId);
        // Only when the address really identifies one client (see ClientIpResolver.identifiesOneClient):
        // behind an unconfigured proxy every request shares the proxy's address, and the lock must hold.
        return clientIps.identifiesOneClient(clientIp) && ips != null && ips.contains(clientIp);
    }

    private synchronized void missFromKnownNetwork(long accountId) {
        int misses = knownNetworkMisses.merge(accountId, 1, Integer::sum);
        if (misses >= maxFailures) {
            knownIps.remove(accountId);
            knownNetworkMisses.remove(accountId);
        }
    }

    private synchronized void rememberIp(long accountId, String clientIp) {
        knownNetworkMisses.remove(accountId);
        if (clientIp == null || clientIp.isBlank()) return;
        var ips = knownIps.computeIfAbsent(accountId, id -> new java.util.LinkedHashSet<>());
        ips.add(clientIp);
        if (ips.size() > 20) ips.remove(ips.iterator().next());
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
