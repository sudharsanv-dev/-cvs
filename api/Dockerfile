# ==============================================================================
# Cloud Vantage Solutions — Inquiry Backend API (Spring Boot 4 / Java 21)
# Build Plan §14: Multi-stage Dockerfile running under Java 21 as non-root user
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build & Package JAR
# ------------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk-alpine@sha256:c07bb82e004a166b5d3d63b84ad70e2e822f228505e2e0c0b8dfdc2890d22f13 AS builder
WORKDIR /app

# Copy wrapper and build scripts first to leverage Docker layer caching
COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle

# Normalize line endings in case of Windows CRLF and ensure execution permissions
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew

# Download dependencies
RUN ./gradlew dependencies --no-daemon || true

# Copy source code and build executable Spring Boot bootJar
COPY src ./src
RUN ./gradlew bootJar --no-daemon -x test

# ------------------------------------------------------------------------------
# Stage 2: Minimal Production JRE Runtime
# ------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine@sha256:5d7689f47d670aca766b9503a70bccc2d73b4eb9221ae8f714ae958313c4ce70 AS runner
WORKDIR /app

# Non-root service account
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy executable jar from builder stage
COPY --from=builder --chown=appuser:appgroup /app/build/libs/corporate-inquiry-*.jar app.jar

# Standard configuration defaults (overridden by container environment variables)
ENV SERVER_PORT=8080 \
    MANAGEMENT_SERVER_PORT=8081 \
    SPRING_PROFILES_ACTIVE=production

# The following settings are read dynamically from runtime environment variables:
# - DB_URL: JDBC connection string to MySQL 8.4
# - DB_USERNAME: Application database user (e.g. cvs_app)
# - DB_PASSWORD: Application database user password
# - SITE_ORIGINS: Comma-separated allowed HTTP origin headers (e.g. https://www.cloudvantagesolutions.com)
# - INQUIRY_TRUSTED_PROXIES_HOPS: Number of trusted proxy hops appending X-Forwarded-For (ALB = 1)
# - INQUIRY_TRUSTED_PROXY_CIDRS: Private CIDR block of trusted reverse proxies (e.g. 10.0.0.0/16)
# - INQUIRY_MAIL_ENABLED: "true" in production to enable transactional email delivery
# - INQUIRY_MAIL_FROM: Outbound notification sender address
# - INQUIRY_MAIL_TO: Recipient address for inquiry notifications
# - SPRING_MAIL_HOST / SPRING_MAIL_USERNAME / SPRING_MAIL_PASSWORD: SMTP server connection

USER appuser

EXPOSE 8080 8081

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -qO- http://localhost:8080/api/v1/public/health | grep -q "UP" || exit 1

ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
