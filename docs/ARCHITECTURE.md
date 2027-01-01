# AETHER v3.0 — System Architecture & Technical Specification

**Version:** 3.0.0  
**Status:** Production Overhaul Specification  
**Target Repository:** `AETHER-Agent-main`  
**Deployment Model:** Hybrid Cloud (Vercel Serverless) + Localhost Disk Mode

---

## 1. Stack, Cost & ADR Summary

Verified directly from `package.json`:

| Layer | Technology | Version | Cost Tier |
| :--- | :--- | :--- | :--- |
| Framework & Runtime | Next.js (App Router, Node.js runtime) + React | `16.2.9` / `19.2.4` | Free (OSS) |
| Language & Validation | TypeScript + Zod | `^5` / `^3.25.76` | Free (OSS) |
| Styling & Icons | Tailwind CSS v4 + Lucide React + Sonner | `^4` / `^0.469.0` / `^1.7.1` | Free (OSS) |
| AI Orchestration | `@langchain/core` + `@langchain/google-genai` | `^1.0.0` / `^1.0.0` | Free (OSS) |
| Client Archiving | `jszip` + `file-saver` | `^3.10.1` / `^2.0.5` | Free (OSS) |
| Testing | Vitest | `^2.1.8` | Free (OSS) |
| Hosting | Vercel Serverless (Hobby Free Tier) | — | Free Tier (`maxDuration = 60` on `/api/agent`) |
| LLM Provider | Google Gemini API (Server key or User BYOK) | — | Free Tier / User BYOK |
| Persistence | Browser IndexedDB (`localStorage` fallback) + Localhost Disk JSON | — | $0 (Zero external DB) |

> **CEO Approval Flag (Paid Services):** AETHER v3.0 is architected for **$0 infrastructure cost** (Vercel Hobby + Google Gemini Free/BYOK + Browser IndexedDB). Upgrading to Vercel Pro, adding managed Redis/KV for cross-instance rate limiting, or provisioning paid Gemini API billing tiers requires explicit **CEO approval**.

### Architectural Decision Records (ADRs)
- **ADR-001 (Modular DAG over Monolith):** Medium-complexity full-stack AI workstation with dual execution modes (Cloud vs. Localhost), multi-layer caching, and strict security boundaries. Enforcing a **strictly acyclic Modular DAG** with zero circular imports and a `< 250 lines/file` budget prevents coupling between security guards, LLM orchestration, and UI components.
- **ADR-002 (Client-Owned Persistence in Cloud Mode):** Vercel `/tmp` is ephemeral and shared across warm container invocations (multi-tenant data bleed risk, `L-01`). Cloud mode stores 100% of workspaces and conversations in browser **IndexedDB** (`src/lib/workspace/idb-store.ts`) with automatic `localStorage` fallback, eliminating the 5 MB `localStorage` ceiling (`L-07`).
- **ADR-003 (Strict BYOK Isolation):** User-supplied Gemini API keys must never silently fall back to the server's `GOOGLE_API_KEY` (`L-02`). Server-key traffic is isolated behind per-IP sliding-window rate limiting and a 2.5 MB payload cap.
- **ADR-004 (Cloud Fail-Closed Local Routes):** When `process.env.VERCEL` is truthy, `/api/workspace`, `/api/terminal`, and `/api/conversations` unconditionally return `403 Forbidden` (`L-01`, `L-03`).

---

## 2. System Layout & Trust Boundaries

