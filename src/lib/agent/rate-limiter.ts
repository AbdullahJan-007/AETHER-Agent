/**
 * Sliding-window rate limiters for AETHER:
 * 1. Process-wide `RateLimiter` for Gemini burst smoothing.
 * 2. Per-IP `IpRateLimiter` protecting the server's `GOOGLE_API_KEY` from abuse (INV-03).
 */
export class RateLimiter {
  private readonly timestamps: number[] = [];

  constructor(
    private readonly perMinute: number,
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number, signal?: AbortSignal) => Promise<void> = abortableSleep
  ) {}

  /** Resolves once a request slot is free. Rejects with AbortError if aborted. */
  async acquire(signal?: AbortSignal): Promise<void> {
    if (this.perMinute <= 0) return;

    for (;;) {
      throwIfAborted(signal);
      const current = this.now();
      while (this.timestamps.length > 0 && current - this.timestamps[0] >= 60_000) {
        this.timestamps.shift();
      }
      if (this.timestamps.length < this.perMinute) {
        this.timestamps.push(current);
        return;
      }
      const waitMs = 60_000 - (current - this.timestamps[0]) + 50;
      await this.sleep(waitMs, signal);
    }
  }
}

export interface IpRateCheckResult {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
}

/**
 * Bounded per-IP sliding-window limiter for server-key API protection.
 */
export class IpRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  constructor(
    private readonly maxPerMinute: number,
    private readonly now: () => number = Date.now,
    private readonly maxTrackedIps = 2000
  ) {}

  check(ip: string): IpRateCheckResult {
    if (this.maxPerMinute <= 0) {
      return { allowed: true, retryAfterSec: 0, remaining: Number.POSITIVE_INFINITY };
    }

    const key = (ip || "unknown").trim().toLowerCase();
    const current = this.now();
    const list = this.buckets.get(key) || [];

    while (list.length > 0 && current - list[0] >= 60_000) {
      list.shift();
    }

    if (list.length >= this.maxPerMinute) {
      const retryAfterMs = Math.max(1000, 60_000 - (current - list[0]));
      this.buckets.set(key, list);
      return {
        allowed: false,
        retryAfterSec: Math.ceil(retryAfterMs / 1000),
        remaining: 0,
      };
    }

    if (!this.buckets.has(key) && this.buckets.size >= this.maxTrackedIps) {
      const oldestIp = this.buckets.keys().next().value;
      if (oldestIp !== undefined) this.buckets.delete(oldestIp);
    }

    list.push(current);
    this.buckets.set(key, list);

    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxPerMinute - list.length),
    };
  }
}

export function extractClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "127.0.0.1";
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
}

function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The operation was aborted.", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("The operation was aborted.", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

let shared: { rpm: number; limiter: RateLimiter } | null = null;
let sharedIpLimiter: { rpm: number; limiter: IpRateLimiter } | null = null;

/** Process-wide limiter; rebuilt if the configured RPM changes. */
export function getSharedRateLimiter(rpm: number): RateLimiter {
  if (!shared || shared.rpm !== rpm) {
    shared = { rpm, limiter: new RateLimiter(rpm) };
  }
  return shared.limiter;
}

/** Per-IP limiter protecting server-key quota (defaults to 15 RPM per IP). */
export function getSharedIpRateLimiter(): IpRateLimiter {
  const raw = process.env.AETHER_IP_RPM;
  const parsed = raw ? Number.parseInt(raw, 10) : 15;
  const rpm = Number.isFinite(parsed) && parsed >= 0 ? parsed : 15;
  if (!sharedIpLimiter || sharedIpLimiter.rpm !== rpm) {
    sharedIpLimiter = { rpm, limiter: new IpRateLimiter(rpm) };
  }
  return sharedIpLimiter.limiter;
}
