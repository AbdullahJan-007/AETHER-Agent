import { NextResponse } from "next/server";

export interface RequestValidationResult {
  allowed: boolean;
  response?: NextResponse;
}

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/**
 * Returns true when running inside Vercel Serverless Cloud.
 */
export function isVercelCloud(): boolean {
  return Boolean(process.env.VERCEL && process.env.VERCEL !== "0" && process.env.VERCEL !== "false");
}

/**
 * Fail-closed guard for localhost-only routes (/api/workspace, /api/terminal, /api/conversations).
 * Prevents server bundle exposure and multi-tenant /tmp data bleed in cloud deployments.
 */
export function blockInCloudMode(routeLabel: string): NextResponse | null {
  if (!isVercelCloud()) return null;
  return NextResponse.json(
    {
      success: false,
      error: `Forbidden: ${routeLabel} is disabled in cloud serverless mode for security and tenant isolation.`,
    },
    { status: 403 }
  );
}

/**
 * Extracts the hostname from a Host header, properly handling IPv6 bracket notation
 * such as `[::1]:3000` as well as standard `localhost:3000` and `127.0.0.1:3000`.
 */
function extractHostName(hostHeader: string): string {
  const trimmed = hostHeader.trim().toLowerCase();
  if (!trimmed) return "";

  if (trimmed.startsWith("[")) {
    const closeBracket = trimmed.indexOf("]");
    if (closeBracket !== -1) {
      return trimmed.slice(0, closeBracket + 1);
    }
    return trimmed;
  }

  if (trimmed === "::1") return "::1";

  return trimmed.split(":")[0];
}

function getConfiguredDeploymentHosts(): string[] {
  return [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ]
    .filter(Boolean)
    .map((val) => {
      const raw = String(val).trim().toLowerCase();
      try {
        return raw.includes("://") ? new URL(raw).hostname.toLowerCase() : extractHostName(raw);
      } catch {
        return extractHostName(raw);
      }
    })
    .filter(Boolean);
}

function isAllowedHost(hostName: string): boolean {
  if (!hostName) return false;
  if (LOCAL_HOSTS.has(hostName)) return true;

  const configuredHosts = getConfiguredDeploymentHosts();
  if (configuredHosts.length > 0) {
    // INV-04: Exact host allowlist when deployment URL env vars are configured
    return configuredHosts.includes(hostName);
  }

  // Fallback for preview/test environments without explicit URL env vars
  return hostName.endsWith(".vercel.app");
}

/**
 * Validates that an incoming HTTP request originated from localhost or a trusted
 * same-origin deployment, preventing CSRF and DNS rebinding attacks.
 */
export function validateLocalRequest(request: Request): RequestValidationResult {
  const host = request.headers.get("host") || "";
  const hostName = extractHostName(host);

  // 1. Host header validation (DNS Rebinding & unauthorized host protection)
  if (!isAllowedHost(hostName)) {
    return {
      allowed: false,
      response: NextResponse.json(
        {
          error:
            "Forbidden: AETHER only accepts connections from localhost/127.0.0.1/[::1] or the authorized deployment host.",
        },
        { status: 403 }
      ),
    };
  }

  // 2. Fetch metadata validation
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return {
      allowed: false,
      response: NextResponse.json(
        { error: "Forbidden: Cross-site requests are strictly prohibited." },
        { status: 403 }
      ),
    };
  }

  // 3. Block simple CORS CSRF payloads (e.g. text/plain, form-urlencoded) on mutating methods
  const method = (request.method || "GET").toUpperCase();
  if (method === "POST" || method === "PUT" || method === "PATCH") {
    const contentType = (request.headers.get("content-type") || "").toLowerCase();
    if (contentType && !contentType.includes("application/json")) {
      return {
        allowed: false,
        response: NextResponse.json(
          { error: "Forbidden: State-changing requests must use Content-Type: application/json." },
          { status: 403 }
        ),
      };
    }
  }

  // 4. Origin header check for state-changing requests
  const origin = request.headers.get("origin");
  if (origin) {
    if (origin.toLowerCase() === "null") {
      return {
        allowed: false,
        response: NextResponse.json(
          { error: "Forbidden: Sandboxed or null origins are blocked." },
          { status: 403 }
        ),
      };
    }
    try {
      const url = new URL(origin);
      const originHost = extractHostName(url.host);
      const isLocalOrigin = LOCAL_HOSTS.has(originHost) && LOCAL_HOSTS.has(hostName);
      const isSameCloudOrigin = originHost === hostName && isAllowedHost(hostName);

      if (!isLocalOrigin && !isSameCloudOrigin) {
        return {
          allowed: false,
          response: NextResponse.json(
            { error: "Forbidden: Cross-origin requests from external sites are blocked." },
            { status: 403 }
          ),
        };
      }
    } catch {
      return {
        allowed: false,
        response: NextResponse.json(
          { error: "Forbidden: Malformed origin header." },
          { status: 403 }
        ),
      };
    }
  }

  return { allowed: true };
}
