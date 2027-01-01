# AETHER v3.1 — Obsidian Studio Design System

**Status:** Canonical v3.1 Specification  
**Theme Default:** Obsidian Dark (`[data-theme="dark"]`) + Crisp Slate-Paper Light (`[data-theme="light"]`)  
**Color Triad:** Cobalt Blue (`#2563EB` / `#38BDF8`) + Teal Emerald (`#0D9488` / `#14B8A6`) + Warm Copper (`#F59E0B`)

---

## 1. Visual Identity & Anti-Slop Principles

1. **Layered Depth & High Contrast:** Deep obsidian canvas (`#0B0D12`), graphite rails (`#10131B`), elevated slate cards (`#151924` / `#1B2130`), and subtle atmospheric radial lighting (`.studio-canvas`).
2. **Harmonized 3-Color Mixing:** Cobalt-to-Teal linear gradient exclusively on primary CTAs (`.studio-cta`), paired with Cobalt, Teal, and Warm Copper accents across quick-start cards, mode tabs, file icons, and the architectural `<AetherLogo />`.
3. **Zero Badge Clutter:** All decorative pill badges (`Sunrise v0.2`, `PC Folder`, `Auto-Failover`, etc.) are removed. Status indicators use quiet monospace metadata and 6px static dots.
4. **Full Dual-Theme Support:** Header Sun/Moon toggle updates `<html data-theme="...">` and persists in `localStorage` (`aether:theme:v1`).
5. **Network-Only Service Worker v3 (`public/sw.js`):** Purges legacy `aether-shell-v1`/`v2` caches automatically so live deployments never show stale UI.

---

## 2. Color Tokens

| Token | Dark (Default) | Light | Role |
| :--- | :---: | :---: | :--- |
| `--bg-canvas` | `#0B0D12` | `#F6F7FB` | Main chat canvas background |
| `--bg-rail` | `#10131B` | `#EEF1F7` | Header, sidebar, right panel rail |
| `--surface-card` | `#151924` | `#FFFFFF` | Cards, composer, assistant bubbles |
| `--surface-elevated` | `#1B2130` | `#FFFFFF` | User bubbles, modals, popovers |
| `--border-subtle` | `#232A3B` | `#DDE3EE` | Hairline dividers |
| `--border-strong` | `#323B52` | `#C5CFE0` | Elevated borders & active states |
| `--ink-primary` | `#F3F5F9` | `#0F172A` | Primary headings & body text |
| `--ink-secondary` | `#A3AEC2` | `#475569` | Secondary labels & subtitles |
| `--ink-muted` | `#76839B` | `#64748B` | Quiet timestamps & metadata |
| `--accent-primary` | `#2563EB` | `#2563EB` | Cobalt accent |
| `--accent-teal` | `#14B8A6` | `#0D9488` | Teal accent |
| `--accent-copper` | `#F59E0B` | `#D97706` | Warm copper counterpoint |
| `--accent-gradient` | `#2563EB -> #0D9488` | `#2563EB -> #0D9488` | Primary `.studio-cta` buttons |

---

## 3. Responsive Layout (`320px` -> `768px` -> `1440px`)

- **3-Slot Mobile Header (`h-12`):** Left Drawer Toggle | Truncated Title | Theme Toggle, Unified Model+BYOK Settings `PopoverSheet`, Right Panel Toggle.
- **1-Line Mobile `ProjectSwitcher` (`h-10`):** Collapsed by default on `< 640px`; expands cleanly on tap.
- **Dismissible File Preview:** Top bar with filename + `X` close button inside Right Panel.
- **Contained Code Blocks:** Horizontal scroll stays strictly inside `<pre>` blocks so phones never overflow horizontally.
