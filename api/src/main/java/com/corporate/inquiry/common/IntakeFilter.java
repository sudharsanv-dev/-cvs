package com.corporate.inquiry.common;

import com.corporate.inquiry.InquiryController;
import com.corporate.inquiry.careers.CareersController;
import tools.jackson.databind.ObjectMapper;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.filter.OncePerRequestFilter;

public final class IntakeFilter extends OncePerRequestFilter {
    private static final int MAX_BYTES = 64 * 1024;
    /** Job application with CV (5 MB) plus form fields. */
    private static final long MAX_APPLICATION_BYTES = 6L * 1024 * 1024;
    private final ObjectMapper json;
    private final List<String> allowedOrigins;
    private final RateLimiter rateLimiter;
    private final int proxyHops;
    private final TrustedProxies trustedProxies;

    public IntakeFilter(ObjectMapper json, String rawOrigins, RateLimiter rateLimiter) {
        this(json, rawOrigins, rateLimiter, 0);
    }

    public IntakeFilter(ObjectMapper json, String rawOrigins, RateLimiter rateLimiter, int proxyHops) {
        this(json, rawOrigins, rateLimiter, proxyHops, null);
    }

    public IntakeFilter(ObjectMapper json, String rawOrigins, RateLimiter rateLimiter, int proxyHops, String trustedProxyCidrs) {
        this.json = json;
        this.allowedOrigins = rawOrigins != null
            ? Arrays.stream(rawOrigins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList()
            : List.of("http://localhost:3050");
        this.rateLimiter = rateLimiter != null ? rateLimiter : new RateLimiter();
        this.proxyHops = proxyHops;
        this.trustedProxies = new TrustedProxies(trustedProxyCidrs);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        boolean careers = "POST".equals(req.getMethod()) && CareersController.APPLY.equals(req.getServletPath());
        if (!careers && (!"POST".equals(req.getMethod()) || !InquiryController.INQUIRIES.equals(req.getServletPath()))) {
            chain.doFilter(req, res);
            return;
        }

        res.setHeader("Cache-Control", "no-store");

        // Verify Origin if supplied
        String suppliedOrigin = req.getHeader("Origin");
        if (suppliedOrigin != null && !allowedOrigins.contains(suppliedOrigin)) {
            reject(req, res, HttpStatus.FORBIDDEN, "Origin is not allowed.");
            return;
        }

        // Rate limiting: 5 submissions/min, 20 submissions/hour per IP (Plan §13.4)
        String clientIp = resolveClientIp(req);
        RateLimiter.Decision decision = rateLimiter.checkAndRecord(clientIp, Instant.now());
        if (!decision.allowed()) {
            res.setHeader("Retry-After", String.valueOf(decision.retryAfterSeconds()));
            reject(req, res, HttpStatus.TOO_MANY_REQUESTS, "Too many inquiry submissions. Please wait before retrying.");
            return;
        }

        // Job applications: multipart form (fields + CV), declared size within 6 MiB, streamed to the multipart parser.
        if (careers) {
            String contentType = req.getContentType();
            if (contentType == null || !contentType.toLowerCase(java.util.Locale.ROOT).startsWith("multipart/form-data")) {
                reject(req, res, HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Expected multipart/form-data.");
                return;
            }
            long length = req.getContentLengthLong();
            // Unknown length (chunked) is still capped by spring.servlet.multipart.max-request-size.
            if (length > MAX_APPLICATION_BYTES) {
                reject(req, res, HttpStatus.PAYLOAD_TOO_LARGE, "The application (including the CV) must be under 6 MB.");
                return;
            }
            chain.doFilter(req, res);
            return;
        }

        // Verify Content-Type is UTF-8 application/json
        try {
            String contentType = req.getContentType();
            if (contentType == null) {
                throw new IllegalArgumentException();
            }
            var media = MediaType.parseMediaType(contentType);
            if (!"application".equalsIgnoreCase(media.getType()) || !"json".equalsIgnoreCase(media.getSubtype())
                    || (media.getCharset() != null && !StandardCharsets.UTF_8.equals(media.getCharset()))) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException invalid) {
            reject(req, res, HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Expected application/json encoded as UTF-8.");
            return;
        }

        if (req.getHeader("Content-Encoding") != null && !"identity".equalsIgnoreCase(req.getHeader("Content-Encoding"))) {
            reject(req, res, HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Unsupported content encoding.");
            return;
        }

        // Body size cap: 64 KiB
        if (req.getContentLengthLong() > MAX_BYTES) {
            reject(req, res, HttpStatus.PAYLOAD_TOO_LARGE, "Request body exceeds 64 KiB.");
            return;
        }

        byte[] bytes = req.getInputStream().readNBytes(MAX_BYTES + 1);
        if (bytes.length > MAX_BYTES) {
            reject(req, res, HttpStatus.PAYLOAD_TOO_LARGE, "Request body exceeds 64 KiB.");
            return;
        }

        chain.doFilter(new CachedRequest(req, bytes), res);
    }

    public String resolveClientIp(HttpServletRequest req) {
        String remoteAddr = req.getRemoteAddr() != null ? req.getRemoteAddr().trim() : "unknown";
        if (proxyHops <= 0) {
            // hops=0: ignore X-Forwarded-For entirely and use getRemoteAddr()
            return remoteAddr;
        }

        if (isLoopbackOrTrustedProxy(remoteAddr)) {
            String xff = req.getHeader("X-Forwarded-For");
            if (xff != null && !xff.isBlank()) {
                List<String> entries = Arrays.stream(xff.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
                if (proxyHops <= entries.size()) {
                    int targetIndex = entries.size() - proxyHops;
                    String candidate = entries.get(targetIndex);
                    String normalized = normalizeLiteralIp(candidate);
                    if (normalized != null && !normalized.isBlank()) {
                        return normalized;
                    }
                    // Malformed candidate IP falls back safely to remoteAddr
                    return remoteAddr;
                } else {
                    // hops larger than the entry count falls back to remoteAddr (not entry 0)
                    return remoteAddr;
                }
            }
        }
        return remoteAddr;
    }

    public static String normalizeLiteralIp(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String s = raw.trim();

        // Strip bracketed IPv6 and optional port: [2001:db8::1]:8080 or [2001:db8::1]
        if (s.startsWith("[") && s.contains("]")) {
            int closeBracket = s.indexOf(']');
            String inside = s.substring(1, closeBracket);
            // Strip zone ID (%eth0) before validation
            int zoneIdx = inside.indexOf('%');
            if (zoneIdx >= 0) inside = inside.substring(0, zoneIdx);
            // Validate optional port after bracket
            String afterBracket = s.substring(closeBracket + 1);
            if (!afterBracket.isEmpty()) {
                if (!afterBracket.startsWith(":") || !isValidPort(afterBracket.substring(1))) return null;
            }
            if (isValidIpv6(inside)) {
                return normalizeIpv6(inside);
            }
            return null;
        }

        // Strip IPv4 port if present: 203.0.113.1:54321
        int colon = s.indexOf(':');
        if (colon > 0 && s.indexOf(':', colon + 1) == -1) {
            String ipPart = s.substring(0, colon);
            String portPart = s.substring(colon + 1);
            if (isValidIpv4(ipPart)) {
                if (!isValidPort(portPart)) return null;
                return ipPart;
            }
            return null;
        }

        if (isValidIpv4(s)) {
            return s;
        }

        // Strip zone ID from bare IPv6
        int zoneIdx = s.indexOf('%');
        String ipv6Part = zoneIdx >= 0 ? s.substring(0, zoneIdx) : s;
        if (isValidIpv6(ipv6Part)) {
            return normalizeIpv6(ipv6Part);
        }

        return null;
    }

    public static boolean isValidIpv4(String s) {
        String[] parts = s.split("\\.", -1);
        if (parts.length != 4) return false;
        for (String part : parts) {
            if (part.isEmpty() || part.length() > 3) return false;
            for (int i = 0; i < part.length(); i++) {
                char c = part.charAt(i);
                if (c < '0' || c > '9') return false;
            }
            if (part.length() > 1 && part.startsWith("0")) return false;
            try {
                int val = Integer.parseInt(part);
                if (val < 0 || val > 255) return false;
            } catch (NumberFormatException e) {
                return false;
            }
        }
        return true;
    }

    /**
     * Validates port number string is a valid TCP/UDP port (1-65535).
     */
    public static boolean isValidPort(String s) {
        if (s == null || s.isEmpty() || s.length() > 5) return false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c < '0' || c > '9') return false;
        }
        try {
            int port = Integer.parseInt(s);
            return port >= 1 && port <= 65535;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    public static boolean isValidIpv6(String s) {
        if (!s.matches("^[0-9a-fA-F:]+$") || !s.contains(":")) {
            return false;
        }
        try {
            java.net.InetAddress addr = java.net.InetAddress.getByName(s);
            return addr instanceof java.net.Inet6Address;
        } catch (Exception e) {
            return false;
        }
    }

    public static String normalizeIpv6(String s) {
        try {
            java.net.InetAddress addr = java.net.InetAddress.getByName(s);
            return addr.getHostAddress().toLowerCase();
        } catch (Exception e) {
            return s.toLowerCase();
        }
    }

    private boolean isLoopbackOrTrustedProxy(String addr) {
        return trustedProxies.isTrusted(addr);
    }

    private void reject(HttpServletRequest req, HttpServletResponse res, HttpStatus status, String detail) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        json.writeValue(res.getOutputStream(), ProblemDetail.of(status, detail, req.getRequestURI(), List.of()));
    }

    private static final class CachedRequest extends HttpServletRequestWrapper {
        private final byte[] bytes;

        CachedRequest(HttpServletRequest request, byte[] bytes) {
            super(request);
            this.bytes = bytes;
        }

        @Override
        public ServletInputStream getInputStream() {
            var input = new ByteArrayInputStream(bytes);
            return new ServletInputStream() {
                @Override public boolean isFinished() { return input.available() == 0; }
                @Override public boolean isReady() { return true; }
                @Override public void setReadListener(ReadListener listener) { throw new UnsupportedOperationException(); }
                @Override public int read() { return input.read(); }
                @Override public int read(byte[] dst, int off, int len) { return input.read(dst, off, len); }
            };
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }
}