```mermaid
flowchart TB
    subgraph Browser["Trust Zone 1: User Browser (Untrusted Client)"]
        UI["Next.js React UI\n(app/page.tsx -> Features -> Primitives)"]
        IDB[("IndexedDB Store\nsrc/lib/workspace/idb-store.ts\n(Fallback: localStorage)")]
        FSAPI["Browser File System API\n(showDirectoryPicker / ZIP)"]
        SW["Service Worker v2\n(public/sw.js — Network-First)"]
        Preview["Sandboxed LivePreview iframe\n(CSP allows cdn.tailwindcss.com)"]
        UI <--> IDB
        UI <--> FSAPI
        UI --> Preview
    end

    subgraph EdgeGate["Trust Zone 2: Same-Origin Security Proxy (src/lib/security/proxy.ts)"]
        HostCheck["Exact Host Allowlist\n(No wildcard *.vercel.app when env URL set)\nCSRF / Sec-Fetch-Site / JSON Content-Type"]
        CloudGate{"process.env.VERCEL\nis set?"}
    end

    subgraph CloudAPI["Trust Zone 3A: Cloud-Safe API (Bucket A)"]
        AgentRoute["POST /api/agent\n(maxDuration = 60, Body <= 2.5 MB)"]
        KeyGuard{"User supplied\napiKey?"}
        BYOKPath["Strict BYOK Path\n(User Key ONLY — ZERO Server Fallback)"]
        ServerPath["Server-Key Path\n(Per-IP Sliding-Window Rate Limiter)"]
        CacheLayer["Multi-Layer Cache\nsrc/lib/agent/cache.ts\n1. In-Flight Deduplication\n2. SHA-256 LRU (TTL 10m)\n3. Prefix-Stable System Prompt"]
        LangChain["LangChain Tool Loop\n(Virtual Files ONLY in Cloud)"]
    end

    subgraph LocalAPI["Trust Zone 3B: Localhost-Only APIs (Bucket B)"]
        Block403["403 Forbidden\n(Cloud Fail-Closed)"]
        WSRoute["/api/workspace\n(PathGuard + FsAdapter + PatchEngine)"]
        TermRoute["/api/terminal\n(Allowlisted Binary Runner)"]
        ConvRoute["/api/conversations\n(Atomic data/conversations/)"]
    end

    subgraph External["Trust Zone 4: External LLM Provider"]
        Gemini["Google Gemini API"]
    end

    UI -- "HTTPS JSON / SSE" --> HostCheck
    HostCheck --> AgentRoute
    HostCheck --> CloudGate
    CloudGate -- "YES (Vercel Cloud)" --> Block403
    CloudGate -- "NO (Localhost)" --> WSRoute
    CloudGate -- "NO (Localhost)" --> TermRoute
    CloudGate -- "NO (Localhost)" --> ConvRoute

    AgentRoute --> KeyGuard
    KeyGuard -- "YES" --> BYOKPath
    KeyGuard -- "NO" --> ServerPath
    BYOKPath --> CacheLayer
    ServerPath --> CacheLayer
    CacheLayer -- "Cache Miss" --> LangChain
    LangChain --> Gemini
    CacheLayer -- "Cache Hit / Deduped" --> AgentRoute
```

---

## 3. Modular DAG Architecture (Zero Circular Imports)

Dependencies flow **strictly downward** from `app/page.tsx` to leaf `types`. Any reverse or lateral cycle is a build/review rejection.

```mermaid
flowchart TD
    L0["L0: src/lib/types/*\n(Pure TS interfaces, Zod schemas, AgentEvent types)"]
    L1["L1: src/lib/security/*\n(proxy.ts, path-guard.ts, sanitizer.ts, secret-vault.ts)"]
    L2["L2: src/lib/workspace/*\n(idb-store.ts, browser-fs.ts, diff-calculator.ts, fs-adapter.ts, patch-engine.ts)"]
    L3A["L3: src/lib/agent/cache.ts\n(SHA-256 LRU + In-Flight Dedup)"]
    L3B["L3: src/lib/agent/rate-limiter.ts\n(Per-IP & Global Sliding Window)"]
    L3C["L3: src/lib/agent/model.ts\n(Strict BYOK Resolver & Failover)"]
    L3D["L3: src/lib/agent/tools/* & run-agent.ts\n(Dual-Mode Tool Loop)"]
    L4["L4: app/api/*\n(agent, workspace, terminal, conversations)"]
    L5["L5: src/hooks/* & src/store/*\n(useChatSession, useWorkspace, useConversations)"]
    L6["L6: src/components/ui/*\n(IconButton, PopoverSheet, MarkdownRenderer, CodeBlock)"]
    L7["L7: src/components/{layout,chat,workspace}/*\n(Header, Sidebar, MessageList, LivePreview, ReviewDialog)"]
    L8["L8: app/page.tsx\n(Top-Level Composition Shell)"]

    L0 --> L1
    L1 --> L2
    L0 --> L2
    L2 --> L3A
    L2 --> L3B
    L2 --> L3C
    L2 --> L3D
    L3A --> L3D
    L3B --> L3C
    L3C --> L3D
    L3D --> L4
    L1 --> L4
    L4 --> L5
    L2 --> L5
    L5 --> L6
    L6 --> L7
    L5 --> L7
    L7 --> L8
```

