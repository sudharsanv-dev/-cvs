package com.corporate.inquiry.common;

import java.net.InetAddress;
import java.util.Arrays;
import java.util.List;

/**
 * Decides whether the direct TCP peer is a proxy we control, so that its
 * X-Forwarded-For header may be trusted.
 *
 * Loopback is always trusted (local Next.js dev/prod server on the same host).
 * In production the API sees the Next.js task's PRIVATE VPC address, not loopback,
 * so the VPC/subnet range must be configured via INQUIRY_TRUSTED_PROXY_CIDRS
 * (comma-separated, e.g. "10.0.0.0/16"). Never put public ranges here.
 */
public final class TrustedProxies {
    private record Cidr(byte[] network, int prefix) {}

    private final List<Cidr> cidrs;

    public TrustedProxies(String rawCidrs) {
        this.cidrs = rawCidrs == null ? List.of()
            : Arrays.stream(rawCidrs.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(TrustedProxies::parse)
                .toList();
    }

    public boolean isTrusted(String addr) {
        if (addr == null || addr.isBlank()) return false;
        final InetAddress ip;
        try {
            // Only literal IPs are expected from getRemoteAddr(); never resolve host names.
            if (!addr.matches("[0-9a-fA-F:.%]+")) return false;
            ip = InetAddress.getByName(addr);
        } catch (Exception invalid) {
            return false;
        }
        if (ip.isLoopbackAddress()) return true;
        byte[] bytes = ip.getAddress();
        for (Cidr c : cidrs) {
            if (matches(bytes, c)) return true;
        }
        return false;
    }

    private static boolean matches(byte[] ip, Cidr c) {
        if (ip.length != c.network().length) return false;
        int fullBytes = c.prefix() / 8;
        int remainingBits = c.prefix() % 8;
        for (int i = 0; i < fullBytes; i++) {
            if (ip[i] != c.network()[i]) return false;
        }
        if (remainingBits == 0) return true;
        int mask = (0xFF << (8 - remainingBits)) & 0xFF;
        return (ip[fullBytes] & mask) == (c.network()[fullBytes] & mask);
    }

    private static Cidr parse(String text) {
        String[] parts = text.split("/", 2);
        try {
            if (!parts[0].matches("[0-9a-fA-F:.]+")) throw new IllegalArgumentException();
            byte[] network = InetAddress.getByName(parts[0]).getAddress();
            int max = network.length * 8;
            int prefix = parts.length == 2 ? Integer.parseInt(parts[1]) : max;
            if (prefix < 0 || prefix > max) throw new IllegalArgumentException();
            return new Cidr(network, prefix);
        } catch (Exception invalid) {
            throw new IllegalArgumentException("Invalid trusted proxy CIDR: " + text);
        }
    }
}
