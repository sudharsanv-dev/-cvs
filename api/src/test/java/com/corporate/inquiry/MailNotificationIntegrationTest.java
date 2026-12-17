package com.corporate.inquiry;

import com.corporate.inquiry.admin.AdminAccounts;
import com.corporate.inquiry.admin.AdminRole;
import com.corporate.inquiry.common.RateLimiter;
import com.corporate.inquiry.notification.SmtpConsumer;
import com.corporate.inquiry.outbox.OutboxRepository;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Notification emails with mail enabled (JavaMailSender mocked): Reply-To, opted-in admin
 * recipients, the SKIPPED outbox status, and the ADMIN-only SMTP status / test email endpoints.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "inquiry.mail.enabled=true",
    "inquiry.mail.from=website@example.com",
    "inquiry.mail.to=sales@example.com",
    "careers.mail.to=recruiting@example.com",
    "spring.mail.username=smtp-user",
    "spring.mail.password=smtp-secret-value"
})
@AutoConfigureMockMvc
class MailNotificationIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired SmtpConsumer smtp;
    @Autowired OutboxRepository outbox;
    @Autowired AdminAccounts accounts;
    @Autowired RateLimiter rateLimiter;
    @MockitoBean JavaMailSender mail;

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry_activity");
        sql.update("DELETE FROM inquiry");
        sql.update("DELETE FROM admin_audit_log");
        sql.update("DELETE FROM admin_user");
        rateLimiter.clear();
    }

    void person(String email, AdminRole role, boolean inquiries, boolean applications, boolean active) {
        var a = accounts.createPassword(email, email, role, "$2a$04$abcdefghijklmnopqrstuuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0", false);
        accounts.updateNotifications(a.id(), inquiries, applications);
        if (!active) accounts.updateActive(a.id(), false);
    }

    static RequestPostProcessor as(String... roles) {
        var authorities = new SimpleGrantedAuthority[roles.length];
        for (int i = 0; i < roles.length; i++) authorities[i] = new SimpleGrantedAuthority("ROLE_" + roles[i]);
        return oidcLogin().idToken(t -> t.subject("mail-admin").claim("name", "Mail Admin").claim("email", "mail.admin@example.com"))
            .authorities(authorities);
    }

    @Test
    void inquiryEmailRepliesToTheVisitorAndCopiesOptedInAdmins() throws Exception {
        person("staff.optin@example.com", AdminRole.STAFF, true, false, true);
        person("admin.optout@example.com", AdminRole.ADMIN, false, false, true);
        person("gone@example.com", AdminRole.MANAGER, true, true, false);
        person("SALES@example.com", AdminRole.ADMIN, true, true, true); // same as the company inbox: not duplicated
        mvc.perform(post("/api/v1/inquiries").contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .content("""
                    {"inquiryType":"Other","fullName":"Reply Visitor","email":"reply.visitor@example.com",
                     "message":"Hello","privacyAccepted":true,"privacyNoticeVersion":"2026-11"}"""))
            .andExpect(status().isCreated());
        long id = sql.queryForObject("SELECT id FROM inquiry", Long.class);

        assertThat(smtp.deliver(id)).isEqualTo(SmtpConsumer.Delivery.SENT);
        // The company inbox gets its own message first; each opted-in admin gets a separate copy.
        var captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mail, times(2)).send(captor.capture());
        var company = captor.getAllValues().get(0);
        assertThat(company.getTo()).containsExactly("sales@example.com");
        assertThat(company.getBcc()).isNull();
        assertThat(company.getReplyTo()).isEqualTo("reply.visitor@example.com");
        var copy = captor.getAllValues().get(1);
        assertThat(copy.getTo()).containsExactly("staff.optin@example.com");
        assertThat(copy.getReplyTo()).isEqualTo("reply.visitor@example.com");
        assertThat(copy.getText()).isEqualTo(company.getText());
    }

    @Test
    void aRejectedStaffAddressNeverBlocksTheCompanyEmail() throws Exception {
        person("bounces@example.com", AdminRole.STAFF, true, false, true);
        mvc.perform(post("/api/v1/inquiries").contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .content("""
                    {"inquiryType":"Other","fullName":"Reply Visitor","email":"reply.visitor@example.com",
                     "message":"Hello","privacyAccepted":true,"privacyNoticeVersion":"2026-11"}"""))
            .andExpect(status().isCreated());
        long id = sql.queryForObject("SELECT id FROM inquiry", Long.class);
        doAnswer(invocation -> {
            SimpleMailMessage m = invocation.getArgument(0);
            if (m.getTo() != null && java.util.Arrays.asList(m.getTo()).contains("bounces@example.com")) {
                throw new org.springframework.mail.MailSendException("550 mailbox unavailable");
            }
            return null;
        }).when(mail).send(any(SimpleMailMessage.class));

        // The staff copy fails, but the event counts as SENT, so the company inbox is not emailed again.
        assertThat(smtp.deliver(id)).isEqualTo(SmtpConsumer.Delivery.SENT);
        verify(mail, times(2)).send(any(SimpleMailMessage.class));
    }

    @Test
    void administratorsRequeueFailedAndSkippedNotifications() throws Exception {
        sql.update("""
            INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload, status, attempts, last_error)
            VALUES ('Inquiry', 1, 'INQUIRY_EMAIL_NOTIFY', '{}', 'FAILED', 9, 'DELIVERY_FAILED'),
                   ('Inquiry', 2, 'INQUIRY_EMAIL_NOTIFY', '{}', 'SKIPPED', 0, 'MAIL_DISABLED'),
                   ('Inquiry', 3, 'INQUIRY_EMAIL_NOTIFY', '{}', 'SENT', 1, NULL)
            """);
        mvc.perform(post("/api/v1/admin/mail/replay").with(as("STAFF", "MANAGER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/mail/replay").with(as("STAFF", "MANAGER", "ADMIN"))).andExpect(status().isForbidden()); // no CSRF

        mvc.perform(post("/api/v1/admin/mail/replay").with(as("STAFF", "MANAGER", "ADMIN")).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.replayed").value(1));
        assertThat(sql.queryForList("SELECT status FROM outbox_event ORDER BY aggregate_id", String.class))
            .containsExactly("PENDING", "SKIPPED", "SENT");
        assertThat(sql.queryForObject("SELECT attempts FROM outbox_event WHERE aggregate_id = 1", Integer.class)).isZero();

        mvc.perform(post("/api/v1/admin/mail/replay").param("includeSkipped", "true").with(as("STAFF", "MANAGER", "ADMIN")).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.replayed").value(1));
        assertThat(sql.queryForList("SELECT status FROM outbox_event ORDER BY aggregate_id", String.class))
            .containsExactly("PENDING", "PENDING", "SENT");
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'MAIL_REPLAY'", Integer.class)).isEqualTo(2);
    }

    @Test
    void skippedRowsAreCountedAndShownToAdmins() throws Exception {
        sql.update("""
            INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload, status, attempts)
            VALUES ('Inquiry', 1, 'INQUIRY_EMAIL_NOTIFY', '{}', 'PENDING', 0)
            """);
        var row = outbox.claimOne();
        assertThat(outbox.skipped(row)).isTrue();
        assertThat(sql.queryForObject("SELECT status FROM outbox_event", String.class)).isEqualTo("SKIPPED");
        assertThat(outbox.claimOne()).isNull();

        mvc.perform(get("/api/v1/admin/mail/status").with(as("STAFF", "MANAGER", "ADMIN")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.enabled").value(true))
            .andExpect(jsonPath("$.from").value("website@example.com"))
            .andExpect(jsonPath("$.companyInboxes[0]").value("sales@example.com"))
            .andExpect(jsonPath("$.companyInboxes[1]").value("recruiting@example.com"))
            .andExpect(jsonPath("$.skipped").value(1))
            .andExpect(jsonPath("$.pending").value(0))
            // Credentials are never part of the readout.
            .andExpect(r -> assertThat(r.getResponse().getContentAsString()).doesNotContain("smtp-user", "smtp-secret-value"));
    }

    @Test
    void onlyAdministratorsSeeMailSettingsAndSendTests() throws Exception {
        mvc.perform(get("/api/v1/admin/mail/status").with(as("STAFF", "MANAGER"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/mail/test").with(as("STAFF", "MANAGER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/mail/test").with(as("STAFF", "MANAGER", "ADMIN"))).andExpect(status().isForbidden()); // no CSRF

        mvc.perform(post("/api/v1/admin/mail/test").with(as("STAFF", "MANAGER", "ADMIN")).with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sent").value(true))
            .andExpect(jsonPath("$.recipient").value("mail.admin@example.com"));
        verify(mail).send(any(SimpleMailMessage.class));

        doThrow(new org.springframework.mail.MailAuthenticationException("535 Authentication Credentials Invalid"))
            .when(mail).send(any(SimpleMailMessage.class));
        mvc.perform(post("/api/v1/admin/mail/test").with(as("STAFF", "MANAGER", "ADMIN")).with(csrf()))
            .andExpect(jsonPath("$.sent").value(false))
            .andExpect(jsonPath("$.category").value("AUTHENTICATION_FAILED"));
        mvc.perform(get("/api/v1/admin/mail/status").with(as("STAFF", "MANAGER", "ADMIN")))
            .andExpect(jsonPath("$.lastFailureCategory").value("AUTHENTICATION_FAILED"))
            .andExpect(jsonPath("$.lastSuccessAt").exists());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'MAIL_TEST'", Integer.class)).isEqualTo(2);
    }
}
