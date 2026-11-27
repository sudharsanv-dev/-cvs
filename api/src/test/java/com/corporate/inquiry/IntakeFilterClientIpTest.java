package com.corporate.inquiry;

import com.corporate.inquiry.common.IntakeFilter;
import com.corporate.inquiry.common.RateLimiter;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class IntakeFilterClientIpTest {

    private final ObjectMapper json = new ObjectMapper();
    private final RateLimiter limiter = new RateLimiter();

    @Test
    void literalIpv4NormalizedCorrectly() {
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.195")).isEqualTo("203.0.113.195");
        assertThat(IntakeFilter.normalizeLiteralIp("  198.51.100.2  ")).isEqualTo("198.51.100.2");
    }

    @Test
    void ipv4PortStrippedCorrectly() {
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.195:44321")).isEqualTo("203.0.113.195");
        assertThat(IntakeFilter.normalizeLiteralIp("198.51.100.1:80")).isEqualTo("198.51.100.1");
    }

    @Test
    void literalIpv6NormalizedCorrectly() {
        assertThat(IntakeFilter.normalizeLiteralIp("2001:db8::1")).isEqualTo("2001:db8:0:0:0:0:0:1");
        assertThat(IntakeFilter.normalizeLiteralIp("::1")).isEqualTo("0:0:0:0:0:0:0:1");
    }

    @Test
    void bracketedIpv6WithPortStrippedCorrectly() {
        assertThat(IntakeFilter.normalizeLiteralIp("[2001:db8::1]:8080")).isEqualTo("2001:db8:0:0:0:0:0:1");
        assertThat(IntakeFilter.normalizeLiteralIp("[2001:db8::1]")).isEqualTo("2001:db8:0:0:0:0:0:1");
    }

    @Test
    void malformedOrDnsNamesReturnNullWithoutLookup() {
        // Must reject domain names without triggering DNS lookups
        assertThat(IntakeFilter.normalizeLiteralIp("evil.example.com")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("localhost")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("<script>alert(1)</script>")).isNull();
        // Invalid IPv4 octets
        assertThat(IntakeFilter.normalizeLiteralIp("999.999.999.999")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("256.0.0.1")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("1.2.3")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("1.2.3.4.5")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp(null)).isNull();
    }

    @Test
    void untrustedRemoteAddrIgnoresXffCompletely() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 1, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("198.51.100.99"); // Public internet, untrusted
        req.addHeader("X-Forwarded-For", "203.0.113.5");

        // Must preserve socket peer as basis of trust; XFF is ignored
        assertThat(filter.resolveClientIp(req)).isEqualTo("198.51.100.99");
    }

    @Test
    void trustedProxyResolvesRightMostHop() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 1, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.2.15"); // Trusted VPC proxy
        req.addHeader("X-Forwarded-For", "spoofed.ip.attacker, 203.0.113.77");

        // Must pick right-most hop (appended by trusted proxy) and normalize
        assertThat(filter.resolveClientIp(req)).isEqualTo("203.0.113.77");
    }

    @Test
    void malformedCandidateInXffFallsBackToRemoteAddr() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 1, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.2.15"); // Trusted VPC proxy
        req.addHeader("X-Forwarded-For", "evil.attacker.com"); // Malformed DNS string

        // Must fall back to remoteAddr instead of accepting unverified host
        assertThat(filter.resolveClientIp(req)).isEqualTo("10.0.2.15");
    }

    @Test
    void shortChainFallsBackToRemoteAddr() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 2, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.2.15");
        req.addHeader("X-Forwarded-For", "203.0.113.1"); // Only 1 entry, but hops=2

        // Hops larger than entry count must fall back to remoteAddr
        assertThat(filter.resolveClientIp(req)).isEqualTo("10.0.2.15");
    }

    @Test
    void ipv6LiteralInXffResolvedAndNormalized() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 1, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.2.15");
        req.addHeader("X-Forwarded-For", "2001:db8::1");

        assertThat(filter.resolveClientIp(req)).isEqualTo("2001:db8:0:0:0:0:0:1");
    }

    @Test
    void leadingZerosInIpv4RejectedDueToOctalAmbiguity() {
        assertThat(IntakeFilter.normalizeLiteralIp("010.0.0.1")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("192.168.01.1")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("127.000.000.001")).isNull();
    }

    @Test
    void portBoundsValidatedForIpv4AndIpv6() {
        // Out of bounds (< 1 or > 65535) must be rejected
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.1:0")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.1:65536")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.1:99999")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("[2001:db8::1]:0")).isNull();
        assertThat(IntakeFilter.normalizeLiteralIp("[2001:db8::1]:65536")).isNull();

        // Valid boundary ports (1 and 65535) accepted
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.1:1")).isEqualTo("203.0.113.1");
        assertThat(IntakeFilter.normalizeLiteralIp("203.0.113.1:65535")).isEqualTo("203.0.113.1");
        assertThat(IntakeFilter.normalizeLiteralIp("[2001:db8::1]:65535")).isEqualTo("2001:db8:0:0:0:0:0:1");
    }

    @Test
    void ipv6ZoneIdsStrippedAndNormalized() {
        assertThat(IntakeFilter.normalizeLiteralIp("fe80::1%eth0")).isEqualTo("fe80:0:0:0:0:0:0:1");
        assertThat(IntakeFilter.normalizeLiteralIp("[fe80::1%eth0]:8080")).isEqualTo("fe80:0:0:0:0:0:0:1");
    }

    @Test
    void whitespaceOrEmptyXffChainFallsBackToRemoteAddr() {
        var filter = new IntakeFilter(json, "http://localhost:3050", limiter, 1, "10.0.0.0/16");
        var req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.2.15");
        req.addHeader("X-Forwarded-For", "   ,  , \t ");

        assertThat(filter.resolveClientIp(req)).isEqualTo("10.0.2.15");
    }
}
