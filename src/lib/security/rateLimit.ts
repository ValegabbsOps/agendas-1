import { NextResponse } from "next/server";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

const MAX_TRACKED_KEYS = 5_000;
const requestLog = new Map<string, number[]>();

function pruneStaleKeys(nowMs: number, maxAgeMs: number): void {
  if (requestLog.size < MAX_TRACKED_KEYS) {
    return;
  }
  const cutoff = nowMs - maxAgeMs;
  for (const [entryKey, timestamps] of requestLog.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      requestLog.delete(entryKey);
    } else {
      requestLog.set(entryKey, active);
    }
  }
  if (requestLog.size >= MAX_TRACKED_KEYS) {
    const overflow = requestLog.size - MAX_TRACKED_KEYS + 1;
    let removed = 0;
    for (const oldestKey of requestLog.keys()) {
      requestLog.delete(oldestKey);
      removed += 1;
      if (removed >= overflow) {
        break;
      }
    }
  }
}

/**
 * Extracts a safe client IP token from reverse-proxy headers with a local fallback.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded
      .split(",")[0]
      ?.replace(/[^\dA-Fa-f:.%-]/g, "")
      .trim()
      .slice(0, 64);
    if (firstHop) {
      return firstHop;
    }
  }

  const realIp = request.headers
    .get("x-real-ip")
    ?.replace(/[^\dA-Fa-f:.%-]/g, "")
    .trim()
    .slice(0, 64);
  if (realIp) {
    return realIp;
  }

  return "local";
}

/**
 * Lightweight in-memory sliding-window rate limiter keyed by caller identity and route/slug.
 */
export function checkRateLimit({
  key,
  limit,
  windowMs,
  nowMs = Date.now(),
}: RateLimitOptions): RateLimitResult {
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindowMs = Math.max(1_000, Math.floor(windowMs));
  const cutoff = nowMs - safeWindowMs;

  pruneStaleKeys(nowMs, safeWindowMs);

  const existing = requestLog.get(key) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= safeLimit) {
    const oldestInWindow = active[0] ?? nowMs;
    const waitMs = Math.max(1_000, oldestInWindow + safeWindowMs - nowMs);
    requestLog.set(key, active);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(waitMs / 1_000),
      remaining: 0,
    };
  }

  active.push(nowMs);
  requestLog.set(key, active);

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, safeLimit - active.length),
  };
}

/**
 * Builds a standardised HTTP 429 Too Many Requests response with Retry-After header.
 */
export function rateLimitExceededResponse(retryAfterSeconds: number): NextResponse {
  const retryAfter = Math.max(1, Math.ceil(retryAfterSeconds));
  return NextResponse.json(
    {
      error: "RATE_LIMITED",
      message: "tooManyRequests",
      retryAfterSeconds: retryAfter,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}

/**
 * Clears in-memory sliding-window buckets (intended for deterministic automated verification).
 */
export function resetRateLimitsForTest(): void {
  requestLog.clear();
}
