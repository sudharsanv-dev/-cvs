package com.corporate.inquiry.admin;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** admin_user access (V5). Emails are stored and compared lower-case. */
@Repository
public class AdminAccounts {
    public enum Source { PASSWORD, SSO }

    public record Account(long id, String subject, Source source, String email, String displayName, String passwordHash,
                          AdminRole role, boolean active, int failedAttempts, boolean locked, Instant lastLoginAt,
                          boolean mustChangePassword, boolean notifyInquiries, boolean notifyApplications, Instant createdAt) {
        public AdminPrincipal principal() {
            return new AdminPrincipal(id, subject, email, displayName, role, credentialStamp(passwordHash));
        }

        /** First 16 hex characters of SHA-256(password hash); changes whenever the password changes. */
        static String credentialStamp(String passwordHash) {
            if (passwordHash == null) return "";
            try {
                byte[] digest = java.security.MessageDigest.getInstance("SHA-256")
                    .digest(passwordHash.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                return java.util.HexFormat.of().formatHex(digest, 0, 8);
            } catch (java.security.NoSuchAlgorithmException impossible) {
                throw new IllegalStateException(impossible);
            }
        }
    }

    // "locked" is decided by the database clock (UTC_TIMESTAMP), independent of the JDBC time-zone setting.
    private static final String COLUMNS = """
        SELECT id, subject, auth_source, email, display_name, password_hash, role, active, failed_attempts,
               (locked_until IS NOT NULL AND locked_until > UTC_TIMESTAMP(3)) AS locked_now,
               last_login_at, must_change_password, notify_inquiries, notify_applications, created_at FROM admin_user
        """;

    private final JdbcTemplate jdbc;

    public AdminAccounts(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static String normalizeEmail(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    public Optional<Account> findPasswordAccount(String email) {
        return one(COLUMNS + " WHERE auth_source = 'PASSWORD' AND email = ?", normalizeEmail(email));
    }

    public Optional<Account> findById(long id) {
        return one(COLUMNS + " WHERE id = ?", id);
    }

    public Optional<Account> findBySubject(String subject) {
        return one(COLUMNS + " WHERE subject = ?", subject);
    }

    public List<Account> all() {
        return jdbc.query(COLUMNS + " ORDER BY active DESC, display_name, id", this::row);
    }

    public Account createPassword(String email, String displayName, AdminRole role, String passwordHash, boolean mustChangePassword) {
        String subject = "local:" + UUID.randomUUID();
        jdbc.update("""
            INSERT INTO admin_user (subject, auth_source, email, display_name, password_hash, role, must_change_password)
            VALUES (?, 'PASSWORD', ?, ?, ?, ?, ?)
            """, subject, normalizeEmail(email), displayName.strip(), passwordHash, role.name(), mustChangePassword);
        return findBySubject(subject).orElseThrow();
    }

    /** Records a company (SSO) sign-in. Name, email and role always follow the identity provider. */
    public void recordSsoLogin(String subject, String email, String displayName, AdminRole role) {
        jdbc.update("""
            INSERT INTO admin_user (subject, auth_source, email, display_name, role, last_login_at)
            VALUES (?, 'SSO', ?, ?, ?, UTC_TIMESTAMP(3))
            ON DUPLICATE KEY UPDATE email = VALUES(email), display_name = VALUES(display_name), role = VALUES(role),
              last_login_at = UTC_TIMESTAMP(3)
            """, subject, normalizeEmail(email), displayName, role.name());
    }

    /** True only for an SSO account an administrator has deactivated (unknown subjects are not blocked). */
    public boolean ssoDeactivated(String subject) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM admin_user WHERE subject = ? AND active = 0", Integer.class, subject);
        return n != null && n > 0;
    }

    /** Failed password: counts towards the lockout. Returns true when this failure locked the account. */
    public boolean recordFailure(long id, int maxFailures, int lockMinutes) {
        // MySQL applies SET assignments left to right, so locked_until reads the old failed_attempts.
        jdbc.update("""
            UPDATE admin_user SET
              locked_until = IF(failed_attempts + 1 >= ?, UTC_TIMESTAMP(3) + INTERVAL ? MINUTE, locked_until),
              failed_attempts = IF(failed_attempts + 1 >= ?, 0, failed_attempts + 1)
            WHERE id = ?
            """, maxFailures, lockMinutes, maxFailures, id);
        return findById(id).map(Account::locked).orElse(false);
    }

    public void recordSuccess(long id) {
        jdbc.update("UPDATE admin_user SET failed_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP(3) WHERE id = ?", id);
    }

    /**
     * Inside the caller's transaction: locks the active administrators' rows and returns how many there
     * are, so two administrators demoting each other at the same moment cannot leave none.
     */
    public long lockActiveAdmins() {
        return jdbc.queryForList("SELECT id FROM admin_user WHERE role = 'ADMIN' AND active = 1 FOR UPDATE", Long.class).size();
    }

    public long countActive(AdminRole role) {
        Long n = jdbc.queryForObject("SELECT COUNT(*) FROM admin_user WHERE role = ? AND active = 1", Long.class, role.name());
        return n == null ? 0 : n;
    }

    public boolean anyActivePasswordAccount() {
        Long n = jdbc.queryForObject("SELECT COUNT(*) FROM admin_user WHERE auth_source = 'PASSWORD' AND active = 1", Long.class);
        return n != null && n > 0;
    }

    public void updateDisplayName(long id, String displayName) {
        jdbc.update("UPDATE admin_user SET display_name = ? WHERE id = ?", displayName.strip(), id);
    }

    public void updateEmail(long id, String email) {
        jdbc.update("UPDATE admin_user SET email = ? WHERE id = ? AND auth_source = 'PASSWORD'", normalizeEmail(email), id);
    }

    public void updatePassword(long id, String passwordHash, boolean mustChangePassword) {
        jdbc.update("""
            UPDATE admin_user SET password_hash = ?, must_change_password = ?, failed_attempts = 0, locked_until = NULL
            WHERE id = ? AND auth_source = 'PASSWORD'
            """, passwordHash, mustChangePassword, id);
    }

    public void updateNotifications(long id, boolean inquiries, boolean applications) {
        jdbc.update("UPDATE admin_user SET notify_inquiries = ?, notify_applications = ? WHERE id = ?", inquiries, applications, id);
    }

    public void updateRole(long id, AdminRole role) {
        jdbc.update("UPDATE admin_user SET role = ? WHERE id = ?", role.name(), id);
    }

    /** Activating also clears a lockout. */
    public void updateActive(long id, boolean active) {
        jdbc.update("UPDATE admin_user SET active = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?", active, id);
    }

    /** Opted-in, active people with an email address. Career applications (CVs) only go to managers and admins. */
    public List<String> notificationEmails(boolean applications) {
        return jdbc.queryForList(applications
            ? "SELECT email FROM admin_user WHERE active = 1 AND notify_applications = 1 AND role IN ('ADMIN','MANAGER') AND email IS NOT NULL"
            : "SELECT email FROM admin_user WHERE active = 1 AND notify_inquiries = 1 AND email IS NOT NULL", String.class);
    }

    private Optional<Account> one(String sql, Object... args) {
        return jdbc.query(sql, this::row, args).stream().findFirst();
    }

    private Account row(ResultSet rs, int n) throws SQLException {
        return new Account(rs.getLong("id"), rs.getString("subject"), Source.valueOf(rs.getString("auth_source")),
            rs.getString("email"), rs.getString("display_name"), rs.getString("password_hash"),
            AdminRole.valueOf(rs.getString("role")), rs.getBoolean("active"), rs.getInt("failed_attempts"),
            rs.getBoolean("locked_now"), instant(rs.getTimestamp("last_login_at")),
            rs.getBoolean("must_change_password"), rs.getBoolean("notify_inquiries"), rs.getBoolean("notify_applications"),
            instant(rs.getTimestamp("created_at")));
    }

    private static Instant instant(Timestamp t) {
        return t == null ? null : t.toInstant();
    }
}
