package com.corporate.inquiry;

import com.corporate.inquiry.notification.MailSenderSettings;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.autoconfigure.ssl.SslAutoConfiguration;
import org.springframework.boot.mail.autoconfigure.MailSenderAutoConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.env.SystemEnvironmentPropertySource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.ResourcePropertySource;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * The production STARTTLS guard (audit SEC-F06) and the exact environment variables the CI production
 * smoke journey passes to the API container. No database and no network are needed, except for the
 * opt-in live test, which only runs when SMTP_TLS_SINK_PORT points at a running tools/smtp-sink.mjs in
 * STARTTLS-required mode (see tools/test-e2e-smoke-journey.ps1).
 */
class MailSenderSettingsTest {
    static final String GUARD_MESSAGE = "SMTP_STARTTLS_REQUIRED must be true under the production profile: "
        + "mail could otherwise be sent without encryption if the server does not offer STARTTLS.";

    // ---- MailSenderSettings on its own ------------------------------------------------------------

    @Test
    void productionWithStarttlsRequiredIsAccepted() {
        var sender = new JavaMailSenderImpl();
        sender.getJavaMailProperties().setProperty("mail.smtp.starttls.enable", "true");
        sender.getJavaMailProperties().setProperty("mail.smtp.starttls.required", "true");
        assertThatCode(() -> postProcess(sender, "production")).doesNotThrowAnyException();
        assertThat(sender.getJavaMailProperties().getProperty("mail.smtp.starttls.required")).isEqualTo("true");
    }

    @Test
    void productionWithoutStarttlsRequiredFailsWithTheGuardMessage() {
        var notRequired = new JavaMailSenderImpl();
        notRequired.getJavaMailProperties().setProperty("mail.smtp.starttls.enable", "true");
        notRequired.getJavaMailProperties().setProperty("mail.smtp.starttls.required", "false");
        assertThatThrownBy(() -> postProcess(notRequired, "production"))
            .isInstanceOf(IllegalStateException.class)
            .hasMessage(GUARD_MESSAGE);

        assertThatThrownBy(() -> postProcess(new JavaMailSenderImpl(), "production"))
            .isInstanceOf(IllegalStateException.class)
            .hasMessage(GUARD_MESSAGE);
    }

    @Test
    void nonProductionPlainSinkIsAccepted() {
        var plain = new JavaMailSenderImpl();
        plain.getJavaMailProperties().setProperty("mail.smtp.auth", "true");
        plain.getJavaMailProperties().setProperty("mail.smtp.starttls.required", "false");
        assertThatCode(() -> postProcess(plain)).doesNotThrowAnyException();
        assertThatCode(() -> postProcess(new JavaMailSenderImpl(), "local")).doesNotThrowAnyException();
        // No username: AUTH is switched off so a local capture sink accepts the connection.
        assertThat(plain.getJavaMailProperties().getProperty("mail.smtp.auth")).isEqualTo("false");
    }

    // ---- Real Spring Boot binding of application.properties + container environment ----------------

    @Test
    void ciProductionSmokeEnvironmentRequiresStarttls() {
        runner(Map.of(
                "SPRING_MAIL_HOST", "smtp-sink",
                "SPRING_MAIL_PORT", "1025",
                "SMTP_STARTTLS_REQUIRED", "true"), "production")
            .run(context -> {
                assertThat(context).hasNotFailed();
                var props = ((JavaMailSenderImpl) context.getBean(JavaMailSender.class)).getJavaMailProperties();
                assertThat(props.getProperty("mail.smtp.starttls.enable")).isEqualTo("true");
                assertThat(props.getProperty("mail.smtp.starttls.required")).isEqualTo("true");
                assertThat(props.getProperty("mail.smtp.auth")).isEqualTo("false");
                // Production defaults stay strict: no blanket trust and no implicit TLS switch.
                assertThat(props.getProperty("mail.smtp.ssl.trust")).isNull();
                assertThat(props.get("mail.smtp.ssl.socketFactory")).isNull();
            });
    }

