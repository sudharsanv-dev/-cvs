package com.corporate.inquiry;

import com.corporate.inquiry.common.ApiFailure;
import java.util.Arrays;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class InquiryFacade {
    private static final Logger log = LoggerFactory.getLogger(InquiryFacade.class);

    private final CaptchaVerifier captcha;
    private final InquiryService inquiries;
    /** Service slugs a visitor may pick (same list as the website's /services pages). */
    private final Set<String> services;

    public InquiryFacade(
        CaptchaVerifier captcha,
        InquiryService inquiries,
        @Value("${inquiry.services}") String services
    ) {
        this.captcha = captcha;
        this.inquiries = inquiries;
        this.services = Arrays.stream(services.split(",")).map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }

    public InquiryReceipt submit(UUID key, InquiryRequest request) {
        // Honeypot defense: silently accept and return synthetic receipt without storing (plan §4.6)
        if (InquiryRequest.clean(request.website()) != null) {
            log.info("Honeypot triggered; silently absorbed without persisting.");
            return new InquiryReceipt(UUID.randomUUID());
        }

        var normalized = request.normalized();
        if (normalized.serviceInterest() != null && !services.contains(normalized.serviceInterest())) {
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Unknown service interest.");
        }
        byte[] hash = inquiries.hash(normalized);

        // Check if this Idempotency-Key has already been processed
        var existing = inquiries.replay(key, hash);
        if (existing.isPresent()) {
            log.info("Idempotent replay returned for key={}", key);
            return existing.get();
        }

        // Optional CAPTCHA verification (no-op in development if unconfigured)
        captcha.verify(request.captchaToken());

        // Durable first: persist inquiry and outbox event in one transaction
        return inquiries.store(key, hash, normalized);
    }
}
