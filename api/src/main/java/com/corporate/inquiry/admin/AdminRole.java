package com.corporate.inquiry.admin;

import java.util.ArrayList;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * Admin panel roles, lowest to highest. Each role includes the ones below it, so the inbox's
 * existing rules keep working unchanged:
 *   STAFF   = ROLE_STAFF                          (contact inquiries)
 *   MANAGER = ROLE_STAFF + ROLE_MANAGER           (+ reassigning, staff list, career applications and CVs)
 *   ADMIN   = ROLE_STAFF + ROLE_MANAGER + ROLE_ADMIN (+ users, email settings, content)
 */
public enum AdminRole {
    STAFF, MANAGER, ADMIN;

    public List<GrantedAuthority> authorities() {
        var list = new ArrayList<GrantedAuthority>();
        list.add(new SimpleGrantedAuthority("ROLE_STAFF"));
        if (atLeast(MANAGER)) list.add(new SimpleGrantedAuthority("ROLE_MANAGER"));
        if (this == ADMIN) list.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        return List.copyOf(list);
    }

    public boolean atLeast(AdminRole other) {
        return ordinal() >= other.ordinal();
    }

    /** Highest role granted to a signed-in user (null when the user has no staff role). */
    public static AdminRole of(Authentication auth) {
        if (auth == null) return null;
        boolean staff = false, manager = false, admin = false;
        for (var a : auth.getAuthorities()) {
            switch (a.getAuthority()) {
                case "ROLE_STAFF" -> staff = true;
                case "ROLE_MANAGER" -> manager = true;
                case "ROLE_ADMIN" -> admin = true;
                default -> { }
            }
        }
        return admin ? ADMIN : manager ? MANAGER : staff ? STAFF : null;
    }
}