### Layer Rules
1. **Strict Acyclicity:** Layer `Li` may only import from `Lj` where `j < i` (plus `L3` internal DAG: `cache` & `rate-limiter` -> `model` -> `tools`/`run-agent`).
2. **Modularity Cap:** Every module under `src/` and `app/` targets `< 250` lines with single-responsibility exports.
3. **Zero Client-to-Server Leakage:** Node-only modules (`fs-adapter.ts`, `patch-engine.ts`, `conversation-store.ts`, `terminal-runner.ts`) are never imported by `L5–L8` client components.

---

## 4. Strict BYOK Quota Isolation & Multi-Layer Caching Architecture

### 4.1 Strict BYOK Quota Isolation (`src/lib/agent/model.ts`, `app/api/agent/route.ts`)
- **Rule:** If the incoming request specifies a non-empty `apiKey` (BYOK mode), `resolveApiKey(apiKey)` MUST return **only** the trimmed user key and MUST **never** read or fall back to `process.env.GOOGLE_API_KEY` or `process.env.GEMINI_API_KEY`.
- **Error Handling:** If a user-supplied BYOK key fails with `401`, `403`, or `429`, the error is surfaced directly to the caller; AETHER never retries using the server's key.
- **Server-Key Guardrails:** Requests omitting `apiKey` execute on the server's `GOOGLE_API_KEY` and are strictly gated by:
  1. **Per-IP Sliding-Window Rate Limiter** (`src/lib/agent/rate-limiter.ts`): Tracks request timestamps per client IP (`x-forwarded-for` first hop / `x-real-ip` / `127.0.0.1`), returning `429 Too Many Requests` with `Retry-After` when exceeded.
  2. **Request Body Cap:** `/api/agent` enforces a strict **2.5 MB (`2,621,440` bytes)** raw body cap before JSON parsing, returning `413 Payload Too Large` on violation.
  3. **Execution Timeout:** `app/api/agent/route.ts` exports `export const maxDuration = 60;` to prevent premature 10s Vercel Hobby timeouts during multi-step tool runs.

### 4.2 Multi-Layer Caching & Persistence
| Layer | Module | Mechanism | Scope / TTL | Security Isolation |
| :--- | :--- | :--- | :--- | :--- |
| **L1: In-Flight Deduplication** | `src/lib/agent/cache.ts` | Coalesces concurrent identical requests (`inFlight: Map<cacheKey, Promise>`) | Duration of active run | Key includes `keyScopeHash` (never shares across distinct BYOK keys or server key) |
| **L2: Response LRU Cache** | `src/lib/agent/cache.ts` | SHA-256 of `(keyScopeHash + mode + model + normalizedMessages + sortedWorkspaceHash)` in bounded LRU map | `TTL = 10 min` (`600,000 ms`), bounded max entries (`100`) | Skips caching mutating/non-deterministic error runs; never stores raw API keys |
| **L3: Prompt Prefix Stability** | `src/lib/agent/system-prompt.ts` | Static deterministic system prompt + lexicographically sorted workspace file manifest | Per-request (Gemini implicit prefix caching) | Untrusted file content wrapped in anti-jailbreak delimiters (`sanitizer.ts`) |
| **L4: Client Persistence** | `src/lib/workspace/idb-store.ts` | Browser **IndexedDB** (`aether-db-v3`) with object stores `workspaces` and `conversations`; automatic fallback to `localStorage` if IndexedDB is blocked | Persistent per-browser origin (hundreds of MB quota) | 100% client-local; zero server `/tmp` storage in cloud mode |

