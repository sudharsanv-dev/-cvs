package com.corporate.inquiry;

import com.corporate.inquiry.notification.SmtpConsumer;
import com.corporate.inquiry.outbox.OutboxDispatcher;
import com.corporate.inquiry.outbox.OutboxRepository;
import jakarta.mail.MessagingException;
import java.net.ConnectException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** SMTP classification, SKIPPED outbox status, auth defaults and the test email (no database). */
@SuppressWarnings("unchecked")
class MailDeliveryUnitTest {
    @Test
    void smtpErrorsAreClassifiedIncludingStarttls() {
        var ses530 = new MailSendException("Failed messages", new MessagingException("530 Must issue a STARTTLS command first"));
        assertThat(OutboxDispatcher.classifyError(ses530)).isEqualTo("TLS_REQUIRED");
        assertThat(OutboxDispatcher.classifyError(new MessagingException("530 5.7.0 Authentication required"))).isEqualTo("AUTHENTICATION_FAILED");
        assertThat(OutboxDispatcher.classifyError(new MailAuthenticationException("535 bad credentials"))).isEqualTo("AUTHENTICATION_FAILED");
        assertThat(OutboxDispatcher.classifyError(new MailSendException("Mail server connection failed",
            new MessagingException("Couldn't connect", new ConnectException("Connection refused"))))).isEqualTo("MAIL_SERVER_UNAVAILABLE");
        assertThat(OutboxDispatcher.classifyError(new MailSendException("554 Message rejected"))).isEqualTo("DELIVERY_ERROR");
    }

    @Test
    void mailDisabledMarksTheOutboxRowSkippedNotSent() {
        var outbox = mock(OutboxRepository.class);
        var smtp = mock(SmtpConsumer.class);
        var row = new OutboxRepository.Claim(7, 42, 1);
        when(outbox.claimOne()).thenReturn(row, (OutboxRepository.Claim) null);
        when(smtp.deliver(42)).thenReturn(SmtpConsumer.Delivery.SKIPPED);

        new OutboxDispatcher(outbox, smtp).dispatch();

        verify(outbox).skipped(row);
        verify(outbox, never()).sent(any());
    }

    @Test
    void disabledConsumerReportsSkipped() {
        var env = mock(Environment.class);
        var consumer = new SmtpConsumer(mock(JdbcTemplate.class), mock(ObjectProvider.class), env, "Cloud Vantage", "", "", false);
        assertThat(consumer.deliver(1)).isEqualTo(SmtpConsumer.Delivery.SKIPPED);
        assertThat(consumer.deliverApplication(1)).isEqualTo(SmtpConsumer.Delivery.SKIPPED);
        assertThat(consumer.sendTest("admin@example.com")).isEqualTo(new SmtpConsumer.TestResult(false, "MAIL_DISABLED"));
    }

    @Test
    void testEmailGoesToTheAdminAndFailuresAreCategorised() {
        var sender = mock(JavaMailSender.class);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        var consumer = new SmtpConsumer(mock(JdbcTemplate.class), provider, mock(Environment.class), "Cloud Vantage",
            "website@example.com", "leads@example.com", true);

        assertThat(consumer.sendTest("admin@example.com").sent()).isTrue();
        var captor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(captor.capture());
        assertThat(captor.getValue().getTo()).containsExactly("admin@example.com");

        doThrow(new MailSendException("x", new MessagingException("530 Must issue a STARTTLS command first"))).when(sender).send(any(SimpleMailMessage.class));
        assertThat(consumer.sendTest("admin@example.com")).isEqualTo(new SmtpConsumer.TestResult(false, "TLS_REQUIRED"));
        assertThat(consumer.sendTest(null)).isEqualTo(new SmtpConsumer.TestResult(false, "NO_RECIPIENT"));
    }

    @Test
    void smtpAuthIsOnlyUsedWithAUsername() throws Exception {
        var anonymous = new JavaMailSenderImpl();
        anonymous.getJavaMailProperties().setProperty("mail.smtp.auth", "true");
        apply(anonymous);
        assertThat(anonymous.getJavaMailProperties().getProperty("mail.smtp.auth")).isEqualTo("false");

        var ses = new JavaMailSenderImpl();
        ses.setUsername("AKIAEXAMPLE");
        ses.getJavaMailProperties().setProperty("mail.smtp.auth", "true");
        apply(ses);
        assertThat(ses.getJavaMailProperties().getProperty("mail.smtp.auth")).isEqualTo("true");
    }

    /** Audit SEC-F06: the production profile refuses to start unless STARTTLS is required. */
    @Test
    void productionStartupFailsWhenStarttlsIsNotRequired() {
        var plain = new JavaMailSenderImpl();
        assertThatThrownBy(() -> apply(plain, true))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("SMTP_STARTTLS_REQUIRED must be true");

        var optional = new JavaMailSenderImpl();
        optional.getJavaMailProperties().setProperty("mail.smtp.starttls.required", "false");
        assertThatThrownBy(() -> apply(optional, true)).isInstanceOf(IllegalStateException.class);

        var required = new JavaMailSenderImpl();
        required.getJavaMailProperties().setProperty("mail.smtp.starttls.required", "true");
        assertThatCode(() -> apply(required, true)).doesNotThrowAnyException();
        // Local and test profiles keep working with a capture sink that has no STARTTLS.
        assertThatCode(() -> apply(new JavaMailSenderImpl(), false)).doesNotThrowAnyException();
    }

    private static void apply(JavaMailSenderImpl sender) throws Exception {
        apply(sender, false);
    }

    private static void apply(JavaMailSenderImpl sender, boolean production) {
        var environment = mock(Environment.class);
        when(environment.acceptsProfiles(any(Profiles.class))).thenReturn(production);
        var settings = new com.corporate.inquiry.notification.MailSenderSettings(environment);
        settings.postProcessAfterInitialization(sender, "mailSender");
    }
}