    @Test
    void productionRefusesToStartWhenMailIsConfiguredWithoutRequiredStarttls() {
        runner(Map.of("SPRING_MAIL_HOST", "smtp-sink", "SPRING_MAIL_PORT", "1025"), "production")
            .run(context -> {
                assertThat(context).hasFailed();
                assertThat(rootCause(context.getStartupFailure())).hasMessage(GUARD_MESSAGE);
            });
        runner(Map.of("SPRING_MAIL_HOST", "smtp-sink", "SMTP_STARTTLS_REQUIRED", "false"), "production")
            .run(context -> assertThat(rootCause(context.getStartupFailure())).hasMessage(GUARD_MESSAGE));
    }

    @Test
    void nonProductionProfileKeepsThePlainCaptureSinkWorking() {
        runner(Map.of("SPRING_MAIL_HOST", "127.0.0.1", "SPRING_MAIL_PORT", "9425"))
            .run(context -> {
                assertThat(context).hasNotFailed();
                var props = ((JavaMailSenderImpl) context.getBean(JavaMailSender.class)).getJavaMailProperties();
                assertThat(props.getProperty("mail.smtp.starttls.required")).isEqualTo("false");
            });
    }

    // ---- Opt-in: real JavaMail STARTTLS delivery to a running TLS-required smtp-sink ----------------

    /**
     * Run tools/smtp-sink.mjs with SINK_TLS_CERT/SINK_TLS_KEY and SINK_REQUIRE_TLS=true, then set
     * SMTP_TLS_SINK_PORT, SMTP_TLS_SINK_HTTP_PORT and SMTP_TLS_SINK_CA (the sink's PEM certificate);
     * SMTP_TLS_SINK_HOST defaults to 127.0.0.1 and must match the certificate's subject alternative names.
     */
    @Test
    void productionMailSettingsDeliverOverStarttlsToTheSink() throws Exception {
        String port = System.getenv("SMTP_TLS_SINK_PORT");
        assumeTrue(port != null && !port.isBlank(), "SMTP_TLS_SINK_PORT not set: no running TLS smtp-sink");
        String httpPort = System.getenv().getOrDefault("SMTP_TLS_SINK_HTTP_PORT", String.valueOf(Integer.parseInt(port) + 1));
        String host = System.getenv().getOrDefault("SMTP_TLS_SINK_HOST", "127.0.0.1");
        String caPath = System.getenv("SMTP_TLS_SINK_CA");
        assertThat(caPath).as("SMTP_TLS_SINK_CA must be set when SMTP_TLS_SINK_PORT is").isNotBlank();
        Path ca = Path.of(caPath);
        assertThat(Files.isReadable(ca)).as("SMTP_TLS_SINK_CA must point at the sink certificate").isTrue();

        // The same variables the CI production smoke passes to the API container.
        var env = new HashMap<String, Object>();
        env.put("SPRING_MAIL_HOST", host);
        env.put("SPRING_MAIL_PORT", port);
        env.put("SPRING_MAIL_USERNAME", "");
        env.put("SPRING_MAIL_PASSWORD", "");
        env.put("SMTP_STARTTLS_REQUIRED", "true");
        env.put("SPRING_SSL_BUNDLE_PEM_SMTPSINK_TRUSTSTORE_CERTIFICATE", "file:" + ca.toAbsolutePath().toString().replace('\\', '/'));
        env.put("SPRING_MAIL_SSL_BUNDLE", "smtpsink");

        String token = "STARTTLS-CHECK-" + UUID.randomUUID();
        runner(env, "production").run(context -> {
            assertThat(context).hasNotFailed();
            var sender = (JavaMailSenderImpl) context.getBean(JavaMailSender.class);
            assertThat(sender.getJavaMailProperties().getProperty("mail.smtp.ssl.checkserveridentity")).isEqualTo("true");
            sender.send(message(token));
        });

        JsonNode match = null;
        for (JsonNode m : sinkMessages(host, httpPort).get("messages")) {
            if (m.get("data").asString().contains(token)) match = m;
        }
        assertThat(match).as("message with token in the sink").isNotNull();
        assertThat(match.get("tls").asBoolean()).isTrue();

        // Production defaults are not weakened: without the SSL bundle the JVM trust store rejects the throwaway certificate.
        var defaultTrust = new HashMap<String, Object>(env);
        defaultTrust.remove("SPRING_MAIL_SSL_BUNDLE");
        defaultTrust.remove("SPRING_SSL_BUNDLE_PEM_SMTPSINK_TRUSTSTORE_CERTIFICATE");
        runner(defaultTrust, "production").run(context -> {
            assertThat(context).hasNotFailed();
            var sender = (JavaMailSenderImpl) context.getBean(JavaMailSender.class);
            assertThatThrownBy(() -> sender.send(message(token + "-UNTRUSTED")))
                .isInstanceOf(MailSendException.class)
                .hasStackTraceContaining("SSLHandshakeException");
        });

        // Without STARTTLS (non-production profile, STARTTLS switched off) the TLS-required sink refuses the mail.
        var plainEnv = new HashMap<String, Object>(env);
        plainEnv.put("SMTP_STARTTLS", "false");
        plainEnv.put("SMTP_STARTTLS_REQUIRED", "false");
        runner(plainEnv).run(context -> {
            var sender = (JavaMailSenderImpl) context.getBean(JavaMailSender.class);
            assertThatThrownBy(() -> sender.send(message(token + "-PLAIN")))
                .isInstanceOf(MailSendException.class)
                .hasStackTraceContaining("530");
        });

        int delivered = 0;
        for (JsonNode m : sinkMessages(host, httpPort).get("messages")) {
            if (m.get("data").asString().contains(token)) delivered++;
        }
        assertThat(delivered).as("only the STARTTLS message reached the sink").isEqualTo(1);
    }

