package com.corporate.inquiry.content;

import com.corporate.inquiry.admin.AdminAuditLog;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Phase 2 content API (ADMIN role only, enforced in StaffSecurityConfiguration). Not wired to the
 * public website. Reads are always available; saving drafts needs CONTENT_EDITING_ENABLED=true.
 *
 *   GET /api/v1/admin/content/settings                    {editingEnabled, sections}
 *   GET /api/v1/admin/content?section=&locale=&status=    block list (no values)
 *   GET /api/v1/admin/content/{key}?locale=en             DRAFT / PUBLISHED values of one block
 *   GET /api/v1/admin/content/{key}/history?locale=en     saved versions, newest first
 *   PUT /api/v1/admin/content/{key}/draft?locale=en       {value, expectedVersion} (feature flag)
 *   GET /api/v1/admin/media?page=                         media metadata
 *   GET /api/v1/admin/audit?page=                         admin audit log, newest first
 */
@RestController
public class ContentAdminController {
    /** Keys look like "home.hero" or "collections.services": the first segment is the section. */
    private static final Pattern KEY = Pattern.compile("[a-zA-Z][a-zA-Z0-9]{0,59}(\\.[a-zA-Z0-9_-]{1,60}){0,5}");
    private static final int MAX_VALUE_BYTES = 256 * 1024;

    public record Settings(boolean editingEnabled, List<String> sections) {}
    public record DraftBody(@NotNull JsonNode value, Integer expectedVersion) {}

    private final ContentRepository content;
    private final AdminAuditLog audit;
    private final ObjectMapper json;
    private final boolean editingEnabled;
    private final Set<String> sections;

    public ContentAdminController(ContentRepository content, AdminAuditLog audit, ObjectMapper json,
                                  @Value("${content.editing.enabled:false}") boolean editingEnabled,
                                  @Value("${content.sections}") String sections) {
        this.content = content;
        this.audit = audit;
        this.json = json;
        this.editingEnabled = editingEnabled;
        this.sections = Arrays.stream(sections.split(",")).map(String::trim).filter(s -> !s.isEmpty())
            .collect(Collectors.toCollection(java.util.LinkedHashSet::new));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/content/settings")
    public ResponseEntity<Settings> settings() {
        return noStore(new Settings(editingEnabled, List.copyOf(sections)));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/content")
    public ResponseEntity<List<ContentRepository.Summary>> list(@RequestParam(required = false) String section,
                                                                @RequestParam(required = false) String locale,
                                                                @RequestParam(required = false) String status) {
        if (section != null && !sections.contains(section)) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Unknown section.");
        String s = status == null ? null : status.toUpperCase(Locale.ROOT);
        if (s != null && !s.equals("DRAFT") && !s.equals("PUBLISHED")) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Unknown status.");
        return noStore(content.list(section, locale == null ? null : locale(locale), s));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/content/{key}")
    public ResponseEntity<List<ContentRepository.Entry>> get(@PathVariable String key, @RequestParam(defaultValue = "en") String locale) {
        return noStore(content.get(key(key), locale(locale)));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/content/{key}/history")
    public ResponseEntity<List<ContentRepository.Revision>> history(@PathVariable String key, @RequestParam(defaultValue = "en") String locale) {
        return noStore(content.history(key(key), locale(locale)));
    }

    @PutMapping(path = StaffSecurityConfiguration.ADMIN + "/content/{key}/draft", consumes = "application/json")
    public ResponseEntity<ContentRepository.Entry> saveDraft(Authentication auth, @PathVariable String key,
                                                             @RequestParam(defaultValue = "en") String locale,
                                                             @Valid @RequestBody DraftBody body) {
        if (!editingEnabled) {
            throw new ApiFailure(HttpStatus.FORBIDDEN, "Content editing is not enabled (CONTENT_EDITING_ENABLED=false).");
        }
        String k = key(key);
        String l = locale(locale);
        if (body.value().isNull() || body.value().isMissingNode()) throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "A value is required.");
        String valueJson = json.writeValueAsString(body.value());
        if (valueJson.getBytes(StandardCharsets.UTF_8).length > MAX_VALUE_BYTES) {
            throw new ApiFailure(HttpStatus.PAYLOAD_TOO_LARGE, "Content blocks are limited to 256 KB.");
        }
        String actor = StaffDirectory.current(auth).subject();
        var saved = content.saveDraft(k, l, section(k), valueJson, body.expectedVersion(), actor);
        audit.record(actor, "CONTENT_DRAFT_SAVED", "site_content", k + ":" + l, Map.of("version", saved.version()));
        return noStore(saved);
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/media")
    public ResponseEntity<List<ContentRepository.Media>> media(@RequestParam(defaultValue = "0") int page) {
        if (page < 0) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Invalid page.");
        return noStore(content.media(page, 50));
    }

    @GetMapping(StaffSecurityConfiguration.ADMIN + "/audit")
    public ResponseEntity<List<AdminAuditLog.Entry>> auditLog(@RequestParam(defaultValue = "0") int page) {
        if (page < 0) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Invalid page.");
        return noStore(audit.page(page, 100));
    }

    private String key(String key) {
        if (key == null || key.length() > 160 || !KEY.matcher(key).matches() || !sections.contains(section(key))) {
            throw new ApiFailure(HttpStatus.BAD_REQUEST, "Unknown content key.");
        }
        return key;
    }

    private static String section(String key) {
        int dot = key.indexOf('.');
        return dot < 0 ? key : key.substring(0, dot);
    }

    private static String locale(String locale) {
        if (!"en".equals(locale) && !"ar".equals(locale)) throw new ApiFailure(HttpStatus.BAD_REQUEST, "Locale must be en or ar.");
        return locale;
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
