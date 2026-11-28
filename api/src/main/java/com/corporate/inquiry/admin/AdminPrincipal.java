package com.corporate.inquiry.admin;

import java.io.Serial;
import java.io.Serializable;
import java.security.Principal;

/**
 * The signed-in user of a password session (stored in the CVS_STAFF_SESSION session).
 * SSO sessions keep Spring's OidcUser principal; StaffDirectory.current() reads either one.
 * Holds no password material.
 */
public record AdminPrincipal(long id, String subject, String email, String displayName, AdminRole role)
    implements Principal, Serializable {
    @Serial private static final long serialVersionUID = 1L;

    @Override
    public String getName() {
        return subject;
    }
}
