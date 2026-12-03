#!/usr/bin/env node
/**
 * Locale routing across the documented startup modes (local only, re-runnable).
 *
 *   node tools/test-locale-modes.mjs                      # all modes, HTTP + browser checks
 *   node tools/test-locale-modes.mjs --modes=dev-h,standalone-127 --no-browser
 *   node tools/test-locale-modes.mjs --skip-build         # reuse an existing production build (needs --keep-dist on the previous run)
 *   node tools/test-locale-modes.mjs --no-typecheck       # production build without Next's type-check step
 *
 * Modes:
 *   dev             next dev (default host)
 *   dev-h           next dev -H 127.0.0.1
 *   start           next start (default host)
 *   start-h         next start -H 127.0.0.1
 *   standalone-127  node <dist>/standalone/server.js, HOSTNAME=127.0.0.1 (static + public copied as the Dockerfile does)
 *   standalone-0    node <dist>/standalone/server.js, HOSTNAME=0.0.0.0 (the container setting)
 *
 * Env: LOCALE_DIST_DIR (default .next-locale), LOCALE_PORT_BASE (default 3211; uses base..base+3).
 * Every server this script starts is stopped again (process tree of the PID it spawned only).
 * Checks: EN deep link + Arabic cookie stays English; /ar pages are lang=ar dir=rtl 200 with and
 * without the cookie and never redirect; "/" + Arabic cookie redirects to /ar exactly once; query
 * strings survive the redirect and the /ar rewrite; localized 404 for unknown slugs; CSP nonce on
 * every inline script; /ar metadata files are not rewritten; and (browser) the hash survives a load,
 * client-side navigation keeps lang/dir, no CSP violations.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const NEXT_BIN = require.resolve("next/dist/bin/next", { paths: [ROOT] });
const DIST = process.env.LOCALE_DIST_DIR ?? ".next-locale";
const PORT_BASE = Number(process.env.LOCALE_PORT_BASE ?? 3211);
const COOKIE_AR = "cvs-locale=ar"; // LOCALE_COOKIE in lib/i18n.ts

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const ALL_MODES = ["dev", "dev-h", "start", "start-h", "standalone-127", "standalone-0"];
const modes = (args.find((a) => a.startsWith("--modes="))?.slice(8).split(",") ?? ALL_MODES).filter(Boolean);
for (const m of modes) if (!ALL_MODES.includes(m)) throw new Error(`unknown mode ${m}`);
const useBrowser = !flag("no-browser");

const MODE = {
  dev: { port: PORT_BASE, host: "localhost", cmd: () => [NEXT_BIN, "dev", "-p", String(PORT_BASE)] },
  "dev-h": { port: PORT_BASE + 1, host: "127.0.0.1", cmd: () => [NEXT_BIN, "dev", "-H", "127.0.0.1", "-p", String(PORT_BASE + 1)] },
  start: { port: PORT_BASE + 2, host: "localhost", cmd: () => [NEXT_BIN, "start", "-p", String(PORT_BASE + 2)], prod: true },
  "start-h": { port: PORT_BASE + 2, host: "127.0.0.1", cmd: () => [NEXT_BIN, "start", "-H", "127.0.0.1", "-p", String(PORT_BASE + 2)], prod: true },
  "standalone-127": { port: PORT_BASE + 3, host: "127.0.0.1", standalone: "127.0.0.1", prod: true },
  "standalone-0": { port: PORT_BASE + 3, host: "127.0.0.1", standalone: "0.0.0.0", prod: true },
};

// ---------- process helpers ----------
function startServer(mode) {
  const cfg = MODE[mode];
  const env = { ...process.env, NEXT_DIST_DIR: DIST, NEXT_TELEMETRY_DISABLED: "1" };
  let argv;
  let cwd = ROOT;
  if (cfg.standalone) {
    cwd = path.join(ROOT, DIST, "standalone");
    argv = [path.join(cwd, "server.js")];
    Object.assign(env, { PORT: String(cfg.port), HOSTNAME: cfg.standalone, NODE_ENV: "production" });
  } else {
    argv = cfg.cmd();
  }
  const child = spawn(process.execPath, argv, { cwd, env, stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32" });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return { child, getLog: () => log };
}

function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], { stdio: "ignore" });
  else try { process.kill(-child.pid, "SIGTERM"); } catch { /* already gone */ }
}