    // ---- helpers ------------------------------------------------------------------------------------

    private static void postProcess(JavaMailSenderImpl sender, String... profiles) {
        var environment = new StandardEnvironment();
        environment.setActiveProfiles(profiles);
        new MailSenderSettings(environment).postProcessAfterInitialization(sender, "mailSender");
    }

    /**
     * A context with only the mail auto-configuration, MailSenderSettings, the real application.properties
     * (read as a plain property file, so spring.config.import of .env.local is NOT processed) and a fake
     * container environment. The machine's own environment variables and system properties are removed.
     */
    private static ApplicationContextRunner runner(Map<String, Object> containerEnv, String... profiles) {
        return new ApplicationContextRunner()
            .withConfiguration(AutoConfigurations.of(SslAutoConfiguration.class, MailSenderAutoConfiguration.class))
            .withBean(MailSenderSettings.class)
            .withInitializer(context -> {
                var environment = context.getEnvironment();
                MutablePropertySources sources = environment.getPropertySources();
                sources.remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
                sources.remove(StandardEnvironment.SYSTEM_PROPERTIES_PROPERTY_SOURCE_NAME);
                try {
                    sources.addLast(new ResourcePropertySource("application", new ClassPathResource("application.properties")));
                } catch (IOException e) {
                    throw new IllegalStateException(e);
                }
                sources.addFirst(new SystemEnvironmentPropertySource("container-systemEnvironment", containerEnv));
                environment.setActiveProfiles(profiles);
            });
    }

    private static SimpleMailMessage message(String token) {
        var message = new SimpleMailMessage();
        message.setFrom("inquiries@example.com");
        message.setTo("leads@example.com");
        message.setSubject("STARTTLS check");
        message.setText("Receipt " + token);
        return message;
    }

    private static JsonNode sinkMessages(String host, String httpPort) throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var response = client.send(HttpRequest.newBuilder(URI.create("http://" + host + ":" + httpPort + "/messages")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
            assertThat(response.statusCode()).isEqualTo(200);
            return new ObjectMapper().readTree(response.body());
        }
    }

    private static Throwable rootCause(Throwable failure) {
        assertThat(failure).isNotNull();
        Throwable cause = failure;
        while (cause.getCause() != null && cause.getCause() != cause) cause = cause.getCause();
        return cause;
    }
}
