# Pre-Spec Remediation (2026-12-18) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Leave the repository in a trustworthy, clean, safe state before implementing the `2026-12-18` portfolio spec (premium aesthetics → security hardening → local SEO), at **zero cost** and on the **Vercel Hobby** plan.

**Architecture:** No new product features. Consolidate the canonical checkout, freeze the experimental Express server, retire Sentry/`/api/chat` per ADR-002, close the one open P1 security debt (`/api/track/download` IP), make unauthenticated panel access a real 404, harden public unvalidated endpoints, correct docs/counts, clean test/axe noise, and prepare the CSP / Lighthouse baseline the spec's Phase 2 depends on.

**Tech Stack:** Next.js 16 (App Router + `proxy.ts`), React 19, TypeScript 6, Vitest 4, Playwright, Tailwind v4, Zod 4, Upstash (free tier).

**Spec (blocked until this plan is done):** `docs/superpowers/specs/2026-12-18-portfolio-premium-security-seo-design.md`

**Traceability:** R-01 … R-30 from the 2026-12-18 remediation review are mapped to tasks below.

---

## Execution status (updated 2026-12-18 — pushed to `main`, CI/deploy green)

| Phase | Tasks | State | Commits (local) |
|---|---|---|---|
| 0 · Consolidation | T1–T5 | **Done + pushed** (Step 6 closed after fixing GitHub auth) | `5055590`…`e5692a2` |
| 1 · Security P1 | T6–T8 | **Done + verified** | `b66717c`, `1b1bb6b`, `671ad41` |
| 2 · Truthful docs & quality | T9–T11 | **Done + verified** | `e523232` (T10), `15fbacd` (T9), `feeb175` (T11) |
| 3 · Spec prep | T12–T14 | **Done + verified** | `7b3da83` (T13), `2918c70` (T14), `e7e73a8` (T12) |
| 4 · Owner inputs | T15 | **Partially done** — invented SEO data removed + honesty guard; owner confirmed service-area / verified LinkedIn / no phone; GBP+Bing still pending owner | `f858f66`, `59fc537` |

