package com.corporate.inquiry.common;

import com.corporate.inquiry.InquiryController;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.cfg.CoercionAction;
import tools.jackson.databind.cfg.CoercionInputShape;
import tools.jackson.databind.type.LogicalType;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import java.util.List;
import org.springframework.boot.security.autoconfigure.actuate.web.servlet.EndpointRequest;
import org.springframework.boot.health.actuate.endpoint.HealthEndpoint;
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

@Configuration
public class SecurityConfiguration {
    @Bean
    public OpenAPI apiInfo() {
        return new OpenAPI().info(new Info().title("Corporate inquiry API").version("1.0.0"));
    }

    @Bean
    public JsonMapperBuilderCustomizer textualTypes() {
        // Jackson 3: mappers are immutable, so coercion rules are set on the builder.
        return builder -> builder.withCoercionConfig(LogicalType.Textual, coercion -> {
            for (var shape : List.of(CoercionInputShape.Boolean, CoercionInputShape.Integer, CoercionInputShape.Float)) {
                coercion.setCoercion(shape, CoercionAction.Fail);
            }
        });
    }

    @Bean
    public SecurityFilterChain security(HttpSecurity http, Environment environment, ObjectMapper json, RateLimiter rateLimiter) throws Exception {
        http.csrf(AbstractHttpConfigurer::disable)
            .cors(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(rules -> {
                rules.requestMatchers(HttpMethod.POST, InquiryController.INQUIRIES).permitAll()
                    .requestMatchers(HttpMethod.POST, com.corporate.inquiry.careers.CareersController.APPLY).permitAll()
                    .requestMatchers(HttpMethod.POST, com.corporate.inquiry.visitors.VisitorController.PING).permitAll()
                    .requestMatchers(HttpMethod.GET, com.corporate.inquiry.careers.JobOpeningsController.PUBLIC).permitAll()
                    .requestMatchers(HttpMethod.GET, InquiryController.HEALTH).permitAll()
                    .requestMatchers(EndpointRequest.to(HealthEndpoint.class)).permitAll();
                if (environment.acceptsProfiles(Profiles.of("contract"))) {
                    rules.requestMatchers(HttpMethod.GET, "/v3/api-docs").permitAll();
                }
                rules.anyRequest().denyAll();
            })
            .headers(h -> h.referrerPolicy(p -> p.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                // Plan §13.3: API CSP and HSTS. HSTS is forced because TLS terminates at the ALB, so the app sees plain HTTP.
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .httpStrictTransportSecurity(t -> t.includeSubDomains(true).maxAgeInSeconds(31536000)
                    .requestMatcher(org.springframework.security.web.util.matcher.AnyRequestMatcher.INSTANCE))
                .addHeaderWriter((req, res) -> res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()")))
            .exceptionHandling(e -> e.authenticationEntryPoint((req, res, exception) -> {
                res.setStatus(403);
                res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                json.writeValue(res.getOutputStream(), ProblemDetail.of(HttpStatus.FORBIDDEN, "Access denied.", req.getRequestURI(), List.of()));
            }))
            .addFilterAfter(
                new IntakeFilter(
                    json,
                    environment.getProperty("site.origins", "http://localhost:3050,http://localhost:3000,http://127.0.0.1:3050"),
                    rateLimiter,
                    Integer.parseInt(environment.getProperty("inquiry.trusted-proxies.hops", "0")),
                    environment.getProperty("inquiry.trusted-proxies.cidrs", "")
                ),
                AuthorizationFilter.class
            );
        return http.build();
    }
}
