package com.corporate.inquiry.careers;

import com.corporate.inquiry.admin.AdminAuditLog;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Careers openings.
 *   GET    /api/v1/careers/openings?locale=en|ar   public: active openings for the careers page
 *   GET    /api/v1/admin/openings                  ADMIN: all openings (incl. hidden)
 *   POST   /api/v1/admin/openings                  ADMIN: add
 *   PUT    /api/v1/admin/openings/{id}             ADMIN: edit / show / hide
 *   DELETE /api/v1/admin/openings/{id}             ADMIN: remove (past applications keep their copy)
 */
@RestController
public class JobOpeningsController {
    public static final String PUBLIC = "/api/v1/careers/openings";
    static final String ADMIN = StaffSecurityConfiguration.ADMIN + "/openings";

    public record PublicOpening(String slug, String title, String location, String type, String category) {}

    public record Form(
        @NotBlank @Size(max = 80) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*", message = "Use lower-case letters, numbers and hyphens.") String slug,
        @NotBlank @Size(max = 200) String title,
        @Size(max = 200) String titleAr,
        @NotBlank @Size(max = 120) String location,
        @Size(max = 120) String locationAr,
        @NotBlank @Size(max = 60) String type,
        @Size(max = 60) String typeAr,
        @NotBlank @Pattern(regexp = "Functional|Technical|Redwood UI") String category,
        boolean active,
        @Min(0) @Max(100000) int sortOrder
    ) {
        JobOpenings.Draft draft() {
            return new JobOpenings.Draft(slug.strip(), title.strip(), blankToNull(titleAr), location.strip(), blankToNull(locationAr),
                type.strip(), blankToNull(typeAr), category, active, sortOrder);
        }
    }

    private final JobOpenings openings;
    private final AdminAuditLog audit;

    public JobOpeningsController(JobOpenings openings, AdminAuditLog audit) {
        this.openings = openings;
        this.audit = audit;
    }

    @GetMapping(PUBLIC)
    public ResponseEntity<List<PublicOpening>> publicList(@RequestParam(defaultValue = "en") String locale) {
        boolean ar = "ar".equals(locale);
        var body = openings.active().stream().map(o -> new PublicOpening(o.slug(),
            ar && o.titleAr() != null ? o.titleAr() : o.title(),
            ar && o.locationAr() != null ? o.locationAr() : o.location(),
            ar && o.typeAr() != null ? o.typeAr() : o.type(),
            o.category())).toList();
        // Short cache: an edit in the panel shows on the careers page within seconds.
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofSeconds(15)).cachePublic()).body(body);
    }

    @GetMapping(ADMIN)
    public ResponseEntity<List<JobOpenings.Opening>> adminList() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(openings.all());
    }

    @PostMapping(ADMIN)
    public ResponseEntity<JobOpenings.Opening> create(Authentication auth, @Valid @RequestBody Form form) {
        try {
            long id = openings.create(form.draft());
            audit.record(StaffDirectory.current(auth).subject(), "OPENING_CREATED", "job_opening", id, Map.of("slug", form.slug()));
            return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(openings.byId(id).orElseThrow());
        } catch (DuplicateKeyException e) {
            throw new ApiFailure(HttpStatus.CONFLICT, "Another opening already uses this URL name (slug).");
        }
    }

    @PutMapping(ADMIN + "/{id}")
    public ResponseEntity<JobOpenings.Opening> update(Authentication auth, @PathVariable long id, @Valid @RequestBody Form form) {
        try {
            if (!openings.update(id, form.draft())) throw new ApiFailure(HttpStatus.NOT_FOUND, "Opening not found.");
        } catch (DuplicateKeyException e) {
            throw new ApiFailure(HttpStatus.CONFLICT, "Another opening already uses this URL name (slug).");
        }
        audit.record(StaffDirectory.current(auth).subject(), "OPENING_UPDATED", "job_opening", id, Map.of("slug", form.slug(), "active", form.active()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(openings.byId(id).orElseThrow());
    }

    @DeleteMapping(ADMIN + "/{id}")
    public ResponseEntity<Void> delete(Authentication auth, @PathVariable long id) {
        if (!openings.delete(id)) throw new ApiFailure(HttpStatus.NOT_FOUND, "Opening not found.");
        audit.record(StaffDirectory.current(auth).subject(), "OPENING_DELETED", "job_opening", id, Map.of());
        return ResponseEntity.noContent().build();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
