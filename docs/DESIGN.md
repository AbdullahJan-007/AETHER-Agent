# AETHER v3.0 — Humanized Studio Design System

**Status:** Canonical v3.0 Specification  
**Owner:** Principal UI/UX (`principal-uiux`)  
**Aesthetic Direction:** *Warm Paper & Deep Graphite Studio* — calm, editorial, precision engineering workstation inspired by physical archival drafting paper, Swiss typography, and tactile studio tools. Zero loud gradients, zero purple/neon AI slop, zero decorative badge clutter.

---

## 1. Design Principles (Anti-Slop Contract)

1. **Quiet Surfaces, Loud Signal:** 95% of the interface stays warm neutral (`#FAF9F7`, `#FFFFFF`, `#F4F3EF`, `#18181B`). The single brand accent (`#0F766E`) appears only on primary actions, active focus rings, and deliberate selection markers.
2. **Zero-Badge Clutter Policy:** Remove all decorative pill badges (`Sunrise v0.2`, `PC Folder`, `Auto-Failover`, `Saved on Device`, `Local Disk`, model tier tags). Replace functional status indicators with quiet typographic metadata (plain monospace text + a single 6px static status dot — no glow, no endless pulse).
3. **Tabular Precision:** Apply `font-variant-numeric: tabular-nums` to all counters, line numbers, diff stats (`+12 -4`), pending change counts, and timestamps.
4. **Honest Elevation & Radius Hierarchy:** Flat surfaces separated by 1px hairline borders (`#E5E3DC`). Only floating overlays (`PopoverSheet`, `ReviewDialog`, mobile drawers) carry elevation shadow. No uniform pill-shaped chrome.
5. **Mobile-First Zero-Overlap Geometry:** Every interactive surface holds cleanly from `320px` (narrow phone) through `430px` (large phone), `768px` (tablet), to `1440px+` (desktop) with `>= 44x44px` touch targets on mobile and zero horizontal page overflow (`overflow-x: hidden`).

---

## 2. Color Tokens & WCAG 2.1 AA Contrast Matrix

### 2.1 CSS Custom Properties (`app/globals.css`)
- Canvas: `#FAF9F7`, Surface: `#FFFFFF`, Subtle: `#F4F3EF`, Hover: `#ECEAE3`, Active: `#E4E1D8`
- Borders: Subtle `#E5E3DC`, Strong `#D1CEC5`, Focus `#0F766E`
- Ink: Primary `#18181B` (`17.71:1`), Secondary `#52525B` (`6.96:1` on subtle), Muted `#71717A` (`4.83:1` on white; never use on `#F4F3EF`)
- Single Brand Accent: Deep Slate-Teal `#0F766E` (`5.47:1` with white ink), Hover `#115E59` (`7.59:1`), Subtle Tint `#F0FDFA`, Border `#CCFBF1`
- Semantic Status: Success `#047857` / `#ECFDF5`, Error `#BE123C` / `#FFF1F2`, Warning `#B45309` / `#FFFBEB`
- Code Surface: `#18181B` bg, `#27272A` header, `#3F3F46` border, `#F4F4F5` ink

---

## 3. Responsive Layout Architecture (`320px` -> `768px` -> `1440px`)

- **3-Slot Mobile Header (`h-12`):** `[Menu Toggle]` | `[Truncated Session Title]` | `[Unified Settings (Model + BYOK)] [Workspace Panel Toggle]`.
- **Unified Settings `PopoverSheet`:** `fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-4 sm:top-12 sm:w-80` with click-outside backdrop & Escape key close. Zero off-screen clipping at `320px`.
- **1-Line Mobile `ProjectSwitcher` (`h-10`):** Collapsed by default on `< 640px` showing folder name + quiet status dot + expand toggle; expands cleanly on tap. Keeps >= 70% vertical screen for chat.
- **Dismissible File Preview:** Inside Right Panel, file preview has a top bar with filename + `X` close button.
- **Reusable Primitives (`src/components/ui/`):** `IconButton`, `PopoverSheet`, `MarkdownRenderer` (zero-XSS React rendering), `CodeBlock` (contained horizontal scroll + 1-click copy), `AetherLogo` (`light` / `dark` flat two-tone mark).
