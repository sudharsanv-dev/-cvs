package com.corporate.inquiry.notification;

import com.corporate.inquiry.admin.AdminAuditLog;
import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.common.RateLimiter;
import com.corporate.inquiry.outbox.OutboxRepository;
import com.corporate.inquiry.staff.StaffDirectory;
import com.corporate.inquiry.staff.StaffSecurityConfiguration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * SMTP readout and test email for administrators (ADMIN role, enforced in StaffSecurityConfiguration):
 *   GET  /api/v1/admin/mail/status  configuration (never the username or password) + queue + last success/failure
 *   POST /api/v1/admin/mail/test    sends one test email to the signed-in admin's own address
 *   POST /api/v1/admin/mail/replay  re-queues FAILED notifications (and SKIPPED ones with includeSkipped=true)
 */
@RestController
@RequestMapping(StaffSecurityConfiguration.ADMIN + "/mail")
public class MailAdminController {
    public record Status(boolean enabled, boolean configured, String host, Integer port, boolean authentication,
                         boolean starttls, boolean starttlsRequired, String from, List<String> companyInboxes,
                         long pending, long failed, long skipped, Instant lastSuccessAt, Instant lastFailureAt,
                         String lastFailureCategory) {}
    public record TestOutcome(boolean sent, String category, String recipient) {}
    public record ReplayOutcome(int replayed) {}

    private final SmtpConsumer smtp;
    private final ObjectProvider<JavaMailSender> mailProvider;
    private final OutboxRepository outbox;
    private final AdminAuditLog audit;
    private final RateLimiter testLimiter = new RateLimiter(3, 20);
    private final RateLimiter replayLimiter = new RateLimiter(3, 20);
    private volatile Instant lastTestSuccess;
    private volatile Instant lastTestFailure;
    private volatile String lastTestCategory;

    public MailAdminController(SmtpConsumer smtp, ObjectProvider<JavaMailSender> mailProvider, OutboxRepository outbox, AdminAuditLog audit) {
        this.smtp = smtp;
        this.mailProvider = mailProvider;
        this.outbox = outbox;
        this.audit = audit;
    }

    @GetMapping("/status")
    public ResponseEntity<Status> status() {
        var sender = mailProvider.getIfAvailable();
        String host = null;
        Integer port = null;
        boolean authentication = false, starttls = false, starttlsRequired = false;
        if (sender instanceof JavaMailSenderImpl impl) {
            host = impl.getHost();
            port = impl.getPort() > 0 ? impl.getPort() : null;
            var props = impl.getJavaMailProperties();
            authentication = impl.getUsername() != null && !impl.getUsername().isBlank()
                && "true".equalsIgnoreCase(props.getProperty("mail.smtp.auth"));
            starttls = "true".equalsIgnoreCase(props.getProperty("mail.smtp.starttls.enable"));
            starttlsRequired = "true".equalsIgnoreCase(props.getProperty("mail.smtp.starttls.required"));
        }
        var summary = outbox.deliverySummary();
        Instant lastSuccess = latest(summary.lastSentAt(), lastTestSuccess);
        boolean testFailedLast = lastTestFailure != null && (summary.lastFailureAt() == null || lastTestFailure.isAfter(summary.lastFailureAt()));
        boolean configured = sender != null && host != null && !host.isBlank() && smtp.from() != null && !smtp.from().isBlank()
            && !smtp.companyInboxes().isEmpty();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Status(
            smtp.mailEnabled(), configured, host, port, authentication, starttls, starttlsRequired, blankToNull(smtp.from()),
            smtp.companyInboxes(), summary.pending(), summary.failed(), summary.skipped(), lastSuccess,
            testFailedLast ? lastTestFailure : summary.lastFailureAt(), testFailedLast ? lastTestCategory : summary.lastFailureCategory()));
    }

    @PostMapping("/test")
    public ResponseEntity<TestOutcome> test(Authentication auth) {
        var me = StaffDirectory.current(auth);
        if (!testLimiter.checkAndRecord(me.subject(), Instant.now()).allowed()) {
            throw new ApiFailure(HttpStatus.TOO_MANY_REQUESTS, "Please wait a minute before sending another test email.");
        }
        var result = smtp.sendTest(me.email());
        if (result.sent()) {
            lastTestSuccess = Instant.now();
        } else if (!"MAIL_DISABLED".equals(result.category()) && !"NO_RECIPIENT".equals(result.category())) {
            lastTestFailure = Instant.now();
            lastTestCategory = result.category();
        }
        var detail = new HashMap<String, Object>();
        detail.put("sent", result.sent());
        if (result.category() != null) detail.put("category", result.category());
        audit.record(me.subject(), "MAIL_TEST", "mail", null, detail);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new TestOutcome(result.sent(), result.category(), me.email()));
    }

    /** Re-queue notifications that were never delivered, so real inquiries and CVs reach the inboxes. */
    @PostMapping("/replay")
    public ResponseEntity<ReplayOutcome> replay(Authentication auth, @RequestParam(defaultValue = "false") boolean includeSkipped) {
        var me = StaffDirectory.current(auth);
        if (!smtp.mailEnabled()) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Mail sending is switched off; turn it on before resending.");
        }
        if (!replayLimiter.checkAndRecord(me.subject(), Instant.now()).allowed()) {
            throw new ApiFailure(HttpStatus.TOO_MANY_REQUESTS, "Please wait a minute before resending again.");
        }
        int replayed = outbox.replayAll(includeSkipped);
        audit.record(me.subject(), "MAIL_REPLAY", "mail", null, Map.of("replayed", replayed, "includeSkipped", includeSkipped));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new ReplayOutcome(replayed));
    }

    private static Instant latest(Instant a, Instant b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.isAfter(b) ? a : b;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s;
    }
}
