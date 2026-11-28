# AETHER — Hybrid AI Principal Engineer & UI/UX Workstation

[![CI Pipeline](https://github.com/AbdullahJan-007/AETHER-Agent/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdullahJan-007/AETHER-Agent/actions/workflows/ci.yml)
[![Security Audit](https://img.shields.io/badge/Security-5--Phase%20Hardened-emerald)](./docs/SECURITY.md)
[![Architecture](https://img.shields.io/badge/Architecture-Hybrid%20Vercel%20%2B%20Local-orange)](./docs/ARCHITECTURE.md)
[![AI Engine](https://img.shields.io/badge/LangChain-Gemini%203.5%20Flash--Lite%20%2B%20Failover-rose)](https://aistudio.google.com/apikey)
[![Tests](https://img.shields.io/badge/Tests-70%20Passed%20(Vitest)-green)](./PROJECT_RULES.md)

**AETHER** is an enterprise-grade, **Hybrid Cloud + Local-System AI Principal Engineer & UI/UX Architect Workstation**. It runs seamlessly on **Vercel (Free Cloud Hosting)**, **mobile phones & tablets**, and **any desktop IDE (VS Code, Cursor, Windsurf, WebStorm, Zed, Antigravity)**.

In **Hybrid Mode**, Vercel hosts the responsive UI and the **LangChain Tool-Using Agent** (`@langchain/google-genai`), while **your own device** stores your private conversation history (`localStorage` + JSON Export/Import) and persists your project folders & files (`showDirectoryPicker`, folder upload, `+ New Project / File`, and `.zip` export).

---

## Key Highlights & v2.1 Upgrades

1. **Ultra-Fast AI & Self-Healing Model Failover**:
   - Defaults to **`gemini-3.5-flash-lite`** (~1.3s Time-To-First-Token, 1M context window) with an interactive **Model Switcher** in the header (`Gemini 3.5 Flash-Lite`, `3.1 Flash-Lite`, `3.8 Flash`, `4 Argon`).
   - **First-Chunk Verified Streaming**: Automatically catches `503 High Demand`, `429 Rate Limit`, `404 Deprecated Model`, or slow TTFT timeouts on the first SSE chunk and transparently fails over to the next healthy model without crashing the turn.
2. **100% Responsive Mobile, Tablet & Desktop UX (`ui-ux-pro-max` Refined)**:
   - Collapsible **slide-over drawers** with backdrop on phones & tablets (`< 1024px`) and docked sidebars on desktop (`>= 1024px`).
   - Dynamic `100dvh` viewport height, iOS/Android safe-area insets, WCAG AA+ contrast, `:focus-visible` keyboard focus rings, `prefers-reduced-motion` support, and quick-start prompt cards.
3. **Live Interactive UI Component Preview**:
   - Dedicated **Preview** tab (`Files | Diffs | Preview`) renders HTML, SVG, and React/Tailwind components inside a sandboxed iframe with **Mobile (`375px`)**, **Tablet (`768px`)**, and **Desktop** viewport toggles.
4. **Cross-Device Persistent Workspaces**:
   - **Phone & Tablet Ready**: Create new projects (`New Project`), nested folders & files (`+ New File`), persist automatically to `localStorage`, and export the full project as a `.zip`.
   - **Desktop PC Folder & Local Disk**: Mount real PC directories via `Open Folder` (`showDirectoryPicker`) with `.backup` protection, or run locally via Node `fs` (`npm run dev`).
5. **5 Sandboxed Dual-Mode LangChain Agent Tools**:
   - `list_files`, `read_file`, `search_code`, `stage_patch`, and `run_check` operate identically on disk (`FsAdapter`) and in browser virtual memory (`ctx.virtualFiles`), enforcing `PathGuard`, `SecretVault`, and `Sanitizer`.
6. **Automated GitHub Actions CI**:
   - Every push and pull request to `main` automatically runs [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) verifying all 4 gates: `npm ci` → `npm run typecheck` → `npm test` (70 tests) → `npm run build`.

---

## Quick Start Guide

### Option A: Use Live on Vercel (Phone, Tablet & Desktop)
1. Open **[aether-engineer.vercel.app](https://aether-engineer.vercel.app)** on any device.
2. Click **Open Folder** (PC), **New Project** (Phone/Tablet), or start with the built-in workspace.
3. *(Optional)* Switch AI models in the top header or set your personal Gemini API key via **API Key**.

### Option B: Run Locally in Any IDE (VS Code / Cursor / Windsurf)
```bash
git clone https://github.com/AbdullahJan-007/AETHER-Agent.git
cd AETHER-Agent
npm install
cp .env.example .env.local
# Set GOOGLE_API_KEY=your_gemini_api_key_here in .env.local
npm run dev
```

---

## Verification Gates & CI

```bash
# Gate 1: Strict TypeScript & Cross-IDE Alias Check
npm run typecheck

# Gate 2 & 3: Automated Unit, Hybrid Virtual Mode & Security Penetration Suite (70 Tests)
npm test

# Gate 4: Production Next.js 16 Bundle Verification
npm run build
```

---

## Documentation Index

- **[Hybrid Architecture ADR & Spec](./docs/superpowers/specs/2026-11-06-hybrid-vercel-architecture.md)**
- **[System Architecture](./docs/ARCHITECTURE.md)**
- **[Security Policy & Audit Report](./docs/SECURITY.md)**
- **[Product Requirements (PRD)](./docs/PRD.md)**
- **[Project Rules & Testing Charter](./PROJECT_RULES.md)**
