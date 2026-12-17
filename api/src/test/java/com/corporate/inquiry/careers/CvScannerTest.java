package com.corporate.inquiry.careers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.corporate.inquiry.common.ApiFailure;
import java.io.DataInputStream;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

/** Audit R-20: optional clamd INSTREAM scan, verified against a fake clamd. */
class CvScannerTest {

    /** Starts a one-shot fake clamd that reads the INSTREAM upload and answers with {@code reply}. */
    static int fakeClamd(String reply, AtomicInteger received) throws Exception {
        ServerSocket server = new ServerSocket(0);
        Thread t = new Thread(() -> {
            try (server; var s = server.accept()) {
                var in = new DataInputStream(s.getInputStream());
                in.readNBytes("zINSTREAM\0".length());
                for (int len; (len = in.readInt()) > 0; ) received.addAndGet(in.readNBytes(len).length);
                s.getOutputStream().write((reply + "\0").getBytes(StandardCharsets.US_ASCII));
            } catch (Exception ignored) { }
        });
        t.setDaemon(true);
        t.start();
        return server.getLocalPort();
    }

    @Test
    void disabledByDefaultIsANoOp() {
        var scanner = new CvScanner("", 3310, 1000);
        assertThat(scanner.enabled()).isFalse();
        assertThatCode(() -> scanner.check(new byte[] {1, 2, 3})).doesNotThrowAnyException();
    }

    @Test
    void requiredScanningRefusesToStartWithoutAHost() {
        assertThatThrownBy(() -> new CvScanner("", 3310, 1000, true))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("careers.clamav.required");
        assertThatCode(() -> new CvScanner("127.0.0.1", 3310, 1000, true)).doesNotThrowAnyException();
    }

    @Test
    void cleanFileIsAcceptedAndStreamedCompletely() throws Exception {
        var received = new AtomicInteger();
        byte[] cv = new byte[150_000]; // spans several 64 KiB chunks
        int port = fakeClamd("stream: OK", received);
        assertThatCode(() -> new CvScanner("127.0.0.1", port, 5000).check(cv)).doesNotThrowAnyException();
        assertThat(received.get()).isEqualTo(cv.length);
    }

    @Test
    void infectedFileIsRejectedWith422() throws Exception {
        int port = fakeClamd("stream: Eicar-Test-Signature FOUND", new AtomicInteger());
        assertThatThrownBy(() -> new CvScanner("127.0.0.1", port, 5000).check(new byte[] {1}))
            .isInstanceOfSatisfying(ApiFailure.class, f -> assertThat(f.status).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY));
    }

    @Test
    void unreachableScannerFailsClosedWith503() throws Exception {
        int unusedPort;
        try (var probe = new ServerSocket(0)) { unusedPort = probe.getLocalPort(); }
        assertThatThrownBy(() -> new CvScanner("127.0.0.1", unusedPort, 1000).check(new byte[] {1}))
            .isInstanceOfSatisfying(ApiFailure.class, f -> assertThat(f.status).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }
}
