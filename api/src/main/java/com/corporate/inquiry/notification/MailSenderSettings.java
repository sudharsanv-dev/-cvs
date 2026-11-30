package com.corporate.inquiry.notification;

import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

/**
 * Final touches on the auto-configured JavaMailSender:
 *  - SMTP AUTH only when a username is configured (mail.smtp.auth=true without credentials makes
 *    Jakarta Mail refuse to connect, which would break local capture sinks and CI);
 *  - under the production profile, startup FAILS when STARTTLS is not required, because a server
 *    that does not offer STARTTLS would otherwise get CVs and personal data in plain text (audit SEC-F06).
 *    Set SMTP_STARTTLS_REQUIRED=true in production.
 * Never logs the username or password.
 */
@Component
public class MailSenderSettings implements BeanPostProcessor {
    private final Environment environment;

    public MailSenderSettings(Environment environment) {
        this.environment = environment;
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (bean instanceof JavaMailSenderImpl sender) apply(sender, environment.acceptsProfiles(Profiles.of("production")));
        return bean;
    }

    static void apply(JavaMailSenderImpl sender, boolean production) {
        var props = sender.getJavaMailProperties();
        if (sender.getUsername() == null || sender.getUsername().isBlank()) {
            props.setProperty("mail.smtp.auth", "false");
        }
        if (production && !"true".equalsIgnoreCase(props.getProperty("mail.smtp.starttls.required"))) {
            throw new IllegalStateException("SMTP_STARTTLS_REQUIRED must be true under the production profile: "
                + "mail could otherwise be sent without encryption if the server does not offer STARTTLS.");
        }
    }
}
