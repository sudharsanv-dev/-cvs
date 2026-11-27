#!/bin/sh
set -e

# Startup guard: in production, SITE_URL is required for dynamic metadataBase, canonical links, and JSON-LD.
# Must be an absolute URL starting with https:// or http:// and containing no whitespace.
if [ "$NODE_ENV" = "production" ]; then
  case "$SITE_URL" in
    http://?*|https://?*)
      case "$SITE_URL" in
        *[[:space:]]*)
          echo "FATAL: SITE_URL environment variable must not contain whitespace. Got: '$SITE_URL'" >&2
          exit 1
          ;;
      esac
      ;;
    *)
      echo "FATAL: SITE_URL environment variable is required in production and must start with https:// or http:// (e.g. -e SITE_URL=https://www.cloudvantagesolutions.com). Got: '${SITE_URL:-<empty>}'" >&2
      exit 1
      ;;
  esac

  # Startup guard: verify routes-manifest.json does not point to a loopback host in production
  if [ -f .next/routes-manifest.json ]; then
    if grep -q '"destination":"http://localhost:8080' .next/routes-manifest.json 2>/dev/null || \
       grep -q '"destination":"http://127.0.0.1:8080' .next/routes-manifest.json 2>/dev/null || \
       grep -q '"destination":"http://\[::1\]:8080' .next/routes-manifest.json 2>/dev/null; then
      echo "FATAL: Production image was built without RELEASE_IMAGE=true (routes-manifest.json contains loopback destination)." >&2
      exit 1
    fi
  fi
fi

exec "$@"
