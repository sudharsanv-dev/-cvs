package com.corporate.inquiry.admin;

import java.security.SecureRandom;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * bcrypt hashing for admin passwords. {@link #matches} always does one full bcrypt comparison,
 * also when there is no account (against a random dummy hash), so a sign-in takes the same time
 * whether or not the email exists.
 */
@Component
public class AdminPasswords {
    private final BCryptPasswordEncoder encoder;
    private final String dummyHash;

    public AdminPasswords(@Value("${admin.password.bcrypt-strength:12}") int strength) {
        this.encoder = new BCryptPasswordEncoder(strength);
        byte[] random = new byte[24];
        new SecureRandom().nextBytes(random);
        this.dummyHash = encoder.encode(HexFormat.of().formatHex(random));
    }

    public String hash(String password) {
        return encoder.encode(password);
    }

    /** Constant-work comparison: a null hash is compared against the dummy hash and always fails. */
    public boolean matches(String password, String hash) {
        // bcrypt refuses inputs over 72 bytes; such a password can never match, but still costs one comparison.
        boolean tooLong = password != null && password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > PasswordPolicy.MAX_BYTES;
        boolean usable = password != null && !tooLong && hash != null;
        boolean ok = encoder.matches(usable ? password : "", usable ? hash : dummyHash);
        return ok && usable;
    }
}
