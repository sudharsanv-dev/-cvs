package com.corporate.inquiry.admin;

import java.io.Serial;
import java.io.Serializable;
import java.security.Principal;

/**
 * The signed-in user of a password session (stored in the CVS_STAFF_SESSION session).
 * SSO sessions keep Spring's OidcUser principal; StaffDirectory.current() reads either one.
 *
 * <p>{@code credentialStamp} is a short one-way fingerprint of the account's password hash (never the
 * hash itself). AdminSessionGuard ends a session whose stamp no longer matches the account, so a
 * password change signs out every other session of that account.
 */
public record AdminPrincipal(long id, String subject, String email, String displayName, AdminRole role, String credentialStamp)
    implements Principal, Serializable {
    @Serial private static final long serialVersionUID = 2L;

    @Override
    public String getName() {
        return subject;
    }
}
