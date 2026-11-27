package com.corporate.inquiry;

import com.corporate.inquiry.notification.SmtpConsumer;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Objects;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SuppressWarnings("unchecked")
class SmtpConsumerTest {

    @Test
    void productionStartupFailsWhenMailDisabled() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "inquiry@example.com", "leads@example.com", false
        );

        assertThatThrownBy(consumer::validateConfiguration)
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("inquiry.mail.enabled must be true in production");
    }

    @Test
    void productionStartupFailsWhenFromAddressIsBlank() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "   ", "leads@example.com", true
        );

        assertThatThrownBy(consumer::validateConfiguration)
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("inquiry.mail.from must be configured");
    }

    @Test
    void productionStartupFailsWhenToAddressIsBlank() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "inquiry@example.com", "", true
        );

        assertThatThrownBy(consumer::validateConfiguration)
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("inquiry.mail.to must be configured");
    }

    @Test
    void productionStartupFailsWhenJavaMailSenderUnavailable() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(null);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "inquiry@example.com", "leads@example.com", true
        );

        assertThatThrownBy(consumer::validateConfiguration)
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("JavaMailSender is unavailable");
    }

    @Test
    void productionStartupPassesWhenFullyConfigured() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(true);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mock(JavaMailSender.class));

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "inquiry@example.com", "leads@example.com", true
        );

        consumer.validateConfiguration(); // Must not throw
    }

    @Test
    void nonProductionAllowsMailDisabledForDevMode() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(false);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "", "", false
        );

        consumer.validateConfiguration(); // Must not throw in local/dev/test mode
        consumer.deliver(123L); // Log-only no-op, must not throw
    }

    @Test
    void productionDeliveryThrowsWhenAddressesBlank() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(false);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

        var consumer = new SmtpConsumer(
            mock(JdbcTemplate.class), provider, env, "Cloud Vantage",
            "", "leads@example.com", true
        );

        assertThatThrownBy(() -> consumer.deliver(123L))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("blank");
    }

    @Test
    void productionDeliveryThrowsWhenJavaMailSenderFails() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(false);

        JavaMailSender mailSender = mock(JavaMailSender.class);
        doThrow(new MailSendException("SMTP connection refused"))
            .when(mailSender).send(any(SimpleMailMessage.class));

        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        SimpleMailMessage testMessage = new SimpleMailMessage();
        testMessage.setTo("leads@example.com");
        testMessage.setSubject("Test");
        testMessage.setText("Test Body");

        when(jdbc.queryForObject(anyString(), any(RowMapper.class), eq(100L)))
            .thenReturn(testMessage);

        var consumer = new SmtpConsumer(
            jdbc, provider, env, "Cloud Vantage",
            "inquiry@example.com", "leads@example.com", true
        );

        assertThatThrownBy(() -> consumer.deliver(100L))
            .isInstanceOf(MailSendException.class)
            .hasMessageContaining("SMTP connection refused");
    }

    @Test
    void successfulDeliverySendsExpectedMessage() {
        Environment env = mock(Environment.class);
        when(env.acceptsProfiles(any(Profiles.class))).thenReturn(false);

        JavaMailSender mailSender = mock(JavaMailSender.class);
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(mailSender);

        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        SimpleMailMessage testMessage = new SimpleMailMessage();
        testMessage.setTo("leads@example.com");
        testMessage.setSubject("Cloud Vantage inquiry 0000-0000");
        testMessage.setText("Inquiry details");

        when(jdbc.queryForObject(anyString(), any(RowMapper.class), eq(200L)))
            .thenReturn(testMessage);

        var consumer = new SmtpConsumer(
            jdbc, provider, env, "Cloud Vantage",
            "inquiry@example.com", "leads@example.com", true
        );

        consumer.deliver(200L);

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());
        assertThat(Objects.requireNonNull(captor.getValue().getTo())[0]).isEqualTo("leads@example.com");
    }
}