Measured this session (this checkout, not CI): `tsc --noEmit` → 0 errors; `eslint src` → 0 warnings; `vitest run` → **95 files / 877 tests passed**; production build OK; `e2e/accessibility.spec.ts` → **8 passed, 0 axe advisories** (heading-order 2→0, image-redundant-alt 61→0, login region/skip-link→0). `server/src` still has 5 ESLint warnings (frozen, debt #13 — untouched per D1). The `configLoader` ESM warning is gone (`vitest.config.ts` → `.mts` + `import.meta.dirname`).

Phase 3 measured this session: Lighthouse (local `next start` via `@lhci/cli collect`, Chromium `--headless=new`) → **/ perf 0.38, /recursos 0.57, /estadisticas 0.64; a11y/bp/seo 1.00**. Perf budget kept at **0.35** = worst-case (home 0.38) − 0.03; NOT raised to 0.85 because the home page does not reach it (that gap is the spec's performance phase). Local scores may run pessimistic vs CI's calibrated hardware — CI is authoritative. New headers (`base-uri`, `form-action`, COOP `same-origin`, `X-DNS-Prefetch-Control off`) added and pinned in `src/lib/csp.test.ts`; COEP `require-corp` deliberately excluded (would break PostHog/RUM). CSP-nonce spike + aesthetic inventory written under `docs/superpowers/specs/`.

**Closed 2026-12-18:** all 14 pending commits pushed to `main`; CI run `50411103167` (head `ade1e2b`) finished **success** on validate, lighthouse, e2e and deploy. Production smoke passed: `/api/siem-feed` 200, `/api/ask-ai` GET 405, `/estadisticas-privadas` anonymous 404 (no body leak), `/api/csp-report` oversized 204, new headers present, `/og/home-es.jpg` 200. Full local e2e: **47 passed**. Extra fix found while closing: rate-limit counters are now namespaced per route (`contact:<ip>`, `ask-ai:<ip>`, …) — before, any other route's traffic could exhaust the 5/min contact limit (commit `482b720`); verified in production (6 feed polls then invalid contact → 400, not 429). Only Phase 4 (T15) owner inputs remain: GBP + Bing Places URLs to add to `sameAs`.

---

## Decisions locked (2026-12-18)

| # | Decision | Rationale |
|---|---|---|
| D1 | **`server/` is frozen** — experimental, not deployed, not in CI, out of the portfolio deploy | Not used by the app; no free hosting path; zero maintenance cost |
| D2 | **Canonical copilot name: «Tanos AI»** | Already the prompt identity; avoids implying the assistant *is* Juan (claims audit) |
| D3 | **Apply ADR-002**: retire Sentry, delete legacy `/api/chat` | Cost zero, removes a third party from CSP/cookies/PII, simplifies the spec's security phase |
| D4 | **Local SEO = service-area business** (no street address, no invented coordinates/phones/ratings) | Free GBP model + honesty rule; data comes from the owner later |
| D5 | **Branch protection / required checks: OMITTED for now** (user decision) | Keep pushing directly to `main`; CI still runs on every push and the deploy job stays gated on CI in the workflow. Re-evaluate later. |

### Zero-cost guardrails (non-negotiable)

- Vercel **Hobby** only: no paid add-ons, no checkout/ads (keep the site informational), `juanpalacios.vercel.app` stays on the free `*.vercel.app` domain.
- OpenRouter **free-only pool** invariant untouched (`sanitizeFreePool`, `:free` models only). No Supabase, no DB, no paid PDF API; reports stay `.md`/`.json` client-side exports.
- Upstash free tier is the only durable rate-limit/stats store in production (the NDJSON fallback is local-only — Vercel's filesystem is ephemeral). Keep `cachedData`/`revalidate` to save commands.
- Images: never rely on on-demand Next image optimization for new assets (Hobby quota) — pre-generate WebP/AVIF with `sharp` during the spec's aesthetic phase (inventory in Task 14).
- Resend free tier: keep the 5/min contact limit.

### Global constraints

- **Canonical checkout: `D:\ProyectosWeb\portfolio-app`.** The `quiet-otter` worktree is stale (map controls duplicated by commit `3c1fa9c`) and cannot build cross-drive (junction `node_modules`). Never work there again.
- **No branch protection (D5):** commits go to `main` directly with `git push origin main`. Still run the local verification of every task before pushing.
- **Never commit artifacts:** `screenshot-sentinel.mjs`, `test-results/`, `.serena/`, `.playwright-mcp/`, `Informe-Ejecutivo-Portfolio-App.docx|pdf`.
- **Next.js 16 rule** (`AGENTS.md`): read `node_modules/next/dist/docs/` before changing Next APIs (`proxy.ts`, `notFound`, route handlers).
- **Bilingual:** any user-visible string ES/EN; docs/plans may be Spanish.
- **Per task:** `npm run typecheck`, targeted `npx vitest run <files>`, `npm run lint` (touched files) green; conventional commit (message included in each task).
- **Test hygiene:** call `resetRateLimit()` in `beforeEach` when a route gains/changes rate limiting; update callers when a handler signature gains a `Request` parameter.
- **End of plan:** full `npm run test`, `npm run build`, e2e (`E2E_PROD_SERVER=1`), smoke against production after the deploy lands.

---

## File Structure (summary)

| Phase | New files | Modified / deleted |
|---|---|---|
| 0 | `server/src/middleware/request-logger.test.ts` | `server/src/middleware/request-logger.ts`, `package.json`, `package-lock.json`, `server/README.md`, `README.md`, `CONTEXT.md`, `docs/adr/ADR-002-*.md`, `docs/ask-juan-ai-copilot.md`, `src/components/observability/ObservabilityProvider.tsx` (+test), `src/features/ask-ai/lib/telemetry.ts` (+test), `src/lib/observability/route-errors.ts` (+test), `next.config.ts`; delete `src/lib/observability/sentry.ts`, `src/instrumentation.ts`, `src/app/api/chat/` |
| 1 | — | `src/app/api/track/download/route.ts` (+test), `src/proxy.ts` (+test), `src/app/api/csp-report/route.ts` (+test), `src/app/api/siem-feed/route.ts` (+test), `CONTEXT.md` |
| 2 | `docs/superpowers/plans/notes/` not needed | `README.md`, `CONTEXT.md`, `docs/ask-juan-ai-copilot.md`, `docs/portfolio-claims-audit.md`, `lighthouserc.json`, `src/features/ask-ai/lib/tools/threat-intel.ts` (+test), `src/features/ask-ai/lib/tools/registry.ts`, `src/app/api/ask-ai/route.ts`, `src/features/ask-ai/lib/memory/compaction.ts`, `src/lib/ui-command.test.ts` (new); delete `.lighthouseci.json`, `src/features/ask-ai/lib/reports/from-message.ts` (+test) |
| 3 | `docs/superpowers/specs/2026-12-18-csp-nonce-spike.md`, `docs/superpowers/specs/2026-12-18-aesthetic-inventory.md` | `lighthouserc.json`, `src/lighthouse-budget.test.ts`, `next.config.ts`, `src/lib/csp.test.ts`, `README.md` |

---

## Phase 0 — Consolidation (blocks everything)

### Task 1: Retire the stale worktree and verify the baseline (R-01, R-05)

**Files:** none (git / ops only)

- [x] **Step 1: Inventory the worktree before deleting it**

  ```powershell
  git worktree list
  git -C "C:\Users\Juan\.local\share\opencode\worktree\32f01e\quiet-otter" status --short
  ```

  Confirm the only unique items are the untracked deliverables (`Informe-Ejecutivo-Portfolio-App.docx`, `.pdf`). Move them to `C:\Users\Juan\Documents\` (or any folder outside the repo) if they are still wanted. Do **not** commit them.

- [x] **Step 2: Remove the worktree**

  ```powershell
  git worktree remove --force "C:\Users\Juan\.local\share\opencode\worktree\32f01e\quiet-otter"
  git worktree prune
  git worktree list
  ```

  Expected: only `D:\ProyectosWeb\portfolio-app` remains.

- [x] **Step 3: Confirm the canonical checkout state**

  ```powershell
  git fetch origin
  git status --short
  git log --oneline -3
  ```

  Expected: `main` contains `8a20241` (spec) and `666d688` (SCAudit/SC-Sentinel); the working tree still shows the personas + compaction WIP (handled in Task 5).

- [x] **Step 4: Baseline verification**

  ```powershell
  npm run typecheck
  npm run lint
  npm run test
  ```

  Record results in the PR/commit notes (or the session log). Fix nothing yet except obvious broken state; Task 5 performs the clean split. If any test fails only because of the uncommitted WIP, note it and continue.

**Commit:** none (ops only).

---

### Task 2: Freeze `server/`, revert the logger regression, drop spurious root deps (R-06, R-07)

**Files:**
- Modify: `server/src/middleware/request-logger.ts`
- Create: `server/src/middleware/request-logger.test.ts`
- Modify: `package.json`, `package-lock.json` (root)
- Modify: `server/README.md`, `README.md` (root mentions of `server:*`)

- [x] **Step 1: Revert the logger level regression**

  In `server/src/middleware/request-logger.ts` export a pure helper and use it in `pinoHttp` (pino-http calls `customLogLevel(req, res, err)`):

  ```ts
  export type LogLevel = 'error' | 'warn' | 'info'

  export function logLevelFor(
    _req: unknown,
    res: { statusCode?: number },
    error?: Error,
  ): LogLevel {
    if (error || (res.statusCode ?? 200) >= 500) return 'error'
    if ((res.statusCode ?? 200) >= 400) return 'warn'
    return 'info'
  }

  export const requestLogger = pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === '/api/health' },
    customLogLevel: (req, res, error) => logLevelFor(req, res, error),
  })
  ```

  Remove the incorrect comment «customLogLevel receives an object with req, res, and optional error».

- [x] **Step 2: Create `server/src/middleware/request-logger.test.ts`**

  ```ts
  import { describe, it, expect } from 'vitest'
  import { logLevelFor } from './request-logger.js'

  describe('requestLogger log level', () => {
    it('maps 2xx/3xx to info', () => expect(logLevelFor({}, { statusCode: 302 })).toBe('info'))
    it('maps 4xx to warn', () => expect(logLevelFor({}, { statusCode: 404 })).toBe('warn'))
    it('maps 5xx to error', () => expect(logLevelFor({}, { statusCode: 500 })).toBe('error'))
    it('maps upstream errors to error even on 200', () => {
      expect(logLevelFor({}, { statusCode: 200 }, new Error('boom'))).toBe('error')
    })
  })
  ```

- [x] **Step 3: Remove the spurious root dependencies**

  ```powershell
  node -e "const p=require('./package.json'); const b={...p.dependencies,...p.devDependencies}; console.log(['compression','pino-http','supertest','@types/compression','@types/supertest','@types/pino-http'].filter(d=>b[d]))"
  npm uninstall compression pino-http supertest @types/compression @types/supertest @types/pino-http
  ```

  They stay in `server/package.json` (its own workspace). If `npm uninstall` complains about a package not in the root, pass only the ones present.

- [x] **Step 4: Mark the server as frozen**

  Prepend to `server/README.md`:

  ```md
  > **Status: experimental / frozen (2026-12-18).** Not deployed, not run by CI, not part of the portfolio build. It has its own `package.json`; run it locally from `server/` (`npm install`, `npm test`). Do not add its dependencies to the root `package.json`.
  ```

  In the root `README.md`: remove the `server:*` script references and note the frozen status in one line where the `server/` folder is mentioned.

- [x] **Step 5: Verify**

  ```powershell
  npm run typecheck
  npm run lint
  # optional local check of the frozen server (its own deps):
  Push-Location server; npm test; Pop-Location
  ```

**Commit:** `fix(server): revert logger level regression and freeze experimental server out of root deps`

---

### Task 3: Apply ADR-002 — retire Sentry and delete legacy `/api/chat` (R-26)

**Files:**
- Delete: `src/lib/observability/sentry.ts`, `src/instrumentation.ts`, `src/app/api/chat/route.ts`, `src/app/api/chat/route.test.ts`
- Modify: `src/components/observability/ObservabilityProvider.tsx`, `src/components/observability/ObservabilityProvider.test.tsx`, `src/features/ask-ai/lib/telemetry.ts`, `src/features/ask-ai/lib/telemetry.test.ts`, `src/lib/observability/route-errors.ts`, `src/lib/observability/route-errors.test.ts`, `next.config.ts`, `package.json`, `package-lock.json`, `docs/adr/ADR-002-remove-sentry-distributed-contact-rate-limit.md`, `CONTEXT.md`, `README.md`, `.env.example` (if it exists)

- [x] **Step 1: Remove the SDK and the dead route**

  ```powershell
  npm uninstall @sentry/nextjs
  Remove-Item -LiteralPath src/lib/observability/sentry.ts, src/instrumentation.ts -Force
  Remove-Item -LiteralPath src/app/api/chat -Recurse -Force
  ```

- [x] **Step 2: Keep structured logs instead of Sentry**

  - `src/lib/observability/route-errors.ts`: drop the `./sentry` import; `reportRouteError` emits one JSON line: `console.error(JSON.stringify({ evt: 'route_error', route, message: normalized.message, ...context }))`. Keep the signature and the no-throw contract.
  - `src/features/ask-ai/lib/telemetry.ts`: replace `captureError(err, ctx)` with `console.error(JSON.stringify({ evt: 'ask_ai_error', message, ...ctx }))` (single line, no PII).
  - `src/components/observability/ObservabilityProvider.tsx`: remove `initSentry` and `captureError` imports/calls; the `unhandledrejection` listener can log `console.error` or be removed; PostHog consent logic stays untouched.
  - Update the affected tests/mocks (remove `vi.mock('@/lib/observability/sentry')`; assert the JSON line for `reportRouteError` and telemetry).

- [x] **Step 3: Remove every Sentry trace from config and docs**

  - `next.config.ts`: remove `https://*.sentry.io` from `connect-src`.
  - `.env*` examples and `README.md`: remove `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`; remove the `/api/chat` row from the endpoint table and the `/api/chat` box from the diagrams.
  - `CONTEXT.md`: remove Sentry from the observability seams; note «error reporting = structured stdout logs (Vercel); no third-party error SaaS».
  - `docs/adr/ADR-002-remove-sentry-distributed-contact-rate-limit.md`: add a status line `**Status: Applied 2026-12-18** (Sentry removed, /api/chat deleted; contact rate limit already distributed via Upstash)`.

