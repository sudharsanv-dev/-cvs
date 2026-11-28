package com.corporate.inquiry.staff;

import com.corporate.inquiry.admin.AdminPrincipal;
import java.util.Collection;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/**
 * Everyone who has signed in to /admin (company SSO or email + password); owners and audit entries
 * reference them by subject: the IdP `sub` claim, or 'local:&lt;uuid&gt;' for password accounts.
 */
@Component
public class StaffDirectory {
    /** manager = may reassign and see career applications; admin = may also manage users, email and content. */
    public record Staff(String subject, String name, String email, boolean manager, boolean admin) {
        public Staff(String subject, String name, String email, boolean manager) {
            this(subject, name, email, manager, false);
        }
    }

    private final JdbcTemplate jdbc;

    public StaffDirectory(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The signed-in staff member: a password session (AdminPrincipal) or a company SSO session (OidcUser). */
    public static Staff current(Authentication auth) {
        boolean manager = has(auth.getAuthorities(), "ROLE_MANAGER");
        boolean admin = has(auth.getAuthorities(), "ROLE_ADMIN");
        if (auth.getPrincipal() instanceof AdminPrincipal p) return new Staff(p.subject(), p.displayName(), p.email(), manager, admin);
        var user = (OidcUser) auth.getPrincipal();
        return new Staff(user.getSubject(), displayName(user), user.getEmail(), manager, admin);
    }

    public void recordLogin(OidcUser user) {
        upsert(new Staff(user.getSubject(), displayName(user), user.getEmail(), has(user.getAuthorities(), "ROLE_MANAGER")));
    }

    /** Keeps the directory current (name/role changes at the IdP or in the profile) and makes the actor a valid FK. */
    public void upsert(Staff staff) {
        jdbc.update("""
            INSERT INTO staff_member (subject, email, display_name, is_manager) VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE email = VALUES(email), display_name = VALUES(display_name),
              is_manager = VALUES(is_manager), last_login_at = UTC_TIMESTAMP(3)
            """, staff.subject(), staff.email(), staff.name(), staff.manager());
    }

    public boolean exists(String subject) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM staff_member WHERE subject = ?", Integer.class, subject);
        return n != null && n > 0;
    }

    /** People inquiries can be assigned to; accounts an administrator deactivated are left out. */
    public List<Staff> all() {
        return jdbc.query("""
            SELECT s.subject, s.display_name, s.email, s.is_manager, COALESCE(a.role = 'ADMIN', 0)
            FROM staff_member s LEFT JOIN admin_user a ON a.subject = s.subject
            WHERE a.id IS NULL OR a.active = 1
            ORDER BY s.display_name
            """, (rs, i) -> new Staff(rs.getString(1), rs.getString(2), rs.getString(3), rs.getBoolean(4), rs.getBoolean(5)));
    }

    public static String displayName(OidcUser user) {
        String name = user.getFullName() != null ? user.getFullName() : user.getPreferredUsername();
        if (name == null) name = user.getEmail() != null ? user.getEmail() : user.getSubject();
        return name.length() > 150 ? name.substring(0, 150) : name;
    }

    private static boolean has(Collection<? extends GrantedAuthority> authorities, String role) {
        return authorities.stream().anyMatch(a -> role.equals(a.getAuthority()));
    }
}
