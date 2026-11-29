# ==============================================================================
# Cloud Vantage Solutions — Corporate Website (Next.js 16)
# Build Plan §14: Multi-stage Dockerfile running under Node 22 as non-root user
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Dependency Installation
# ------------------------------------------------------------------------------
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# ------------------------------------------------------------------------------
# Stage 2: Application Build
# ------------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Disable telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1

# Build-time environment arguments:
# Note: INQUIRY_API_URL is baked into standalone rewrites (routes-manifest.json) at build time.
# SITE_URL and SITE_INDEXABLE can also be passed at build time for sitemap/robots generation.
# For release images, set RELEASE_IMAGE=true and supply the production internal origin (e.g. http://api.internal:8080).
ARG SITE_URL="https://www.cloudvantagesolutions.com"
ARG SITE_INDEXABLE="false"
ARG INQUIRY_API_URL="http://localhost:8080"
ARG RELEASE_IMAGE="false"

ENV SITE_URL=${SITE_URL}
ENV SITE_INDEXABLE=${SITE_INDEXABLE}
ENV INQUIRY_API_URL=${INQUIRY_API_URL}
ENV RELEASE_IMAGE=${RELEASE_IMAGE}

# Produces .next/standalone and .next/static per next.config.ts (output: "standalone")
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 3: Production Runner
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3050
ENV HOSTNAME="0.0.0.0"
# Also read at runtime by server code (lib/careers-openings.ts, app/api/visitors/route.ts),
# not only by the build-time rewrites. Defaults to the same build arg (audit R-08).
ARG INQUIRY_API_URL="http://localhost:8080"
ENV INQUIRY_API_URL=${INQUIRY_API_URL}

# Non-root service account
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Public static assets & pre-rendered files
COPY --from=builder /app/public ./public

# Standalone server output and static assets
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Startup guard entrypoint script
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

# Note: SITE_URL and SITE_INDEXABLE must be supplied at runtime via container env (-e SITE_URL=...).
# If SITE_URL is missing in production, the entrypoint guard fails loudly at startup.

USER nextjs

EXPOSE 3050

ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]