- [x] **Step 4: Verify zero references**

  ```powershell
  Get-ChildItem -Recurse -File -Include *.ts,*.tsx,*.json,*.mjs,*.js -Path src,scripts | Select-String -Pattern '@sentry/|observability/sentry|SENTRY_DSN'
  Get-ChildItem -Recurse -File -Include *.ts,*.tsx -Path src | Select-String -Pattern '/api/chat'
  ```

  Expected: no code hits (docs/ADRs may mention the historical decision).

  ```powershell
  npx vitest run src/lib/observability src/components/observability src/features/ask-ai/lib/telemetry.test.ts src/app/api/ask-ai/route.test.ts
  npm run typecheck
  npm run lint
  ```

**Commit:** `chore(observability): apply ADR-002 — drop Sentry and legacy /api/chat`

---

### Task 4: Canonical copilot name «Tanos AI» in docs (part of R-13)

**Files:** `docs/ask-juan-ai-copilot.md`, `README.md`, `CONTEXT.md`

- [x] **Step 1:** Replace «Ask Juan AI» with «Tanos AI» in the three docs (keep historical mentions in ADRs/specs untouched). Keep the UI section label «Ask AI» / «Preguntale a Tanos» as-is; only docs change.
- [x] **Step 2:** Confirm no user-visible string contradicts the name:

  ```powershell
  Get-ChildItem -Recurse -File -Include *.ts,*.tsx,*.json -Path src | Select-String -Pattern 'Ask Juan'
  ```

  Expected: 0 hits (the prompt already says Tanos AI).

