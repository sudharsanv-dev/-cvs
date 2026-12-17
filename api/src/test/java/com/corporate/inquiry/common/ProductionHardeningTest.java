package com.corporate.inquiry.common;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ProductionHardeningTest {
    @Test
    void onlyRemoteDatabasesWithTlsOffAreFlagged() {
        assertThat(ProductionReadinessWarnings.unencryptedRemoteDatabase(
            "jdbc:mysql://db.internal:3306/cvs_inquiry?useSSL=false")).isTrue();
        assertThat(ProductionReadinessWarnings.unencryptedRemoteDatabase(
            "jdbc:mysql://db.internal:3306/cvs_inquiry?sslMode=DISABLED")).isTrue();
        assertThat(ProductionReadinessWarnings.unencryptedRemoteDatabase(
            "jdbc:mysql://db.internal:3306/cvs_inquiry?sslMode=REQUIRED")).isFalse();
        assertThat(ProductionReadinessWarnings.unencryptedRemoteDatabase(
            "jdbc:mysql://localhost:3306/cvs_inquiry?useSSL=false")).isFalse();
    }

    @Test
    void anAddressIdentifiesOneClientOnlyWhenProxiesAreConfigured() {
        // hops=0 behind a load balancer: every request has the balancer's address.
        assertThat(new ClientIpResolver(0, "").identifiesOneClient("10.20.30.40")).isFalse();
        // The API reached directly: the peer is the client.
        assertThat(new ClientIpResolver(0, "", true).identifiesOneClient("10.20.30.40")).isTrue();
        var behindProxy = new ClientIpResolver(1, "10.0.0.0/24");
        assertThat(behindProxy.identifiesOneClient("203.0.113.7")).isTrue();
        assertThat(behindProxy.identifiesOneClient("10.0.0.5")).isFalse();   // a trusted proxy
        assertThat(behindProxy.identifiesOneClient("127.0.0.1")).isFalse();  // loopback
        assertThat(behindProxy.identifiesOneClient("unknown")).isFalse();
    }
}
