package com.corporate.inquiry;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import java.text.Normalizer;
import java.util.Locale;

public record InquiryRequest(
    @NotBlank @Size(min=1, max=40) String inquiryType,
    @NotBlank @Size(min=1, max=150) String fullName,
    @NotBlank @Email @Size(max=254) String email,
    @Size(max=32) String phone,
    @Size(max=150) String company,
    @NotBlank @Size(min=1, max=5000) String message,
    @NotNull @AssertTrue @Schema(allowableValues={"true"}) Boolean privacyAccepted,
    @NotBlank @Size(min=1, max=20) String privacyNoticeVersion,
    Boolean marketingConsent,
    @Size(max=500) String sourcePath,
    @Size(max=100) String utmSource,
    @Size(max=100) String utmMedium,
    @Size(max=100) String utmCampaign,
    @Size(max=250) String website,
    @Size(max=2048) String captchaToken,
    // Service the visitor is interested in: a stable slug, checked against inquiry.services (InquiryFacade).
    @Size(max=60) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*") String serviceInterest,
    // Site page the visitor came from (same-site path only, never a full URL).
    @Size(max=500) @Pattern(regexp = "/(?![/\\\\])\\S*") String originPath
) {
    public static String clean(String value) {
        if (value == null || value.isBlank()) return null;
        return Normalizer.normalize(value.strip().replace("\r\n", "\n").replace('\r', '\n'), Normalizer.Form.NFC);
    }

    public Normalized normalized() {
        return new Normalized(
            clean(inquiryType),
            clean(fullName),
            clean(email) != null ? clean(email).toLowerCase(Locale.ROOT) : null,
            clean(phone),
            clean(company),
            clean(message),
            clean(privacyNoticeVersion),
            Boolean.TRUE.equals(marketingConsent),
            clean(sourcePath),
            clean(utmSource),
            clean(utmMedium),
            clean(utmCampaign),
            clean(serviceInterest),
            clean(originPath)
        );
    }

    public record Normalized(
        String inquiryType,
        String fullName,
        String email,
        String phone,
        String company,
        String message,
        String privacyNoticeVersion,
        boolean marketingConsent,
        String sourcePath,
        String utmSource,
        String utmMedium,
        String utmCampaign,
        String serviceInterest,
        String originPath
    ) {}
}