**Commit:** `docs(ask-ai): canonicalize the copilot name as Tanos AI`

---

### Task 5: Commit personas + compaction WIP in atomic commits and push (R-02, R-03, R-06)

**Files (existing WIP):** see `git status` — personas (`persona.ts`, prompt, route, header, store, panel, telemetry, e2e/reports), compaction (`compaction.ts` + hook, `api/ask-ai/compact/`, `e2e/compaction.spec.ts`, tests), docs (`CONTEXT.md`, `README.md`, `docs/ask-juan-ai-copilot.md`).

- [x] **Step 1: Protect/handle artifacts**

  - `screenshot-sentinel.mjs`: move it out of the repo (or add to `.gitignore` if it is a local tooling script you want to keep).
  - `git checkout -- test-results/.last-run.json` and confirm `test-results/` is ignored.
  - Stage nothing from `.serena/`, `.playwright-mcp/`, root reports.

- [x] **Step 2: Commit personas**

  ```powershell
  git add src/features/ask-ai/lib/prompt/persona.ts src/features/ask-ai/lib/prompt/persona.test.ts src/features/ask-ai/lib/prompt/system-prompt.ts src/features/ask-ai/lib/prompt/system-prompt.test.ts src/app/api/ask-ai/route.ts src/app/api/ask-ai/route.test.ts src/features/ask-ai/components/ask-ai/AskAIHeader.tsx src/features/ask-ai/components/ask-ai/AskAIHeader.test.tsx src/features/ask-ai/components/ask-ai/AskAIPanel.tsx src/features/ask-ai/ask-ai-store.ts src/features/ask-ai/ask-ai-store.test.ts e2e/reports.spec.ts
  ```

  If a file mixes persona + compaction edits (likely `useAskAIChat.ts`, `telemetry.ts`, `AskAIPanel.tsx`), use `git add -p` to stage only the persona hunks, or split the commit by file if simpler. Commit: `feat(ask-ai): add response personas to the copilot`.

- [x] **Step 3: Commit compaction**

  ```powershell
  git add src/features/ask-ai/lib/memory/compaction.ts src/features/ask-ai/lib/memory/compaction.test.ts src/features/ask-ai/lib/memory/use-history-compaction.test.ts src/app/api/ask-ai/compact src/features/ask-ai/components/ask-ai/hooks/useAskAIChat.ts src/features/ask-ai/ask-ai-store.ts src/features/ask-ai/ask-ai-store.test.ts e2e/compaction.spec.ts
  ```

  Commit: `feat(ask-ai): compact long conversations into a rolling summary`.

- [x] **Step 4: Commit docs + remaining files after Tasks 2–4**

  ```powershell
  git add CONTEXT.md README.md docs/ server/package.json server/src server/README.md package.json package-lock.json docs/adr
  git commit -m "docs: document personas, compaction and ADR-002 application"
  ```

