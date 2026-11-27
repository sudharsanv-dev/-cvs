package com.corporate.inquiry;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.flyway.enabled=true", "inquiry.outbox.enabled=false", "management.server.port=0"
})
class InquiryIntegrationTest {
    @Container
    static final MySQLContainer<?> database = new MySQLContainer<>("mysql:8.4");
    static final HttpClient http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry props) {
        props.add("spring.datasource.url", database::getJdbcUrl);
        props.add("spring.datasource.username", database::getUsername);
        props.add("spring.datasource.password", database::getPassword);
    }

    @Autowired JdbcTemplate sql;
    @Autowired ObjectMapper json;
    @LocalServerPort int port;

    @BeforeEach
    void resetFixtures() {
        String currentDb = sql.queryForObject("SELECT DATABASE()", String.class);
        if (currentDb == null || !currentDb.endsWith("_test") && !"test".equalsIgnoreCase(currentDb)) {
            throw new IllegalStateException("CRITICAL SAFETY GUARD: Refusing to delete data! Target database is '"
                + currentDb + "', which is not a test database.");
        }
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry_activity"); // staff inbox audit rows reference inquiries (V2)
        sql.update("DELETE FROM inquiry");
    }

    ObjectNode fixture() {
        return json.createObjectNode()
            .put("inquiryType", "Oracle Fusion HCM consulting")
            .put("fullName", "Sample Contact")
            .put("email", "sample@example.com")
            .put("message", "Synthetic test inquiry.")
            .put("privacyAccepted", true)
            .put("privacyNoticeVersion", "2026-11");
    }

    HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path)).timeout(Duration.ofSeconds(20));
    }

    HttpResponse<String> post(String key, String contentType, HttpRequest.BodyPublisher body) throws Exception {
        var builder = request("/api/v1/inquiries").header("Content-Type", contentType);
        if (key != null) builder.header("Idempotency-Key", key);
        return http.send(builder.POST(body).build(), HttpResponse.BodyHandlers.ofString());
    }

    HttpResponse<String> post(String key, ObjectNode body) throws Exception {
        return post(key, "application/json", HttpRequest.BodyPublishers.ofString(body.toString()));
    }

    @Test
    void healthCheckAndContract() throws Exception {
        var health = http.send(request("/api/v1/public/health").GET().build(), HttpResponse.BodyHandlers.ofString());
        assertThat(health.statusCode()).isEqualTo(200);
        assertThat(json.readTree(health.body()).path("status").textValue()).isEqualTo("UP");
    }
}
