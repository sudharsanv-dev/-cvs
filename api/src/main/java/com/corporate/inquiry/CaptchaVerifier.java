package com.corporate.inquiry;

import com.corporate.inquiry.common.ApiFailure;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class CaptchaVerifier {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    private final ObjectMapper json;
    private final String url;
    private final String secret;

    public CaptchaVerifier(
        ObjectMapper json,
        @Value("${inquiry.captcha.url:}") String url,
        @Value("${inquiry.captcha.secret:}") String secret
    ) {
        this.json = json;
        this.url = url;
        this.secret = secret;
        if (url.isBlank() != secret.isBlank() || (!url.isBlank() && !"https".equals(URI.create(url).getScheme()))) {
            throw new IllegalStateException("Configure CAPTCHA with an HTTPS URL and secret.");
        }
    }

    public void verify(String token) {
        if (url.isBlank()) return;
        if (token == null || token.isBlank()) throw rejected();
        String form = "secret=" + encode(secret) + "&response=" + encode(token);
        var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(3))
            .header("Content-Type", "application/x-www-form-urlencoded")
            .POST(HttpRequest.BodyPublishers.ofString(form)).build();
        try {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) throw unavailable();
            if (!json.readTree(response.body()).path("success").asBoolean(false)) throw rejected();
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } catch (java.io.IOException failure) {
            throw unavailable();
        }
    }

    private static String encode(String s) { return URLEncoder.encode(s, StandardCharsets.UTF_8); }
    private static ApiFailure rejected() { return new ApiFailure(HttpStatus.FORBIDDEN, "CAPTCHA verification failed."); }
    private static ApiFailure unavailable() { return new ApiFailure(HttpStatus.SERVICE_UNAVAILABLE, "CAPTCHA verification unavailable."); }
}