*(Note on Data Model / ERD: AETHER v3.0 uses no relational database. Persistent state resides in browser IndexedDB object stores `workspaces(id, name, files, updatedAt)` and `conversations(id, title, projectRoot, mode, messages, createdAt, updatedAt)`, plus localhost-only atomic JSON files under `data/conversations/<uuid>.json`.)*

---

## 5. Cloud Fail-Closed Policy & API Trust Matrix

### 5.1 API Surface Classification (Bucket A vs. Bucket B)

| Bucket | Endpoint | Cloud Mode (`process.env.VERCEL` set) | Localhost Mode | Security Controls |
| :--- | :--- | :--- | :--- | :--- |
| **Bucket A** (Cloud-Safe AI) | `POST /api/agent` | **ALLOWED** (Virtual files only; disk root rejected) | **ALLOWED** (Disk or Virtual) | Exact-host `proxy.ts`, 2.5 MB body cap, `maxDuration = 60`, strict BYOK or per-IP rate limit, Zod input schema |
| **Bucket B** (Localhost Privileged) | `GET/POST /api/workspace` | **`403 Forbidden`** (Fail-closed) | **ALLOWED** | `isVercelCloud()` guard first, `proxy.ts`, `PathGuard` (canonical root, symlink & `.env`/`.git` block), `SecretVault` |
| **Bucket B** (Localhost Privileged) | `POST /api/terminal` | **`403 Forbidden`** (Fail-closed) | **ALLOWED** | `isVercelCloud()` guard first, `proxy.ts`, allowlisted binary runner, `SecretVault` output redaction |
| **Bucket B** (Localhost Privileged) | `GET/POST /api/conversations` & `[id]` | **`403 Forbidden`** (Fail-closed) | **ALLOWED** | `isVercelCloud()` guard first, `proxy.ts`, strict UUID validation, atomic writes under `data/conversations/` |

### 5.2 Exact Host Allowlist, CSP & Service Worker v2
- **Exact Host Allowlist (`src/lib/security/proxy.ts`):** When any of `VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, or `NEXT_PUBLIC_APP_URL` is configured, wildcard `*.vercel.app` matching is **disabled**. Only exact configured deployment hostnames and localhost (`127.0.0.1`, `localhost`, `::1`, `[::1]`) are permitted.
- **CSP (`next.config.ts`):** Permits `https://cdn.tailwindcss.com` for sandboxed `LivePreview` rendering while preserving `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, and `connect-src 'self'`.
- **Service Worker (`public/sw.js`):** Upgraded to `aether-shell-v2` using a **Network-First** strategy for navigation and static assets, purging stale v1 caches on activation.

---

## 6. Security & Reliability Invariants (`INV-01..INV-07`)

