# Premium Aesthetics — Phase 1 Implementation Plan (2026-12-18)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Implement Phase 1 (premium aesthetics for HR recruiters) of `docs/superpowers/specs/2026-12-18-portfolio-premium-security-seo-design.md` on top of the measured baseline in `docs/superpowers/specs/2026-12-18-aesthetic-inventory.md`.

**Architecture:** No rewrite and no new pages. Polish the existing sections: respect `prefers-reduced-motion` globally, calm the console effects (scanlines, glows, infinite pulses), unify card tokens and section rhythm, raise legibility (no 8–10 px labels, no opacity-faded text), clean Experience/Certifications/Contact/Footer, and verify with the existing contrast, axe and Lighthouse gates.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 6, Tailwind v4 (CSS tokens in `src/app/globals.css`), Framer Motion, Vitest 4, Playwright (axe), Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-12-18-portfolio-premium-security-seo-design.md` → «Phase 1 — Premium Aesthetics».
**Inventory baseline:** `docs/superpowers/specs/2026-12-18-aesthetic-inventory.md` (measured 2026-12-18).

---

## Traceability (spec § → task)

| Spec § | Item | Task |
|---|---|---|
| 1 | Hero polish | T5 |
| 2 | Reduce technical effects | T6 |
| 3 | Card consistency | T7 |
| 4 | Typography hierarchy | T8 |
| 5 | Section spacing | T9 |
| 6 | Experience section | T10 |
| 11 | Animations (motion) | T2, T3, T4 |
| 7 | Certifications section | T11 |
| 8 | Contact section | T12 |
| 9 | Footer | T12 |
| 10 | Images / alt text | T13 |
| — | Measure, gates, honest budget | T1, T14 |

---

## Execution status (2026-12-19)

- **Code:** T2–T13 implemented in `3aa76a5`; follow-up contrast + E2E locator fixes in the next commit.
- **Unit tests:** 99 files / 887 tests passed. `npm run typecheck` 0 errors. `npm run lint` 0 errors / 5 frozen server warnings.
- **Build:** production build green (`NEXT_PUBLIC_E2E_ERROR_ROUTE=1 DOWNLOAD_STATS_TOKEN=e2e-panel-token`).
- **E2E / axe:** 47 tests with `--workers=1`; `e2e/accessibility.spec.ts` 8/8 passed, 0 blocking violations. Hero nav locator updated to the labelled main navigation.
- **Lighthouse (mobile default, production build, re-run 2026-12-19 after the contrast fixes):** `/` perf **0.35** / a11y **1.00** / bp **1.00** / seo **1.00** (FCP 1.2 s, LCP 8.8 s, TBT 10,620 ms, CLS 0, SI 13.3 s); `/recursos` perf **0.65** / a11y **1.00** / bp **1.00** / seo **1.00**; `/estadisticas` perf **0.59** / a11y **1.00** / bp **1.00** / seo **1.00**. Run with Playwright Chromium 160 (`--disable-features=IsolateOrigins,site-per-process`) because the installed Chrome 159 raised `NO_NAVSTART` (empty `documentLoaderURL` in the trace). All four category thresholds pass.
- **Open gap:** `/` local perf 0.35 stays below the 2026-12-18 baseline 0.38 and does not reach the +0.05 target (0.43). Threshold 0.35 still passes with no margin. Record as an explicit gap; do not claim the 0.90/0.43 target.

---

## Decisions locked for Phase 1

| # | Decision | Reason |
|---|---|---|
| A1 | **Keep the «console/OT» identity**; only reduce its intensity. No new design language. | Spec objective + existing AA-verified token system. |
| A2 | **No new background images or generated art for the home.** Use existing assets in `public/`. | Zero-cost guardrails (Vercel Hobby image quota) and honesty. |
| A3 | **OG social cards (`public/og/*.jpg`) stay JPG.** | Social scrapers do not read WebP for `og:image`. |
| A4 | **3D scene hex colors (`CyberAttackMap3D`, `MindMap3D`, `RadarSweep`, `ParticleCanvas`) stay literal.** | Three.js materials/lights need literal colors; only 2D UI moves to tokens. |
| A5 | **No phone, no invented email, no invented stats or quotes.** Contact links stay WhatsApp-free: LinkedIn, CV download, Credly (D4 + honesty rule). | Owner has no public phone; `src/lib/seo.test.ts` enforces the honesty rule. |
| A6 | **Do not add a contact form.** None exists in the UI today (only `/api/contact`, translations and tests). Spec says «if any». | Out of scope for a polish phase; no new product feature. |
| A7 | **Accessibility wins over decoration:** if an effect conflicts with contrast, reduced motion or readability, the effect goes, not the content. | Success criteria (WCAG AA, axe 0 advisories). |
| A8 | **Lighthouse performance budget is set only from a measured value** (`measured worst − 0.03`), never to an aspirational number. The spec target «home ≥ 90» is treated as a gap to report, not promised. | Baseline: local `/` 0.38, `/recursos` 0.57, `/estadisticas` 0.64 (2026-12-18). CI is authoritative. |

### Global constraints

- **Bilingual:** every user-visible string change goes through `src/context/translations/*.ts` (ES + EN keys must stay in sync; `LanguageContext.test.tsx` checks some keys).
- **Contrast guard:** `src/lib/design-tokens.contrast.test.ts` parses `src/app/globals.css`; any token change must pass it. No `opacity-*` on text (it breaks the computed contrast that axe measures).
- **Axe guard:** `e2e/accessibility.spec.ts` must stay at **8 passed, 0 advisories** on `/` and `/login` in both themes.
- **Next.js 16 rule** (AGENTS.md): read `node_modules/next/dist/docs/` before changing any Next API (`next/image`, dynamic imports).
- **Per task:** `npm run typecheck`, targeted `npx vitest run <files>`, `npm run lint`; conventional commit (message given in each task). Push directly to `main` (D5) only after the local checks pass.
- **E2E local rule:** build prod with `NEXT_PUBLIC_E2E_ERROR_ROUTE=1 DOWNLOAD_STATS_TOKEN=e2e-panel-token`; run on a clean port with `E2E_PROD_SERVER=1 PORT=<free> DOWNLOAD_STATS_TOKEN=e2e-panel-token npx playwright test --reporter=line`; kill old `next-server` listeners with `taskkill //F //PID <pid>` first.
- **Never commit artifacts:** `screenshots/`, `*.png`, `.audit/`, `test-results/`, `.lighthouseci/`.
- **Keep the home payload lean:** no new client dependency, no new 3D/canvas layer, no new font files.

---

## File Structure (summary)

| Task | New files | Main modified files |
|---|---|---|
| T1 | — | `docs/superpowers/plans/2026-12-18-premium-aesthetics-phase1.md` (this file: Execution status) |
| T2 | `src/components/ui/MotionProvider.tsx`, `src/components/ui/MotionProvider.test.tsx` | `src/app/layout.tsx`, `src/test-utils/framer-motion.tsx` |
| T3–T4 | — | `src/features/portfolio/{AuditHub,CaseStudyDetail,Blog,Perfil,SCAudit,Hero,Contacto,Proyecto,PurdueModel2D,SIEMDashboard}.tsx` |
| T5 | — | `src/features/portfolio/Hero.tsx`, `Hero.test.tsx` |
| T6 | — | `src/app/globals.css`, `src/features/portfolio/{Blog,Proyecto,AuditHub,TrustBadges,ParticleCanvas}.tsx` |
| T7 | — | `src/app/globals.css`, `src/features/portfolio/{Blog,Proyecto,Contacto,Experiencia}.tsx`, `src/features/ask-ai/components/ask-ai/**` (slate classes only) |
| T8 | — | `src/components/ui/SectionHeader.tsx`, `src/features/portfolio/*` (micro-text only) |
| T9 | — | `src/app/globals.css`, `src/features/portfolio/{Arquitectura,AuditHub,Blog,Certificaciones,Contacto,Experiencia,Perfil,Proyecto,SCAudit,SIEMDashboard,Stack,TrustBadges}.tsx`, `src/features/recursos/Recursos.tsx` |
| T10 | — | `src/features/portfolio/Experiencia.tsx`, `Experiencia.test.tsx` |
| T11 | — | `src/features/portfolio/Certificaciones.tsx`, `Certificaciones.test.tsx` |
| T12 | — | `src/features/portfolio/{Contacto,Footer}.tsx`, `Contacto.test.tsx`, `Footer.test.tsx`, `src/context/translations/{contact,footer}.ts`, `src/features/portfolio/accessibility.test.tsx` (mocks if needed) |
| T13 | optional `scripts/optimize-texture.mjs` (not committed if one-off) | `public/textures/*.jpg`, `src/lib/csp.test.ts` (only if thresholds change) |
| T14 | — | `lighthouserc.json`, `src/lighthouse-budget.test.ts`, `README.md`, `docs/superpowers/specs/2026-12-18-portfolio-premium-security-seo-design.md` (status line only) |

---

## T1 — Baseline measurement (read-only)

**Files:** none (record results in the «Execution status» section of this plan).

- [x] **Step 1: Record the baseline numbers** already measured on 2026-12-18 (do not repeat work unless the checkout changed):

  | Metric | Value |
  |---|---|
  | Unit tests | 98 files / 887 tests (re-measured 2026-12-19) |
  | E2E | 13 specs / 47 tests |
  | Axe advisories | 0 (8 passed in `e2e/accessibility.spec.ts`) |
  | Lighthouse local | `/` perf **0.38**, `/recursos` 0.57, `/estadisticas` 0.64; a11y/bp/seo 1.00 (medido 2026-12-18) |
  | Perf budget | 0.35 (`lighthouserc.json`, `src/lighthouse-budget.test.ts`) |
  | `<motion.*>` tags | 88 |
  | `useReducedMotion` uses | 4 (all in `src/components/ui/FadeIn.tsx`) |
  | `whileInView` without `once` | 9 sites in app code (see T3) |
  | `repeat: Infinity` | 6 sites (see T4) |
  | Native `<img>` in app code | 0 (only test mocks) |
  | `text-slate/bg-slate/border-slate-*` in portfolio | **0** (21 in `src/features/ask-ai/**`, inside the `.console` scope) |
  | `opacity-50` text / micro-text | `text-[8px]`–`text-[11px]` in Hero and several cards |

- [x] **Step 2: Confirm the content gates as «before» evidence**

  ```bash
  npm run typecheck
  npx vitest run src/lib/design-tokens.contrast.test.ts
  ```

  Expected: 0 errors; contrast suite green.

**Commit:** none (measurement only).

---

## T2 — Global reduced-motion support (Framer `MotionConfig`)

**Why:** 88 animated elements use only 4 `useReducedMotion` guards. `MotionConfig reducedMotion="user"` makes Framer Motion skip transform/layout animations when the OS asks for reduced motion, without touching every component. **Limit:** it does **not** disable opacity/boxShadow keyframes — T4 handles those.

**Files:** create `src/components/ui/MotionProvider.tsx` (+ test), modify `src/app/layout.tsx`, `src/test-utils/framer-motion.tsx`.

- [x] **Step 1: Create `src/components/ui/MotionProvider.tsx`**

  ```tsx
  'use client'

  import { MotionConfig } from 'framer-motion'
  import type { ReactNode } from 'react'

  /**
   * Global Framer Motion policy: honour the OS `prefers-reduced-motion`
   * setting for every motion component (pointer, layout and transform
   * animations). Opacity pulses are guarded per component (Contacto, Hero).
   */
  export default function MotionProvider({ children }: { children: ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>
  }
  ```

- [x] **Step 2: Wrap the app tree in `src/app/layout.tsx`** — inside `ThemeProvider`, around `ObservabilityProvider` (so the copilot panel is covered too):

  ```tsx
  <ThemeProvider initialPreference={initialTheme}>
    <MotionProvider>
      <ObservabilityProvider>
        …
      </ObservabilityProvider>
    </MotionProvider>
  </ThemeProvider>
  ```

- [x] **Step 3: Test mock parity** — in `src/test-utils/framer-motion.tsx` (and any inline `vi.mock('framer-motion')` in tests that render components using `MotionProvider`), add:

  ```ts
  MotionConfig: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ```

- [x] **Step 4: Test `MotionProvider.test.tsx`** — renders children; asserts a `MotionConfig` element is present with `reducedMotion="user"` (mock `framer-motion` and inspect props).

- [x] **Step 5: Verify**

  ```bash
  npx vitest run src/components/ui/MotionProvider.test.tsx
  npm run typecheck
  ```

**Commit:** `feat(motion): honour prefers-reduced-motion globally via MotionConfig`

---

## T3 — Viewport reveals run once

**Why:** 12 `whileInView` declarations exist but only some set `once`. Re-animating every scroll feels cheap and wastes frames.

**Files:** `AuditHub.tsx:53`, `CaseStudyDetail.tsx:106,137,235,258`, `Blog.tsx:15`, `Perfil.tsx:175`, `SCAudit.tsx:219,421`.

- [x] **Step 1:** For each site above, add `viewport={{ once: true, margin: '-80px' }}` (keep any existing `viewport` merge; do not duplicate the prop). Leave the 4 `whileInView` in test files untouched.
- [x] **Step 2:** Confirm no `whileInView` remains without `once`:

  ```bash
  grep -rn "whileInView" src/features -A2 | grep -B1 -A2 "whileInView" | grep -c "once: true"
  ```

  Expected: every `whileInView` in `src/features/portfolio/*.tsx` (non-test) is followed by `viewport={{ once: true … }}`.
- [x] **Step 3: Verify**

  ```bash
  npm run typecheck
  npx vitest run src/features/portfolio/Blog.test.tsx src/features/portfolio/Hero.test.tsx
  ```

**Commit:** `fix(motion): play scroll reveals once in portfolio sections`

---

## T4 — Infinite pulses respect reduced motion

**Files:** `Hero.tsx:188` (scroll hint), `Contacto.tsx:181,199` (availability glow + dot), `Proyecto.tsx:352`, `PurdueModel2D.tsx:257`, `SIEMDashboard.tsx:333`.

- [x] **Step 1:** In each of these components, read `const reduce = useReducedMotion()` and make the `animate` prop conditional:
  - `Hero` scroll line: `animate={reduce ? undefined : { y: [0, 8, 0] }}`, `transition={reduce ? undefined : { repeat: Infinity, … }}`.
  - `Contacto` availability: the `boxShadow` keyframe array and the dot `opacity` keyframe run only when `!reduce`; with `reduce`, render static styling.
  - `Proyecto`, `PurdueModel2D`, `SIEMDashboard`: same pattern — static icon/dot when reduced.
- [x] **Step 2:** CSS-only animations (`scanline`, `nv-flicker`, `console-eq`, `animate-pulse`) already stop through the global `@media (prefers-reduced-motion: reduce)` rule in `globals.css`; do not duplicate guards for them.
- [x] **Step 3: Verify**

  ```bash
  npx vitest run src/features/portfolio/Hero.test.tsx src/features/portfolio/Contacto.test.tsx src/features/portfolio/PurdueModel2D.test.tsx
  npm run typecheck
  ```

  (If a component test mocks `framer-motion` without `useReducedMotion`, add `useReducedMotion: () => false` to its mock.)

**Commit:** `fix(motion): stop infinite pulse animations when reduced motion is requested`

---

## T5 — Hero polish (spec §1)

**Files:** `src/features/portfolio/Hero.tsx`, `Hero.test.tsx` (only if it asserts class names).

Keep the structure (radar wrapper, photo, copy, CTAs). Change:

- [x] **Step 1: Calm the background layers**
  - Radial glow: `rgba(30,144,255,0.07)` → `var(--hero-glow)`; add `--hero-glow: rgba(13, 95, 169, 0.06)` in `:root` and `rgba(30, 144, 255, 0.06)` in `.dark`.
  - Photo card: drop `shadow-[0_0_80px_rgba(30,144,255,0.1)]` → `shadow-[var(--glow-blue)]`; replace `border-blue-500/20` with `border-[var(--surface-border)]` and the two corner brackets `border-blue-500/40` → `border-[color-mix(in_srgb,var(--blue)_55%,transparent)]`.
  - Photo: remove `grayscale group-hover:grayscale-0` (recruiters should see the person, not a hover effect); keep `object-cover` + `sizes` + `priority`.
  - Status pill: `text-[8px] sm:text-[9px]` → `text-xs` (12 px minimum), keep `bg-black/60` (inside the photo only).
  - `ParticleCanvas`: render inside a wrapper `<div className="opacity-60 pointer-events-none">` so the particle field sits behind the text without competing.
- [x] **Step 2: Title and subtitle typography**
  - `h1`: `font-extrabold` → `font-bold`; size `text-[clamp(1.3rem,7vw,2.5rem)] lg:text-[clamp(2.2rem,5vw,3.8rem)]` → `text-[clamp(1.6rem,7vw,2.75rem)] lg:text-[clamp(2.4rem,5vw,4rem)]`, `leading-[1.07]`, `tracking-tight`.
  - Subtitle line: `text-[0.32em] sm:text-[0.38em]` stays (it scales with the h1) but `font-medium` and no `opacity-90` (use `--gold` directly; it passes AA on `--bg` per contrast test — re-run the test).
  - Role line: `text-[14px] … font-bold … uppercase italic` → `text-sm sm:text-base font-semibold uppercase tracking-[0.12em]` (drop italic).
  - Remove `opacity-80` on the role-details line and the tagline; use `--text-muted` (contrast-tested) instead. Tagline: `text-xs sm:text-sm leading-relaxed` and drop `font-light`.
- [x] **Step 3: CTAs**
  - Touch target ≥ 44 px: `min-h-11 px-7 sm:px-8 py-3 rounded-xl` and label `text-xs sm:text-sm font-semibold tracking-[0.1em]` (was `text-[9px] sm:text-[10px]`).
  - Primary CTA: remove `whileHover={{ backgroundColor: '#3b82f6' }}` (hardcoded hex and hover may break the `--primary-foreground` contrast) → use `hover:bg-[color-mix(in_srgb,var(--primary)_88%,black)]`; keep a subtle `whileHover={{ y: -1 }}`.
  - Secondary CTA: same sizing; keep `border border-[var(--border-interactive)]`, add `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]` on both links.
  - Wrap block `gap-3 sm:gap-4 justify-center lg:justify-start pt-4`.
- [x] **Step 4: Spacing**
  - `hero-copy`: `space-y-5 sm:space-y-6`; tagline margin `mb-6 sm:mb-8` (already); scroll hint block `pt-10` → `pt-8` and delay `1.8` → `0.9` (recruiter should see the cues quickly).
  - Hero section keeps `min-h-[88svh]` instead of `min-h-screen` (mobile URL bar + leaves a hint of the next section).
  - Section padding: `px-6 py-20 sm:py-28` (matches T9).
- [x] **Step 5: Verify** — `Hero.test.tsx` renders the text keys unchanged; run contrast test.

  ```bash
  npx vitest run src/features/portfolio/Hero.test.tsx src/lib/design-tokens.contrast.test.ts
  npm run typecheck
  ```

**Commit:** `feat(hero): refine hero hierarchy, CTA legibility and background intensity`

---

## T6 — Reduce technical effects (spec §2)

**Files:** `src/app/globals.css`, `src/features/portfolio/{Blog,Proyecto,AuditHub,TrustBadges}.tsx`.

- [x] **Step 1: Scanlines only in dark theme, weaker**
  - In `globals.css`, change `.scanline-container::after` → `.dark .scanline-container::after`; opacity `rgba(30, 144, 255, 0.05)` → `0.03`; duration `8s` → `12s`. Keep `.scanline-container { position: relative; overflow: hidden; }`.
- [x] **Step 2: Remove scanlines from content cards** — drop the `scanline-container` class from:
  - `Blog.tsx:20` (article card),
  - `Proyecto.tsx:187` (case-study shell),
  - `AuditHub.tsx:162` (hub shell).
  Keep it only on instrument panels: `SIEMDashboard.tsx:350`, `PurdueModel2D.tsx:115`, `SCAudit.tsx:248,515`.
- [x] **Step 3: Night-vision overlay leak fix** — `.night-vision-card::before` (the green scanline + `nv-flicker`) is currently NOT gated to `.dark`, only the `filter` is. Move the `::before` block under `.dark .night-vision-card::before` so light mode has no green flicker. Keep the dark filter as-is (already gated).
- [x] **Step 4: Drop dead CSS** — `@keyframes data-flow` has no callers in `src/` (grep confirms). Delete the keyframes block. Keep `.gradient-text`, `.glow-blue`, `.glow-gold`, `.tech-tag`, `.sec-divider` (verify each has at least one call site first with grep; delete any that is unused).
- [x] **Step 5: Verify**

  ```bash
  grep -rn "scanline-container" src --include=*.tsx
  grep -rn "data-flow\|nv-flicker" src
  npx vitest run src/features/portfolio/Blog.test.tsx src/features/portfolio/TrustBadges.test.tsx
  npm run typecheck
  ```

**Commit:** `fix(theme): confine scanlines and night-vision overlay to dark theme`

---

## T7 — Card consistency and tokens (spec §3)

**Files:** `src/app/globals.css`, `src/features/portfolio/{Blog,Proyecto,Contacto,Experiencia,Certificaciones,TrustBadges}.tsx`, `src/features/ask-ai/components/ask-ai/**` (slate classes only).

- [x] **Step 1: Add card tokens** in `:root` (and the dark equivalent in `.dark`):

  ```css
  --shadow-card: 0 1px 2px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.06);
  --card-radius: 1rem; /* 16px */
  ```

  Dark: `--shadow-card: 0 1px 2px rgba(0, 0, 0, 0.35), 0 8px 24px rgba(0, 0, 0, 0.35);`
- [x] **Step 2: Uniform card recipe** — one set of classes for every content card:
  `rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]` (plus `h-full flex flex-col` where cards sit in a grid). Apply to:
  - `Blog` card (drop `glass`, `hover:shadow-[0_10px_40px_rgba(30,144,255,0.1)]`, `group-hover:-translate-y-1`);
  - `Proyecto` shell (`rounded-3xl p-6 sm:p-10` → the standard card recipe, `p-6 sm:p-8`);
  - `Contacto` action cards (inline `borderRadius: 14` → 16, `border`/`background` stay per-service tint, shadow `var(--shadow-card)`);
  - `TrustBadges` tiles (`night-vision-card`), `Certificaciones` credential cards (T11 sizes them), `Experiencia` achievement chips (`rounded-lg` fine — chips are not cards).
  - Hero photo and console panels (`SIEM`, `AskAI`) are **not** content cards — leave them.
- [x] **Step 3: Token-migrate the ask-ai console slate classes** (21 hits, all inside `.console`, where tokens are re-pinned to dark values in `globals.css`):
  - `border-slate-800` → `border-[var(--surface-border)]`, `border-slate-800/50` → `border-[var(--surface-border)]/60`, `bg-slate-900/70` → `bg-[var(--surface)]/70`, `bg-slate-900/30` → `bg-[var(--surface)]/30`, `bg-slate-900` → `bg-[var(--surface)]`, `bg-slate-950/95` → `bg-[#0A192F]/95` → use `bg-[var(--background)]/95`, `bg-slate-700/50` → `bg-[var(--surface-fill-strong)]`, `placeholder-slate-500` → `placeholder-[var(--text-subtle)]`, `before:bg-slate-700/50` → `before:bg-[var(--surface-border-strong)]`.
  - Keep `border-red-800/50` / `border-red-800/40` (error semantics) unless contrast tests object.
  - Files: `AskAIMessageList.tsx:141`, `AskAIErrorBoundary.tsx:34`, `AskAIHeader.tsx:60,144`, `AskAIPromptInput.tsx:33,43`, `AskAIPanel.tsx:42`, `AskAISourcesSidebar.tsx:37,38,59`, `tools/{WhoisResultCard:68,130; ToolCallCard:112,179,262,269; HttpHeadersResultCard:73; PortAnalyzerResultCard:51; DnsResultCard:40; SslResultCard:99; TechStackResultCard:37}`.
- [x] **Step 4: Verify**

  ```bash
  grep -rnE "(text|bg|border)-slate-[0-9]+|placeholder-slate" src --include=*.tsx   # expect 0
  npx vitest run src/lib/design-tokens.contrast.test.ts src/features/ask-ai/components/ask-ai/AskAIHeader.test.tsx
  npm run typecheck
  ```

**Commit:** `refactor(ui): unify card surfaces on theme tokens and drop remaining slate classes`

---

## T8 — Typography hierarchy (spec §4)

**Files:** `src/components/ui/SectionHeader.tsx`, `src/features/portfolio/*` (micro-text and weights only).

- [x] **Step 1: Minimum sizes** — replace every `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]` used for readable copy with `text-xs` (12 px) or `text-sm` (14 px). Decorative `aria-hidden` glyphs may stay smaller. Search first:

  ```bash
  grep -rnE "text-\[(8|9|10|11)px\]" src/features/portfolio src/components/ui --include=*.tsx
  ```

  Known sites: Hero (protocol badge `text-[9px] sm:text-[10px]` → `text-xs`, status pill handled in T5), Experiencia period/badges/tags (`text-[10px]`/`text-[11px]` → `text-xs`), Proyecto, Certificaciones, Stack, `SectionHeader` label stays `text-xs`.
- [x] **Step 2: Weight noise** — allow only: `font-normal` body, `font-medium` labels, `font-semibold` card titles/buttons, `font-bold` h1/h2/h3. Replace `font-extrabold`, `font-black`, `font-light` in `src/features/portfolio/*` and `SectionHeader.tsx`:
  - `SectionHeader` h2: `font-bold` → `font-semibold`, keep `clamp(1.6rem, 3vw, 2.2rem)` and `color: var(--text-primary)`.
  - `Experiencia` h3 `font-extrabold` → `font-semibold`; hero h1 `font-bold` (T5).
- [x] **Step 3: Token text tiers** — replace `color: var(--text)` for body copy with `var(--text-primary)`; secondary copy uses `var(--text-secondary)`; captions `var(--text-muted)`; do not use `var(--text-faint)` for anything a recruiter must read (it is the faintest AA tier). Remove every `opacity-*` applied to text containers (`opacity-80`, `opacity-90`, `opacity-50`) — replace with the correct token tier so contrast stays verified.
- [x] **Step 4: Verify** — contrast suite + accessibility unit tests.

  ```bash
  npx vitest run src/lib/design-tokens.contrast.test.ts src/features/portfolio/accessibility.test.tsx
  npm run typecheck
  ```

**Commit:** `refactor(type): raise minimum text size and reduce weight noise across sections`

---

## T9 — Section rhythm (spec §5)

**Files:** `src/app/globals.css`; sections in `Arquitectura`, `AuditHub`, `Blog`, `Certificaciones`, `Contacto`, `Experiencia`, `Perfil`, `Proyecto`, `SCAudit`, `SIEMDashboard`, `Stack`, `TrustBadges`, `src/features/recursos/Recursos.tsx`.

- [x] **Step 1: One rhythm** — every top-level section gets the same Tailwind classes `py-20 sm:py-28 px-6 lg:px-8` (except `Hero`, which has its own spacing from T5, and `CaseStudyDetail` inner sections which keep `py-24`). Use the classes directly; do not add a custom utility. Current spread to replace: `py-20 sm:py-32 px-4 sm:px-6 md:px-8` (Arquitectura, Contacto, Experiencia, Perfil, Stack, SIEMDashboard), `py-16 sm:py-24 px-4 sm:px-6 md:px-8` (Certificaciones, TrustBadges), `py-24 sm:py-32` without horizontal padding (AuditHub, Blog, Proyecto), and `Recursos.tsx` / `SCAudit.tsx` (align to the same classes).
- [x] **Step 2: Remove the `!important` mobile override** in `globals.css`:

  ```css
  @media (max-width: 768px) { section { padding-left: 1.25rem !important; padding-right: 1.25rem !important; } }
  ```

  Delete the `section { … !important }` block; keep `@media (max-width: 768px) { body { font-size: 15px } }` and `section { scroll-margin-top: 92px }`. With `px-6` (1.5rem) on mobile, the override is no longer needed and was fighting per-section padding.
- [x] **Step 3: Section order** — verify `src/app/page.tsx`: Hero → Perfil → Experiencia → Certificaciones → Arquitectura → TrustBadges → Stack → SIEMDashboard → AuditHub → SCAudit → Proyecto → Blog → Recursos → Contacto. Do not reorder (anchors and tests depend on it); only fix the duplicated comment number `6.5` → `7` and `7 CTA` → `8 CTA`.
- [x] **Step 4: Verify**

  ```bash
  grep -rn "section-shell\|py-20 sm:py-28\|!important" src/app/globals.css src/features --include=*.tsx
  npm run typecheck
  ```

**Commit:** `refactor(layout): unify section padding and remove the mobile padding override`

---

## T10 — Experience section cleanup (spec §6)

**Files:** `src/features/portfolio/Experiencia.tsx`, `Experiencia.test.tsx`.

- [x] **Step 1: Hierarchy** — per job, promote the **role** to the heading and demote the company:
  - `<h3>` becomes `t(job.roleKey)` (`text-lg md:text-xl font-semibold text-[var(--text-primary)]`).
  - Company: `<p className="text-sm text-[var(--text-secondary)]">{job.company}</p>`.
  - Period: `text-xs uppercase tracking-[0.08em]` with `textColor(job.color)` (already AA-mapped via `COLOR_TOKEN`).
  - Keep the badge pill; size `text-xs` (was `text-[10px]`).
- [x] **Step 2: Fewer icons** — remove the `<Icon>` from each achievement chip (5 chips × 4 jobs = icon noise); keep the text in `--text-secondary`, `text-sm`. Keep the section-level badge row (`✦` list) but `text-xs` → `text-sm` and smaller vertical margin (`mb-8 md:mb-12`).
- [x] **Step 3: Cleaner bullets** — `text-sm text-[var(--text-muted)]` → `text-sm text-[var(--text-secondary)]` for readability; keep the `▸` marker with `textColor`; `space-y-2`.
- [x] **Step 4: Tags** — `text-xs font-medium` (was `text-[10px] font-semibold`), `px-3 py-1`.
- [x] **Step 5: Update `Experiencia.test.tsx`** for the heading/company swap and the removed chip icons (assert role heading, company text, bullet, tag).
- [x] **Step 6: Verify**

  ```bash
  npx vitest run src/features/portfolio/Experiencia.test.tsx src/lib/design-tokens.contrast.test.ts
  npm run typecheck
  ```

**Commit:** `feat(experience): clarify role/company hierarchy and reduce icon clutter`

---

## T11 — Certifications section (spec §7)

**Files:** `src/features/portfolio/Certificaciones.tsx`, `Certificaciones.test.tsx`.

- [x] **Step 1: Uniform grid** — credential cards and framework cards in `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr`; each card `h-full flex flex-col` with the T7 card recipe; equal padding `p-5 sm:p-6`; titles `text-base font-semibold`, descriptors `text-sm text-[var(--text-secondary)]`.
- [x] **Step 2: Filter UX** — category filter buttons: `min-h-11 px-4` (44 px target), `aria-pressed={active === key}` (already? if not, add), visible focus ring `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]`, count of results stays announced (`aria-live="polite"` on the results count if present; otherwise leave).
- [x] **Step 3: Course list** — keep the current PDF/modal viewer logic untouched (security-sensitive keyboard blocking stays). Only spacing/typography: row `text-sm`, row padding `py-3`, file icon size fixed, modal unchanged.
- [x] **Step 4: Update `Certificaciones.test.tsx`** for any role/class changes; assert filter toggles and that badges remain reachable.
- [x] **Step 5: Verify**

  ```bash
  npx vitest run src/features/portfolio/Certificaciones.test.tsx
  npm run typecheck
  ```

**Commit:** `feat(certifications): unify credential grid and filter controls`

---

## T12 — Contact section and Footer (spec §8, §9)

**Files:** `src/features/portfolio/Contacto.tsx`, `Footer.tsx`, `Contacto.test.tsx`, `Footer.test.tsx`, `src/context/translations/{contact,footer}.ts`, `LanguageContext` tests if keys are asserted.

- [x] **Step 1: Contact action cards** —
  - labels `text-base font-semibold` (was `0.95rem/700`), sub `text-xs text-[var(--text-muted)]` (was `0.72rem`);
  - card `min-h-[72px]`, padding `p-5`, T7 radius/shadow; keep per-service tint on background/border;
  - icon circle 44 px; keep the three verified links: LinkedIn, CV download, Credly. **No phone and no email** (A5).
  - hover: `y: -2` only; remove the per-card `boxShadow` hex hover (`0 8px 32px ${a.color}22`) — use `borderColor` change + `var(--shadow-card)`.
- [x] **Step 2: Prominent primary CTA** — make the LinkedIn card the primary action: add a small `t('contact.primary_badge')` pill? No — do not invent copy. Instead, order LinkedIn first (already) and increase its size: `style.border` to `2px`, font-weight 600 already; or wrap the section description in a larger lead (`text-base sm:text-lg text-[var(--text-secondary)]`). Choose the lead-size change only; no new strings.
- [x] **Step 3: Availability badge** — remove the infinite `boxShadow`/`opacity` pulse in JS (T4 already gates it); in this task make it static by default and apply the pulse only when `!reduce`. Keep the `color-mix` AA-verified colors.
- [x] **Step 4: Footer** — restructure into a professional footer:
  - remove the «Construido con Next.js 16 · Framer Motion · Three.js» line (`footer.built_with`) — technical noise. Delete the key from `src/context/translations/footer.ts` (ES + EN) and update tests that assert it (`Footer.test.tsx`, `LanguageContext.test.tsx` if present).
  - row 1: `Juan Felipe Palacios · IT/OT Cybersecurity Architect · Neuquén, Argentina` (keep, `text-sm`, `--text-secondary`).
  - row 2: `<nav aria-label={t('footer.nav_label')}>` (new key, ES «Enlaces del pie», EN «Footer links») with `flex flex-wrap justify-center gap-x-5 gap-y-2`: Recursos, Estadísticas, LinkedIn, GitHub, Credly, Cookies button; each link `py-2 text-sm underline-offset-4 hover:underline`. Add the new `footer.nav_label` key to both locales.
  - remove inline `style={{ color: 'inherit' }}` where a class works; keep the CSS-variable colors for contrast on `--bg`.
  - keep `pb-28 md:pb-24` so the floating copilot button does not cover links.
- [x] **Step 5: Update tests** (`Contacto.test.tsx`, `Footer.test.tsx`, `LanguageContext.test.tsx` only if affected) and run:

  ```bash
  npx vitest run src/features/portfolio/Contacto.test.tsx src/features/portfolio/Footer.test.tsx src/context/LanguageContext.test.tsx
  npm run typecheck
  ```

**Commit:** `feat(contact,footer): clearer contact actions and a professional footer`

---

## T13 — Images and alt text audit (spec §10)

**Files:** `public/textures/*.jpg` (optional), `src/lib/csp.test.ts` (only if thresholds change); code changes only if the audit finds a defect.

- [x] **Step 1: Confirm the code baseline** —
  - Native `<img>` in app code: **0** (only the `next/image` mock in tests). Nothing to migrate.
  - List every `<Image` and its `alt`/`sizes`:

    ```bash
    grep -rn "<Image" src --include=*.tsx -A8 | grep -E "src=|alt=|sizes=|priority"
    ```

    Expected: hero photo `alt={t('profile.photo_alt')}`; certification/course previews have descriptive alt or `alt=""` when decorative (axe passes today). Fix any `alt` that is empty for informative images or duplicated from adjacent text (axe advisory).
- [x] **Step 2: Confirm all `next/image` point to `.webp`** except OG/textures (not rendered via `next/image`). Any `.jpg` referenced through `Image` must switch to its existing `.webp` sibling in `public/`; verify the file exists before changing.
- [x] **Step 3 (optional, only if T14 shows the 3D map hurts perf):** re-encode `public/textures/earth-blue-marble.jpg` (226 KB) to ~120 KB (max edge 1024 px, JPEG q 78) keeping the filename/format. Guard: `src/lib/csp.test.ts` pins `< 400 KB` and `≥ 3` texture files — keep it green. Do **not** touch `public/og/*.jpg`.
- [x] **Step 4: Verify**

  ```bash
  npx vitest run src/lib/csp.test.ts
  npm run typecheck
  ```

**Commit:** `chore(images): confirm descriptive alts and webp sources; shrink globe texture` (or no commit if nothing changes).

---

## T14 — Verification, Lighthouse and honest bookkeeping

**Files:** `lighthouserc.json`, `src/lighthouse-budget.test.ts`, `README.md`, `docs/superpowers/specs/2026-12-18-portfolio-premium-security-seo-design.md` (status line only), this plan (Execution status table + checkboxes).

- [x] **Step 1: Fast gates**

  ```bash
  npm run typecheck
  npm run lint          # 0 errors (the 5 frozen server warnings stay)
  npx vitest run src/lib/design-tokens.contrast.test.ts src/features/portfolio src/context/LanguageContext.test.tsx
  ```

- [x] **Step 2: Full unit suite** (≈4.5 min)

  ```bash
  npm run test
  ```

  Record the new file/test counts; update `README.md` and the plan status if they changed.
- [x] **Step 3: Production build + E2E + axe** (clean port; kill stale `next-server` first)

  ```bash
  NEXT_PUBLIC_E2E_ERROR_ROUTE=1 DOWNLOAD_STATS_TOKEN=e2e-panel-token npm run build
  # terminal A:
  E2E_PROD_SERVER=1 PORT=3115 DOWNLOAD_STATS_TOKEN=e2e-panel-token npx next start -p 3115
  # terminal B:
  E2E_PROD_SERVER=1 PORT=3115 DOWNLOAD_STATS_TOKEN=e2e-panel-token npx playwright test --reporter=line
  ```

  Expected: 13 specs / 47 tests green; `e2e/accessibility.spec.ts` 8 passed, 0 advisories (both themes, `/` and `/login`).
- [x] **Step 4: Lighthouse on the built app**

  ```bash
  npx @lhci/cli autorun --collect.startServerCommand="npx next start -p 3101" --collect.startServerReadyPattern="[Rr]eady"
  ```

  Record perf/a11y/bp/seo per URL in the plan «Execution status».
  - Update `lighthouserc.json` `categories:performance.minScore` **only** to `measured worst − 0.03` if the measured worst improved; update `src/lighthouse-budget.test.ts` to the same value.
  - **Do not** write a number the local run cannot reach. The spec target «home perf ≥ 90» depends on the 3D/canvas payload; if `/` stays below 0.90, record the gap explicitly in the plan and hand it to Phase 3 (Core Web Vitals) — do not mark that spec criterion as met.
- [x] **Step 5: Bilingual + honest strings check**

  ```bash
  grep -rn "opacity-[0-9]" src/features/portfolio --include=*.tsx | grep -i "text\|<p\|<span\|<h" || true
  ```

  Confirm every new text key exists in both ES and EN dictionaries.
- [x] **Step 6: Bookkeeping + push**

  - Mark every checkbox `[x]` in this plan and fill the Execution status table (commits, measured numbers, open gaps).
  - Add a status line to the spec under Phase 1: «Phase 1 implemented — see `docs/superpowers/plans/2026-12-18-premium-aesthetics-phase1.md`; perf target remaining: …».
  - `git status` clean except ignored artifacts; `git push origin main`; watch `validate`, `lighthouse`, `e2e`, `deploy` on the pushed SHA; smoke `https://juanpalacios.vercel.app` (home 200, botones visibles, footer nuevo).

**Commit (bookkeeping):** `docs(plan): record Phase 1 results and measured Lighthouse baseline`

---

## Out of scope for this plan

- CSP tightening, headers, API validation, dependencies (`npm audit`) → spec Phase 2.
- Metadata keywords, JSON-LD changes, local content sections, sitemap/hreflang, GBP/Bing → spec Phase 3.
- New contact form, new pages, backend, database, new third-party services, new fonts, new image generation.
- `server/` (frozen, D1) and `hooks.json`.