async function waitReady(base, timeoutMs = 240_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const r = await fetch(`${base}/about`, { redirect: "manual", signal: AbortSignal.timeout(120_000) });
      if (r.status < 500) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`server at ${base} not ready`);
}

function buildProduction() {
  // --no-typecheck: build in Next's "compile" + "generate" modes, which skip only the type-check
  // step (for a tree whose stale generated types fail `tsc`; run `npm run typecheck` separately).
  const steps = flag("no-typecheck") ? [["--experimental-build-mode", "compile"], ["--experimental-build-mode", "generate"]] : [[]];
  for (const extra of steps) {
    console.log(`\n# next build ${extra.join(" ")} (NEXT_DIST_DIR=${DIST})`);
    const r = spawnSync(process.execPath, [NEXT_BIN, "build", ...extra], { cwd: ROOT, env: { ...process.env, NEXT_DIST_DIR: DIST, NEXT_TELEMETRY_DISABLED: "1" }, stdio: "inherit" });
    if (r.status !== 0) throw new Error("next build failed");
  }
}

function prepareStandalone() {
  // Same layout as the Dockerfile: standalone/ + <dist>/static + public/.
  const sa = path.join(ROOT, DIST, "standalone");
  if (!existsSync(path.join(sa, "server.js"))) throw new Error(`${sa}/server.js missing (output: "standalone" build required)`);
  rmSync(path.join(sa, DIST, "static"), { recursive: true, force: true });
  cpSync(path.join(ROOT, DIST, "static"), path.join(sa, DIST, "static"), { recursive: true });
  rmSync(path.join(sa, "public"), { recursive: true, force: true });
  cpSync(path.join(ROOT, "public"), path.join(sa, "public"), { recursive: true });
}

// ---------- HTTP checks ----------
async function get(base, p, { cookie, headers = {} } = {}) {
  const res = await fetch(base + p, {
    redirect: "manual",
    headers: { ...(cookie ? { cookie } : {}), ...headers },
    signal: AbortSignal.timeout(180_000),
  });
  const html = await res.text();
  const tag = html.match(/<html\b[^>]*>/i)?.[0] ?? "";
  return {
    status: res.status,
    location: res.headers.get("location"),
    csp: res.headers.get("content-security-policy") ?? "",
    lang: tag.match(/\blang="([^"]*)"/)?.[1],
    dir: tag.match(/\bdir="([^"]*)"/)?.[1],
    html,
  };
}

