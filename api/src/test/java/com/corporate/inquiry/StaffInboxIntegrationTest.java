package com.corporate.inquiry;

import com.corporate.inquiry.common.ApiFailure;
import com.corporate.inquiry.common.RateLimiter;
import com.corporate.inquiry.staff.StaffDirectory.Staff;
import com.corporate.inquiry.staff.StaffInboxService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Staff inbox + service interest against the isolated local test database (cvs_inquiry_test).
 * Staff identities are simulated with Spring Security's oidcLogin(): the same principal type the
 * real OIDC sign-in produces, so every authorization rule runs exactly as in production.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK, properties = {
    "spring.datasource.url=jdbc:mysql://localhost:3306/cvs_inquiry_test",
    "spring.flyway.enabled=true",
    "inquiry.outbox.enabled=false",
    "management.server.port=0",
    // SSO "configured" so oauth2Login is active; the issuer is a tiny in-process discovery stub (see idp()).
    "staff.oidc.client-id=test-client",
    "staff.oidc.client-secret=test-secret"
})
@AutoConfigureMockMvc
class StaffInboxIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate sql;
    @Autowired ObjectMapper json;
    @Autowired StaffInboxService inbox;
    @Autowired RateLimiter rateLimiter;

    /** Serves only the OpenID discovery document, so "is the IdP reachable?" can succeed without a real IdP. */
    static final com.sun.net.httpserver.HttpServer IDP = discoveryStub();

    static com.sun.net.httpserver.HttpServer discoveryStub() {
        try {
            var server = com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
            String issuer = "http://127.0.0.1:" + server.getAddress().getPort();
            server.createContext("/.well-known/openid-configuration", exchange -> {
                byte[] body = ("{\"issuer\":\"" + issuer + "\",\"authorization_endpoint\":\"" + issuer + "/authorize\","
                    + "\"token_endpoint\":\"" + issuer + "/token\",\"jwks_uri\":\"" + issuer + "/jwks\","
                    + "\"response_types_supported\":[\"code\"],\"subject_types_supported\":[\"public\"],"
                    + "\"id_token_signing_alg_values_supported\":[\"RS256\"]}").getBytes(java.nio.charset.StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
            return server;
        } catch (java.io.IOException failure) {
            throw new IllegalStateException(failure);
        }
    }

    @org.springframework.test.context.DynamicPropertySource
    static void identityProvider(org.springframework.test.context.DynamicPropertyRegistry props) {
        props.add("staff.oidc.issuer-uri", () -> "http://127.0.0.1:" + IDP.getAddress().getPort());
    }

    static final Staff ALICE = new Staff("alice-sub", "Alice Staff", "alice@example.com", false);
    static final Staff BOB = new Staff("bob-sub", "Bob Staff", "bob@example.com", false);
    static final Staff MAYA = new Staff("maya-sub", "Maya Manager", "maya@example.com", true);

    @BeforeEach
    @AfterEach
    void clean() {
        sql.update("DELETE FROM inquiry_activity");
        sql.update("DELETE FROM outbox_event");
        sql.update("DELETE FROM inquiry");
        sql.update("DELETE FROM staff_member");
        rateLimiter.clear();
    }

    static RequestPostProcessor as(Staff staff) {
        var authorities = new ArrayList<SimpleGrantedAuthority>();
        authorities.add(new SimpleGrantedAuthority("ROLE_STAFF"));
        if (staff.manager()) authorities.add(new SimpleGrantedAuthority("ROLE_MANAGER"));
        return oidcLogin()
            .idToken(t -> t.subject(staff.subject()).claim("name", staff.name()).claim("email", staff.email()))
            .authorities(authorities.toArray(new SimpleGrantedAuthority[0]));
    }

    String submit(String serviceInterest, String originPath) throws Exception {
        var body = new java.util.LinkedHashMap<String, Object>(Map.of(
            "inquiryType", "Payroll & Compensation",
            "fullName", "Test Visitor",
            "email", "visitor@example.com",
            "company", "Example Holdings",
            "message", "Please contact me about payroll.",
            "privacyAccepted", true,
            "privacyNoticeVersion", "2026-11",
            "sourcePath", "/contact"));
        if (serviceInterest != null) body.put("serviceInterest", serviceInterest);
        if (originPath != null) body.put("originPath", originPath);
        var result = mvc.perform(post("/api/v1/inquiries")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .content(json.writeValueAsString(body)))
            .andExpect(status().isCreated())
            .andReturn();
        return json.readTree(result.getResponse().getContentAsString()).get("referenceId").asString();
    }

    int version(String reference) {
        return sql.queryForObject("SELECT row_version FROM inquiry WHERE public_id = UUID_TO_BIN(?)", Integer.class, reference);
    }

    @Test
    void publicSubmissionStoresServiceInterestAndOriginSeparately() throws Exception {
        String ref = submit("payroll", "/services/payroll");
        var row = sql.queryForMap("SELECT inquiry_type, service_interest, origin_path, source_path, follow_up_status, owner_subject FROM inquiry");
        assertThat(row).containsEntry("inquiry_type", "Payroll & Compensation")
            .containsEntry("service_interest", "payroll")
            .containsEntry("origin_path", "/services/payroll")
            .containsEntry("source_path", "/contact")
            .containsEntry("follow_up_status", "NEW");
        assertThat(row.get("owner_subject")).isNull();
        assertThat(ref).isNotBlank();
        // Direct /contact visits (no service) keep working.
        submit(null, null);
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM inquiry WHERE service_interest IS NULL", Integer.class)).isEqualTo(1);
    }

    @Test
    void unknownServicesAndOffSiteOriginsAreRejected() throws Exception {
        mvc.perform(post("/api/v1/inquiries").contentType(MediaType.APPLICATION_JSON)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .content("""
                    {"inquiryType":"Other","fullName":"A","email":"a@example.com","message":"m","privacyAccepted":true,
                     "privacyNoticeVersion":"2026-11","serviceInterest":"crypto-mining"}"""))
            .andExpect(status().is(422));
        for (String origin : List.of("https://evil.example/services/payroll", "//evil.example", "/\\evil.example")) {
            mvc.perform(post("/api/v1/inquiries").contentType(MediaType.APPLICATION_JSON)
                    .header("Idempotency-Key", UUID.randomUUID().toString())
                    .content(json.writeValueAsString(Map.of("inquiryType", "Other", "fullName", "A", "email", "a@example.com",
                        "message", "m", "privacyAccepted", true, "privacyNoticeVersion", "2026-11", "originPath", origin))))
                .andExpect(status().isBadRequest());
        }
        assertThat(sql.queryForObject("SELECT COUNT(*) FROM inquiry", Integer.class)).isZero();
    }

    @Test
    void anonymousAndNonStaffAreDenied() throws Exception {
        String ref = submit("payroll", "/services/payroll");
        mvc.perform(get("/api/v1/admin/inquiries")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/inquiries/" + ref)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/me")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/claim").with(csrf())).andExpect(status().isUnauthorized());
        // Signed in at the IdP but not in a staff group.
        var outsider = oidcLogin().idToken(t -> t.subject("eve")).authorities(new SimpleGrantedAuthority("ROLE_USER"));
        mvc.perform(get("/api/v1/admin/inquiries").with(outsider)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/claim").with(outsider).with(csrf())).andExpect(status().isForbidden());
        assertThat(sql.queryForObject("SELECT owner_subject FROM inquiry", String.class)).isNull();
    }

    @Test
    void ssoSessionsOlderThanTheLimitAreSignedOut() throws Exception {
        // Default staff.oidc.max-session-minutes=120: a role removed at the IdP stops working within it.
        var fresh = oidcLogin().idToken(t -> t.subject("alice").issuedAt(java.time.Instant.now().minusSeconds(60)))
            .authorities(new SimpleGrantedAuthority("ROLE_STAFF"));
        mvc.perform(get("/api/v1/admin/me").with(fresh)).andExpect(status().isOk());
        var stale = oidcLogin().idToken(t -> t.subject("alice").issuedAt(java.time.Instant.now().minusSeconds(3 * 3600)))
            .authorities(new SimpleGrantedAuthority("ROLE_STAFF"));
        mvc.perform(get("/api/v1/admin/me").with(stale)).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("signed_out"));
    }

    @Test
    void writesWithoutCsrfTokenAreRejected() throws Exception {
        String ref = submit("payroll", null);
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/claim").with(as(ALICE))).andExpect(status().isForbidden());
        assertThat(sql.queryForObject("SELECT owner_subject FROM inquiry", String.class)).isNull();
        // Public submission is unaffected by staff CSRF protection.
        submit("talent", null);
    }

    @Test
    void inboxListsUnassignedFirstAndFindsByReference() throws Exception {
        String ref = submit("payroll", "/services/payroll");
        mvc.perform(get("/api/v1/admin/inquiries").with(as(ALICE)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].reference").value(ref))
            .andExpect(jsonPath("$[0].company").value("Example Holdings"))
            .andExpect(jsonPath("$[0].serviceInterest").value("payroll"))
            .andExpect(jsonPath("$[0].receivedAt").exists())
            .andExpect(jsonPath("$[0].owner").doesNotExist())
            .andExpect(jsonPath("$[0].status").value("NEW"))
            .andExpect(jsonPath("$[0].emailDelivery").value("PENDING"));
        mvc.perform(get("/api/v1/admin/inquiries").param("view", "mine").with(as(ALICE)))
            .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/v1/admin/inquiries").param("q", ref.substring(0, 8)).with(as(ALICE)))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].reference").value(ref));
        mvc.perform(get("/api/v1/admin/inquiries").param("q", ref.toUpperCase()).with(as(ALICE)))
            .andExpect(jsonPath("$[0].reference").value(ref));
        mvc.perform(get("/api/v1/admin/inquiries/" + ref).with(as(ALICE)))
            .andExpect(jsonPath("$.message").value("Please contact me about payroll."))
            .andExpect(jsonPath("$.originPath").value("/services/payroll"));
    }

    @Test
    void claimThenContactedIsRecordedWithActorAndTime() throws Exception {
        String ref = submit("payroll", null);
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/claim").with(as(ALICE)).with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.summary.owner.name").value("Alice Staff"));
        mvc.perform(get("/api/v1/admin/inquiries").param("view", "mine").with(as(ALICE)))
            .andExpect(jsonPath("$[0].reference").value(ref));
        mvc.perform(get("/api/v1/admin/inquiries").with(as(ALICE))).andExpect(jsonPath("$.length()").value(0));

        // Someone else cannot update Alice's inquiry, and steps can't be skipped.
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/status").with(as(BOB)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONTACTED\",\"version\":" + version(ref) + "}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/status").with(as(ALICE)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CLOSED\",\"version\":" + version(ref) + "}"))
            .andExpect(status().is(422));
        // Stale version (someone else changed it in the meantime) → 409.
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/status").with(as(ALICE)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONTACTED\",\"version\":" + (version(ref) - 1) + "}"))
            .andExpect(status().isConflict());

        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/status").with(as(ALICE)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONTACTED\",\"version\":" + version(ref) + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.summary.status").value("CONTACTED"))
            .andExpect(jsonPath("$.activity[0].action").value("CLAIMED"))
            .andExpect(jsonPath("$.activity[0].actor").value("Alice Staff"))
            .andExpect(jsonPath("$.activity[1].action").value("STATUS_CHANGED"))
            .andExpect(jsonPath("$.activity[1].from").value("NEW"))
            .andExpect(jsonPath("$.activity[1].to").value("CONTACTED"))
            .andExpect(jsonPath("$.activity[1].at").exists());
    }

    @Test
    void onlyOneOfTwoSimultaneousClaimsSucceeds() throws Exception {
        String ref = submit("payroll", null);
        for (int round = 0; round < 5; round++) {
            if (round > 0) {
                sql.update("DELETE FROM inquiry_activity");
                sql.update("UPDATE inquiry SET owner_subject = NULL");
            }
            var start = new CountDownLatch(1);
            ExecutorService pool = Executors.newFixedThreadPool(2);
            try {
                List<Future<Boolean>> results = new ArrayList<>();
                for (Staff who : List.of(ALICE, BOB)) {
                    results.add(pool.submit(() -> {
                        start.await();
                        try {
                            inbox.claim(who, ref);
                            return true;
                        } catch (ApiFailure failure) {
                            assertThat(failure.status).isEqualTo(HttpStatus.CONFLICT);
                            return false;
                        }
                    }));
                }
                start.countDown();
                int wins = 0;
                for (var r : results) if (r.get()) wins++;
                assertThat(wins).isEqualTo(1);
                assertThat(sql.queryForObject("SELECT COUNT(*) FROM inquiry_activity WHERE action = 'CLAIMED'", Integer.class)).isEqualTo(1);
            } finally {
                pool.shutdownNow();
            }
        }
    }

    @Test
    void sendingTheEmailNeverMarksTheCustomerContacted() throws Exception {
        String ref = submit("payroll", null);
        // The outbox dispatcher's success path: only outbox_event changes.
        sql.update("UPDATE outbox_event SET status = 'SENT'");
        mvc.perform(get("/api/v1/admin/inquiries/" + ref).with(as(ALICE)))
            .andExpect(jsonPath("$.summary.emailDelivery").value("SENT"))
            .andExpect(jsonPath("$.summary.status").value("NEW"));
        // And follow-up changes never touch email delivery.
        sql.update("UPDATE outbox_event SET status = 'FAILED'");
        inbox.claim(ALICE, ref);
        inbox.changeStatus(ALICE, ref, StaffInboxService.Status.CONTACTED, version(ref));
        assertThat(sql.queryForObject("SELECT status FROM outbox_event", String.class)).isEqualTo("FAILED");
    }

    @Test
    void onlyManagersReassign() throws Exception {
        String ref = submit("payroll", null);
        inbox.claim(ALICE, ref);
        new com.corporate.inquiry.staff.StaffDirectory(sql).upsert(BOB); // Bob has signed in before

        // Ordinary staff: cannot reassign, cannot claim an owned inquiry, cannot list staff.
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/assign").with(as(BOB)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"ownerSubject\":\"bob-sub\",\"version\":" + version(ref) + "}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/claim").with(as(BOB)).with(csrf()))
            .andExpect(status().isConflict());
        mvc.perform(get("/api/v1/admin/staff").with(as(BOB))).andExpect(status().isForbidden());
        assertThat(sql.queryForObject("SELECT owner_subject FROM inquiry", String.class)).isEqualTo("alice-sub");

        // Manager: can list staff and reassign; the change is recorded with names.
        mvc.perform(get("/api/v1/admin/staff").with(as(MAYA))).andExpect(status().isOk());
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/assign").with(as(MAYA)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"ownerSubject\":\"nobody\",\"version\":" + version(ref) + "}"))
            .andExpect(status().is(422));
        mvc.perform(post("/api/v1/admin/inquiries/" + ref + "/assign").with(as(MAYA)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"ownerSubject\":\"bob-sub\",\"version\":" + version(ref) + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.summary.owner.name").value("Bob Staff"))
            .andExpect(jsonPath("$.activity[1].action").value("REASSIGNED"))
            .andExpect(jsonPath("$.activity[1].actor").value("Maya Manager"))
            .andExpect(jsonPath("$.activity[1].from").value("Alice Staff"))
            .andExpect(jsonPath("$.activity[1].to").value("Bob Staff"));
    }

    @Test
    void signInStartsAtTheCompanyIdentityProvider() throws Exception {
        mvc.perform(get("/api/v1/auth/login"))
            .andExpect(status().isFound())
            .andExpect(r -> assertThat(r.getResponse().getRedirectedUrl()).isEqualTo("/api/v1/auth/oauth2/authorization/staff"));
    }
}
