package com.corporate.inquiry.careers;

import com.corporate.inquiry.common.ApiFailure;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Online job applications from /careers (multipart: form fields + CV). Same protections as the
 * inquiry API: origin check and rate limit (IntakeFilter), Idempotency-Key, honeypot, strict
 * validation. The CV must really be a PDF or DOCX, at most 5 MB.
 *
 * <p>Responses: 201 with the receipt for a new application AND for a replay (same Idempotency-Key,
 * same form + CV), even after the opening was closed; 422 "Unknown position." for a new key to a
 * closed/unknown opening; 422 "Idempotency key belongs to a different application." when a key is
 * reused with changed details (same as the inquiry API).
 */
@RestController
public class CareersController {
    public static final String APPLY = "/api/v1/careers/apply";

    public record ApplicationForm(
        @NotBlank @Size(max = 80) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*") String jobSlug,
        @NotBlank @Size(max = 150) String candidateName,
        @NotBlank @Email @Size(max = 254) String email,
        @Size(max = 32) String phone,
        // Empty, or a LinkedIn profile URL (https only).
        @Size(max = 255) @Pattern(regexp = "|https://([a-z]{2,3}\\.)?linkedin\\.com/\\S*") String linkedinUrl,
        @Size(max = 3000) String coverNotes,
        @NotNull @AssertTrue Boolean privacyAccepted,
        @NotBlank @Size(max = 20) String privacyNoticeVersion,
        @Size(max = 250) String website, // honeypot
        @Size(max = 500) @Pattern(regexp = "|/(?![/\\\\])\\S*") String sourcePath,
        // CAPTCHA response token, verified like the inquiry API; not part of the idempotency hash.
        @Size(max = 2048) String captchaToken
    ) {}

    public record Receipt(String applicationReference) {}

    private final JobApplicationService applications;

    public CareersController(JobApplicationService applications) {
        this.applications = applications;
    }

    @PostMapping(path = APPLY, consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Receipt> apply(
        @RequestHeader("Idempotency-Key") String rawKey,
        @Valid @ModelAttribute ApplicationForm form,
        @RequestPart(name = "resume", required = false) MultipartFile resume
    ) {
        UUID key;
        try {
            key = UUID.fromString(rawKey);
            if (!key.toString().equalsIgnoreCase(rawKey)) throw new IllegalArgumentException();
        } catch (IllegalArgumentException invalid) {
            throw new ApiFailure(HttpStatus.BAD_REQUEST, "Idempotency-Key must be a valid UUID.");
        }
        UUID reference = applications.submit(key, form, resume);
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(new Receipt(reference.toString()));
    }
}
