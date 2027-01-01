# AETHER v3.0 — Executive Production Overhaul Plan

**Owner:** Jan (Chief Orchestrator & Chief of Staff)  
**Target Repo:** `c:\Users\abiij\Desktop\AI Agent\AETHER-Agent-main`  
**Working Branch:** `feat/v3-production-overhaul` (staging-first; merge/push to `main` only after CEO approval)

---

## 1. End-to-End Execution Flowchart

```mermaid
flowchart TD
    P0["Phase 0: Jan — Executive Plan & Branch Setup"] --> P1
    P1["Phase 1: Principal Architect\nModular DAG, BYOK Quota Guard, Caching & INV-01..INV-07\n(docs/ARCHITECTURE.md)"] --> P2
    P2["Phase 2: Principal UI/UX\nHumanized Studio Theme, Zero Badges, Tabular Nums,\n320px-430px Mobile Layout Spec (docs/DESIGN.md)"] --> P3
    P3["Phase 3: Principal Backend\nFix All 7 Loopholes, Strict BYOK Isolation,\nLRU + Prefix Caching, Per-IP Rate Limit, CSP & SW v2"] --> P4
    P4["Phase 4: Principal Frontend\nReusable Modular Primitives, Humanized Theme,\nZero-Overlap Mobile UI, Markdown Renderer, IndexedDB"] --> P5
    P5["Phase 5: Principal QA\nTypecheck, 70+ Unit/Security Tests, Build,\nLive 375px & 1440px Visual/Overlap Verification"] --> G1{"QA Gate PASS?"}
    G1 -- "REJECT (file:line ticket)" --> P4
    G1 -- "PASS" --> P6
    P6["Phase 6: AppSec Auditor\nRead-Only 6-Layer Security Audit\n(Zero CRITICAL/HIGH, Zero Bucket B Bypasses)"] --> G2{"AppSec Gate PASS?"}
    G2 -- "REJECT" --> P3
    G2 -- "PASS" --> CEO["CEO Approval Gate -> Merge & Deploy to Production"]
```

---

## 2. Selective Director Routing Table

| Director | Status | Dedicated Skill | Owned Artifact / Scope |
| :--- | :--- | :--- | :--- |
| `principal-architect` | **ACTIVE (Phase 1)** | `architecture-bootstrap` | `docs/ARCHITECTURE.md` (Modular DAG, Caching + BYOK Quota Flow, `INV-01..INV-07`) |
| `principal-uiux` | **ACTIVE (Phase 2)** | `uiux-design-workflow` | `docs/DESIGN.md` (Humanized Studio Theme, Typography, Zero-Badge Policy, Mobile 320px–430px Spec) |
| `principal-backend` | **ACTIVE (Phase 3)** | `backend-engineering-workflow` | `src/lib/security/proxy.ts`, `src/lib/agent/cache.ts`, `src/lib/agent/rate-limiter.ts`, `src/lib/agent/model.ts`, `app/api/*`, `next.config.ts`, `public/sw.js` + unit/security tests |
| `principal-frontend` | **ACTIVE (Phase 4)** | `frontend-engineering-workflow` | `src/lib/workspace/idb-store.ts`, `src/components/ui/*`, `src/components/layout/*`, `src/components/chat/*`, `src/components/workspace/*`, `app/globals.css`, `app/page.tsx` |
| `principal-qa` | **ACTIVE (Phase 5)** | `qa-testing-workflow` | Full `typecheck`, `vitest`, `next build`, and live `375px` + `1440px` runtime verification |
| `appsec-auditor` | **ACTIVE (Phase 6)** | `security-audit` | Read-only 6-layer AppSec audit report with zero `CRITICAL`/`HIGH` findings |
| `director-social-media` | `NOT INVOKED — OUT OF SCOPE` | — | Not requested |
| `director-academy` | `NOT INVOKED — OUT OF SCOPE` | — | Not requested |

---

## 3. Step-by-Step Loophole & Requirement Resolution Matrix

| ID | Loophole / Requirement | Owner Phase | Mechanical Enforcement & Proof |
| :--- | :--- | :--- | :--- |
| **L-01** | Vercel `/tmp` multi-tenant chat bleed | Phase 3 (`principal-backend`) | Fail-closed (`403`) on `/api/conversations` when `process.env.VERCEL` is set; 100% browser IndexedDB/localStorage isolation in cloud mode. |
| **L-02** | Open AI proxy draining owner's `GOOGLE_API_KEY` | Phase 3 (`principal-backend`) | Strict BYOK isolation: when user key is present, NEVER fall back to owner key; per-IP sliding-window rate limiter on server key + strict request body cap (2.5 MB). |
| **L-03** | Exposed `/api/workspace` & `/api/terminal` on Vercel | Phase 3 (`principal-backend`) | Fail-closed (`403 Forbidden`) when `process.env.VERCEL` is set; unit tests verifying cloud block. |
| **L-04** | Exact host allowlist in `proxy.ts` | Phase 3 (`principal-backend`) | Reject wildcard `*.vercel.app` when `VERCEL_URL` / `NEXT_PUBLIC_APP_URL` is configured; allow only exact deployment host or localhost. |
| **L-05** | Multi-layer Caching (Quota & Latency Reduction) | Phase 3 (`principal-backend`) | `src/lib/agent/cache.ts`: SHA-256 prompt+workspace-hash LRU response cache (TTL 10m) + in-flight request deduplication + Gemini implicit/explicit prefix optimization. |
| **L-06** | CSP blocks Tailwind CDN in `LivePreview` & SW stale cache | Phase 3 (`principal-backend`) | Update `next.config.ts` CSP to permit `https://cdn.tailwindcss.com` for preview; upgrade `public/sw.js` to Network-First (`aether-shell-v2`). |
| **L-07** | Vercel timeout + 5 MB `localStorage` silent data loss | Phase 3 & 4 | `export const maxDuration = 60` on `/api/agent`; migrate client workspace/chat persistence to `IndexedDB` (`src/lib/workspace/idb-store.ts`) with automatic `localStorage` fallback. |
| **UI-01** | "Silly AI vibe-coding" look & badge clutter | Phase 2 & 4 | Replace loud orange-rose gradients & pill badges with a quiet, humanized editorial/studio palette (warm paper `#FAF9F7`, deep charcoal ink `#18181B`, muted slate-teal accent `#0F766E`), refined typography, `tabular-nums`, zero decorative badges. |
| **UI-02** | Mobile overlap bugs on `320px–430px` phones | Phase 2 & 4 | 3-slot mobile header (`Menu | Title | Workspace`), click-outside full-width popovers, 1-line compact workspace bar, dismissible file viewer (`X`), and Markdown/code renderer with contained horizontal code scroll. |
| **MOD-01** | Modular reusable component architecture | Phase 1 & 4 | Enforce strict Modular DAG (zero circular imports), extract reusable primitives (`IconButton`, `PopoverSheet`, `MarkdownRenderer`, `CodeBlock`), keep every file < 250 lines. |

---

## 4. Mechanical Acceptance Gates
- **Gate 1:** `npm run typecheck` exits `0`.
- **Gate 2:** `npm test` exits `0` with 100% passing unit, caching, BYOK isolation, and security penetration tests.
- **Gate 3:** `npm run build` exits `0`.
- **Gate 4:** Live browser check at `375px` (iPhone SE) and `1440px` (Desktop) confirms zero overlapping elements, zero horizontal scroll, working Live Preview, and zero console errors.
- **Gate 5:** `appsec-auditor` reports zero `CRITICAL`/`HIGH` findings.