| ID | Invariant | Enforcement Point | Fail-Closed Behavior | Forbidden Shortcuts |
| :--- | :--- | :--- | :--- | :--- |
| **INV-01** | **Cloud Fail-Closed Isolation:** Localhost disk, terminal, and server-side conversation routes must never execute in Vercel Cloud. | Top of `app/api/workspace/route.ts`, `app/api/terminal/route.ts`, `app/api/conversations/route.ts`, `app/api/conversations/[id]/route.ts`, and disk-mode branch of `app/api/agent/route.ts` via shared `isVercelCloud()` guard (`Boolean(process.env.VERCEL)`). | Immediately return HTTP `403 Forbidden` with generic JSON error before parsing request body or touching `fs`/`os.tmpdir()`. | Relying only on UI feature flags to hide endpoints; writing cloud chats to `/tmp`; checking `NODE_ENV` instead of `process.env.VERCEL`. |
| **INV-02** | **Strict BYOK Quota Isolation:** A user-supplied `apiKey` must never fall back to the server's `GOOGLE_API_KEY` or `GEMINI_API_KEY`. | `resolveApiKey(apiKey)` in `src/lib/agent/model.ts` and `app/api/agent/route.ts`. | If `apiKey` parameter was provided (even whitespace or invalid) and fails auth/quota, reject with error and never substitute `process.env.*`. | Writing `apiKey \|\| process.env.GOOGLE_API_KEY` when `apiKey` was explicitly passed; retrying BYOK `401/429` errors with server credentials. |
| **INV-03** | **Server-Key Abuse & Payload Protection:** Unauthenticated server-key requests must be bounded by per-IP rate limits, a 2.5 MB body cap, and 60s max duration. | `src/lib/agent/rate-limiter.ts` + `app/api/agent/route.ts` (`export const maxDuration = 60`, raw byte-length check before `JSON.parse`). | Return `429 Too Many Requests` (`Retry-After`) when IP window is exhausted; return `413 Payload Too Large` when body exceeds `2,621,440` bytes. | Checking `Content-Length` header alone without verifying actual stream/text byte length; applying only a global limiter with no per-IP isolation. |
| **INV-04** | **Exact Host & Same-Origin CSRF Enforcement:** API routes must reject DNS rebinding, cross-site fetches, null origins, and unauthorized preview hosts. | `validateLocalRequest()` in `src/lib/security/proxy.ts` invoked as the first check on all API routes. | Return HTTP `403 Forbidden` for disallowed `Host`, `Sec-Fetch-Site: cross-site`, `Origin: null`, cross-origin `Origin`, or non-JSON mutating requests. | Allowing wildcard `*.vercel.app` when exact deployment URL env vars are set; skipping `validateLocalRequest()` on any route. |
| **INV-05** | **Cache Tenant & Secret Isolation:** Cached LLM responses and in-flight deduplication must never leak across different API keys or persist secrets. | `src/lib/agent/cache.ts` (SHA-256 key includes hashed key-scope + sorted workspace hash; bounded LRU; 10m TTL). | On hash failure or cache error, bypass cache and execute fresh request; never return stale entries past TTL or across key scopes. | Keying cache only on prompt text without workspace hash or key scope; storing plaintext API keys in cache keys or logs. |
| **INV-06** | **Sensitive File & Path Traversal Guard:** Agent tools and workspace routes must never read, list, or overwrite `.env*`, private keys, `.git`, or paths outside canonical root. | `PathGuard.validateRoot()`, `PathGuard.isSensitivePath()`, symlink-resolved `FsAdapter`/`PatchEngine`, and `SecretVault.redactSecrets()`. | Return `400`/`403` and refuse file access; redact any accidental secret patterns before returning tool/terminal output. | String prefix checks without canonical `realpath` resolution; allowing virtual files to bypass `isSensitivePath()`. |
| **INV-07** | **Client Storage Resilience & Modularity:** Client persistence must survive > 5 MB workspaces without silent data loss, and codebase must maintain zero circular imports. | `src/lib/workspace/idb-store.ts` (IndexedDB primary + `localStorage` fallback) and strict Modular DAG (`L0 -> L8`) verified by `npm run typecheck`, `npm test`, and `npm run build`. | If IndexedDB fails (e.g., private browsing quota), gracefully fall back to `localStorage` with explicit user toast warning—never silently drop edits. | Silently swallowing `QuotaExceededError`; importing API routes or Node `fs` modules from client components; introducing circular imports. |

---

## 7. Environment & Rollback Contract

### Environment Variables
- `GOOGLE_API_KEY` (optional in pure BYOK mode; server-only, never `NEXT_PUBLIC_*`).
- `VERCEL` (auto-injected `"1"` on Vercel; activates Cloud Fail-Closed Policy).
- `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL` / `NEXT_PUBLIC_APP_URL` (exact host allowlist sources).
- `AETHER_MAX_STEPS`, `AETHER_RPM`, `AETHER_IP_RPM`, `AETHER_READ_FILE_MAX_BYTES` (optional bounded numeric tuning).

### Branching & Rollback
- All v3.0 changes are developed on `feat/v3-production-overhaul` and validated against `typecheck`, `vitest`, `next build`, `375px`/`1440px` live QA, and `appsec-auditor` before CEO approval to merge to `main`.
- **Rollback:** Instant Vercel deployment promotion to the prior production deployment + `git revert` on `main`. No database migrations exist, making rollback zero-downtime and lossless.
