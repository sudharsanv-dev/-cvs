#!/usr/bin/env node
/**
 * LOCAL TEST IDENTITY PROVIDER: never use in production.
 *
 * A minimal OpenID Connect provider (authorization code flow, RS256 ID tokens, PKCE) so the
 * staff inbox's real Spring Security OIDC login can be exercised locally and in e2e tests,
 * exactly as it runs against Microsoft Entra ID / Okta in production. No dependencies.
 *
 *   node tools/test-idp/server.mjs            # http://localhost:9400
 *
 * Test identities (pick one on the sign-in page):
 *   alice  Alice Staff    groups: cvs-staff
 *   bob    Bob Staff      groups: cvs-staff
 *   maya   Maya Manager   groups: cvs-staff, cvs-managers
 *   eve    Eve Outsider   groups: (none)  → refused by the inbox
 *
 * Settings (env): TEST_IDP_PORT (9400), TEST_IDP_CLIENT_ID (cvs-staff-inbox),
 * TEST_IDP_CLIENT_SECRET (local-test-secret). Redirect URIs must be http://localhost:<port>/….
 */
import { createHash, generateKeyPairSync, randomBytes, sign, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.TEST_IDP_PORT ?? 9400);
const ISSUER = `http://localhost:${PORT}`;
const CLIENT_ID = process.env.TEST_IDP_CLIENT_ID ?? "cvs-staff-inbox";
const CLIENT_SECRET = process.env.TEST_IDP_CLIENT_SECRET ?? "local-test-secret";

const USERS = {
  alice: { name: "Alice Staff", email: "alice@cvs.test", groups: ["cvs-staff"] },
  bob: { name: "Bob Staff", email: "bob@cvs.test", groups: ["cvs-staff"] },
  maya: { name: "Maya Manager", email: "maya@cvs.test", groups: ["cvs-staff", "cvs-managers"] },
  eve: { name: "Eve Outsider", email: "eve@cvs.test", groups: [] },
};

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = randomBytes(8).toString("hex");
const jwk = { ...publicKey.export({ format: "jwk" }), kid: KID, use: "sig", alg: "RS256" };
const codes = new Map(); // code → { user, clientId, redirectUri, nonce, challenge, expires }
const tokens = new Map(); // access token → user id

const b64url = (b) => Buffer.from(b).toString("base64url");
function jwt(claims) {
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: KID }));
  const body = b64url(JSON.stringify(claims));
  return `${head}.${body}.${b64url(sign("RSA-SHA256", Buffer.from(`${head}.${body}`), privateKey))}`;
}
const claimsFor = (id) => ({ sub: id, name: USERS[id].name, preferred_username: id, email: USERS[id].email, email_verified: true, groups: USERS[id].groups });
const safeEqual = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const validRedirect = (uri) => /^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(uri ?? "");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function send(res, status, body, headers = {}) {
  const isJson = typeof body !== "string";
  res.writeHead(status, { "Content-Type": isJson ? "application/json" : "text/html; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
}
const readForm = (req) =>
  new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(new URLSearchParams(data)));
  });

