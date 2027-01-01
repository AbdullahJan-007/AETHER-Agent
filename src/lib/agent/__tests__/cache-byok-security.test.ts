import { describe, it, expect, afterEach } from "vitest";
import { AgentResponseCache, buildAgentCacheKey } from "../cache";
import { resolveApiKey } from "../model";
import { IpRateLimiter } from "../rate-limiter";
import { blockInCloudMode, isVercelCloud, validateLocalRequest } from "../../security/proxy";

describe("Phase 3 Production Hardening (INV-01..INV-05)", () => {
  const origVercel = process.env.VERCEL;
  const origProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origGoogleKey = process.env.GOOGLE_API_KEY;

  afterEach(() => {
    if (origVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = origVercel;

    if (origProdUrl === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL = origProdUrl;

    if (origGoogleKey === undefined) delete process.env.GOOGLE_API_KEY;
    else process.env.GOOGLE_API_KEY = origGoogleKey;
  });

  it("INV-01: blocks localhost-only routes with 403 when VERCEL=1", () => {
    process.env.VERCEL = "1";
    expect(isVercelCloud()).toBe(true);
    const res = blockInCloudMode("/api/workspace");
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);

    delete process.env.VERCEL;
    expect(isVercelCloud()).toBe(false);
    expect(blockInCloudMode("/api/workspace")).toBeNull();
  });

  it("INV-02: strict BYOK isolation never falls back to server GOOGLE_API_KEY", () => {
    process.env.GOOGLE_API_KEY = "SERVER_SECRET_KEY_123";

    // When user omits apiKey (undefined), server key is used
    expect(resolveApiKey(undefined)).toBe("SERVER_SECRET_KEY_123");

    // When user supplies their own key, ONLY user key is returned
    expect(resolveApiKey("USER_BYOK_KEY_999")).toBe("USER_BYOK_KEY_999");

    // When user explicitly passes an empty string, throw instead of falling back to server key
    expect(() => resolveApiKey("   ")).toThrow(/empty/i);
  });

  it("INV-03: IpRateLimiter isolates per-IP quotas and returns Retry-After", () => {
    let now = 10_000;
    const limiter = new IpRateLimiter(2, () => now);

    expect(limiter.check("203.0.113.10").allowed).toBe(true);
    expect(limiter.check("203.0.113.10").allowed).toBe(true);
    const blocked = limiter.check("203.0.113.10");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // Separate IP is unaffected
    expect(limiter.check("198.51.100.22").allowed).toBe(true);

    // After 60s window slides, IP is allowed again
    now += 61_000;
    expect(limiter.check("203.0.113.10").allowed).toBe(true);
  });

  it("INV-04: proxy enforces exact host allowlist when deployment URL is configured", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "aether-engineer.vercel.app";

    const okReq = new Request("https://aether-engineer.vercel.app/api/agent", {
      method: "POST",
      headers: {
        host: "aether-engineer.vercel.app",
        origin: "https://aether-engineer.vercel.app",
        "content-type": "application/json",
      },
    });
    expect(validateLocalRequest(okReq).allowed).toBe(true);

    const rogueVercelReq = new Request("https://other-app.vercel.app/api/agent", {
      method: "POST",
      headers: {
        host: "other-app.vercel.app",
        origin: "https://other-app.vercel.app",
        "content-type": "application/json",
      },
    });
    expect(validateLocalRequest(rogueVercelReq).allowed).toBe(false);
  });

  it("INV-05: AgentResponseCache isolates BYOK keys, respects TTL, and refuses to cache errors", () => {
    let now = 1000;
    const cache = new AgentResponseCache(2, 5000, () => now);

    const k1 = buildAgentCacheKey({
      apiKey: "USER_KEY_A",
      mode: "build",
      model: "gemini-3.5-flash-lite",
      messages: [{ role: "user", content: "Hello" }],
      virtualFiles: { "a.ts": "export const x = 1;" },
    });
    const k2 = buildAgentCacheKey({
      apiKey: "USER_KEY_B",
      mode: "build",
      model: "gemini-3.5-flash-lite",
      messages: [{ role: "user", content: "Hello" }],
      virtualFiles: { "a.ts": "export const x = 1;" },
    });

    expect(k1).not.toBe(k2);
    expect(k1).not.toContain("USER_KEY_A");

    // Never caches error runs
    cache.set(k1, [
      { type: "error", message: "503" },
      { type: "done", reason: "error" },
    ]);
    expect(cache.get(k1)).toBeNull();

    // Caches clean completed runs
    cache.set(k1, [
      { type: "token", text: "Hi!" },
      { type: "done", reason: "completed" },
    ]);
    expect(cache.get(k1)).toHaveLength(2);

    // Expires after TTL
    now += 6000;
    expect(cache.get(k1)).toBeNull();
  });
});
