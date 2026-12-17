package com.corporate.inquiry.common;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Client IP for rate limiting and visitor hashing. Reads X-Forwarded-For only when the direct peer
 * is loopback or a configured trusted proxy, and then takes the entry {@code hops} from the right
 * (inquiry.trusted-proxies.hops / .cidrs). Shared by the intake filter, admin password sign-in and
 * the visitor counter so every endpoint resolves the same address.
 */
@Component
public class ClientIpResolver {
    private final int proxyHops;
    private final TrustedProxies trustedProxies;
    private final boolean directClients;

    public ClientIpResolver(
        @Value("${inquiry.trusted-proxies.hops:0}") int proxyHops,
        @Value("${inquiry.trusted-proxies.cidrs:}") String trustedProxyCidrs
    ) {
        this(proxyHops, trustedProxyCidrs, false);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public ClientIpResolver(
        @Value("${inquiry.trusted-proxies.hops:0}") int proxyHops,
        @Value("${inquiry.trusted-proxies.cidrs:}") String trustedProxyCidrs,
        @Value("${inquiry.trusted-proxies.direct-clients:false}") boolean directClients
    ) {
        this.proxyHops = proxyHops;
        this.trustedProxies = new TrustedProxies(trustedProxyCidrs);
        this.directClients = directClients;
    }

    /**
     * True when a resolved address can be taken to mean one client rather than a shared hop: the proxy
     * hop count is configured (or the API is reached directly, inquiry.trusted-proxies.direct-clients=true)
     * and the address is neither loopback nor a trusted proxy. With hops=0 behind a load balancer every
     * request resolves to the balancer, so nothing may be trusted per address.
     */
    public boolean identifiesOneClient(String ip) {
        if (proxyHops <= 0 && !directClients) return false;
        return ip != null && !ip.isBlank() && !"unknown".equals(ip) && !trustedProxies.isTrusted(ip);
    }

    public String resolve(HttpServletRequest req) {
        String remoteAddr = req.getRemoteAddr() != null ? req.getRemoteAddr().trim() : "unknown";
        // hops=0: ignore X-Forwarded-For entirely and use getRemoteAddr()
        if (proxyHops <= 0 || !trustedProxies.isTrusted(remoteAddr)) return remoteAddr;
        String xff = req.getHeader("X-Forwarded-For");
        if (xff == null || xff.isBlank()) return remoteAddr;
        List<String> entries = Arrays.stream(xff.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        // hops larger than the entry count falls back to remoteAddr (not entry 0)
        if (proxyHops > entries.size()) return remoteAddr;
        String normalized = IntakeFilter.normalizeLiteralIp(entries.get(entries.size() - proxyHops));
        // Malformed candidate IP falls back safely to remoteAddr
        return normalized != null && !normalized.isBlank() ? normalized : remoteAddr;
    }
}
