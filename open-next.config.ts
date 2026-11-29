// OpenNext adapter config for Cloudflare Workers (test hosting, 2026-11-29).
// Defaults are enough: pages render per request (nonce CSP in proxy.ts), no ISR cache needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
