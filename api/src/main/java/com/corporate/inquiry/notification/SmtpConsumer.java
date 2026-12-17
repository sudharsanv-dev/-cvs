package com.corporate.inquiry.notification;

import com.corporate.inquiry.admin.AdminAccounts;
import jakarta.annotation.PostConstruct;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Component;

/**
 * Sends the notification emails queued in the outbox, and the admin panel's SMTP test email.
 *
 * Recipients: the company inbox (INQUIRY_MAIL_TO, or CAREERS_MAIL_TO for applications) gets its own
 * message, and its delivery decides the outbox result (a failure is retried). Active admin users who
 * opted in (admin_user.notify_inquiries / notify_applications) then get separate best-effort copies:
 * a rejected or bouncing staff address is logged and never blocks or repeats the company email.
 * Career applications (CVs) only go to opted-in managers and administrators. If the opt-in lookup
 * fails, the company inbox still receives the email.
 */
@Component
public class SmtpConsumer {
    private static final Logger log = LoggerFactory.getLogger(SmtpConsumer.class);

    /** What happened to one notification. SKIPPED = mail sending is switched off, nothing was sent. */
    public enum Delivery { SENT, SKIPPED }

    /** Result of the admin test email: category is null when sent, otherwise a safe category (never raw server text). */
    public record TestResult(boolean sent, String category) {}

    private final JdbcTemplate jdbc;
    private final ObjectProvider<JavaMailSender> mailProvider;
    private final Environment environment;
    private final AdminAccounts admins;
    private final String brand;
    private final String from;
    private final String to;
    private final boolean mailEnabled;
    /** Recruiting inbox for job applications; empty = same as inquiry.mail.to. */
    @Value("${careers.mail.to:}")
    private String careersTo = "";

    public SmtpConsumer(
        JdbcTemplate jdbc,
        ObjectProvider<JavaMailSender> mailProvider,
        Environment environment,
        @Value("${brand.name:Cloud Vantage Solutions}") String brand,
        @Value("${inquiry.mail.from:}") String from,
        @Value("${inquiry.mail.to:info@cloudvantagesolutions.com}") String to,
        @Value("${inquiry.mail.enabled:false}") boolean mailEnabled
    ) {
        this.jdbc = jdbc;
        this.mailProvider = mailProvider;
        this.environment = environment;
        this.admins = new AdminAccounts(jdbc);
        this.brand = brand;
        this.from = from;
        this.to = to;
        this.mailEnabled = mailEnabled;
    }

    @PostConstruct
    public void validateConfiguration() {
        boolean isProduction = environment.acceptsProfiles(Profiles.of("production"));
        if (isProduction) {
            if (!mailEnabled) {
                throw new IllegalStateException("Production startup failed: inquiry.mail.enabled must be true in production.");
            }
            if (from == null || from.isBlank()) {
                throw new IllegalStateException("Production startup failed: inquiry.mail.from must be configured.");
            }
            if (to == null || to.isBlank()) {
                throw new IllegalStateException("Production startup failed: inquiry.mail.to must be configured.");
            }
            if (mailProvider.getIfAvailable() == null) {
                throw new IllegalStateException("Production startup failed: JavaMailSender is unavailable (configure spring.mail.host).");
            }
        }
    }

    public boolean mailEnabled() {
        return mailEnabled;
    }

    public String from() {
        return from;
    }

    /** Company inboxes that always receive notifications (inquiries, then applications if different). */
    public List<String> companyInboxes() {
        var list = new ArrayList<String>();
        if (to != null && !to.isBlank()) list.add(to);
        String careers = careersRecipient();
        if (careers != null && !careers.isBlank() && !list.contains(careers)) list.add(careers);
        return list;
    }

