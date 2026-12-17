package com.corporate.inquiry.visitors;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Privacy-safe live visitor counter for the site footer.
 * A visitor key is SHA-256(daily salt + IP + User-Agent). The salt is random, rotates at
 * midnight (site time zone) and is never stored, so keys cannot be reversed or linked across
 * days. "live" = distinct keys seen in the last {@link #LIVE_WINDOW}; "today" = distinct keys
 * today, persisted only as a count in visitor_daily. Both in-memory sets are size-capped.
 */
@Service
public class VisitorCounter {
    static final Duration LIVE_WINDOW = Duration.ofMinutes(2);
    private static final int MAX_TRACKED = 200_000;

    public record Counts(long live, long today) {}

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final ZoneId zone;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Instant> lastSeen = new ConcurrentHashMap<>();
    private final Set<String> seenToday = ConcurrentHashMap.newKeySet();
    private LocalDate day;
    private byte[] salt;
    private long todayCount;

    @org.springframework.beans.factory.annotation.Autowired
    public VisitorCounter(JdbcTemplate jdbc, @Value("${visitors.time-zone:Asia/Kolkata}") String zone) {
        this(jdbc, Clock.systemUTC(), ZoneId.of(zone));
    }

    VisitorCounter(JdbcTemplate jdbc, Clock clock, ZoneId zone) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.zone = zone;
    }

    /** Records one visit (unless {@code count} is false) and returns the current counts. */
    public Counts ping(String ip, String userAgent, boolean count) {
        LocalDate newVisitorDay = null;
        Counts counts;
        synchronized (this) {
            Instant now = clock.instant();
            rollDayIfNeeded(now);
            if (count) {
                String key = key(ip, userAgent);
                if (lastSeen.size() < MAX_TRACKED || lastSeen.containsKey(key)) lastSeen.put(key, now);
                if (seenToday.size() < MAX_TRACKED && seenToday.add(key)) {
                    todayCount++;
                    newVisitorDay = day;
                }
            }
            Instant cutoff = now.minus(LIVE_WINDOW);
            long live = lastSeen.values().stream().filter(t -> t.isAfter(cutoff)).count();
            counts = new Counts(live, todayCount);
        }
        // The database write happens outside the lock, so a slow database never queues every visitor.
        if (newVisitorDay != null) {
            jdbc.update("INSERT INTO visitor_daily (visit_day, visitors) VALUES (?, 1) ON DUPLICATE KEY UPDATE visitors = visitors + 1", newVisitorDay);
        }
        return counts;
    }

    @Scheduled(fixedRate = 60_000, initialDelay = 60_000)
    public synchronized void evictStale() {
        Instant cutoff = clock.instant().minus(LIVE_WINDOW);
        lastSeen.values().removeIf(t -> t.isBefore(cutoff));
    }

    private void rollDayIfNeeded(Instant now) {
        LocalDate today = LocalDate.ofInstant(now, zone);
        if (today.equals(day)) return;
        // After a restart the stored count is the starting point; visitors seen before the
        // restart may be counted once more (acceptable for a footer indicator). Read first: if the
        // database is down the roll is retried on the next ping instead of keeping a wrong count all day.
        Long stored = jdbc.query("SELECT visitors FROM visitor_daily WHERE visit_day = ?", rs -> rs.next() ? rs.getLong(1) : 0L, today);
        day = today;
        salt = new byte[32];
        random.nextBytes(salt);
        seenToday.clear();
        lastSeen.clear();
        todayCount = stored == null ? 0 : stored;
    }

    private String key(String ip, String userAgent) {
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            sha.update(salt);
            sha.update((ip == null ? "" : ip).getBytes(StandardCharsets.UTF_8));
            sha.update((byte) 0);
            sha.update((userAgent == null ? "" : userAgent).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(sha.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
