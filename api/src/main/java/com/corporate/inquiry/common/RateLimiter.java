package com.corporate.inquiry.common;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory sliding window rate limiter per client IP.
 * Plan §13.4: 5 submissions/minute and 20 submissions/hour per IP.
 * Includes idle IP cleanup and maximum capacity enforcement.
 */
@Component
public class RateLimiter {
    public static final int DEFAULT_MAX_TRACKED_IPS = 10_000;

    private final int limitPerMinute;
    private final int limitPerHour;
    private final int maxTrackedIps;
    private final Map<String, Deque<Instant>> ipRequests;

    public RateLimiter() {
        this(5, 20, DEFAULT_MAX_TRACKED_IPS);
    }

    public RateLimiter(int limitPerMinute, int limitPerHour) {
        this(limitPerMinute, limitPerHour, DEFAULT_MAX_TRACKED_IPS);
    }

    public RateLimiter(int limitPerMinute, int limitPerHour, int maxTrackedIps) {
        this.limitPerMinute = limitPerMinute;
        this.limitPerHour = limitPerHour;
        this.maxTrackedIps = maxTrackedIps;
        this.ipRequests = new ConcurrentHashMap<>();
    }

    public record Decision(boolean allowed, long retryAfterSeconds) {
        public static Decision permit() {
            return new Decision(true, 0);
        }

        public static Decision reject(long retryAfterSeconds) {
            return new Decision(false, Math.max(1, retryAfterSeconds));
        }
    }

    public synchronized Decision checkAndRecord(String clientIp, Instant now) {
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = "unknown";
        }
        clientIp = bucketKey(clientIp);

        // Cap map size: if at capacity and clientIp is new, evict idle/oldest entry
        if (!ipRequests.containsKey(clientIp) && ipRequests.size() >= maxTrackedIps) {
            cleanupIdleIps(now);
            if (ipRequests.size() >= maxTrackedIps) {
                evictOldestEntry();
            }
        }

        Deque<Instant> timestamps = ipRequests.computeIfAbsent(clientIp, k -> new ArrayDeque<>());

        // Evict entries older than 1 hour (3600 seconds)
        Instant oneHourAgo = now.minusSeconds(3600);
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(oneHourAgo)) {
            timestamps.pollFirst();
        }

        // Count requests in the last 60 seconds
        Instant oneMinuteAgo = now.minusSeconds(60);
        long countLastMinute = 0;
        Instant oldestInLastMinute = null;
        for (Instant t : timestamps) {
            if (!t.isBefore(oneMinuteAgo)) {
                if (oldestInLastMinute == null) {
                    oldestInLastMinute = t;
                }
                countLastMinute++;
            }
        }

        if (countLastMinute >= limitPerMinute && oldestInLastMinute != null) {
            long retryAfter = 60 - Duration.between(oldestInLastMinute, now).toSeconds();
            return Decision.reject(retryAfter);
        }

        if (timestamps.size() >= limitPerHour) {
            Instant oldestInHour = timestamps.peekFirst();
            long retryAfter = 3600 - (oldestInHour != null ? Duration.between(oldestInHour, now).toSeconds() : 0);
            return Decision.reject(retryAfter);
        }

        timestamps.addLast(now);
        return Decision.permit();
    }

    @Scheduled(fixedRate = 300000, initialDelay = 300000)
    public synchronized void scheduledCleanup() {
        cleanupIdleIps(Instant.now());
    }

    public synchronized int cleanupIdleIps(Instant now) {
        Instant oneHourAgo = now.minusSeconds(3600);
        List<String> toRemove = new ArrayList<>();
        for (Map.Entry<String, Deque<Instant>> entry : ipRequests.entrySet()) {
            Deque<Instant> timestamps = entry.getValue();
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(oneHourAgo)) {
                timestamps.pollFirst();
            }
            if (timestamps.isEmpty()) {
                toRemove.add(entry.getKey());
            }
        }
        for (String ip : toRemove) {
            ipRequests.remove(ip);
        }
        return toRemove.size();
    }

    private void evictOldestEntry() {
        String oldestIp = null;
        Instant oldestTime = Instant.MAX;
        for (Map.Entry<String, Deque<Instant>> entry : ipRequests.entrySet()) {
            Instant last = entry.getValue().peekLast();
            if (last == null) {
                oldestIp = entry.getKey();
                break;
            }
            if (last.isBefore(oldestTime)) {
                oldestTime = last;
                oldestIp = entry.getKey();
            }
        }
        if (oldestIp != null) {
            ipRequests.remove(oldestIp);
        }
    }

    public synchronized void clear() {
        ipRequests.clear();
    }

    public synchronized int getTrackedIpCount() {
        return ipRequests.size();
    }

    public synchronized boolean isIpTracked(String ip) {
        return ipRequests.containsKey(ip);
    }

    /** IPv6 clients are bucketed by their /64 prefix so rotating addresses inside one allocation cannot reset the limit. */
    static String bucketKey(String clientIp) {
        // Literal-only guard: getByName never does a DNS lookup for an IPv6 literal.
        if (clientIp.indexOf(':') < 0 || !clientIp.matches("[0-9A-Fa-f:.]+")) return clientIp;
        try {
            byte[] a = java.net.InetAddress.getByName(clientIp).getAddress();
            if (a.length != 16) return clientIp;
            Arrays.fill(a, 8, 16, (byte) 0);
            return java.net.InetAddress.getByAddress(a).getHostAddress() + "/64";
        } catch (IllegalArgumentException | java.net.UnknownHostException notALiteral) {
            return clientIp;
        }
    }
}
