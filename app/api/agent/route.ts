import { NextResponse } from "next/server";
import { z } from "zod";
import { isVercelCloud, validateLocalRequest } from "@/lib/security/proxy";
import { PathGuard } from "@/lib/security/path-guard";
import { runAgent } from "@/lib/agent/run-agent";
import { getAgentConfig } from "@/lib/agent/config";
import {
  buildAgentCacheKey,
  getSharedAgentCache,
} from "@/lib/agent/cache";
import {
  extractClientIp,
  getSharedIpRateLimiter,
} from "@/lib/agent/rate-limiter";
import type { AgentEvent, AgentRunOptions } from "@/lib/agent/events";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BODY_BYTES = 2_621_440; // 2.5 MB strict payload cap (INV-03)

const agentRequestSchema = z.object({
  root: z.string().optional(),
  mode: z.enum(["build", "architect", "debug", "review"]).default("build"),
  messages: z
    .array(
      z.object({
        // Restrict client-supplied roles to user/assistant only (blocks system prompt injection, MED-01)
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .default([]),
  attachedFiles: z
    .array(z.object({ path: z.string(), content: z.string() }))
    .default([]),
  virtualFiles: z.record(z.string(), z.string()).optional(),
  apiKey: z.string().optional(),
  model: z.string().optional(),
});

export async function POST(request: Request) {
  const securityCheck = validateLocalRequest(request);
  if (!securityCheck.allowed) {
    return securityCheck.response!;
  }

  // Enforce raw byte-length cap before JSON parsing (INV-03)
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "Failed to read request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawText, "utf-8") > MAX_BODY_BYTES) {
    return NextResponse.json(
      {
        error:
          "Payload Too Large: Request exceeds the 2.5 MB limit. Close large binary folders or prune attachments.",
      },
      { status: 413 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = agentRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request payload schema.", details: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const {
    root,
    mode,
    messages,
    attachedFiles,
    virtualFiles,
    apiKey,
    model,
  } = parsed.data;

  // INV-02: Explicit whitespace-only apiKey is rejected rather than silently using server key
  if (apiKey !== undefined && apiKey.length > 0 && apiKey.trim().length === 0) {
    return NextResponse.json(
      { error: "Personal Gemini API key cannot be whitespace-only." },
      { status: 400 }
    );
  }

  const isByok = typeof apiKey === "string" && apiKey.trim().length > 0;
  const normalizedApiKey = isByok ? apiKey.trim() : undefined;

  // Server-key requests are strictly gated by per-IP sliding-window rate limiter (INV-03).
  // BYOK requests run exclusively on the user's own API key quota (INV-02).
  if (!isByok) {
    const clientIp = extractClientIp(request);
    const ipCheck = getSharedIpRateLimiter().check(clientIp);
    if (!ipCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Rate limit reached on shared server quota. Add your own Gemini API key in Settings for dedicated quota, or retry shortly.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipCheck.retryAfterSec) },
        }
      );
    }
  }

  const hasVirtualFiles =
    virtualFiles && typeof virtualFiles === "object" && !Array.isArray(virtualFiles);

  // INV-01: In Vercel Cloud, never touch server disk; always execute in virtual mode
  const effectiveVirtualFiles: Record<string, string> | undefined = hasVirtualFiles
    ? (virtualFiles as Record<string, string>)
    : isVercelCloud()
    ? {}
    : undefined;

  let canonicalRoot = process.cwd();
  if (!effectiveVirtualFiles) {
    const targetRoot =
      typeof root === "string" && root.trim() !== "" && root.trim() !== "/"
        ? root.trim()
        : process.cwd();

    const rootCheck = PathGuard.validateRoot(targetRoot);
    if (!rootCheck.safe) {
      return NextResponse.json(
        { error: rootCheck.error || "Invalid workspace root directory." },
        { status: 400 }
      );
    }
    canonicalRoot = rootCheck.canonicalPath;
  }

  const resolvedModel =
    typeof model === "string" && model.trim() !== ""
      ? model.trim()
      : getAgentConfig().model;

  const cache = getSharedAgentCache();
  const cacheKey = buildAgentCacheKey({
    apiKey: normalizedApiKey,
    mode,
    model: resolvedModel,
    messages,
    attachedFiles,
    virtualFiles: effectiveVirtualFiles,
  });

  // L2 Cache Hit: stream cached response immediately (0ms LLM latency, 0 Gemini quota)
  const cachedEvents = cache.get(cacheKey);
  if (cachedEvents) {
    return streamEventArray(cachedEvents, "HIT");
  }

  // L1 In-Flight Deduplication: coalesce identical concurrent requests
  const existingRun = cache.getInFlight(cacheKey);
  if (existingRun) {
    try {
      const dedupedEvents = await existingRun;
      return streamEventArray(dedupedEvents, "DEDUP");
    } catch {
      // Fall through to fresh execution if coalesced run failed
    }
  }

  const opts: AgentRunOptions = {
    root: canonicalRoot,
    mode,
    messages,
    attachedFiles,
    virtualFiles: effectiveVirtualFiles,
    apiKey: normalizedApiKey,
    model: resolvedModel,
    signal: request.signal,
  };

  let resolveRun!: (events: AgentEvent[]) => void;
  let rejectRun!: (err: unknown) => void;
  const runPromise = new Promise<AgentEvent[]>((res, rej) => {
    resolveRun = res;
    rejectRun = rej;
  });
  runPromise.catch(() => {});
  cache.setInFlight(cacheKey, runPromise);

  const encoder = new TextEncoder();
  const recordedEvents: AgentEvent[] = [];

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of runAgent(opts)) {
          recordedEvents.push(event);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        }
        cache.set(cacheKey, recordedEvents);
        resolveRun(recordedEvents);
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "error", message: errorMsg })}\n\n`)
        );
        rejectRun(err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Aether-Cache": "MISS",
    },
  });
}

function streamEventArray(events: AgentEvent[], cacheStatus: "HIT" | "DEDUP"): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Aether-Cache": cacheStatus,
    },
  });
}
