package com.corporate.inquiry;

import com.corporate.inquiry.common.TrustedProxies;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Pure unit test: no Spring context, no database. */
class TrustedProxiesTest {

    @Test
    void loopbackIsAlwaysTrusted() {
        var none = new TrustedProxies("");
        assertThat(none.isTrusted("127.0.0.1")).isTrue();
        assertThat(none.isTrusted("::1")).isTrue();
        assertThat(none.isTrusted("0:0:0:0:0:0:0:1")).isTrue();
    }

    @Test
    void privateVpcAddressTrustedOnlyWhenConfigured() {
        assertThat(new TrustedProxies("").isTrusted("10.0.3.17")).isFalse();
        var vpc = new TrustedProxies("10.0.0.0/16, 192.168.10.0/24");
        assertThat(vpc.isTrusted("10.0.3.17")).isTrue();
        assertThat(vpc.isTrusted("10.1.0.1")).isFalse();
        assertThat(vpc.isTrusted("192.168.10.200")).isTrue();
        assertThat(vpc.isTrusted("192.168.11.1")).isFalse();
    }

    @Test
    void nonByteAlignedPrefix() {
        var p = new TrustedProxies("172.16.0.0/12");
        assertThat(p.isTrusted("172.31.255.255")).isTrue();
        assertThat(p.isTrusted("172.32.0.1")).isFalse();
    }

    @Test
    void publicAndGarbageAddressesAreNotTrusted() {
        var vpc = new TrustedProxies("10.0.0.0/16");
        assertThat(vpc.isTrusted("203.0.113.9")).isFalse();
        assertThat(vpc.isTrusted("evil.example")).isFalse();
        assertThat(vpc.isTrusted("")).isFalse();
        assertThat(vpc.isTrusted(null)).isFalse();
    }

    @Test
    void invalidCidrFailsFast() {
        assertThatThrownBy(() -> new TrustedProxies("10.0.0.0/40")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new TrustedProxies("not-a-network")).isInstanceOf(IllegalArgumentException.class);
    }
}