- [x] **Step 5: Final verification before push**

  ```powershell
  npm run lint
  npm run typecheck
  npm run test
  npm run build
  git status --short   # clean
  ```

  If time allows locally: start `npm run start` with `E2E_PROD_SERVER=1` and run `npx playwright test --reporter=line`, otherwise let CI run it after push.

- [x] **Step 6: Push directly to main (branch protection omitted - D5)**

  ```powershell
  git push origin main
  gh run list --limit 3 --json databaseId,headSha,status,conclusion,workflowName
  ```

  Watch for `validate`, `lighthouse`, `e2e` on this SHA; the `deploy` job runs on push to main.

  > **Blocked 2026-12-18 (local commits ready):** `git push origin main` failed with
  > HTTP 403 — the authenticated `gh` account (`Juan-Felipe-Palacios`) has only
  > `pull` permission on `StrategicConnex/Portfolio-app`. Pending: grant write
  > access or authenticate an account with push rights, then push the 7 local
  > commits and verify CI/deploy.

**Commit(s):** as above.

---

## Phase 1 — Regressions & security P1

### Task 6: `/api/track/download` records the trusted last-hop client IP (R-08)

**Files:** `src/app/api/track/download/route.ts`, `src/app/api/track/download/route.test.ts`

- [x] **Step 1:** In `GET`, replace the first-hop logic:

  ```ts
  // Antes:
  // ip: forwarded?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
  // Ahora: misma fuente de verdad que el rate limit (última IP del edge).
  ip: getClientId(req),
  ```

  Remove the now-unused `const forwarded = ...`. Update the route docblock: la IP registrada es el último salto de `x-forwarded-for` (el que agrega el edge confiable), igual que `getClientId`.

- [x] **Step 2:** Update the existing test: with `x-forwarded-for: '203.0.113.9, 10.0.0.1'` the recorded IP is now `10.0.0.1` (last hop). Add an explicit spoof test:

  ```ts
  it('ignores a spoofed first hop in x-forwarded-for', async () => {
    const req = makeRequest(url, { 'x-forwarded-for': '6.6.6.6, 198.51.100.7' })
    await GET(req)
    const ev = JSON.parse((await readFile(file, 'utf8')).trim().split('\n')[0])
    expect(ev.ip).toBe('198.51.100.7')
  })
  ```

- [x] **Step 3:** Verify:

  ```powershell
  npx vitest run src/app/api/track/download/route.test.ts
  npm run typecheck
  npm run lint
  ```

**Commit:** `fix(stats): record trusted last-hop client IP in download tracking`

---

### Task 7: Real 404 for `/estadisticas-privadas` without session (R-09)

**Context:** the page already calls `notFound()` (verified in `src/app/estadisticas-privadas/page.tsx`), but the root `src/app/loading.tsx` streams the response, so the status is flushed as **200** with 404 content. Fix it before the streaming boundary — in `src/proxy.ts`.

