package com.corporate.inquiry.staff;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** Staff who have signed in through SSO; owners and audit entries reference them by IdP subject. */
@Component
public class StaffDirectory {
    public record Staff(String subject, String name, String email, boolean manager) {}

    private final JdbcTemplate jdbc;

    public StaffDirectory(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The signed-in staff member, from the OIDC principal Spring Security authenticated. */
    public static Staff current(Authentication auth) {
        var user = (OidcUser) auth.getPrincipal();
        boolean manager = auth.getAuthorities().stream().anyMatch(a -> "ROLE_MANAGER".equals(a.getAuthority()));
        return new Staff(user.getSubject(), displayName(user), user.getEmail(), manager);
    }

    public void recordLogin(OidcUser user) {
        boolean manager = user.getAuthorities().stream().anyMatch(a -> "ROLE_MANAGER".equals(a.getAuthority()));
        upsert(new Staff(user.getSubject(), displayName(user), user.getEmail(), manager));
    }

    /** Keeps the directory current (name/role changes at the IdP) and makes the actor a valid FK. */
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

    public List<Staff> all() {
        return jdbc.query("SELECT subject, display_name, email, is_manager FROM staff_member ORDER BY display_name",
            (rs, i) -> new Staff(rs.getString(1), rs.getString(2), rs.getString(3), rs.getBoolean(4)));
    }

    private static String displayName(OidcUser user) {
        String name = user.getFullName() != null ? user.getFullName() : user.getPreferredUsername();
        if (name == null) name = user.getEmail() != null ? user.getEmail() : user.getSubject();
        return name.length() > 150 ? name.substring(0, 150) : name;
    }
}
