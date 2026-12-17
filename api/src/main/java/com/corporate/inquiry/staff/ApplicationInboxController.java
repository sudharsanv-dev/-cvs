package com.corporate.inquiry.staff;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory.Staff;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;

/**
 * Career applications in the admin panel. Protected by the manager rule in
 * StaffSecurityConfiguration: managers and admins see them (CVs are personal data), ordinary staff
 * never do. Status changes are recorded in application_activity with the actor and time.
 */
@RestController
@RequestMapping(StaffSecurityConfiguration.ADMIN + "/applications")
public class ApplicationInboxController {
    public enum Stage { NEW, REVIEWING, INTERVIEW, OFFER, REJECTED }
    public record Change(@NotNull Stage expected, @NotNull Stage status) {}
    /** emailDelivery = latest JOB_APPLICATION_NOTIFY outbox status (PENDING, SENT, FAILED, SKIPPED or NONE). */
    public record Application(String reference, String name, String position, String email, String phone,
        String linkedin, String notes, String filename, Stage status, Instant receivedAt, String emailDelivery) {}
    public record Activity(String actor, String action, String from, String to, Instant at) {}

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final StaffDirectory directory;
    private final com.corporate.inquiry.admin.AdminAuditLog audit;

    public ApplicationInboxController(JdbcTemplate jdbc, TransactionTemplate tx, StaffDirectory directory,
                                      com.corporate.inquiry.admin.AdminAuditLog audit) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.directory = directory;
        this.audit = audit;
    }

    @GetMapping
    public ResponseEntity<List<Application>> list(@RequestParam(defaultValue = "0") int page) {
        if (page < 0) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Invalid page.");
        var applications = jdbc.query("""
            SELECT BIN_TO_UUID(a.public_id), a.candidate_name, a.job_title, a.email, a.phone, a.linkedin_url,
                   a.cover_notes, a.resume_filename, a.status, a.created_at,
                   COALESCE((SELECT o.status FROM outbox_event o
                             WHERE o.aggregate_type = 'JobApplication' AND o.aggregate_id = a.id AND o.event_type = 'JOB_APPLICATION_NOTIFY'
                             ORDER BY o.id DESC LIMIT 1), 'NONE')
            FROM job_application a ORDER BY a.created_at DESC, a.id DESC LIMIT 50 OFFSET ?
            """, (rs, i) -> new Application(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getString(5), rs.getString(6), rs.getString(7), rs.getString(8), Stage.valueOf(rs.getString(9)),
                rs.getTimestamp(10).toInstant(), rs.getString(11)), page * 50L);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(applications);
    }

    @PostMapping("/{reference}/status")
    public ResponseEntity<Void> update(Authentication auth, @PathVariable UUID reference, @Valid @RequestBody Change change) {
        if (change.expected() == change.status()) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "The application already has this status.");
        }
        Staff me = StaffDirectory.current(auth);
        directory.upsert(me);
        tx.executeWithoutResult(status -> {
            int updated = jdbc.update("""
                UPDATE job_application SET status = ? WHERE public_id = UUID_TO_BIN(?) AND status = ?
                """, change.status().name(), reference.toString(), change.expected().name());
            if (updated == 0) throw new ApiFailure(HttpStatus.CONFLICT, "Application changed or no longer exists. Refresh to continue.");
            jdbc.update("""
                INSERT INTO application_activity (application_id, actor_subject, action, from_value, to_value)
                SELECT id, ?, 'STATUS_CHANGED', ?, ? FROM job_application WHERE public_id = UUID_TO_BIN(?)
                """, me.subject(), change.expected().name(), change.status().name(), reference.toString());
        });
        return ResponseEntity.noContent().build();
    }

    /** Status history, oldest first (who changed it, from, to, when). */
    @GetMapping("/{reference}/activity")
    public ResponseEntity<List<Activity>> activity(@PathVariable UUID reference) {
        Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM job_application WHERE public_id = UUID_TO_BIN(?)",
            Integer.class, reference.toString());
        if (exists == null || exists == 0) throw new ApiFailure(HttpStatus.NOT_FOUND, "Application not found.");
        var rows = jdbc.query("""
            SELECT s.display_name, a.action, a.from_value, a.to_value, a.created_at
            FROM application_activity a
            JOIN job_application j ON j.id = a.application_id
            JOIN staff_member s ON s.subject = a.actor_subject
            WHERE j.public_id = UUID_TO_BIN(?) ORDER BY a.id
            """, (rs, i) -> new Activity(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getTimestamp(5).toInstant()), reference.toString());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(rows);
    }

    @GetMapping("/{reference}/resume")
    public ResponseEntity<byte[]> resume(Authentication auth, @PathVariable UUID reference) {
        Staff me = StaffDirectory.current(auth);
        return jdbc.query("""
            SELECT resume_filename, resume_content_type, resume_data, id FROM job_application WHERE public_id = UUID_TO_BIN(?)
            """, rs -> {
                if (!rs.next()) throw new ApiFailure(HttpStatus.NOT_FOUND, "Application not found.");
                // CVs are personal data: every download is recorded (who, which application, when).
                audit.record(me.subject(), "APPLICATION_CV_DOWNLOADED", "job_application", rs.getLong(4), null);
                var attachment = ContentDisposition.attachment().filename(rs.getString(1), StandardCharsets.UTF_8).build();
                return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .header(HttpHeaders.CONTENT_DISPOSITION, attachment.toString())
                    .contentType(MediaType.parseMediaType(rs.getString(2))).body(rs.getBytes(3));
            }, reference.toString());
    }
}
