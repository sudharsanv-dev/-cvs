package com.corporate.inquiry.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

/**
 * Final touches on the auto-configured JavaMailSender:
 *  - SMTP AUTH only when a username is configured (mail.smtp.auth=true without credentials makes
 *    Jakarta Mail refuse to connect, which would break local capture sinks and CI);
 *  - a production warning when STARTTLS is not required (downgrade to plain text stays possible).
 * Never logs the username or password.
 */
@Component
public class MailSenderSettings implements BeanPostProcessor {
    private static final Logger log = LoggerFactory.getLogger(MailSenderSettings.class);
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
            log.warn("SMTP_STARTTLS_REQUIRED is not true: mail may be sent without encryption if the server does not offer STARTTLS.");
        }
    }
}
