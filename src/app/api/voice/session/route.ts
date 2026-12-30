import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getRepository } from "@/lib/repositories";
import { formatIsoDateInTimezone } from "@/lib/scheduling/publicAvailability";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rateLimit";
import { sanitizeSingleLine } from "@/lib/security/sanitize";
import { localeSchema, slugSchema } from "@/lib/validation/schemas";
import {
  buildVoiceGreeting,
  buildVoiceSystemInstruction,
  resolveVoiceAgentLocale,
  VOICE_TOOL_DECLARATIONS,
} from "@/lib/voice/localeResolver";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const VOICE_SESSION_RATE_LIMIT = {
  limit: 25,
  windowMs: 60_000,
};

const sessionRequestSchema = z.object({
  slug: slugSchema,
  uiLocale: localeSchema.default("en-GB"),
});

const DEFAULT_GEMINI_LIVE_MODEL =
  "models/gemini-2.5-flash-native-audio-preview-12-2025";
const GEMINI_LIVE_WS_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

interface GeminiAuthTokenResponse {
  name?: string;
  expireTime?: string;
}

async function provisionGeminiEphemeralToken(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
}): Promise<{ token: string; expiresAt: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6_000);

  try {
    const nowMs = Date.now();
    const expireTime = new Date(nowMs + 15 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(nowMs + 2 * 60 * 1000).toISOString();

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1alpha/authTokens",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": params.apiKey,
        },
        body: JSON.stringify({
          uses: 1,
          expireTime,
          newSessionExpireTime,
          bidiGenerateContentSetup: {
            model: params.model,
            generationConfig: {
              responseModalities: ["AUDIO"],
            },
            systemInstruction: {
              parts: [{ text: params.systemInstruction }],
            },
            tools: [
              {
                functionDeclarations: VOICE_TOOL_DECLARATIONS,
              },
            ],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as GeminiAuthTokenResponse;
    if (!data.name || typeof data.name !== "string") {
      return null;
    }

    return {
      token: data.name,
      expiresAt: data.expireTime ?? expireTime,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidJson" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidPayload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const raw = body as Record<string, unknown>;
  const parsed = sessionRequestSchema.safeParse({
    slug:
      typeof raw.slug === "string"
        ? sanitizeSingleLine(raw.slug, 48).toLowerCase()
        : "",
    uiLocale: raw.uiLocale ?? "en-GB",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "INVALID_INPUT",
        message: parsed.error.issues[0]?.message ?? "invalidInput",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const clientIp = getClientIp(request);
  const rateCheck = checkRateLimit({
    key: `voice-session:${clientIp}:${parsed.data.slug}`,
    limit: VOICE_SESSION_RATE_LIMIT.limit,
    windowMs: VOICE_SESSION_RATE_LIMIT.windowMs,
  });
  if (!rateCheck.allowed) {
    return rateLimitExceededResponse(rateCheck.retryAfterSeconds);
  }

  const repo = getRepository();
  const partner = await repo.getPartnerBySlug(parsed.data.slug);
  if (!partner) {
    return NextResponse.json(
      { error: "PARTNER_NOT_FOUND", message: "partnerNotFound" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  if (!partner.voiceSettings.enabled) {
    return NextResponse.json(
      { error: "VOICE_DISABLED", message: "voiceDisabledNotice" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const allServices = await repo.listServices(partner.id);
  const activeServices = allServices
    .filter((item) => item.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const publicServices = activeServices.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    durationMinutes: item.durationMinutes,
    priceAmount: item.priceAmount,
    currency: item.currency,
  }));

  const effectiveLocale = resolveVoiceAgentLocale(partner, parsed.data.uiLocale);
  const todayIso = formatIsoDateInTimezone(new Date(), partner.timezone);
  const greeting = buildVoiceGreeting(partner, effectiveLocale);
  const systemInstruction = buildVoiceSystemInstruction(
    partner,
    activeServices,
    effectiveLocale,
    todayIso,
  );

  // Strictly server-side secret read: NEVER prefix with NEXT_PUBLIC_ and NEVER return raw key.
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const liveModel =
    process.env.GEMINI_LIVE_MODEL?.trim() || DEFAULT_GEMINI_LIVE_MODEL;

  if (apiKey) {
    const ephemeral = await provisionGeminiEphemeralToken({
      apiKey,
      model: liveModel,
      systemInstruction,
    });

    if (ephemeral) {
      return NextResponse.json(
        {
          mode: "gemini-live" as const,
          effectiveLocale,
          isSyncedWithUiLocale: partner.voiceSettings.syncVoiceWithUiLocale,
          todayIso,
          timezone: partner.timezone,
          greeting,
          services: publicServices,
          systemInstruction,
          tools: VOICE_TOOL_DECLARATIONS,
          sessionConfig: {
            wsUrl: GEMINI_LIVE_WS_URL,
            ephemeralToken: ephemeral.token,
            model: liveModel,
            expiresAt: ephemeral.expiresAt,
          },
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }
  }

  return NextResponse.json(
    {
      mode: "local-demo" as const,
      effectiveLocale,
      isSyncedWithUiLocale: partner.voiceSettings.syncVoiceWithUiLocale,
      todayIso,
      timezone: partner.timezone,
      greeting,
      services: publicServices,
      systemInstruction,
      tools: VOICE_TOOL_DECLARATIONS,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
