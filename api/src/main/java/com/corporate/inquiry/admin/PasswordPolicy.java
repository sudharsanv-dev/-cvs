package com.corporate.inquiry.admin;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

/**
 * Password strength rules for admin accounts: 12+ characters, at most 72 bytes (the bcrypt
 * limit), at least three of lower case / upper case / digit / symbol, not containing the
 * email's local part, and not one of a few well-known passwords.
 */
public final class PasswordPolicy {
    public static final int MIN_LENGTH = 12;
    public static final int MAX_BYTES = 72;
    private static final Set<String> COMMON = Set.of(
        "password1234", "password123!", "qwerty123456", "123456789012", "administrator", "admin1234567",
        "welcome12345", "letmein12345", "changeme1234", "p@ssw0rd1234");

    private PasswordPolicy() {}

    /** Null when acceptable, otherwise a short user-facing reason (English; the UI shows its own localized hint). */
    public static String problem(String password, String email) {
        if (password == null || password.length() < MIN_LENGTH) return "Use at least " + MIN_LENGTH + " characters.";
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) return "Use at most " + MAX_BYTES + " bytes.";
        if (password.isBlank() || !password.equals(password.strip())) return "Do not start or end with spaces.";
        int classes = 0;
        if (password.chars().anyMatch(Character::isLowerCase)) classes++;
        if (password.chars().anyMatch(Character::isUpperCase)) classes++;
        if (password.chars().anyMatch(Character::isDigit)) classes++;
        if (password.chars().anyMatch(c -> !Character.isLetterOrDigit(c))) classes++;
        if (classes < 3) return "Mix at least three of: lower case, upper case, numbers, symbols.";
        String lower = password.toLowerCase(Locale.ROOT);
        if (COMMON.contains(lower)) return "This password is too common.";
        if (email != null && email.contains("@")) {
            String local = email.substring(0, email.indexOf('@')).toLowerCase(Locale.ROOT);
            if (local.length() >= 4 && lower.contains(local)) return "Do not include your email name in the password.";
        }
        return null;
    }
}
