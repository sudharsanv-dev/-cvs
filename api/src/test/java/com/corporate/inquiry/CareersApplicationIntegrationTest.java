package com.corporate.inquiry;

import com.corporate.inquiry.common.RateLimiter;
import com.corporate.inquiry.notification.SmtpConsumer;
import com.corporate.inquiry.outbox.OutboxRepository;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.MimeMessage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Online job applications (POST /api/v1/careers/apply) against the isolated test database. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "inquiry.mail.enabled=true",
    "inquiry.mail.from=website@example.com",
    "inquiry.mail.to=info@example.com",
    "careers.mail.to=careers@example.com"
})
@AutoConfigureMockMvc
class CareersApplicationIntegrationTest {
    static final String JOB = "senior-hcm-functional-consultant";
    static final byte[] PDF = "%PDF-1.7\n1 0 obj << >> endobj\n%%EOF".getBytes(StandardCharsets.US_ASCII);

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired ObjectMapper json;
    @Autowired RateLimiter rateLimiter;
    @Autowired OutboxRepository outbox;
    @Autowired SmtpConsumer smtp;
    @MockitoBean JavaMailSender mail;

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM job_application");
        rateLimiter.clear();
    }

    static byte[] docx(boolean withDocument) throws Exception {
        var out = new ByteArrayOutputStream();
        try (var zip = new ZipOutputStream(out)) {
            zip.putNextEntry(new ZipEntry("[Content_Types].xml"));
            zip.write("<Types/>".getBytes(StandardCharsets.UTF_8));
            if (withDocument) {
                zip.putNextEntry(new ZipEntry("word/document.xml"));
                zip.write("<w:document/>".getBytes(StandardCharsets.UTF_8));
            }
        }
        return out.toByteArray();
    }

    MockMultipartHttpServletRequestBuilder apply(String key, MockMultipartFile resume) {
        return apply(key, resume, java.util.Map.of());
    }

    /** A valid application; `overrides` replaces individual fields. */
    MockMultipartHttpServletRequestBuilder apply(String key, MockMultipartFile resume, java.util.Map<String, String> overrides) {
        var fields = new java.util.LinkedHashMap<String, String>();
        fields.put("jobSlug", JOB);
        fields.put("candidateName", "Test Candidate");
        fields.put("email", "Candidate@Example.com");
        fields.put("phone", "+974 5555 0000");
        fields.put("linkedinUrl", "https://www.linkedin.com/in/test-candidate");
        fields.put("coverNotes", "Ten years of Core HR and payroll implementations.");
        fields.put("privacyAccepted", "true");
        fields.put("privacyNoticeVersion", "2026-11");
        fields.put("sourcePath", "/careers");
        fields.putAll(overrides);
        var request = multipart("/api/v1/careers/apply");
        // A real servlet container sets the servlet path; MockMvc doesn't, and IntakeFilter matches on it.
        request.servletPath("/api/v1/careers/apply");
        if (resume != null) request.file(resume);
        fields.forEach(request::param);
        request.header("Idempotency-Key", key);
        return request;
    }

    static MockMultipartFile pdf() {
        return new MockMultipartFile("resume", "Test Candidate CV.pdf", "application/pdf", PDF);
    }

    String reference(org.springframework.test.web.servlet.MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString()).get("applicationReference").asString();
    }

    @Test
    void validPdfApplicationIsStoredAndQueuedForRecruiting() throws Exception {
        var result = mvc.perform(apply(UUID.randomUUID().toString(), pdf())).andExpect(status().isCreated()).andReturn();
        String ref = reference(result);
        var row = sql.queryForMap("""
            SELECT BIN_TO_UUID(public_id) ref, job_slug, job_title, email, resume_filename, resume_content_type, resume_size, status
            FROM job_application""");
        assertThat(row).containsEntry("ref", ref).containsEntry("job_slug", JOB)
            .containsEntry("job_title", "Senior Oracle Fusion HCM Functional Consultant (Core HR & Payroll)")
            .containsEntry("email", "candidate@example.com")
            .containsEntry("resume_filename", "Test Candidate CV.pdf")
            .containsEntry("resume_content_type", "application/pdf")
            .containsEntry("status", "NEW");
        assertThat(((Number) row.get("resume_size")).intValue()).isEqualTo(PDF.length);
        var claim = outbox.claimOne();
        assertThat(claim.eventType()).isEqualTo(OutboxRepository.JOB_APPLICATION_EMAIL);
    }

    @Test
    void wordDocumentsAreAccepted() throws Exception {
        var cv = new MockMultipartFile("resume", "cv.docx", "application/octet-stream", docx(true));
        mvc.perform(apply(UUID.randomUUID().toString(), cv)).andExpect(status().isCreated());
        assertThat(sql.queryForObject("SELECT resume_content_type FROM job_application", String.class))
            .isEqualTo("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    }

    @Test
    void filesThatAreNotReallyPdfOrWordAreRejected() throws Exception {
        var exe = new MockMultipartFile("resume", "cv.pdf", "application/pdf", "MZ\u0090\u0000 not a pdf".getBytes(StandardCharsets.ISO_8859_1));
        mvc.perform(apply(UUID.randomUUID().toString(), exe)).andExpect(status().is(422));
        var zip = new MockMultipartFile("resume", "cv.docx", "application/octet-stream", docx(false));
        mvc.perform(apply(UUID.randomUUID().toString(), zip)).andExpect(status().is(422));
        var renamed = new MockMultipartFile("resume", "cv.exe", "application/pdf", PDF);
        mvc.perform(apply(UUID.randomUUID().toString(), renamed)).andExpect(status().is(422));
        mvc.perform(apply(UUID.randomUUID().toString(), null)).andExpect(status().isBadRequest());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isZero();
    }

    @Test
    void oversizedCvIsRejected() throws Exception {
        byte[] big = Arrays.copyOf(PDF, 5 * 1024 * 1024 + 1);
        var cv = new MockMultipartFile("resume", "cv.pdf", "application/pdf", big);
        mvc.perform(apply(UUID.randomUUID().toString(), cv)).andExpect(status().isPayloadTooLarge());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isZero();
    }

    @Test
    void invalidFieldsAndUnknownPositionsAreRejected() throws Exception {
        mvc.perform(apply(UUID.randomUUID().toString(), pdf(), java.util.Map.of("jobSlug", "astronaut"))).andExpect(status().is(422));
        mvc.perform(apply(UUID.randomUUID().toString(), pdf(), java.util.Map.of("privacyAccepted", "false"))).andExpect(status().isBadRequest());
        mvc.perform(apply(UUID.randomUUID().toString(), pdf(), java.util.Map.of("linkedinUrl", "http://evil.example/x"))).andExpect(status().isBadRequest());
        mvc.perform(apply(UUID.randomUUID().toString(), pdf(), java.util.Map.of("email", "not-an-email"))).andExpect(status().isBadRequest());
        mvc.perform(apply("not-a-uuid", pdf())).andExpect(status().isBadRequest());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isZero();
    }

    @Test
    void closedOpeningsNoLongerAcceptApplications() throws Exception {
        // Audit R-06: a position deactivated in the admin panel must not fall back to careers.jobs.* properties.
        sql.update("UPDATE job_opening SET active = 0 WHERE slug = ?", JOB);
        try {
            mvc.perform(apply(UUID.randomUUID().toString(), pdf())).andExpect(status().is(422));
            assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isZero();
        } finally {
            sql.update("UPDATE job_opening SET active = 1 WHERE slug = ?", JOB);
        }
        mvc.perform(apply(UUID.randomUUID().toString(), pdf())).andExpect(status().isCreated());
    }

    @Test
    void honeypotIsAbsorbedSilently() throws Exception {
        mvc.perform(apply(UUID.randomUUID().toString(), pdf(), java.util.Map.of("website", "http://spam.example"))).andExpect(status().isCreated());
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isZero();
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class)).isZero();
    }

    @Test
    void retriesWithTheSameKeyDoNotCreateDuplicates() throws Exception {
        String key = UUID.randomUUID().toString();
        String first = reference(mvc.perform(apply(key, pdf())).andExpect(status().isCreated()).andReturn());
        String second = reference(mvc.perform(apply(key, pdf())).andExpect(status().isCreated()).andReturn());
        assertThat(second).isEqualTo(first);
        mvc.perform(apply(key, pdf(), java.util.Map.of("coverNotes", "Something else"))).andExpect(status().is(422));
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class)).isEqualTo(1);
    }

    @Test
    void replayAfterTheOpeningWasClosedReturnsTheOriginalReceipt() throws Exception {
        String key = UUID.randomUUID().toString();
        String first = reference(mvc.perform(apply(key, pdf())).andExpect(status().isCreated()).andReturn());
        sql.update("UPDATE job_opening SET active = 0 WHERE slug = ?", JOB);
        try {
            // Same key + same payload: the original receipt, although the role is closed now.
            String replayed = reference(mvc.perform(apply(key, pdf())).andExpect(status().isCreated()).andReturn());
            assertThat(replayed).isEqualTo(first);
            // A new key to the closed role still fails with the closed-role error.
            mvc.perform(apply(UUID.randomUUID().toString(), pdf())).andExpect(status().is(422))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.detail").value("Unknown position."));
        } finally {
            sql.update("UPDATE job_opening SET active = 1 WHERE slug = ?", JOB);
        }
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class)).isEqualTo(1);
    }

    @Test
    void changedPayloadWithTheSameKeyIsRejectedEvenAfterTheOpeningWasClosed() throws Exception {
        String key = UUID.randomUUID().toString();
        mvc.perform(apply(key, pdf())).andExpect(status().isCreated());
        mvc.perform(apply(key, pdf(), java.util.Map.of("coverNotes", "Something else"))).andExpect(status().is(422))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.detail")
                .value("Idempotency key belongs to a different application."));
        sql.update("UPDATE job_opening SET active = 0 WHERE slug = ?", JOB);
        try {
            mvc.perform(apply(key, pdf(), java.util.Map.of("coverNotes", "Something else"))).andExpect(status().is(422))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.detail")
                    .value("Idempotency key belongs to a different application."));
        } finally {
            sql.update("UPDATE job_opening SET active = 1 WHERE slug = ?", JOB);
        }
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class)).isEqualTo(1);
    }

    @Test
    void concurrentAttemptsWithTheSameKeyStoreExactlyOneApplication() throws Exception {
        String key = UUID.randomUUID().toString();
        int callers = 4;
        var ready = new java.util.concurrent.CountDownLatch(callers);
        var go = new java.util.concurrent.CountDownLatch(1);
        var pool = java.util.concurrent.Executors.newFixedThreadPool(callers);
        try {
            var futures = new java.util.ArrayList<java.util.concurrent.Future<org.springframework.test.web.servlet.MvcResult>>();
            for (int i = 0; i < callers; i++) {
                futures.add(pool.submit(() -> {
                    ready.countDown();
                    go.await();
                    return mvc.perform(apply(key, pdf())).andReturn();
                }));
            }
            ready.await();
            go.countDown();
            var references = new java.util.HashSet<String>();
            for (var future : futures) {
                var result = future.get(60, java.util.concurrent.TimeUnit.SECONDS);
                assertThat(result.getResponse().getStatus()).isEqualTo(201);
                references.add(reference(result));
            }
            assertThat(references).hasSize(1); // every caller gets the same receipt
        } finally {
            pool.shutdownNow();
        }
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM job_application", Integer.class)).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class)).isEqualTo(1);
    }

    @Test
    void foreignOriginsAndNonMultipartBodiesAreRejected() throws Exception {
        mvc.perform(apply(UUID.randomUUID().toString(), pdf()).header("Origin", "https://evil.example")).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/careers/apply").servletPath("/api/v1/careers/apply").contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString()).content("{}"))
            .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void recruitingEmailCarriesTheDetailsAndTheCv() throws Exception {
        when(mail.createMimeMessage()).thenReturn(new MimeMessage((jakarta.mail.Session) null));
        String ref = reference(mvc.perform(apply(UUID.randomUUID().toString(), pdf())).andExpect(status().isCreated()).andReturn());
        long id = sql.queryForObject("SELECT id FROM job_application", Long.class);

        smtp.deliverApplication(id);

        var sent = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mail).send(sent.capture());
        MimeMessage message = sent.getValue();
        message.saveChanges();
        assertThat(message.getAllRecipients()[0].toString()).isEqualTo("careers@example.com");
        assertThat(message.getSubject()).contains(ref).contains("Senior Oracle Fusion HCM Functional Consultant");
        assertThat(message.getReplyTo()[0].toString()).isEqualTo("candidate@example.com");
        var parts = (Multipart) message.getContent();
        boolean attached = false;
        for (int i = 0; i < parts.getCount(); i++) {
            var part = parts.getBodyPart(i);
            if (Part.ATTACHMENT.equalsIgnoreCase(part.getDisposition())) {
                attached = true;
                assertThat(part.getFileName()).isEqualTo("Test Candidate CV.pdf");
                assertThat(part.getInputStream().readAllBytes()).isEqualTo(PDF);
            }
        }
        assertThat(attached).as("CV attached").isTrue();
    }
}
