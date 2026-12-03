import { expect, test } from "@playwright/test";
import { POST } from "../../app/api/assistant/live-token/route";

test("missing configuration and failed token requests do not consume the voice allowance", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  const previousEnabled = process.env.ASSISTANT_ENABLED;
  const originalNow = Date.now;
  const originalFetch = globalThis.fetch;
  let now = originalNow();
  let upstreamStatus = 429;
  let upstreamCalls = 0;
  const request = () => POST(new Request("http://localhost/api/assistant/live-token", { method: "POST" }));
  try {
    Date.now = () => now;
    process.env.ASSISTANT_ENABLED = "true";
    delete process.env.GEMINI_API_KEY;
    globalThis.fetch = async () => {
      upstreamCalls++;
      return Response.json(
        upstreamStatus === 200
          ? { name: "auth_tokens/test" }
          : { error: { code: 429, message: "Quota exceeded", status: "RESOURCE_EXHAUSTED" } },
        { status: upstreamStatus }
      );
    };
    for (let i = 0; i < 4; i++) {
      expect(await (await request()).json()).toMatchObject({ error: "MISSING_KEY" });
    }
    expect(upstreamCalls).toBe(0);

    process.env.GEMINI_API_KEY = "test-key";
    for (let i = 0; i < 4; i++) {
      expect(await (await request()).json()).toMatchObject({ error: "QUOTA_EXHAUSTED" });
      now += 5000;
    }
    upstreamStatus = 200;
    const pending = request();
    const duplicate = await request();
    expect(duplicate.status).toBe(429);
    expect(await duplicate.json()).toMatchObject({ error: "RATE_LIMITED" });
    expect((await pending).status).toBe(200);

    for (let i = 0; i < 2; i++) {
      now += 5000;
      expect((await request()).status).toBe(200);
    }
    const limited = await request();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("590");
    expect(upstreamCalls).toBe(7);
    now += 590_000;
    expect((await request()).status).toBe(200);
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.ASSISTANT_ENABLED;
    else process.env.ASSISTANT_ENABLED = previousEnabled;
    Date.now = originalNow;
    globalThis.fetch = originalFetch;
  }
});