const server = createServer(async (req, res) => {
  const url = new URL(req.url, ISSUER);

  if (url.pathname === "/.well-known/openid-configuration") {
    return send(res, 200, {
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/authorize`,
      token_endpoint: `${ISSUER}/token`,
      userinfo_endpoint: `${ISSUER}/userinfo`,
      jwks_uri: `${ISSUER}/jwks`,
      response_types_supported: ["code"],
      subject_types_supported: ["public"],
      id_token_signing_alg_values_supported: ["RS256"],
      scopes_supported: ["openid", "profile", "email"],
      token_endpoint_auth_methods_supported: ["client_secret_basic", "client_secret_post"],
      code_challenge_methods_supported: ["S256"],
      claims_supported: ["sub", "name", "email", "preferred_username", "groups"],
    });
  }
  if (url.pathname === "/jwks") return send(res, 200, { keys: [jwk] });

  if (url.pathname === "/authorize" && req.method === "GET") {
    const p = url.searchParams;
    if (p.get("client_id") !== CLIENT_ID || !validRedirect(p.get("redirect_uri")) || p.get("response_type") !== "code") {
      return send(res, 400, "<h1>Invalid authorization request</h1>");
    }
    const hidden = [...p].map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join("");
    const buttons = Object.entries(USERS)
      .map(([id, u]) => `<button name="user" value="${id}">${esc(u.name)} <small>${u.groups.join(", ") || "no staff group"}</small></button>`)
      .join("");
    return send(res, 200, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Test identity provider</title>
      <style>body{font:16px system-ui;max-width:28rem;margin:3rem auto;padding:0 1rem}button{display:block;width:100%;margin:.5rem 0;padding:.75rem;font:inherit;text-align:left;cursor:pointer}small{color:#555}</style>
      <h1>Test identity provider</h1><p>Local testing only. Choose who to sign in as:</p><form method="post" action="/authorize">${hidden}${buttons}</form></html>`);
  }

  if (url.pathname === "/authorize" && req.method === "POST") {
    const p = await readForm(req);
    const user = p.get("user");
    if (!USERS[user] || p.get("client_id") !== CLIENT_ID || !validRedirect(p.get("redirect_uri"))) return send(res, 400, "<h1>Invalid sign-in</h1>");
    const code = randomBytes(24).toString("base64url");
    codes.set(code, {
      user, clientId: p.get("client_id"), redirectUri: p.get("redirect_uri"), nonce: p.get("nonce"),
      challenge: p.get("code_challenge"), expires: Date.now() + 60_000,
    });
    const back = new URL(p.get("redirect_uri"));
    back.searchParams.set("code", code);
    if (p.get("state")) back.searchParams.set("state", p.get("state"));
    return send(res, 302, "", { Location: back.toString() });
  }

  if (url.pathname === "/token" && req.method === "POST") {
    const p = await readForm(req);
    let [id, secret] = [p.get("client_id"), p.get("client_secret")];
    const basic = /^Basic (.+)$/.exec(req.headers.authorization ?? "");
    if (basic) [id, secret] = Buffer.from(basic[1], "base64").toString().split(":").map(decodeURIComponent);
    if (id !== CLIENT_ID || !secret || !safeEqual(secret, CLIENT_SECRET)) return send(res, 401, { error: "invalid_client" });
    const grant = codes.get(p.get("code") ?? "");
    codes.delete(p.get("code") ?? "");
    if (!grant || grant.expires < Date.now() || grant.clientId !== id || grant.redirectUri !== p.get("redirect_uri")) {
      return send(res, 400, { error: "invalid_grant" });
    }
    if (grant.challenge) {
      const verifier = p.get("code_verifier") ?? "";
      if (createHash("sha256").update(verifier).digest("base64url") !== grant.challenge) return send(res, 400, { error: "invalid_grant" });
    }
    const now = Math.floor(Date.now() / 1000);
    const accessToken = randomBytes(24).toString("base64url");
    tokens.set(accessToken, grant.user);
    const idToken = jwt({ iss: ISSUER, aud: id, azp: id, iat: now, exp: now + 600, auth_time: now, nonce: grant.nonce ?? undefined, ...claimsFor(grant.user) });
    return send(res, 200, { access_token: accessToken, token_type: "Bearer", expires_in: 600, scope: "openid profile email", id_token: idToken });
  }

  if (url.pathname === "/userinfo") {
    const user = tokens.get(/^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "");
    return user ? send(res, 200, claimsFor(user)) : send(res, 401, { error: "invalid_token" });
  }

  send(res, 404, { error: "not_found" });
});

server.listen(PORT, () => console.log(`Test identity provider (local only) at ${ISSUER}  client_id=${CLIENT_ID}`));
