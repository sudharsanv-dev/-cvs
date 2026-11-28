package com.corporate.inquiry.visitors;

import com.corporate.inquiry.common.ClientIpResolver;
import com.corporate.inquiry.common.RateLimiter;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Arrays;
import java.util.regex.Pattern;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * POST /api/v1/visitors/ping (no body) returns {"live": n, "today": n} for the footer counter.
 * Public and cookieless. Not counted (counts are still returned): Global Privacy Control or
 * Do Not Track, signed-in staff (session cookie present) and obvious bots. Own per-IP limit.
 */
@RestController
public class VisitorController {
    public static final String PING = "/api/v1/visitors/ping";
    private static final Pattern BOT = Pattern.compile("(?i)bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget|python|java/|httpclient");

    private final VisitorCounter counter;
    private final ClientIpResolver clientIps;
    // A 30 s heartbeat is about 2 requests a minute per visitor; this stops flooding.
    private final RateLimiter limiter = new RateLimiter(20, 400);

    public VisitorController(VisitorCounter counter, ClientIpResolver clientIps) {
        this.counter = counter;
        this.clientIps = clientIps;
    }

    @PostMapping(PING)
    public ResponseEntity<VisitorCounter.Counts> ping(HttpServletRequest req) {
        String ip = clientIps.resolve(req);
        if (!limiter.checkAndRecord(ip, Instant.now()).allowed()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).cacheControl(CacheControl.noStore()).build();
        }
        String ua = req.getHeader("User-Agent");
        boolean optOut = "1".equals(req.getHeader("Sec-GPC")) || "1".equals(req.getHeader("DNT"));
        boolean staff = req.getCookies() != null && Arrays.stream(req.getCookies()).map(Cookie::getName).anyMatch("CVS_STAFF_SESSION"::equals);
        boolean bot = ua == null || ua.isBlank() || BOT.matcher(ua).find();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(counter.ping(ip, ua, !(optOut || staff || bot)));
    }
}
