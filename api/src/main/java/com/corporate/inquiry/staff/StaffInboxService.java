package com.corporate.inquiry.staff;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory.Staff;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Staff inbox rules. Follow-up (owner + NEW → CONTACTED → CLOSED) lives on the inquiry row and is
 * changed only here, by staff. Email delivery lives in outbox_event and is only read here: sending
 * a notification never touches follow_up_status, and changing follow-up never touches the outbox.
 *
 * Concurrency: every change is a single conditional UPDATE (owner still empty / status and
 * row_version unchanged), so when two people act at once exactly one succeeds; the other gets 409.
 */
@Service
public class StaffInboxService {
    public enum View { UNASSIGNED, MINE, ALL }
    public enum Status { NEW, CONTACTED, CLOSED }

    public record Owner(String subject, String name) {}
    public record Row(String reference, String fullName, String company, String serviceInterest, String inquiryType,
                      Instant receivedAt, Owner owner, Status status, String emailDelivery, int version) {}
    public record Activity(String actor, String action, String from, String to, Instant at) {}
    public record Detail(Row summary, String email, String phone, String message, String originPath, String sourcePath,
                         String utmSource, String utmMedium, String utmCampaign, List<Activity> activity) {}

    private static final int PAGE_SIZE = 50;

    // Email delivery = latest INQUIRY_EMAIL_NOTIFY outbox event (NONE for inquiries without one).
    private static final String SUMMARY = """
        SELECT BIN_TO_UUID(i.public_id) AS reference, i.full_name, i.company, i.service_interest, i.inquiry_type,
               i.created_at, i.owner_subject, s.display_name AS owner_name, i.follow_up_status, i.row_version,
               COALESCE((SELECT o.status FROM outbox_event o
                         WHERE o.aggregate_type = 'Inquiry' AND o.aggregate_id = i.id AND o.event_type = 'INQUIRY_EMAIL_NOTIFY'
                         ORDER BY o.id DESC LIMIT 1), 'NONE') AS email_delivery
        FROM inquiry i LEFT JOIN staff_member s ON s.subject = i.owner_subject
        """;

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final StaffDirectory directory;