    public Delivery deliver(long inquiryId) {
        if (!mailEnabled) {
            // Development / test mode: log-only consumer, no real SMTP sends (plan §4.6). The outbox marks the row SKIPPED.
            log.info("Mail disabled: outbox event for inquiry {} skipped (no email sent).", inquiryId);
            return Delivery.SKIPPED;
        }

        if (from == null || from.isBlank() || to == null || to.isBlank()) {
            throw new IllegalStateException("Cannot deliver inquiry " + inquiryId + ": inquiry.mail.from or inquiry.mail.to address is blank");
        }

        JavaMailSender mail = mailProvider.getIfAvailable();
        if (mail == null) {
            throw new IllegalStateException("Cannot deliver inquiry " + inquiryId + ": JavaMailSender is unavailable");
        }

        var message = jdbc.queryForObject("""
            SELECT BIN_TO_UUID(public_id), inquiry_type, full_name, email, phone, company, message, service_interest, origin_path
            FROM inquiry WHERE id = ?
            """, (rs, row) -> {
                var notification = new SimpleMailMessage();
                try {
                    notification.setFrom(new jakarta.mail.internet.InternetAddress(from, brand, "UTF-8").toString());
                } catch (java.io.UnsupportedEncodingException exception) {
                    throw new IllegalStateException(exception);
                }
                notification.setTo(to);
                // Replying goes straight to the visitor.
                notification.setReplyTo(rs.getString(4));
                notification.setSubject(brand + " inquiry " + rs.getString(1));
                // "Interested in" / "Came from" only when present, so older inquiries render exactly as before.
                String interest = rs.getString(8) == null ? "" : "Interested in: " + rs.getString(8) + "\n";
                String origin = rs.getString(9) == null ? "" : "Came from: " + rs.getString(9) + "\n";
                notification.setText(brand + " website inquiry\n\n" + "Type: %s\n%sName: %s\nEmail: %s\nPhone: %s\nCompany: %s\n%s\n%s"
                    .formatted(rs.getString(2), interest, rs.getString(3), rs.getString(4),
                        java.util.Objects.toString(rs.getString(5), ""), java.util.Objects.toString(rs.getString(6), ""), origin, rs.getString(7)));
                return notification;
            }, inquiryId);

        mail.send(message);
        log.info("Outbox inquiry {} delivered via SMTP.", inquiryId);
        long copiesUntil = System.nanoTime() + COPY_BUDGET_NANOS;
        for (String staff : optedIn(false, to)) {
            if (copyBudgetSpent(copiesUntil, "inquiry", inquiryId)) break;
            var copy = new SimpleMailMessage(message);
            copy.setTo(staff);
            sendCopy(() -> mail.send(copy), "inquiry", inquiryId);
        }
        return Delivery.SENT;
    }

    /**
     * Emails a job application to recruiting with the candidate's CV attached (outbox event
     * JOB_APPLICATION_NOTIFY). Same delivery guarantees as inquiry notifications.
     */
    public Delivery deliverApplication(long applicationId) {
        if (!mailEnabled) {
            log.info("Mail disabled: outbox event for job application {} skipped (no email sent).", applicationId);
            return Delivery.SKIPPED;
        }
        String recipient = careersRecipient();
        if (from == null || from.isBlank() || recipient == null || recipient.isBlank()) {
            throw new IllegalStateException("Cannot deliver job application " + applicationId + ": mail from/to address is blank");
        }
        JavaMailSender mail = mailProvider.getIfAvailable();
        if (mail == null) {
            throw new IllegalStateException("Cannot deliver job application " + applicationId + ": JavaMailSender is unavailable");
        }
        var message = applicationMessage(mail, applicationId, recipient);
        mail.send(message);
        log.info("Outbox job application {} delivered via SMTP.", applicationId);
        long copiesUntil = System.nanoTime() + COPY_BUDGET_NANOS;
        for (String staff : optedIn(true, recipient)) {
            if (copyBudgetSpent(copiesUntil, "job application", applicationId)) break;
            // A copy of the built message: the CV is read from the database once, not once per recipient.
            sendCopy(() -> mail.send(copyTo(message, staff)), "job application", applicationId);
        }
        return Delivery.SENT;
    }

    /** The application email (with the CV attached) addressed to one recipient. */
    private jakarta.mail.internet.MimeMessage applicationMessage(JavaMailSender mail, long applicationId, String recipient) {
        var message = mail.createMimeMessage();
        jdbc.query("""
            SELECT BIN_TO_UUID(public_id), job_title, candidate_name, email, phone, linkedin_url, cover_notes,
                   resume_filename, resume_content_type, resume_data
            FROM job_application WHERE id = ?
            """, rs -> {
                if (!rs.next()) throw new IllegalStateException("Job application " + applicationId + " not found");
                try {
                    var helper = new MimeMessageHelper(message, true, "UTF-8");
                    helper.setFrom(new jakarta.mail.internet.InternetAddress(from, brand, "UTF-8"));
                    helper.setTo(recipient);
                    helper.setReplyTo(rs.getString(4));
                    helper.setSubject(brand + " job application " + rs.getString(1) + ": " + rs.getString(2));
                    helper.setText(brand + " website job application\n\n" + "Position: %s\nName: %s\nEmail: %s\nPhone: %s\nLinkedIn: %s\nReference: %s\n\n%s"
                        .formatted(rs.getString(2), rs.getString(3), rs.getString(4), java.util.Objects.toString(rs.getString(5), ""),
                            java.util.Objects.toString(rs.getString(6), ""), rs.getString(1), java.util.Objects.toString(rs.getString(7), "")));
                    helper.addAttachment(rs.getString(8), new ByteArrayResource(rs.getBytes(10)), rs.getString(9));
                } catch (jakarta.mail.MessagingException | java.io.UnsupportedEncodingException failure) {
                    throw new IllegalStateException(failure);
                }
                return null;
            }, applicationId);
        return message;
    }