async function httpChecks(base, prod) {
  const results = [];
  const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
  const isEn = (r) => r.lang === "en-IN" && r.dir === "ltr";
  const isAr = (r) => r.lang === "ar-QA" && r.dir === "rtl";
  const show = (r) => `${r.status} ${r.location ?? ""} lang=${r.lang} dir=${r.dir}`;

  for (const p of ["/about", "/services/payroll"]) {
    const r = await get(base, p, { cookie: COOKIE_AR });
    check(`EN deep link ${p} + AR cookie stays English 200`, r.status === 200 && isEn(r), show(r));
  }
  for (const p of ["/ar", "/ar/about", "/ar/services/payroll"]) {
    for (const cookie of [undefined, COOKIE_AR]) {
      const r = await get(base, p, { cookie });
      check(`${p} ${cookie ? "with" : "without"} AR cookie: lang=ar dir=rtl 200, no redirect`, r.status === 200 && !r.location && isAr(r), show(r));
    }
  }
  {
    const r = await get(base, "/");
    check(`/ without cookie: English 200`, r.status === 200 && isEn(r), show(r));
    const r1 = await get(base, "/", { cookie: COOKIE_AR });
    const r2 = r1.location ? await get(base, new URL(r1.location, base).pathname + new URL(r1.location, base).search, { cookie: COOKIE_AR }) : undefined;
    check(`/ + AR cookie: 307 -> /ar exactly once`, r1.status === 307 && new URL(r1.location ?? "x:", base).pathname === "/ar" && r2?.status === 200 && isAr(r2), `${show(r1)} then ${r2 ? show(r2) : "-"}`);
    const q = await get(base, "/?x=1&y=two", { cookie: COOKIE_AR });
    const loc = q.location ? new URL(q.location, base) : undefined;
    check(`/?x=1&y=two + AR cookie: redirect keeps the query`, q.status === 307 && loc?.pathname === "/ar" && loc?.search === "?x=1&y=two", show(q));
  }
  {
    // ?service= is read server-side by the contact page: proves the query survives the /ar rewrite.
    const selected = (html) => /<option\b(?=[^>]*\bvalue="payroll")(?=[^>]*\bselected\b)[^>]*>/.test(html);
    const withQ = await get(base, "/ar/contact?service=payroll", { cookie: COOKIE_AR });
    const noQ = await get(base, "/ar/contact", { cookie: COOKIE_AR });
    check(`/ar/contact?service=payroll: query reaches the page through the /ar rewrite`, withQ.status === 200 && isAr(withQ) && selected(withQ.html) && !selected(noQ.html), `${show(withQ)} selected=${selected(withQ.html)} control=${selected(noQ.html)}`);
  }
  for (const [p, wantAr] of [["/services/no-such-service", false], ["/ar/services/no-such-service", true], ["/insights/no-such-post", false], ["/ar/insights/no-such-post", true]]) {
    for (const cookie of [undefined, COOKIE_AR]) {
      const r = await get(base, p, { cookie });
      check(`${p} ${cookie ? "with" : "without"} AR cookie: localized 404`, r.status === 404 && (wantAr ? isAr(r) : isEn(r)), show(r));
    }
  }
  for (const p of ["/about", "/ar/about", "/ar"]) {
    const r = await get(base, p, { cookie: COOKIE_AR });
    const nonce = r.csp.match(/'nonce-([A-Za-z0-9+/=]+)'/)?.[1];
    const scripts = [...r.html.matchAll(/<script\b[^>]*>/gi)].map(([t]) => t);
    const bad = scripts.filter((t) => !t.includes(`nonce="${nonce}"`));
    check(`${p}: CSP has a nonce and all ${scripts.length} scripts carry it`, nonce && scripts.length > 0 && bad.length === 0, bad.slice(0, 2).join(" ") || `nonce=${nonce}`);
  }
  {
    const a = await get(base, "/about");
    const b = await get(base, "/about");
    const n = (r) => r.csp.match(/'nonce-([^']+)'/)?.[1];
    check(`fresh nonce per response`, n(a) && n(b) && n(a) !== n(b));
  }
  {
    const r = await get(base, "/ar/robots.txt");
    const ok = await get(base, "/robots.txt");
    check(`/ar/robots.txt is not rewritten (404) while /robots.txt is 200`, r.status === 404 && ok.status === 200, `${r.status} / ${ok.status}`);
  }
  {
    const res = await fetch(`${base}/ar/about`, { redirect: "manual", signal: AbortSignal.timeout(180_000) });
    const leaked = [...res.headers.keys()].filter((k) => k === "x-cvs-locale-rewrite" || k === "x-locale" || k === "x-nonce");
    await res.arrayBuffer();
    check(`internal routing headers are not exposed in the response`, leaked.length === 0, leaked.join(","));
  }
  if (prod) {
    const r = await get(base, "/ar/about", { headers: { "x-locale": "en", "x-cvs-locale-rewrite": "forged" } });
    check(`forged x-locale / marker headers are ignored`, r.status === 200 && isAr(r), show(r));
    const e = await get(base, "/about", { headers: { "x-locale": "ar", "x-cvs-locale-rewrite": "forged" } });
    check(`forged x-locale on an English URL is ignored`, e.status === 200 && isEn(e), show(e));
  }
  return results;
}

