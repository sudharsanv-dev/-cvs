package com.corporate.inquiry;

import com.corporate.inquiry.common.IntakeFilter;
import com.corporate.inquiry.common.RateLimiter;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "spring.flyway.enabled=true",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    "inquiry.trusted-proxies.hops=0"
})
class InquiryLocalIntegrationTest {
    static final HttpClient http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    @Autowired JdbcTemplate sql;
    @Autowired ObjectMapper json;
    @Autowired RateLimiter rateLimiter;
    @LocalServerPort int port;

    @BeforeEach
    void resetFixtures() {
        String currentDb = sql.queryForObject("SELECT DATABASE()", String.class);
        if (currentDb == null || !currentDb.endsWith("_test")) {
            throw new IllegalStateException("CRITICAL SAFETY GUARD: Refusing to delete data! Target database is '"
                + currentDb + "', which does not end with '_test'. Tests must run against a database ending with '_test'.");
        }
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry_activity"); // staff inbox audit rows reference inquiries (V2)
        sql.update("DELETE FROM inquiry");
        rateLimiter.clear();
    }

    ObjectNode fixture() {
        return json.createObjectNode()
            .put("inquiryType", "Oracle Fusion HCM consulting")
            .put("fullName", "Local Test Consultant")
            .put("email", "test@example.com")
            .put("message", "Testing enterprise inquiry intake.")
            .put("privacyAccepted", true)
            .put("privacyNoticeVersion", "2026-11");
    }

    HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).timeout(Duration.ofSeconds(10));
    }

    HttpResponse<String> post(String key, ObjectNode body) throws Exception {
        return post(key, body, null, null);
    }

    HttpResponse<String> post(String key, ObjectNode body, String xForwardedFor) throws Exception {
        return post(key, body, xForwardedFor, null);
    }

    HttpResponse<String> post(String key, ObjectNode body, String xForwardedFor, String xRealIp) throws Exception {
        var builder = request("/api/v1/inquiries")
            .header("Content-Type", "application/json")
            .header("Origin", "http://localhost:3050");
        if (key != null) builder.header("Idempotency-Key", key);
        if (xForwardedFor != null) builder.header("X-Forwarded-For", xForwardedFor);
        if (xRealIp != null) builder.header("X-Real-IP", xRealIp);
        return http.send(builder.POST(HttpRequest.BodyPublishers.ofString(body.toString())).build(), HttpResponse.BodyHandlers.ofString());
    }

    HttpResponse<String> postRaw(String rawJson) throws Exception {
        var req = request("/api/v1/inquiries")
            .header("Content-Type", "application/json")
            .header("Origin", "http://localhost:3050")
            .header("Idempotency-Key", UUID.randomUUID().toString())
            .POST(HttpRequest.BodyPublishers.ofString(rawJson)).build();
        return http.send(req, HttpResponse.BodyHandlers.ofString());
    }

    /** Guards the spring.jackson.* strictness settings (several keys were renamed in Spring Boot 4). */
    @Test
    void strictJsonRulesRejectMalformedInput() throws Exception {
        String valid = fixture().toString();
        // duplicate key  -> spring.jackson.read.strict-duplicate-detection
        assertThat(postRaw(valid.replaceFirst("\\{", "{\"fullName\":\"A\",")).statusCode()).isEqualTo(400);
        // number where text is expected -> textual coercion rule (JsonMapperBuilderCustomizer)
        assertThat(postRaw(fixture().put("fullName", 12345).toString()).statusCode()).isEqualTo(400);
        // trailing tokens -> fail-on-trailing-tokens
        assertThat(postRaw(valid + " {}").statusCode()).isEqualTo(400);
        // unknown property -> fail-on-unknown-properties
        assertThat(postRaw(fixture().put("isAdmin", true).toString()).statusCode()).isEqualTo(400);
        // nothing was stored
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM inquiry", Integer.class)).isZero();
    }

    @Test
    void apiSendsSecurityHeadersPerPlan13_3() throws Exception {
        var res = post(UUID.randomUUID().toString(), fixture());
        var h = res.headers();
        assertThat(h.firstValue("Content-Security-Policy").orElse("")).isEqualTo("default-src 'none'; frame-ancestors 'none'");
        assertThat(h.firstValue("Strict-Transport-Security").orElse("")).contains("max-age=31536000").contains("includeSubDomains");
        assertThat(h.firstValue("X-Content-Type-Options").orElse("")).isEqualTo("nosniff");
        assertThat(h.firstValue("X-Frame-Options").orElse("")).isEqualTo("DENY");
        assertThat(h.firstValue("Referrer-Policy").orElse("")).isEqualTo("strict-origin-when-cross-origin");
        assertThat(h.allValues("Cache-Control")).anyMatch(v -> v.contains("no-store"));
    }

    @Test
    void healthCheckReturnsUp() throws Exception {
        var health = http.send(request("/api/v1/public/health").GET().build(), HttpResponse.BodyHandlers.ofString());
        assertThat(health.statusCode()).isEqualTo(200);
        assertThat(json.readTree(health.body()).path("status").asText()).isEqualTo("UP");
    }

    @Test
    void createsInquiryAndOutboxRowInOneTransaction() throws Exception {
        String key = UUID.randomUUID().toString();
        var response = post(key, fixture());

        assertThat(response.statusCode()).isEqualTo(201);
        String referenceId = json.readTree(response.body()).path("referenceId").asText();
        assertThat(referenceId).isNotBlank();

        // Verify inquiry exists
        Integer inquiryCount = sql.queryForObject("SELECT COUNT(*) FROM inquiry WHERE idempotency_key = ?", Integer.class, key);
        assertThat(inquiryCount).isEqualTo(1);

        // Verify outbox_event exists
        Integer outboxCount = sql.queryForObject("SELECT COUNT(*) FROM outbox_event WHERE status = 'PENDING'", Integer.class);
        assertThat(outboxCount).isEqualTo(1);
    }

    @Test
    void idempotentReplayReturnsSameReceiptWithoutDuplicateRows() throws Exception {
        String key = UUID.randomUUID().toString();
        var first = post(key, fixture());
        assertThat(first.statusCode()).isEqualTo(201);
        String firstRef = json.readTree(first.body()).path("referenceId").asText();

        // Send second request with identical key and body
        var second = post(key, fixture());
        assertThat(second.statusCode()).isEqualTo(201);
        String secondRef = json.readTree(second.body()).path("referenceId").asText();

        assertThat(secondRef).isEqualTo(firstRef);

        // Assert exactly one inquiry row was stored
        Integer inquiryCount = sql.queryForObject("SELECT COUNT(*) FROM inquiry WHERE idempotency_key = ?", Integer.class, key);
        assertThat(inquiryCount).isEqualTo(1);
    }

    @Test
    void honeypotSilentlyAbsorbedWithoutStoring() throws Exception {
        String key = UUID.randomUUID().toString();
        var body = fixture().put("website", "https://spam-bot.invalid");

        var response = post(key, body);
        assertThat(response.statusCode()).isEqualTo(201);

        // Verify nothing was persisted
        Integer inquiryCount = sql.queryForObject("SELECT COUNT(*) FROM inquiry", Integer.class);
        assertThat(inquiryCount).isEqualTo(0);
        Integer outboxCount = sql.queryForObject("SELECT COUNT(*) FROM outbox_event", Integer.class);
        assertThat(outboxCount).isEqualTo(0);
    }

    @Test
    void hopsZeroIgnoresXForwardedForAndXRealIp() throws Exception {
        // With hops=0 (default), different fake X-Forwarded-For and X-Real-IP values do NOT create separate buckets
        for (int i = 1; i <= 5; i++) {
            var res = post(UUID.randomUUID().toString(), fixture(), "10.0.0." + i, "172.16.0." + i);
            assertThat(res.statusCode()).isEqualTo(201);
        }

        // 6th request with different fake headers still shares the remoteAddr bucket and gets 429
        var limited = post(UUID.randomUUID().toString(), fixture(), "10.0.0.6", "172.16.0.6");
        assertThat(limited.statusCode()).isEqualTo(429);
        assertThat(limited.headers().firstValue("Retry-After")).isPresent();
        assertThat(limited.headers().firstValue("Content-Type").orElse("")).contains("application/problem+json");
        var problem = json.readTree(limited.body());
        assertThat(problem.path("status").asInt()).isEqualTo(429);
        assertThat(problem.path("detail").asText()).contains("Too many inquiry submissions");
    }

    @Test
    void hopsOneUsesRightMostEntryAndSharesBucket() {
        IntakeFilter filterHops1 = new IntakeFilter(json, "http://localhost:3050", rateLimiter, 1);

        MockHttpServletRequest req1 = new MockHttpServletRequest();
        req1.setRemoteAddr("127.0.0.1");
        req1.addHeader("X-Forwarded-For", "10.0.0.1, 198.51.100.99");
        assertThat(filterHops1.resolveClientIp(req1)).isEqualTo("198.51.100.99");

        MockHttpServletRequest req2 = new MockHttpServletRequest();
        req2.setRemoteAddr("127.0.0.1");
        req2.addHeader("X-Forwarded-For", "10.0.0.2, 198.51.100.99");
        assertThat(filterHops1.resolveClientIp(req2)).isEqualTo("198.51.100.99");

        // Both resolve to the same real IP, sharing a bucket
        assertThat(filterHops1.resolveClientIp(req1)).isEqualTo(filterHops1.resolveClientIp(req2));
    }

    @Test
    void hopsLargerThanEntryCountFallsBackToRemoteAddress() {
        IntakeFilter filterHops3 = new IntakeFilter(json, "http://localhost:3050", rateLimiter, 3);

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("127.0.0.1");
        req.addHeader("X-Forwarded-For", "only.one.ip"); // size 1 < hops 3
        assertThat(filterHops3.resolveClientIp(req)).isEqualTo("127.0.0.1");
    }

    @Test
    void directUntrustedConnectionIgnoresXForwardedFor() {
        IntakeFilter filterHops1 = new IntakeFilter(json, "http://localhost:3050", rateLimiter, 1);

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("203.0.113.50"); // untrusted external IP
        req.addHeader("X-Forwarded-For", "fake.spoofed.ip");
        assertThat(filterHops1.resolveClientIp(req)).isEqualTo("203.0.113.50");
    }

    @Test
    void rateLimiterRemovesIdleIpsAndEnforcesCapacity() {
        RateLimiter limiter = new RateLimiter(5, 20, 2);
        var now = Instant.now();

        // Record an entry 2 hours ago
        limiter.checkAndRecord("192.0.2.1", now.minusSeconds(7200));
        assertThat(limiter.isIpTracked("192.0.2.1")).isTrue();

        // Cleanup idle IPs (older than 1 hour)
        int removed = limiter.cleanupIdleIps(now);
        assertThat(removed).isEqualTo(1);
        assertThat(limiter.isIpTracked("192.0.2.1")).isFalse();

        // Verify map capacity limit: max 2 IPs
        limiter.checkAndRecord("192.0.2.10", now);
        limiter.checkAndRecord("192.0.2.11", now);
        assertThat(limiter.getTrackedIpCount()).isEqualTo(2);

        // Adding a 3rd IP triggers eviction, keeping total tracked <= 2
        limiter.checkAndRecord("192.0.2.12", now.plusSeconds(1));
        assertThat(limiter.getTrackedIpCount()).isLessThanOrEqualTo(2);
    }
}
