// Local stand-in for the openings endpoint of the inquiry API, used by tests/e2e/careers.spec.ts.
//
// The careers page reads GET /api/v1/careers/openings on the SERVER (lib/careers-openings.ts), so a
// browser route mock cannot reach it. The QA build points INQUIRY_API_URL at this stub instead, and
// each test leases the state it needs:
//   POST /__stub/lease   {"mode":"live"|"empty"|"unavailable"|"invalid","openings":{"en":[...],"ar":[...]}}
//                         -> waits until no other test holds a lease, then {"token": "..."}
//   POST /__stub/release {"token": "..."}
//   GET  /__stub/health  -> {"stub":"careers"}
// Leases serialise tests from parallel workers/projects that need different API states.
//
// Usage: node careers-stub-api.mjs <port> [parentPid]
// Listens on loopback only (127.0.0.1 and ::1). Exits when parentPid (the Playwright runner) is gone,
// or after 15 idle minutes, so it never outlives the test run.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const port = Number(process.argv[2] || 3229);
const parentPid = Number(process.argv[3] || 0);
const LEASE_MS = 60_000; // a crashed test cannot block the others for longer than this
const IDLE_MS = 15 * 60_000;

let mode = "unavailable";
let openings = { en: [], ar: [] };
let lease = null; // { token, timer }
const waiting = []; // { body, res }
let lastActivity = Date.now();
let openingsRequests = 0;

const json = (res, status, body, type = "application/json") => {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

function grant(body, res) {
  const token = randomUUID();
  mode = body.mode ?? "live";
  openings = body.openings ?? { en: [], ar: [] };
  lease = { token, timer: setTimeout(() => release(token), LEASE_MS) };
  json(res, 200, { token });
}

function release(token) {
  if (!lease || lease.token !== token) return false;
  clearTimeout(lease.timer);
  lease = null;
  mode = "unavailable";
  const next = waiting.shift();
  if (next) grant(next.body, next.res);
  return true;
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function handle(req, res) {
  lastActivity = Date.now();
  const url = new URL(req.url ?? "/", "http://stub");
  if (req.method === "GET" && url.pathname === "/__stub/health") return json(res, 200, { stub: "careers", mode, requests: openingsRequests });
  if (req.method === "POST" && url.pathname === "/__stub/lease") {
    const body = await readJson(req);
    if (lease && body.token && body.token === lease.token) {
      mode = body.mode ?? "live";
      if (body.openings) openings = body.openings;
      clearTimeout(lease.timer);
      lease.timer = setTimeout(() => release(lease.token), LEASE_MS);
      return json(res, 200, { token: lease.token });
    }
    if (!lease) return grant(body, res);
    waiting.push({ body, res });
    // The waiting test gave up (timeout/abort): drop it from the queue.
    res.on("close", () => {
      const i = waiting.findIndex((w) => w.res === res);
      if (i >= 0) waiting.splice(i, 1);
    });
    return;
  }
  if (req.method === "POST" && url.pathname === "/__stub/release") {
    const body = await readJson(req);
    return json(res, 200, { released: release(body.token) });
  }
  if (req.method === "GET" && url.pathname === "/api/v1/careers/openings") {
    openingsRequests++;
    const locale = url.searchParams.get("locale") === "ar" ? "ar" : "en";
    switch (mode) {
      case "live": return json(res, 200, openings[locale] ?? []);
      case "empty": return json(res, 200, []);
      case "invalid": return json(res, 200, { unexpected: true });
      default: return json(res, 503, { status: 503, detail: "Service temporarily unavailable." }, "application/problem+json");
    }
  }
  return json(res, 404, { status: 404, detail: "Not found." }, "application/problem+json");
}

const servers = [];
function listen(host, onListening) {
  const server = createServer((req, res) => {
    handle(req, res).catch(() => {
      if (!res.headersSent) json(res, 500, { status: 500 });
    });
  });
  server.on("error", (error) => {
    // Port taken: another worker already started the stub (or something else owns the port).
    if (host === "127.0.0.1") process.exit(error.code === "EADDRINUSE" ? 0 : 1);
    // ::1 unavailable (no IPv6, or taken): 127.0.0.1 still serves; "localhost" falls back to it.
  });
  server.listen(port, host, onListening);
  servers.push(server);
}
// Bind ::1 only after winning 127.0.0.1, so a stub that loses the race (and exits) never holds ::1.
listen("127.0.0.1", () => listen("::1"));

setInterval(() => {
  let parentAlive = true;
  if (parentPid) {
    try {
      process.kill(parentPid, 0);
    } catch {
      parentAlive = false;
    }
  }
  if (!parentAlive || Date.now() - lastActivity > IDLE_MS) {
    for (const s of servers) s.close();
    process.exit(0);
  }
}, 1000).unref?.();
