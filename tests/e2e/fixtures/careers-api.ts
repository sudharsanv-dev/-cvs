import { spawn } from "node:child_process";
import path from "node:path";
import { test as base } from "@playwright/test";
import { siteFor } from "../../../content";

/**
 * Controls what the careers page's server-side openings request sees (see careers-stub-api.mjs).
 * The stub listens on the port of INQUIRY_API_URL (default http://localhost:8080, as in CI where no
 * real API runs during the web job; locally use e.g. INQUIRY_API_URL=http://127.0.0.1:3229 so a real
 * API on 8080 is never shadowed). It must be a loopback address.
 */
export type ApiMode = "live" | "empty" | "unavailable" | "invalid";

const apiUrl = new URL(process.env.INQUIRY_API_URL || "http://localhost:8080");
const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(apiUrl.hostname);
const port = Number(apiUrl.port || (apiUrl.protocol === "https:" ? 443 : 80));
const control = `http://127.0.0.1:${port}/__stub`;
const script = path.join(__dirname, "careers-stub-api.mjs");

/** Openings the stub serves in "live" mode: the published roles, per locale. */
export const liveOpenings = {
  en: siteFor("en").careers.openings.map(({ slug, title, location, type, category }) => ({ slug, title, location, type, category })),
  ar: siteFor("ar").careers.openings.map(({ slug, title, location, type, category }) => ({ slug, title, location, type, category })),
};

async function healthy(): Promise<boolean> {
  try {
    const res = await fetch(`${control}/health`, { signal: AbortSignal.timeout(1000) });
    return res.ok && (await res.json()).stub === "careers";
  } catch {
    return false;
  }
}

/** Starts the stub once per run (any worker may do it; a second start exits on EADDRINUSE). */
async function ensureStub(): Promise<string | null> {
  if (!loopback) return `INQUIRY_API_URL (${apiUrl.origin}) is not a loopback address; the careers stub API cannot stand in for it.`;
  if (await healthy()) return null;
  // Exits by itself when the Playwright runner (this worker's parent) is gone.
  spawn(process.execPath, [script, String(port), String(process.ppid)], { detached: true, stdio: "ignore", windowsHide: true }).unref();
  for (let i = 0; i < 50; i++) {
    if (await healthy()) return null;
    await new Promise((r) => setTimeout(r, 100));
  }
  return `Port ${port} (INQUIRY_API_URL) is taken by something other than the careers stub API.`;
}

export const test = base.extend<{ api: (mode: ApiMode) => Promise<void>; apiRequests: () => Promise<number> }>({
  api: async ({}, use, testInfo) => {
    let token: string | null = null;
    await use(async (mode) => {
      const problem = await ensureStub();
      testInfo.skip(problem !== null, problem ?? "");
      const res = await fetch(`${control}/lease`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...(token ? { token } : {}), mode, openings: liveOpenings }),
      });
      token = (await res.json()).token;
    });
    if (token) await fetch(`${control}/release`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => undefined);
  },
  apiRequests: async ({}, use) => {
    await use(async () => {
      const res = await fetch(`${control}/health`, { signal: AbortSignal.timeout(1000) });
      return ((await res.json()) as { requests?: number }).requests ?? 0;
    });
  },
});

export { expect } from "@playwright/test";
