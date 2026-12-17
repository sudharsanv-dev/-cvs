package com.corporate.inquiry.common;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * Loud startup warnings for protections that are optional in development but expected in a public
 * deployment. They warn instead of failing so an existing deployment (and the CI production smoke
 * run) keeps starting; set {@code careers.clamav.required=true} to make the CV scan mandatory.
 *
 * <ul>
 *   <li>{@code inquiry.trusted-proxies.hops=0}: every visitor behind the web tier or a load balancer
 *       shares one rate-limit bucket, so one busy minute can block the contact form and staff sign-in
 *       for everyone.</li>
 *   <li>No ClamAV host: uploaded CVs are stored and emailed without a malware scan.</li>
 *   <li>No CAPTCHA: the contact and careers forms rely on the honeypot and per-IP limits only.</li>
 *   <li>A non-local database URL with TLS switched off ({@code useSSL=false} / {@code sslMode=DISABLED}).</li>
 * </ul>
 */
@Component
public class ProductionReadinessWarnings {
    private static final Logger log = LoggerFactory.getLogger(ProductionReadinessWarnings.class);

    private final Environment environment;
    private final int proxyHops;
    private final String proxyCidrs;
    private final String clamavHost;
    private final String captchaUrl;
    private final String datasourceUrl;

    public ProductionReadinessWarnings(
        Environment environment,
        @Value("${inquiry.trusted-proxies.hops:0}") int proxyHops,
        @Value("${inquiry.trusted-proxies.cidrs:}") String proxyCidrs,
        @Value("${careers.clamav.host:}") String clamavHost,
        @Value("${inquiry.captcha.url:}") String captchaUrl,
        @Value("${spring.datasource.url:}") String datasourceUrl
    ) {
        this.datasourceUrl = datasourceUrl == null ? "" : datasourceUrl;
        this.environment = environment;
        this.proxyHops = proxyHops;
        this.proxyCidrs = proxyCidrs == null ? "" : proxyCidrs.trim();
        this.clamavHost = clamavHost == null ? "" : clamavHost.trim();
        this.captchaUrl = captchaUrl == null ? "" : captchaUrl.trim();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void warn() {
        if (!environment.acceptsProfiles(Profiles.of("production"))) return;
        if (proxyHops <= 0) {
            log.warn("PRODUCTION_WARNING INQUIRY_TRUSTED_PROXIES_HOPS=0: X-Forwarded-For is ignored, so all visitors behind a proxy "
                + "share one rate-limit and sign-in bucket. Set the hop count and INQUIRY_TRUSTED_PROXY_CIDRS (see DEPLOYMENT.md).");
        } else if (proxyCidrs.isEmpty()) {
            log.warn("PRODUCTION_WARNING INQUIRY_TRUSTED_PROXY_CIDRS is empty: only loopback peers are trusted, so a remote "
                + "web tier or load balancer collapses all visitors into one rate-limit bucket.");
        }
        if (clamavHost.isEmpty()) {
            log.warn("PRODUCTION_WARNING CLAMAV_HOST is not set: uploaded CVs are stored and emailed without a malware scan. "
                + "Set CLAMAV_HOST, and CAREERS_CLAMAV_REQUIRED=true to refuse startup without it.");
        }
        if (captchaUrl.isEmpty()) {
            log.warn("PRODUCTION_WARNING CAPTCHA is not configured: the contact and careers forms rely on the honeypot and "
                + "per-IP rate limits only.");
        }
        if (unencryptedRemoteDatabase(datasourceUrl)) {
            log.warn("PRODUCTION_WARNING DB_URL turns TLS off for a non-local database: use sslMode=REQUIRED (or VERIFY_IDENTITY) "
                + "for RDS / managed MySQL.");
        }
    }

    /** A JDBC URL to a host other than localhost / 127.0.0.1 with useSSL=false or sslMode=DISABLED. */
    static boolean unencryptedRemoteDatabase(String url) {
        String u = url.toLowerCase(java.util.Locale.ROOT);
        boolean tlsOff = u.contains("usessl=false") || u.contains("sslmode=disabled");
        boolean local = u.contains("//localhost") || u.contains("//127.0.0.1") || u.contains("//[::1]");
        return tlsOff && !local;
    }
}