    public StaffInboxService(JdbcTemplate jdbc, TransactionTemplate tx, StaffDirectory directory) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.directory = directory;
    }

    /** Inbox list. A reference search (full or first 8+ characters) looks across every view. */
    public List<Row> list(Staff me, View view, String query, int page) {
        var args = new ArrayList<Object>();
        String where;
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT).replace("-", "");
        if (!q.isEmpty()) {
            if (!q.matches("[0-9a-f]{8,32}")) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Search by receipt reference (at least 8 characters).");
            // Binary range on the unique public_id index (sargable) == hex-prefix match.
            where = "WHERE i.public_id BETWEEN UNHEX(RPAD(?, 32, '0')) AND UNHEX(RPAD(?, 32, 'f'))";
            args.add(q);
            args.add(q);
        } else {
            where = switch (view) {
                case UNASSIGNED -> "WHERE i.owner_subject IS NULL";
                case MINE -> "WHERE i.owner_subject = ?";
                case ALL -> "";
            };
            if (view == View.MINE) args.add(me.subject());
        }
        args.add(PAGE_SIZE);
        args.add((long) Math.max(0, page) * PAGE_SIZE);
        return jdbc.query(SUMMARY + where + " ORDER BY i.created_at DESC, i.id DESC LIMIT ? OFFSET ?", this::row, args.toArray());
    }

    public Detail detail(String reference) {
        UUID id = parse(reference);
        var summary = jdbc.query(SUMMARY + "WHERE i.public_id = UUID_TO_BIN(?)", this::row, id.toString());
        if (summary.isEmpty()) throw new ApiFailure(HttpStatus.NOT_FOUND, "Inquiry not found.");
        // Contact details and the message are read only when one inquiry is opened, never in lists.
        return jdbc.queryForObject("""
            SELECT email, phone, message, origin_path, source_path, utm_source, utm_medium, utm_campaign, id
            FROM inquiry WHERE public_id = UUID_TO_BIN(?)
            """, (rs, n) -> new Detail(
                summary.get(0), rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getString(5),
                rs.getString(6), rs.getString(7), rs.getString(8), activity(rs.getLong(9))), id.toString());
    }

    /** Take an unassigned inquiry. Exactly one of several simultaneous claims succeeds. */
    public Detail claim(Staff me, String reference) {
        UUID id = parse(reference);
        directory.upsert(me);
        tx.executeWithoutResult(status -> {
            int changed = jdbc.update("""
                UPDATE inquiry SET owner_subject = ?, row_version = row_version + 1, follow_up_updated_at = UTC_TIMESTAMP(3)
                WHERE public_id = UUID_TO_BIN(?) AND owner_subject IS NULL
                """, me.subject(), id.toString());
            if (changed == 0) throw conflictOrMissing(id, "Already claimed by someone else. Refresh to see the owner.");
            log(id, me, "CLAIMED", null, me.subject());
        });
        return detail(reference);
    }

    /** NEW → CONTACTED → CLOSED, one step at a time, by the owner (or a manager). */
    public Detail changeStatus(Staff me, String reference, Status next, int expectedVersion) {
        UUID id = parse(reference);
        var current = detail(reference).summary();
        if (current.owner() == null) throw new ApiFailure(HttpStatus.CONFLICT, "Claim the inquiry before updating its status.");
        if (!me.manager() && !current.owner().subject().equals(me.subject())) {
            throw new ApiFailure(HttpStatus.FORBIDDEN, "Only the owner or a manager can update this inquiry.");
        }
        if (next.ordinal() != current.status().ordinal() + 1) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Status moves one step at a time: New → Contacted → Closed.");
        }
        directory.upsert(me);
        tx.executeWithoutResult(status -> {
            int changed = jdbc.update("""
                UPDATE inquiry SET follow_up_status = ?, row_version = row_version + 1, follow_up_updated_at = UTC_TIMESTAMP(3)
                WHERE public_id = UUID_TO_BIN(?) AND follow_up_status = ? AND row_version = ?
                """, next.name(), id.toString(), current.status().name(), expectedVersion);
            if (changed == 0) throw new ApiFailure(HttpStatus.CONFLICT, "This inquiry changed in the meantime. Refresh and try again.");
            log(id, me, "STATUS_CHANGED", current.status().name(), next.name());
        });
        return detail(reference);
    }

    /** Manager only (also enforced by the security filter chain): give the inquiry to someone else, or unassign it. */
    public Detail assign(Staff me, String reference, String ownerSubject, int expectedVersion) {
        if (!me.manager()) throw new ApiFailure(HttpStatus.FORBIDDEN, "Only a manager can reassign inquiries.");
        UUID id = parse(reference);
        String target = ownerSubject == null || ownerSubject.isBlank() ? null : ownerSubject;
        if (target != null && !directory.exists(target)) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Unknown staff member.");
        var current = detail(reference).summary();
        directory.upsert(me);
        tx.executeWithoutResult(status -> {
            int changed = jdbc.update("""
                UPDATE inquiry SET owner_subject = ?, row_version = row_version + 1, follow_up_updated_at = UTC_TIMESTAMP(3)
                WHERE public_id = UUID_TO_BIN(?) AND row_version = ?
                """, target, id.toString(), expectedVersion);
            if (changed == 0) throw new ApiFailure(HttpStatus.CONFLICT, "This inquiry changed in the meantime. Refresh and try again.");
            log(id, me, target == null ? "UNASSIGNED" : "REASSIGNED", current.owner() == null ? null : current.owner().subject(), target);
        });
        return detail(reference);
    }

    private void log(UUID id, Staff actor, String action, String from, String to) {
        jdbc.update("""
            INSERT INTO inquiry_activity (inquiry_id, actor_subject, action, from_value, to_value)
            SELECT id, ?, ?, ?, ? FROM inquiry WHERE public_id = UUID_TO_BIN(?)
            """, actor.subject(), action, from, to, id.toString());
    }

    private List<Activity> activity(long inquiryId) {
        // Owner changes store subjects; show names where the person is in the directory.
        return jdbc.query("""
            SELECT actor.display_name, a.action,
                   CASE WHEN a.action = 'STATUS_CHANGED' THEN a.from_value ELSE COALESCE(f.display_name, a.from_value) END,
                   CASE WHEN a.action = 'STATUS_CHANGED' THEN a.to_value ELSE COALESCE(t.display_name, a.to_value) END,
                   a.created_at
            FROM inquiry_activity a
            JOIN staff_member actor ON actor.subject = a.actor_subject
            LEFT JOIN staff_member f ON f.subject = a.from_value AND a.action <> 'STATUS_CHANGED'
            LEFT JOIN staff_member t ON t.subject = a.to_value AND a.action <> 'STATUS_CHANGED'
            WHERE a.inquiry_id = ? ORDER BY a.id
            """, (rs, n) -> new Activity(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4),
                rs.getTimestamp(5).toInstant()), inquiryId);
    }

    private ApiFailure conflictOrMissing(UUID id, String conflict) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM inquiry WHERE public_id = UUID_TO_BIN(?)", Integer.class, id.toString());
        return n != null && n > 0 ? new ApiFailure(HttpStatus.CONFLICT, conflict) : new ApiFailure(HttpStatus.NOT_FOUND, "Inquiry not found.");
    }

    private Row row(ResultSet rs, int n) throws SQLException {
        String owner = rs.getString("owner_subject");
        return new Row(
            rs.getString("reference"), rs.getString("full_name"), rs.getString("company"), rs.getString("service_interest"),
            rs.getString("inquiry_type"), rs.getTimestamp("created_at").toInstant(),
            owner == null ? null : new Owner(owner, rs.getString("owner_name")),
            Status.valueOf(rs.getString("follow_up_status")), rs.getString("email_delivery"), rs.getInt("row_version"));
    }

    private static UUID parse(String reference) {
        try {
            return UUID.fromString(reference);
        } catch (IllegalArgumentException invalid) {
            throw new ApiFailure(HttpStatus.NOT_FOUND, "Inquiry not found.");
        }
    }
}
