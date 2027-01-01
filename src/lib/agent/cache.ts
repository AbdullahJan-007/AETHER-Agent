import crypto from "crypto";
import type { AgentEvent } from "./events";

interface CacheEntry {
  events: AgentEvent[];
  expiresAt: number;
}

export interface CacheKeyInput {
  apiKey?: string;
  mode: string;
  model: string;
  messages: Array<{ role: string; content: string }>;
  attachedFiles?: Array<{ path: string; content: string }>;
  virtualFiles?: Record<string, string>;
}

/**
 * Builds a tenant-isolated SHA-256 cache key.
 * - Never stores plaintext API keys (hashes key scope first).
 * - Separates distinct BYOK keys and server-key traffic (INV-05).
 * - Includes lexicographically sorted workspace file hashes for deterministic invalidation.
 */
export function buildAgentCacheKey(input: CacheKeyInput): string {
  const keyScope = input.apiKey
    ? `byok:${crypto.createHash("sha256").update(input.apiKey.trim()).digest("hex").slice(0, 16)}`
    : "server-default";

  const hasher = crypto.createHash("sha256");
  hasher.update(keyScope);
  hasher.update("|");
  hasher.update(input.mode);
  hasher.update("|");
  hasher.update(input.model);
  hasher.update("|");
  hasher.update(JSON.stringify(input.messages));

  if (input.attachedFiles && input.attachedFiles.length > 0) {
    const sortedAttached = [...input.attachedFiles].sort((a, b) =>
      a.path.localeCompare(b.path)
    );
    hasher.update("|attached:");
    hasher.update(JSON.stringify(sortedAttached));
  }

  if (input.virtualFiles) {
    const sortedKeys = Object.keys(input.virtualFiles).sort();
    hasher.update("|vfs:");
    for (const k of sortedKeys) {
      hasher.update(k);
      hasher.update("=");
      hasher.update(
        crypto
          .createHash("sha256")
          .update(input.virtualFiles[k] ?? "")
          .digest("hex")
          .slice(0, 12)
      );
      hasher.update(";");
    }
  }

  return hasher.digest("hex");
}

/**
 * Bounded LRU response cache with TTL + in-flight deduplication to minimize
 * Gemini API quota consumption and eliminate redundant latency on repeated prompts.
 */
export class AgentResponseCache {
  private readonly store = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<AgentEvent[]>>();

  constructor(
    private readonly maxEntries = 100,
    private readonly ttlMs = 10 * 60 * 1000,
    private readonly now: () => number = Date.now
  ) {}

  get(key: string): AgentEvent[] | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (this.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.events;
  }

  set(key: string, events: AgentEvent[]): void {
    // Only cache clean completed runs with meaningful content (never errors/aborts)
    const hasError = events.some((e) => e.type === "error");
    const completed = events.some(
      (e) => e.type === "done" && e.reason === "completed"
    );
    if (hasError || !completed || events.length === 0) return;

    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      events,
      expiresAt: this.now() + this.ttlMs,
    });
  }

  getInFlight(key: string): Promise<AgentEvent[]> | undefined {
    return this.inFlight.get(key);
  }

  setInFlight(key: string, promise: Promise<AgentEvent[]>): void {
    this.inFlight.set(key, promise);
    promise.finally(() => {
      if (this.inFlight.get(key) === promise) {
        this.inFlight.delete(key);
      }
    });
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

const sharedCache = new AgentResponseCache(100, 10 * 60 * 1000);

export function getSharedAgentCache(): AgentResponseCache {
  return sharedCache;
}
