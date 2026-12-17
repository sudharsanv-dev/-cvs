package com.corporate.inquiry.careers;

import com.corporate.inquiry.common.ApiFailure;
import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Optional malware scan of uploaded CVs with ClamAV's clamd INSTREAM protocol (audit R-20).
 * Disabled while careers.clamav.host is empty (default), so nothing changes until a clamd
 * sidecar is configured (e.g. the clamav/clamav image on port 3310). When enabled it fails
 * closed: an infected file is rejected (422) and an unreachable scanner rejects the upload
 * (503) rather than storing an unscanned CV. No new dependency; plain socket I/O.
 */
@Component
public class CvScanner {
    private static final Logger log = LoggerFactory.getLogger(CvScanner.class);
    private static final int CHUNK = 64 * 1024;

    private final String host;
    private final int port;
    private final int timeoutMs;

    public CvScanner(String host, int port, int timeoutMs) {
        this(host, port, timeoutMs, false);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public CvScanner(@Value("${careers.clamav.host:}") String host,
                     @Value("${careers.clamav.port:3310}") int port,
                     @Value("${careers.clamav.timeout-ms:10000}") int timeoutMs,
                     @Value("${careers.clamav.required:false}") boolean required) {
        this.host = host == null ? "" : host.trim();
        this.port = port;
        this.timeoutMs = timeoutMs;
        // Opt-in hard guard: a deployment that requires scanning must not start without a scanner.
        if (required && this.host.isEmpty()) {
            throw new IllegalStateException("careers.clamav.required=true but CLAMAV_HOST is empty: refusing to accept unscanned CVs.");
        }
    }

    public boolean enabled() {
        return !host.isEmpty();
    }

    /** Throws ApiFailure when the file is infected or cannot be scanned; no-op when disabled. */
    public void check(byte[] bytes) {
        if (!enabled()) return;
        String reply;
        try {
            reply = scan(bytes);
        } catch (IOException e) {
            log.warn("CV scan unavailable ({}); upload rejected.", e.getClass().getSimpleName());
            throw new ApiFailure(HttpStatus.SERVICE_UNAVAILABLE, "Service temporarily unavailable.");
        }
        if (reply.endsWith("OK")) return;
        if (reply.endsWith("FOUND")) {
            log.warn("CV upload rejected by malware scan.");
            throw new ApiFailure(HttpStatus.UNPROCESSABLE_ENTITY, "The uploaded file could not be accepted.");
        }
        log.warn("Unexpected CV scan reply; upload rejected.");
        throw new ApiFailure(HttpStatus.SERVICE_UNAVAILABLE, "Service temporarily unavailable.");
    }

    String scan(byte[] bytes) throws IOException {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), timeoutMs);
            socket.setSoTimeout(timeoutMs);
            DataOutputStream out = new DataOutputStream(socket.getOutputStream());
            out.write("zINSTREAM\0".getBytes(StandardCharsets.US_ASCII));
            for (int off = 0; off < bytes.length; off += CHUNK) {
                int len = Math.min(CHUNK, bytes.length - off);
                out.writeInt(len);
                out.write(bytes, off, len);
            }
            out.writeInt(0);
            out.flush();
            InputStream in = socket.getInputStream();
            ByteArrayOutputStream reply = new ByteArrayOutputStream();
            int b;
            while ((b = in.read()) > 0 && reply.size() < 1024) reply.write(b);
            return reply.toString(StandardCharsets.US_ASCII).trim();
        }
    }
}
