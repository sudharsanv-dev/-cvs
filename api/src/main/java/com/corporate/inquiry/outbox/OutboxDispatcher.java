package com.corporate.inquiry.outbox;

import com.corporate.inquiry.notification.SmtpConsumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "inquiry.outbox.enabled", havingValue = "true", matchIfMissing = true)
public class OutboxDispatcher {
    private static final Logger log = LoggerFactory.getLogger(OutboxDispatcher.class);

    private final OutboxRepository outbox;
    private final SmtpConsumer smtp;

    public OutboxDispatcher(OutboxRepository outbox, SmtpConsumer smtp) {
        this.outbox = outbox;
        this.smtp = smtp;
    }

    /**
     * Claim-one-deliver-one pattern: each iteration claims a single row, delivers it,
     * and loops. This guarantees delivery of any single event cannot outlive the
     * 5-minute lease (worst-case single delivery = 40s << 300s lease).
     * Stops on first delivery failure to avoid masking persistent SMTP issues.
     */
    @Scheduled(fixedDelayString = "${inquiry.outbox.delay-ms:10000}")
    public void dispatch() {
        var row = outbox.claimOne();
        while (row != null) {
            SmtpConsumer.Delivery delivery;
            try {
                delivery = OutboxRepository.JOB_APPLICATION_EMAIL.equals(row.eventType())
                    ? smtp.deliverApplication(row.aggregateId()) : smtp.deliver(row.aggregateId());
            } catch (RuntimeException deliveryFailure) {
                String safeCategory = classifyError(deliveryFailure);
                log.warn("Delivery failed for outbox event id={} aggregateId={}: category={}",
                    row.id(), row.aggregateId(), safeCategory);
                outbox.failed(row, safeCategory);
                return; // Stop on first failure to avoid masking persistent SMTP issues
            }
            if (delivery == SmtpConsumer.Delivery.SKIPPED) {
                // Mail sending is off: record that honestly (the admin panel shows "Not sent (mail disabled)").
                outbox.skipped(row);
            } else if (!outbox.sent(row)) {
                log.warn("Lease lost after successful delivery for event id={} aggregateId={} — " +
                    "at-least-once semantics: recipient may receive a duplicate.",
                    row.id(), row.aggregateId());
            }
            row = outbox.claimOne();
        }
    }

    /**
     * Map delivery exceptions to allowlisted, safe diagnostic categories.
     * Prevents raw recipient addresses, message text, or credentials from leaking into the database.
     */
    public static String classifyError(Throwable t) {
        if (t == null) return "UNKNOWN_FAILURE";
        // The whole cause chain: Spring wraps the SMTP server's reply inside MailSendException / MessagingException.
        var msgs = new StringBuilder();
        var classes = new StringBuilder();
        for (Throwable c = t; c != null && msgs.length() < 4000; c = c.getCause() == c ? null : c.getCause()) {
            if (c.getMessage() != null) msgs.append(c.getMessage()).append(' ');
            classes.append(c.getClass().getName()).append(' ');
        }
        String msg = msgs.toString().toLowerCase();
        String cls = classes.toString().toLowerCase();

        // Server requires an encrypted connection, e.g. Amazon SES: "530 Must issue a STARTTLS command first".
        if (msg.contains("starttls") || (msg.contains("530") && !msg.contains("auth"))) {
            return "TLS_REQUIRED";
        }
        if (cls.contains("authentication") || msg.contains("authentication") || msg.contains("535") || msg.contains("530")
                || msg.contains("credential") || msg.contains("no password specified")) {
            return "AUTHENTICATION_FAILED";
        }
        if (msg.contains("connection refused") || cls.contains("unknownhostexception")) {
            return "MAIL_SERVER_UNAVAILABLE";
        }
        if (cls.contains("sockettimeout") || cls.contains("connectexception") || msg.contains("timeout") || msg.contains("timed out")) {
            return "CONNECTION_TIMEOUT";
        }
        if (cls.contains("sendfailed") || msg.contains("550") || msg.contains("553") || msg.contains("recipient") || msg.contains("invalid address")) {
            return "RECIPIENT_REJECTED";
        }
        if (msg.contains("421") || msg.contains("450") || msg.contains("451") || msg.contains("452") || msg.contains("rate limit") || msg.contains("quota")) {
            return "RATE_LIMITED";
        }
        if (cls.contains("mailserverexception") || cls.contains("nosuchproviderexception") || msg.contains("unavailable") || msg.contains("connection refused")) {
            return "MAIL_SERVER_UNAVAILABLE";
        }
        return "DELIVERY_ERROR";
    }
}
