package com.corporate.inquiry;

import com.corporate.inquiry.common.ApiFailure;
import tools.jackson.databind.ObjectMapper;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class InquiryService {
    private static final Logger log = LoggerFactory.getLogger(InquiryService.class);

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final ObjectMapper json;

    public InquiryService(JdbcTemplate jdbc, TransactionTemplate tx, ObjectMapper json) {
        this.jdbc = jdbc;
        this.tx = tx;
        this.json = json;
    }

    public byte[] hash(InquiryRequest.Normalized form) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(json.writeValueAsBytes(form));
        } catch (tools.jackson.core.JacksonException | NoSuchAlgorithmException failure) {
            throw new IllegalStateException("Cannot calculate request digest.");
        }
    }

    public Optional<InquiryReceipt> replay(UUID key, byte[] hash) {
        return jdbc.query(
            "SELECT BIN_TO_UUID(public_id), request_hash FROM inquiry WHERE idempotency_key = ?",
            rs -> {
                if (!rs.next()) return Optional.empty();
                if (!MessageDigest.isEqual(hash, rs.getBytes(2))) {
                    throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "Idempotency key belongs to a different inquiry.");
                }
                return Optional.of(new InquiryReceipt(UUID.fromString(rs.getString(1))));
            },
            key.toString()
        );
    }

    public InquiryReceipt store(UUID key, byte[] hash, InquiryRequest.Normalized form) {
        for (int attempt = 1; ; attempt++) {
            try {
                return tx.execute(status -> insert(key, hash, form));
            } catch (DuplicateKeyException duplicate) {
                var winner = replay(key, hash);
                if (winner.isPresent()) return winner.get();
                if (attempt >= 3) throw duplicate;
            } catch (TransientDataAccessException contention) {
                if (attempt >= 3) throw contention;
            }
        }
    }

    private InquiryReceipt insert(UUID key, byte[] hash, InquiryRequest.Normalized f) {
        UUID reference = UUID.randomUUID();

        // 1. Insert inquiry row
        jdbc.update("""
            INSERT INTO inquiry (public_id, idempotency_key, request_hash, inquiry_type, service_interest, full_name, email,
              phone, company, message, privacy_notice_version, marketing_consent, source_path, origin_path, utm_source, utm_medium, utm_campaign)
            VALUES (UUID_TO_BIN(?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            reference.toString(), key.toString(), hash, f.inquiryType(), f.serviceInterest(), f.fullName(), f.email(), f.phone(),
            f.company(), f.message(), f.privacyNoticeVersion(), f.marketingConsent(), f.sourcePath(), f.originPath(),
            f.utmSource(), f.utmMedium(), f.utmCampaign()
        );

        // 2. Insert transactional outbox row in the same transaction (plan §4.6)
        jdbc.update("""
            INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload)
            VALUES ('Inquiry', LAST_INSERT_ID(), 'INQUIRY_EMAIL_NOTIFY', JSON_OBJECT('referenceId', ?))
            """,
            reference.toString()
        );

        // Safe audit log without any PII (no name, email, phone, or message body)
        log.info("Inquiry stored with referenceId={}, idempotencyKey={}", reference, key);

        return new InquiryReceipt(reference);
    }
}
