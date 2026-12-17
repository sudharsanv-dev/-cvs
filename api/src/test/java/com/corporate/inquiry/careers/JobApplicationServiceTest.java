package com.corporate.inquiry.careers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.corporate.inquiry.CaptchaVerifier;
import com.corporate.inquiry.careers.CareersController.ApplicationForm;
import com.corporate.inquiry.common.ApiFailure;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Idempotency and availability rules of the public apply flow, with mocked persistence
 * (runs without MySQL). The MySQL end-to-end variants live in CareersApplicationIntegrationTest.
 */
class JobApplicationServiceTest {
    static final String JOB = "senior-hcm-functional-consultant";
    static final String TITLE = "Senior Oracle Fusion HCM Functional Consultant (Core HR & Payroll)";
    static final byte[] PDF_BYTES = "%PDF-1.7\n1 0 obj << >> endobj\n%%EOF".getBytes(StandardCharsets.US_ASCII);

    JobApplications applications;
    JobOpenings openings;
    CvScanner scanner;
    CaptchaVerifier captcha;
    PlatformTransactionManager txManager;
    JobApplicationService service;

    @BeforeEach
    void setUp() {
        applications = mock(JobApplications.class);
        openings = mock(JobOpenings.class);
        scanner = mock(CvScanner.class);
        captcha = mock(CaptchaVerifier.class);
        txManager = mock(PlatformTransactionManager.class);
        service = new JobApplicationService(applications, new TransactionTemplate(txManager), openings, scanner, captcha);
    }

    static ApplicationForm form(String coverNotes) {
        return new ApplicationForm(JOB, "Test Candidate", "Candidate@Example.com", "+974 5555 0000",
            "https://www.linkedin.com/in/test-candidate", coverNotes, true, "2026-11", null, "/careers", "captcha-token");
    }

    static MockMultipartFile pdf() {
        return new MockMultipartFile("resume", "Test Candidate CV.pdf", "application/pdf", PDF_BYTES);
    }