    /**
     * Staff copies share one time budget per event, well inside the outbox lease (5 minutes): a hanging
     * mail server can never keep the event claimed long enough for another dispatcher to re-send the
     * company email. Copies left when the budget is spent are skipped and logged.
     */
    static final long COPY_BUDGET_NANOS = java.util.concurrent.TimeUnit.SECONDS.toNanos(120);

    private static boolean copyBudgetSpent(long until, String kind, long id) {
        if (System.nanoTime() - until < 0) return false;
        log.warn("Staff copies of {} {} skipped: the 120 s copy budget is spent (mail server slow).", kind, id);
        return true;
    }

    private static jakarta.mail.internet.MimeMessage copyTo(jakarta.mail.internet.MimeMessage original, String recipient) {
        try {
            var copy = new jakarta.mail.internet.MimeMessage(original);
            copy.setRecipients(jakarta.mail.Message.RecipientType.TO, jakarta.mail.internet.InternetAddress.parse(recipient));
            return copy;
        } catch (jakarta.mail.MessagingException failure) {
            throw new IllegalStateException(failure);
        }
    }

    /** A staff copy is best effort: its failure is logged (category only, no address) and never fails the event. */
    private static void sendCopy(Runnable send, String kind, long id) {
        try {
            send.run();
        } catch (RuntimeException failure) {
            log.warn("Staff copy of {} {} not delivered: category={}", kind, id,
                com.corporate.inquiry.outbox.OutboxDispatcher.classifyError(failure));
        }
    }

    /** One short test message to {@code recipient} (admin panel "Send test email"). Never throws. */
    public TestResult sendTest(String recipient) {
        if (!mailEnabled) return new TestResult(false, "MAIL_DISABLED");
        if (recipient == null || recipient.isBlank()) return new TestResult(false, "NO_RECIPIENT");
        JavaMailSender mail = mailProvider.getIfAvailable();
        if (mail == null || from == null || from.isBlank()) return new TestResult(false, "NOT_CONFIGURED");
        try {
            var message = new SimpleMailMessage();
            message.setFrom(new jakarta.mail.internet.InternetAddress(from, brand, "UTF-8").toString());
            message.setTo(recipient);
            message.setSubject(brand + " admin panel: SMTP test");
            message.setText("This is a test email from the " + brand + " admin panel.\n\n"
                + "If you can read it, notification emails for contact inquiries and career applications can be delivered.\n");
            mail.send(message);
            log.info("SMTP test email sent.");
            return new TestResult(true, null);
        } catch (RuntimeException | java.io.UnsupportedEncodingException failure) {
            String category = com.corporate.inquiry.outbox.OutboxDispatcher.classifyError(failure);
            log.warn("SMTP test email failed: category={}", category);
            return new TestResult(false, category);
        }
    }

    private String careersRecipient() {
        return careersTo == null || careersTo.isBlank() ? to : careersTo;
    }

    /** Opted-in admin addresses (deduplicated, without the company inbox). Lookup problems never block the email. */
    private List<String> optedIn(boolean applications, String primary) {
        try {
            Set<String> unique = new LinkedHashSet<>();
            List<String> emails = admins.notificationEmails(applications);
            if (emails != null) {
                for (String email : emails) {
                    if (email != null && !email.isBlank() && !email.equalsIgnoreCase(primary)) unique.add(email.toLowerCase(Locale.ROOT));
                }
            }
            return List.copyOf(unique);
        } catch (RuntimeException failure) {
            log.warn("Opt-in recipient lookup failed (company inbox still notified): category={}", failure.getClass().getSimpleName());
            return List.of();
        }
    }
}