**Files:** `src/proxy.ts`, new `src/proxy.test.ts` (or extend if one exists), `src/app/estadisticas-privadas/page.test.tsx`, `README.md` (debt #12 line), `CONTEXT.md`

- [x] **Step 1:** Add the panel gate in `proxy()` (Node runtime — `panel-auth` only imports `node:crypto`):

  ```ts
  import {
    PANEL_COOKIE,
    isPanelAuthConfigured,
    matchesPanelToken,
    verifyPanelCookie,
  } from '@/features/stats/panel-auth'

  const PANEL_PATH = '/estadisticas-privadas'

  // dentro de proxy(), antes de construir la respuesta:
  if (request.nextUrl.pathname === PANEL_PATH && isPanelAuthConfigured()) {
    const cookie = request.cookies.get(PANEL_COOKIE)?.value
    const k = request.nextUrl.searchParams.get('k')
    if (!verifyPanelCookie(cookie) && !matchesPanelToken(k)) {
      // Ruta inexistente → Next responde 404 real con not-found.tsx sin
      // atravesar el boundary de streaming de loading.tsx.
      return NextResponse.rewrite(new URL('/__panel-no-existe', request.url))
    }
  }
  ```

  Keep the page-level `notFound()` as defense in depth.

- [x] **Step 2:** Write `src/proxy.test.ts` (construct `NextRequest` with/without the `panel_auth` cookie signed via `createPanelCookieValue()` and a stubbed `DOWNLOAD_STATS_TOKEN`): unauthenticated exact path → rewritten to `/__panel-no-existe`; valid cookie → `NextResponse.next()`; valid `?k=` → next; `/estadisticas-privadas/login` → next (not gated); no token configured → next (page handles 404).

- [x] **Step 3:** Verify the real HTTP status on a production build (this is the acceptance criterion):

  ```powershell
  npm run build
  # terminal A: $env:DOWNLOAD_STATS_TOKEN='test-token'; npm run start -- -p 3101
  # terminal B:
  (Invoke-WebRequest -Uri http://localhost:3101/estadisticas-privadas -MaximumRedirection 0 -SkipHttpErrorCheck).StatusCode  # 404
  (Invoke-WebRequest -Uri http://localhost:3101/estadisticas-privadas?k=test-token -MaximumRedirection 0 -SkipHttpErrorCheck).StatusCode # 307 → /sesion
  ```

  If the rewrite does not yield 404, fall back to `return new NextResponse('Not Found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } })` and keep the test.

- [x] **Step 4:** Mark debt #12 resolved in `README.md`/`CONTEXT.md`. Update the smoke script expectation for `/estadisticas-privadas` (anonymous = HTTP 404, no data leaked).

**Commit:** `fix(panel): return a real 404 for unauthenticated private stats requests`

---

### Task 8: Harden public endpoints — `/api/csp-report`, `/api/siem-feed`; review `/api/ask-ai/compact` (R-10, R-11, R-12)

**Files:** `src/app/api/csp-report/route.ts` (+ `route.test.ts`), `src/app/api/siem-feed/route.ts` (+ `route.test.ts`), `src/app/api/ask-ai/compact/route.ts` (+ tests, only if gaps), `CONTEXT.md`

- [x] **Step 1: `/api/csp-report`**

  - Cap body: reject (return 204, no log) when declared `content-length > 8192` or `(await request.text()).length > 8192`.
  - Content-type must include `application/json` or `application/csp-report`; otherwise 204 without logging.
  - Parse and validate shape: object with `csp-report` object; only log the listed fields, each truncated to 500 chars (UTF-8 safe is not critical for logs).
  - Rate limit: `const limit = await checkRateLimit(getClientId(request), 60)` from `@/lib/rate-limit`; if `!limit.allowed` → 204 without logging. Always 204 for the browser; never throw.
  - Remove the Sentry/PostHog suggestion comments.

- [x] **Step 2: `/api/siem-feed`**

  - `GET(request: Request)`: `const limit = await checkRateLimit(getClientId(request), 60)`; if not allowed return `NextResponse.json({ error: 'Too many requests' }, { status: 429, headers: { 'Retry-After': String(Math.ceil(limit.resetIn / 1000)) } })`.
  - Keep the cache headers honest (optional `Cache-Control: no-store` or rely on route cache — do not cache 429).
  - Update `route.test.ts`: wrap `GET(new Request('http://localhost/api/siem-feed'))`; add `resetRateLimit()` in `beforeEach`; add a 429 test.

- [x] **Step 3: `/api/ask-ai/compact` review**

  - Confirm: `checkRateLimit(getClientId(req), 6)` applied before model work; Zod bounds (messages 1–40, previousSummary ≤ 2000); no upstream error text leaked to the client; `maxDuration` exported.
  - If anything is missing, add the smallest fix + a test (429 path included). Add a row for `/api/ask-ai/compact` to the API matrix in `CONTEXT.md`.

- [x] **Step 4: Verify**

  ```powershell
  npx vitest run src/app/api/csp-report src/app/api/siem-feed src/app/api/ask-ai/compact
  npm run typecheck
  npm run lint
  ```

**Commit:** `fix(api): rate-limit and validate public csp-report, siem-feed and compact endpoints`

---

## Phase 2 — Truthful docs & quality

### Task 9: Align docs with reality and remove dead config (R-13, R-14, R-15, R-16, R-17, R-21)

**Files:** `README.md`, `CONTEXT.md`, `docs/ask-juan-ai-copilot.md`, `docs/portfolio-claims-audit.md`; delete `.lighthouseci.json`

- [x] **Step 1: Recount the real test numbers** (do it after Tasks 2–8 so the numbers are final):

  ```powershell
  (Get-ChildItem src -Recurse -File -Include *.test.ts,*.test.tsx).Count
  Get-ChildItem src -Recurse -File -Include *.test.ts,*.test.tsx | Select-String -Pattern '^\s*(it|test)(\.each)?\(' | Measure-Object | Select-Object -ExpandProperty Count
  (Get-ChildItem e2e -File -Filter *.spec.ts).Count
  Get-ChildItem e2e -File -Filter *.spec.ts | Select-String -Pattern '^\s*test\(' | Measure-Object | Select-Object -ExpandProperty Count
  ```

  Update the README testing section with those numbers and the spec list (13 specs).

- [x] **Step 2: README corrections**
  - `docs/ask-juan-ai-copilot.md`: 12 tools (the 6 passive analyzers + `querySiem`, `getThreatIntel`, `controlMapView`, `controlSiemView`, `searchLibrary`, `generateReport`).
  - API table: 12 endpoints incl. `/api/siem-feed`, `/api/ask-ai/compact`; remove `/api/chat`; remove `Sentry` env vars.
  - Debt list: remove #10 (WebGL chunk — already mitigated by `LazyCyberAttackMap`) and #12 (panel soft-404 — fixed in Task 7); keep `braces` (dev-only high, no patch), `katex` (low), `act()`/ESLint/configLoader notes removed once Task 11 lands.
  - Testing/CI: update e2e/unit numbers; note Branch Protection intentionally omitted (D5).
  - `recursos/` (root, 63 files) is the **authoring source**; `public/recursos/` (61) is what is served — document it. Diff the file lists once and note the extra xlsx as not published (no copy needed). Do not orphan an unused file in `public/`.

- [x] **Step 3: Claims audit**: replace the `src/data/siem.ts` reference with the real `src/lib/siem-feed.ts` seam; check the SIEM claims match the live feed description.

- [x] **Step 4: Dead config**: delete `.lighthouseci.json` (LHCI reads `lighthouserc.json` — single source of truth). Confirm no script references it.

- [x] **Step 5: CONTEXT.md**: add the endpoints contract (RL per route, body caps, 204 semantics of csp-report) and the compact tool/persona seams are already described in the WIP; merge cleanly.

**Commit:** `docs: align README, CONTEXT and copilot docs with the current code`

---

### Task 10: Contracts & dead code (R-18)

**Files:** `src/features/ask-ai/lib/tools/threat-intel.ts` (+test), `src/features/ask-ai/lib/tools/registry.ts` (only if description changes), `src/app/api/ask-ai/route.ts` (+test), `src/features/ask-ai/lib/memory/compaction.ts` (+test), `src/lib/ui-command.ts` + new `src/lib/ui-command.test.ts`, delete `src/features/ask-ai/lib/reports/from-message.ts` (+ `from-message.test.ts`)

- [x] **Step 1: `getThreatIntel` honours `summary`**
  - `execute: async (input) => { const snapshot = await getThreatIntelSnapshot(); return { ...summarizeThreatIntel(snapshot, input.summary === false ? 0 : 10) } }` — when `summary === false` return no `events` list (still totals/counts). Update description: «set `summary: false` to skip the raw event list».
  - Test: schema default true → 10 events max; `summary: false` → `events: []`.
  - Update registry description if it mentions the parameter.

- [x] **Step 2: Delete dead `from-message.ts`** (verify first: `Select-String -Path src -Recurse -Pattern "from-message"` only matches its test) — reports render through tool parts already.

- [x] **Step 3: `ui-command` unit tests** — `collectToolCommands` (assistant `tool-<name>` output valid/invalid, legacy `tool-invocation` shape, non-assistant ignored) and `createUiCommandChannel` dedupe by `toolCallId` (deliver once, `getLast` returns last command, `reset` clears).

- [x] **Step 4: `persona` in the outer 500 catch** — `src/app/api/ask-ai/route.ts` outer catch: re-derive `persona` from `fallbackUrl` (validated with `isCopilotPersona`, default `DEFAULT_PERSONA`) and include it in both `emitAskAiEvent` and `reportRouteError` context. Update `route.test.ts` for a 500 path if feasible (e.g. throw inside handler).

- [x] **Step 5: Compaction truncation visibility** — when the summary is cut to `MAX_COMPACTED_SUMMARY_CHARS`, log/telemetry a single flag (`truncated: true`) in `ask_ai_history_compacted` (or `console.warn` if no event fits in the seam). Test.

- [x] **Step 6: Verify**

  ```powershell
  npx vitest run src/features/ask-ai/lib/tools src/lib/ui-command.test.ts src/app/api/ask-ai/route.test.ts src/features/ask-ai/lib/memory
  npm run typecheck
  npm run lint
  ```

**Commit:** `fix(ask-ai): honour threat-intel summary flag and clean dead contracts`

---

### Task 11: Clear warnings and axe advisories (R-19, R-20)

**Files:** the files reported by `npm run lint` / vitest act warnings / `e2e/accessibility.spec.ts` advisories (heading order ×2, image redundant alt ×61, login region + skip-link); possibly `vitest.config.ts` or the setup file for the `configLoader` ESM warning.

- [x] **Step 1: Warnings** — run `npm run lint` and `npm run test` and fix the 3 ESLint warnings (stats + `useAskAIChat`) and the `act()` warnings without silencing them (`waitFor`/`findBy*`). For the vitest `configLoader` ESM warning, check the config/setup (if it is the known Vitest 4 `configLoader: 'native'` vs bundled option, set the documented option after reading `node_modules/vitest/dist` docs; do not add dependencies).
- [x] **Step 2: Axe advisories**
  - `/` heading order: make heading levels descend properly (no skipped levels) in the offending sections.
  - `image-redundant-alt`: decorative images → `alt=""` (with `aria-hidden` if needed); informative ones → keep a non-redundant alt.
  - Login page: `region` → wrap content in a `<main>`/landmark; add a skip link consistent with the rest of the site.
- [x] **Step 3: Verify with the built app** (e2e accessibility spec gates stay green and advisories disappear):

  ```powershell
  npm run build
  $env:E2E_PROD_SERVER='1'; npx playwright test e2e/accessibility.spec.ts --reporter=line
  npm run lint
  npm run test
  ```

**Commit:** `chore(a11y): clear axe advisories and test/lint noise`

---

## Phase 3 — Baseline & spec preparation

### Task 12: Honest Lighthouse baseline and budget (R-22)

**Files:** `lighthouserc.json`, `src/lighthouse-budget.test.ts`, `README.md` (numbers)

- [x] **Step 1: Measure** the current scores for `/`, `/recursos`, `/estadisticas` locally on a production build:

  ```powershell
  npm run build
  npx @lhci/cli autorun --collect.startServerCommand="npx next start -p 3101" --collect.startServerReadyPattern="[Rr]eady"
  ```

  Record performance / accessibility / best-practices / SEO per URL.

- [x] **Step 2:** Set `categories:performance` `minScore` in `lighthouserc.json` to a meaningful value anchored to the measured baseline (target ≥ 0.85; never below `measured − 0.03`). Accessibility ≥ 0.90, best-practices ≥ 0.80, SEO ≥ 0.90 stay.
- [x] **Step 3:** Update the expected value in `src/lighthouse-budget.test.ts`; note the baseline in `README.md`.
- [x] **Step 4:** Verify `npx vitest run src/lighthouse-budget.test.ts`.

**Commit:** `chore(perf): raise Lighthouse performance budget from the measured baseline`

---

### Task 13: Cheap security headers now + CSP nonce spike (R-23, R-24, R-25)

**Files:** `next.config.ts`, `src/lib/csp.test.ts`, new `docs/superpowers/specs/2026-12-18-csp-nonce-spike.md`

- [x] **Step 1: Headers** in `next.config.ts`:
  - CSP: append `base-uri 'self'; form-action 'self';` (keep the existing directives; `script-src` still has `'unsafe-inline' 'unsafe-eval'` until the spec's security phase).
  - Add headers: `Cross-Origin-Opener-Policy: same-origin` and `X-DNS-Prefetch-Control: off`.
  - **Do not** add `Cross-Origin-Embedder-Policy: require-corp` (breaks third-party PostHog/RUM without CORP; documented in the spike doc).
  - Extend `src/lib/csp.test.ts` with assertions for the new directives/headers so they cannot be dropped.
- [x] **Step 2: Spike doc (investigation only, no code change)** — `docs/superpowers/specs/2026-12-18-csp-nonce-spike.md` must answer:
  - Every inline script currently on pages: theme no-flash script, JSON-LD blocks (count/pages), Next RSC flight data, RUM/PostHog loading — and which need nonce vs hash vs external file.
  - Nonce flow proposed in `src/proxy.ts`: generate per-request nonce (`crypto.randomUUID()`/random bytes base64), set `x-nonce` on the request headers, CSP on the response for document requests only; root layout reads `headers().get('x-nonce')`.
  - Consequence: pages under the proxy become dynamic (no static/ISR for HTML) → expected Vercel Hobby function-invocation volume for a low-traffic portfolio; confirm cached data routes (`cachedData`) still benefit from `unstable_cache`.
  - Rollout/rollback: `Content-Security-Policy-Report-Only` first, review `/api/csp-report`, then enforce; dev keeps `'unsafe-eval'`.
  - Recommendation with the exact directive list to adopt in the spec.
- [x] **Step 3:** Verify `npx vitest run src/lib/csp.test.ts`; `npm run build` compiles.

**Commit:** `chore(security): add base-uri, form-action, COOP and DNS-prefetch headers + CSP nonce spike`

---

### Task 14: Pre-aesthetic inventory (R-27)

**Files:** new `docs/superpowers/specs/2026-12-18-aesthetic-inventory.md` (read-only greps, no code changes)

- [x] **Step 1:** Inventory, by file: (a) hardcoded hex colors and `text-slate-*`/`bg-slate-*` inside `src` components; (b) `motion.*`/Framer usage without `once` viewport or `useReducedMotion`; (c) images in `public/` and `<img>`/`next/image` usage, sizes and formats (what should move to pre-generated WebP); (d) scanlines/night-vision/data-flow effect entry points.
- [x] **Step 2:** Save the table with counts and top offenders for the spec's Phase 1 planning.

**Commit:** `docs(aesthetic): add pre-spec inventory of tokens, motion and images`

---

## Phase 4 — Owner inputs for local SEO (blocked by user, R-28…R-30)

- [~] **Task 15 (owner inputs — 2026-12-18):** Owner confirmed: **service-area only** (no public office → no `streetAddress`/`geo`), **LinkedIn `linkedin.com/in/juanfpalacios` verified correct**, **no public phone**, **GBP/Bing Places not created yet**.
  - Done now: removed the previously invented `streetAddress: 'Neuquén, Argentina'` and `geo (-38.9516, -68.0591)` from the root `ProfessionalService` JSON-LD; added `sameAs` (LinkedIn/GitHub/Twitter); added a source-grep honesty guard in `src/lib/seo.test.ts` (fails if geo/streetAddress/ratings/telephone reappear). Commits `f858f66`, `59fc537`.
  - **Still pending owner:** Google Business Profile link + Bing Places URL → append to `sameAs` once created. **Never** add invented coordinates/phone/ratings.

---

## Final verification checklist (before starting the 2026-12-18 spec)

- [x] `git status` clean (except the untracked project skills `.agents/`, `.claude/`, `skills-lock.json`) on `D:\ProyectosWeb\portfolio-app`; `origin/main` up to date; `gh run list` shows `validate`, `lighthouse`, `e2e` green on the last commit and the deploy ran.
- [x] `npm run lint`, `npm run typecheck`, `npm run test` green with no warnings; `npm run build` OK.
- [x] `E2E_PROD_SERVER=1 npx playwright test --reporter=line` green.
- [x] `grep -r '@sentry\|/api/chat\|SENTRY_DSN' src e2e` → 0; `grep -r 'randomize\|data/siem' src` → 0.
- [x] Smoke against production (after deploy): `/api/siem-feed` 200, `/api/ask-ai` GET 405, `/estadisticas-privadas` anonymous → **404** with no data, `/api/csp-report` POST oversized → 204, no Sentry hosts in the CSP header, new headers present, `/og/home-es.jpg` 200.
- [x] No `quiet-otter` worktree; no branch protection (D5 — intentionally omitted, revisit when desired).
- [x] Spec `2026-12-18` Phase 1 (premium aesthetics) can now start from a clean, measured baseline.
