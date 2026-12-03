import { NextResponse } from "next/server";
import { ApiError, GoogleGenAI, Modality } from "@google/genai";
import { VOICE_SYSTEM_INSTRUCTION } from "@/lib/assistant/knowledge";
import { extractClientIp, reserveLiveToken } from "@/lib/assistant/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  // Pilot toggle check
  if (process.env.ASSISTANT_ENABLED === "false") {
    return NextResponse.json(
      {
        error: "DISABLED",
        message: "The voice assistant pilot is currently offline. Please use text chat or visit our [Contact page](/contact).",
        contactUrl: "/contact",
      },
      { status: 503 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "MISSING_KEY",
        message: "Voice chat requires a Gemini API key. Add GEMINI_API_KEY to your .env.local file to enable real-time voice, or switch to text chat.",
        contactUrl: "/contact",
      },
      { status: 503 }
    );
  }

  const clientIp = extractClientIp(req.headers);
  const rateLimit = reserveLiveToken(clientIp);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: rateLimit.reason,
        contactUrl: "/contact",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  const liveModel = process.env.GEMINI_LIVE_MODEL?.trim() || "gemini-2.0-flash-exp";
  const apiVersion = "v1alpha";
  let issued = false;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion, timeout: 15000 },
    });

    const now = Date.now();
    const expireTime = new Date(now + 10 * 60 * 1000).toISOString(); // 10 minute max session limit
    const newSessionExpireTime = new Date(now + 60 * 1000).toISOString(); // 1 minute window to connect

    const tokenResponse = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: liveModel,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: VOICE_SYSTEM_INSTRUCTION,
          },
        },
      },
    });

    if (!tokenResponse.name) throw new Error("Missing voice token in provider response");
    issued = true;
    return NextResponse.json(
      { token: tokenResponse.name, model: liveModel, apiVersion, expiresAt: expireTime },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 429) {
      return NextResponse.json(
        {
          error: "QUOTA_EXHAUSTED",
          message:
            "Gemini has reached its voice quota for now. Please try later or use text chat.",
          contactUrl: "/contact",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: "TOKEN_ERROR",
        message:
          "Unable to initialize real-time voice session. Please use text chat or get in touch via our contact page.",
        contactUrl: "/contact",
      },
      { status: 503 }
    );
  } finally {
    rateLimit.finish(issued);
  }
}