// ---------- browser checks (installed Microsoft Edge, no download) ----------
async function browserChecks(base, dev) {
  const results = [];
  const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const cspErrors = [];
    page.on("console", (m) => m.type() === "error" && /Content Security Policy/i.test(m.text()) && cspErrors.push(`${page.url()}: ${m.text().slice(0, 160)}`));
    const htmlAttr = () => page.evaluate(() => `${document.documentElement.lang}|${document.documentElement.dir}`);

    await page.goto(`${base}/ar/services?x=1#y`, { waitUntil: "load", timeout: 180_000 });
    await page.waitForTimeout(1000);
    const u = new URL(page.url());
    check(`/ar/services?x=1#y keeps ?x=1#y after load`, u.pathname === "/ar/services" && u.search === "?x=1" && u.hash === "#y", page.url());
    check(`/ar/services renders ar-QA|rtl`, (await htmlAttr()) === "ar-QA|rtl", await htmlAttr());

    await page.evaluate(() => ((window).__noReload = 1));
    await page.locator('header a[href="/ar/about"]').first().click();
    await page.waitForURL(/\/ar\/about$/, { timeout: 120_000 });
    await page.waitForTimeout(800);
    check(`client nav /ar/services -> /ar/about keeps ar-QA|rtl without a reload`, (await htmlAttr()) === "ar-QA|rtl" && (await page.evaluate(() => (window).__noReload)) === 1, await htmlAttr());

    await page.goto(`${base}/services`, { waitUntil: "load", timeout: 180_000 });
    await page.evaluate(() => ((window).__noReload = 1));
    await page.locator('header a[href="/about"]').first().click();
    await page.waitForURL(/\/about$/, { timeout: 120_000 });
    await page.waitForTimeout(800);
    check(`client nav /services -> /about keeps en-IN|ltr without a reload`, (await htmlAttr()) === "en-IN|ltr" && (await page.evaluate(() => (window).__noReload)) === 1, await htmlAttr());

    await context.addCookies([{ name: "cvs-locale", value: "ar", url: base }]);
    await page.goto(`${base}/services`, { waitUntil: "load", timeout: 180_000 });
    check(`/services with AR cookie stays en-IN|ltr in the browser`, (await htmlAttr()) === "en-IN|ltr", await htmlAttr());
    await page.goto(`${base}/`, { waitUntil: "load", timeout: 180_000 });
    check(`/ with AR cookie lands on /ar (ar-QA|rtl)`, new URL(page.url()).pathname === "/ar" && (await htmlAttr()) === "ar-QA|rtl", `${page.url()} ${await htmlAttr()}`);
    // Dev only: style-src has a nonce, so its dev-only 'unsafe-inline' is ignored and dev-injected inline
    // styles are blocked (pre-existing, unrelated to locale routing). Reported, not counted, in dev modes.
    results.push({ name: `no CSP violations in the console`, ok: cspErrors.length === 0, warnOnly: dev, detail: cspErrors.slice(0, 2).join(" | ") });
  } finally {
    await browser.close();
  }
  return results;
}

// ---------- main ----------
// Next rewrites tsconfig.json (include) and next-env.d.ts for a custom NEXT_DIST_DIR: snapshot both and
// restore them (and drop the dist dir unless --keep-dist) when the run ends, so the tree stays clean.
const GENERATED = ["tsconfig.json", "next-env.d.ts"].map((f) => path.join(ROOT, f));
const snapshots = GENERATED.map((f) => (existsSync(f) ? readFileSync(f) : null));
function restoreGenerated() {
  GENERATED.forEach((f, i) => { if (snapshots[i]) writeFileSync(f, snapshots[i]); });
  if (!flag("keep-dist")) rmSync(path.join(ROOT, DIST), { recursive: true, force: true });
}
process.on("SIGINT", () => { restoreGenerated(); process.exit(130); });
const summary = [];
let built = flag("skip-build");
let failed = 0;
for (const mode of modes) {
  const cfg = MODE[mode];
  if (cfg.prod && !built) { buildProduction(); built = true; }
  if (cfg.standalone) prepareStandalone();
  const base = `http://${cfg.host}:${cfg.port}`;
  console.log(`\n# mode ${mode} -> ${base}`);
  const { child, getLog } = startServer(mode);
  let results = [];
  try {
    await waitReady(base);
    results = await httpChecks(base, !!cfg.prod);
    if (useBrowser) results.push(...(await browserChecks(base, !cfg.prod)));
  } catch (err) {
    results.push({ name: "mode run", ok: false, detail: String(err?.stack ?? err) + "\n" + getLog().slice(-2000) });
  } finally {
    stopServer(child);
    await new Promise((r) => setTimeout(r, 1500));
  }
  for (const r of results) {
    console.log(`  ${r.ok ? "PASS" : r.warnOnly ? "WARN" : "FAIL"}  ${r.name}${r.ok ? "" : `  [${r.detail}]`}`);
    if (!r.ok && !r.warnOnly) failed++;
  }
  summary.push(`${mode}: ${results.filter((r) => r.ok).length}/${results.length} passed, ${results.filter((r) => !r.ok && r.warnOnly).length} warning(s)`);
}
console.log(`\n# summary\n${summary.join("\n")}`);
restoreGenerated();
process.exit(failed ? 1 : 0);
