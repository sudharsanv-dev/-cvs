package com.corporate.inquiry.notification;

import jakarta.annotation.PostConstruct;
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

@Component
public class SmtpConsumer {
    private static final Logger log = LoggerFactory.getLogger(SmtpConsumer.class);

    private final JdbcTemplate jdbc;
    private final ObjectProvider<JavaMailSender> mailProvider;
    private final Environment environment;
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

    public void deliver(long inquiryId) {
        if (!mailEnabled) {
            // Development / test mode: log-only consumer, no real SMTP sends (plan §4.6)
            log.info("Local/test mode: outbox event for inquiry {} processed (no real email dispatched).", inquiryId);
            return;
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
    }

    /**
     * Emails a job application to recruiting with the candidate's CV attached (outbox event
     * JOB_APPLICATION_NOTIFY). Same delivery guarantees as inquiry notifications.
     */
    public void deliverApplication(long applicationId) {
        if (!mailEnabled) {
            log.info("Local/test mode: outbox event for job application {} processed (no real email dispatched).", applicationId);
            return;
        }
        String recipient = careersTo == null || careersTo.isBlank() ? to : careersTo;
        if (from == null || from.isBlank() || recipient == null || recipient.isBlank()) {
            throw new IllegalStateException("Cannot deliver job application " + applicationId + ": mail from/to address is blank");
        }
        JavaMailSender mail = mailProvider.getIfAvailable();
        if (mail == null) {
            throw new IllegalStateException("Cannot deliver job application " + applicationId + ": JavaMailSender is unavailable");
        }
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
        mail.send(message);
        log.info("Outbox job application {} delivered via SMTP.", applicationId);
    }
}