    /** Runs one accepted submission against an open role and returns the stored row, so its hash can be replayed. */
    JobApplications.NewApplication acceptOnce(UUID key) {
        when(openings.activeTitle(JOB)).thenReturn(Optional.of(TITLE));
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.empty());
        UUID reference = service.submit(key, form("Ten years of Core HR."), pdf());
        var stored = ArgumentCaptor.forClass(JobApplications.NewApplication.class);
        verify(applications).insertWithOutbox(stored.capture());
        assertThat(stored.getValue().reference()).isEqualTo(reference);
        assertThat(stored.getValue().idempotencyKey()).isEqualTo(key);
        return stored.getValue();
    }

    @Test
    void newApplicationToAnOpenRoleIsStoredWithItsOutboxEventInOneTransaction() {
        UUID key = UUID.randomUUID();
        var row = acceptOnce(key);
        assertThat(row.jobTitle()).isEqualTo(TITLE);
        assertThat(row.email()).isEqualTo("candidate@example.com");
        assertThat(row.resumeData()).isEqualTo(PDF_BYTES);
        verify(txManager).commit(any());
        verify(scanner).check(PDF_BYTES);
    }

    @Test
    void replayAfterTheRoleWasClosedReturnsTheOriginalReceipt() {
        UUID key = UUID.randomUUID();
        var original = acceptOnce(key);

        // The admin closes the opening; the client retries the same request (e.g. lost response).
        reset(openings, applications, scanner, captcha);
        when(openings.activeTitle(JOB)).thenReturn(Optional.empty());
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.of(new JobApplications.Stored(original.reference(), original.requestHash())));

        UUID replayed = service.submit(key, form("Ten years of Core HR."), pdf());

        assertThat(replayed).isEqualTo(original.reference());
        verify(applications, never()).insertWithOutbox(any());
        verifyNoInteractions(openings, scanner, captcha); // a replay needs neither the role nor a fresh CAPTCHA token
    }

    @Test
    void sameKeyWithAChangedPayloadIsRejectedLikeTheInquiryFlow() {
        UUID key = UUID.randomUUID();
        var original = acceptOnce(key);
        reset(openings, applications, scanner, captcha);
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.of(new JobApplications.Stored(original.reference(), original.requestHash())));

        assertThatThrownBy(() -> service.submit(key, form("Something else"), pdf()))
            .isInstanceOfSatisfying(ApiFailure.class, failure -> {
                assertThat(failure.status).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
                assertThat(failure.getMessage()).isEqualTo(JobApplicationService.KEY_CONFLICT);
            });
        verify(applications, never()).insertWithOutbox(any());
        verifyNoInteractions(openings, scanner, captcha);
    }

    @Test
    void changedPayloadIsRejectedAsAConflictEvenAfterTheRoleWasClosed() {
        UUID key = UUID.randomUUID();
        var original = acceptOnce(key);
        reset(openings, applications, scanner, captcha);
        when(openings.activeTitle(anyString())).thenReturn(Optional.empty());
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.of(new JobApplications.Stored(original.reference(), original.requestHash())));

        assertThatThrownBy(() -> service.submit(key, form("Something else"), pdf()))
            .isInstanceOf(ApiFailure.class).hasMessage(JobApplicationService.KEY_CONFLICT);
    }

    @Test
    void newKeyToAClosedRoleIsRejectedWithTheClosedRoleError() {
        UUID key = UUID.randomUUID();
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.empty());
        when(openings.activeTitle(JOB)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.submit(key, form("Ten years of Core HR."), pdf()))
            .isInstanceOfSatisfying(ApiFailure.class, failure -> {
                assertThat(failure.status).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY);
                assertThat(failure.getMessage()).isEqualTo(JobApplicationService.UNKNOWN_POSITION);
            });
        verify(applications, never()).insertWithOutbox(any());
        verifyNoInteractions(scanner, txManager);
    }

    @Test
    void theKeyIsLookedUpBeforeTheOpeningIsCheckedAndBeforeAnythingIsStored() {
        UUID key = UUID.randomUUID();
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.empty());
        when(openings.activeTitle(JOB)).thenReturn(Optional.of(TITLE));

        service.submit(key, form("Ten years of Core HR."), pdf());

        InOrder order = inOrder(applications, openings, scanner, txManager);
        order.verify(applications).byIdempotencyKey(key);
        order.verify(openings).activeTitle(JOB);
        order.verify(scanner).check(PDF_BYTES);
        order.verify(txManager).getTransaction(any());
        order.verify(applications).insertWithOutbox(any());
        order.verify(txManager).commit(any());
    }

    @Test
    void losingAConcurrentRaceRollsBackAndReturnsTheWinnersReceipt() {
        UUID key = UUID.randomUUID();
        UUID winner = UUID.randomUUID();
        AtomicReference<byte[]> hash = new AtomicReference<>();
        when(openings.activeTitle(JOB)).thenReturn(Optional.of(TITLE));
        // First lookup: nothing yet. After the duplicate-key failure: the winner's row (same payload).
        when(applications.byIdempotencyKey(key))
            .thenReturn(Optional.empty())
            .thenAnswer(inv -> Optional.of(new JobApplications.Stored(winner, hash.get())));
        doAnswer(inv -> {
            hash.set(inv.<JobApplications.NewApplication>getArgument(0).requestHash());
            throw new DuplicateKeyException("uq_job_app_idempotency_key");
        }).when(applications).insertWithOutbox(any());

        UUID receipt = service.submit(key, form("Ten years of Core HR."), pdf());

        assertThat(receipt).isEqualTo(winner);
        verify(applications, times(1)).insertWithOutbox(any());
        verify(txManager).rollback(any()); // the loser's row and CV bytes are never committed
        verify(txManager, never()).commit(any());
    }

    @Test
    void honeypotIsAbsorbedWithoutTouchingStorage() {
        var bot = new ApplicationForm(JOB, "Bot", "bot@example.com", null, null, null, true, "2026-11", "http://spam.example", "/careers", null);
        assertThat(service.submit(UUID.randomUUID(), bot, pdf())).isNotNull();
        verifyNoInteractions(applications, openings, scanner, txManager);
    }

    @Test
    void aNewApplicationIsCaptchaCheckedBeforeAnythingIsScannedOrStored() {
        UUID key = UUID.randomUUID();
        when(openings.activeTitle(JOB)).thenReturn(Optional.of(TITLE));
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.empty());
        doThrow(new ApiFailure(HttpStatus.FORBIDDEN, "CAPTCHA verification failed.")).when(captcha).verify("captcha-token");

        assertThatThrownBy(() -> service.submit(key, form("Ten years of Core HR."), pdf()))
            .isInstanceOfSatisfying(ApiFailure.class, failure -> assertThat(failure.status).isEqualTo(HttpStatus.FORBIDDEN));
        verifyNoInteractions(scanner, txManager);
        verify(applications, never()).insertWithOutbox(any());
    }

    @Test
    void theCaptchaTokenIsNotPartOfTheIdempotencyHash() {
        UUID key = UUID.randomUUID();
        var original = acceptOnce(key);
        reset(openings, applications, scanner, captcha);
        when(applications.byIdempotencyKey(key)).thenReturn(Optional.of(new JobApplications.Stored(original.reference(), original.requestHash())));
        var retry = form("Ten years of Core HR.");
        var withNewToken = new ApplicationForm(retry.jobSlug(), retry.candidateName(), retry.email(), retry.phone(), retry.linkedinUrl(),
            retry.coverNotes(), retry.privacyAccepted(), retry.privacyNoticeVersion(), retry.website(), retry.sourcePath(), "another-token");

        assertThat(service.submit(key, withNewToken, pdf())).isEqualTo(original.reference());
        verifyNoInteractions(captcha);
    }
}
