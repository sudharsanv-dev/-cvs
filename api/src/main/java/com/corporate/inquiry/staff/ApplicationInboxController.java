package com.corporate.inquiry.staff;

import com.corporate.inquiry.common.ApiFailure;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

/** Recruiting records are protected by the manager rule in StaffSecurityConfiguration. */
@RestController
@RequestMapping(StaffSecurityConfiguration.ADMIN + "/applications")
public class ApplicationInboxController {
    public enum Stage { NEW, REVIEWING, INTERVIEW, OFFER, REJECTED }
    public record Change(@NotNull Stage expected, @NotNull Stage status) {}
    public record Application(String reference, String name, String position, String email, String phone,
        String linkedin, String notes, String filename, Stage status, Instant receivedAt) {}

    private final JdbcTemplate jdbc;

    public ApplicationInboxController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public ResponseEntity<List<Application>> list(@RequestParam(defaultValue = "0") int page) {
        if (page < 0) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Invalid page.");
        var applications = jdbc.query("""
            SELECT BIN_TO_UUID(public_id), candidate_name, job_title, email, phone, linkedin_url,
                   cover_notes, resume_filename, status, created_at
            FROM job_application ORDER BY created_at DESC, id DESC LIMIT 50 OFFSET ?
            """, (rs, i) -> new Application(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getString(5), rs.getString(6), rs.getString(7), rs.getString(8), Stage.valueOf(rs.getString(9)),
                rs.getTimestamp(10).toInstant()), page * 50L);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(applications);
    }

    @PostMapping("/{reference}/status")
    public ResponseEntity<Void> update(@PathVariable UUID reference, @Valid @RequestBody Change change) {
        int updated = jdbc.update("""
            UPDATE job_application SET status = ? WHERE public_id = UUID_TO_BIN(?) AND status = ?
            """, change.status().name(), reference.toString(), change.expected().name());
        if (updated == 0) throw new ApiFailure(HttpStatus.CONFLICT, "Application changed or no longer exists. Refresh to continue.");
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{reference}/resume")
    public ResponseEntity<byte[]> resume(@PathVariable UUID reference) {
        return jdbc.query("""
            SELECT resume_filename, resume_content_type, resume_data FROM job_application WHERE public_id = UUID_TO_BIN(?)
            """, rs -> {
                if (!rs.next()) throw new ApiFailure(HttpStatus.NOT_FOUND, "Application not found.");
                var attachment = ContentDisposition.attachment().filename(rs.getString(1), StandardCharsets.UTF_8).build();
                return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .header(HttpHeaders.CONTENT_DISPOSITION, attachment.toString())
                    .contentType(MediaType.parseMediaType(rs.getString(2))).body(rs.getBytes(3));
            }, reference.toString());
    }
}
