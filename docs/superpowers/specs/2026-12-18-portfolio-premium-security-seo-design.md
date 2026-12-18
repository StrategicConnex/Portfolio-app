# Portfolio Premium, Security Hardening & Local SEO — Design Spec

**Date:** 2026-12-18
**Project:** portfolio-app (Next.js 16, React 19, TS, Tailwind v4)
**Goal:** Three-phase improvement: (1) premium aesthetics for HR recruiters, (2) full security hardening, (3) local SEO for Neuquén, Argentina.

---

## Phase 1 — Premium Aesthetics (HR-ready)

### Objective
Make the portfolio look modern, premium and professional for recruiters, without rewriting the existing structure. Keep the "console/OT" identity but reduce excessive technical effects and improve visual hierarchy, spacing and readability.

### Changes

1. **Hero section (polish, not rewrite)**
   - Keep existing hero structure (radar, photo, text, CTAs).
   - Refine spacing between title, subtitle and CTAs.
   - Improve title typography: larger, bolder, better line-height.
   - Make CTAs more prominent (larger touch targets, clearer labels).
   - Reduce radar opacity/glow so it does not compete with text.

2. **Reduce excessive technical effects**
   - Scanlines: reduce opacity or gate to dark theme only.
   - Night-vision card filter: keep gated to `.dark` (already done), verify no leak in light mode.
   - Data-flow animations: reduce frequency or remove from non-critical sections.

3. **Card consistency**
   - Unify border radius, shadow, padding across all card components.
   - Use design tokens (`--surface`, `--surface-border`) instead of hardcoded slate colors.
   - Ensure all cards pass WCAG AA contrast in both themes.

4. **Typography hierarchy**
   - Establish clear scale: H1 > H2 > H3 > body > caption.
   - Use `--text-primary` / `--text-secondary` / `--text-muted` consistently.
   - Reduce font-weight noise (avoid too many bold levels).

5. **Section spacing**
   - Consistent vertical rhythm between sections (e.g., `py-20` or `py-24`).
   - Consistent horizontal padding (`px-6` mobile, `px-8` desktop).

6. **Experience section**
   - Reduce visual clutter: fewer icons, cleaner bullet lists.
   - Better date/role hierarchy.

7. **Certifications section**
   - Cleaner grid layout, consistent card size.
   - Better filtering UX.

8. **Contact section**
   - Make contact CTA more prominent.
   - Add clear email/LinkedIn/phone links.
   - Ensure form (if any) has proper validation feedback.

9. **Footer**
   - Professional footer with links, copyright, and social icons.
   - Remove debug/technical noise.

10. **Images**
    - Add descriptive `alt` text to all images.
    - Optimize images (WebP, lazy loading, proper sizes).
    - Add professional photo if missing.

11. **Animations**
    - Use Framer Motion `whileInView` with `once: true` and reduced-motion respect.
    - Subtle fade/slide only; no excessive motion.

### Files affected
- `src/features/portfolio/*` (Hero, sections, cards)
- `src/app/globals.css` (effect tuning)
- `src/app/page.tsx` (section ordering/spacing)

### Success criteria
- Portfolio looks clean and premium in both light and dark themes.
- No excessive technical effects competing with content.
- WCAG AA contrast maintained (verified by existing contrast tests).
- Lighthouse Performance score >= 90.

---

## Phase 2 — Full Security Hardening

### Objective
Harden the entire project: reduce attack surface, validate all inputs, protect API routes, audit dependencies, and improve security headers.

### Changes

1. **CSP tightening**
   - Remove `'unsafe-eval'` where possible (audit usage).
   - Reduce `'unsafe-inline'` by moving inline scripts to external files or nonces.
   - Add `base-uri 'self'`, `form-action 'self'`.
   - Review `connect-src` and `script-src` allowlists.

2. **Security headers (next.config.ts)**
   - Add `Cross-Origin-Opener-Policy: same-origin`.
   - Add `Cross-Origin-Embedder-Policy: require-corp` (if compatible with 3D/external resources).
   - Add `X-DNS-Prefetch-Control: off`.
   - Review HSTS preload eligibility.

3. **API route hardening**
   - Validate all inputs with Zod on every API route.
   - Add rate limiting (Upstash Redis already available) to `/api/ask-ai`, `/api/contact`, `/api/rum`.
   - Sanitize outputs to prevent XSS in API responses.
   - Return generic error messages (no stack traces or internal details).

4. **Authentication/authorization**
   - Review `/estadisticas-privadas` route protection.
   - Ensure no sensitive data in client bundles.
   - Verify cookie security flags (httpOnly, secure, sameSite).

5. **Dependencies**
   - Run `npm audit` and fix high/critical vulnerabilities.
   - Remove unused dependencies.
   - Pin versions where appropriate.

6. **Input validation & sanitization**
   - Sanitize all user inputs in forms and API routes.
   - Prevent path traversal in file-serving routes.
   - Validate content-type on API routes.

7. **Error handling**
   - Global error boundary without leaking details.
   - Sentry configuration review (PII filtering).

8. **Logging & monitoring**
   - Ensure no secrets in logs.
   - Add security event logging for suspicious activity.

9. **Subresource Integrity**
   - Verify SRI on all external scripts (RUM script already has SRI).
   - Add SRI to any other external resources.

10. **Cookie security**
    - Review all cookies for secure flags.
    - Ensure consent cookie is properly scoped.

### Files affected
- `next.config.ts` (headers)
- `src/app/api/**` (validation, rate limiting)
- `package.json` / `package-lock.json` (dependencies)
- `src/middleware.ts` (if exists) or new middleware
- `src/lib/` (validation utilities)

### Success criteria
- `npm audit` shows 0 high/critical vulnerabilities.
- All API routes validate inputs with Zod.
- Rate limiting active on public endpoints.
- Security headers pass Mozilla Observatory / securityheaders.com with grade A.
- No secrets or PII in client bundles or logs.

---

## Phase 3 — Local SEO (Neuquén, Argentina)

### Objective
Optimize the site to rank for local search terms in Neuquén, Argentina, targeting recruiters and potential clients searching for IT/OT cybersecurity consulting.

### On-site changes

1. **Metadata optimization**
   - Title: include "Neuquén" and primary service keywords.
   - Description: mention Neuquén, Vaca Muerta, Oil & Gas, ciberseguridad.
   - Keywords: expand with long-tail local terms.

2. **Structured data (JSON-LD)**
   - Add `LocalBusiness` schema with address, geo, opening hours.
   - Add `Service` schema for each offered service.
   - Improve `Person` schema with `jobTitle`, `knowsAbout`, `address`.
   - Keep existing `FAQPage` and `ProfessionalService`.

3. **Content optimization**
   - Ensure H1 includes primary keyword + location.
   - Add location-specific content sections (Neuquén, Vaca Muerta).
   - Use semantic HTML (article, section, nav, aside).

4. **Performance (Core Web Vitals)**
   - Optimize images (already WebP, add responsive sizes).
   - Reduce JS bundle size (code splitting, dynamic imports).
   - Improve LCP, CLS, INP.

5. **Internal linking**
   - Link between sections with anchor text.
   - Cross-link resources pages.

6. **Sitemap & robots**
   - Ensure all crawlable pages in sitemap.
   - Proper hreflang for es-AR / en.

7. **Alt text & accessibility**
   - Descriptive alt text on all images (helps image search).

8. **Open Graph & Twitter Cards**
   - Location-specific OG images.
   - Proper locale tags.

### Off-site recommendations (external actions)

1. **Google Business Profile**
   - Create/claim profile for "Juan Felipe Palacios — Consultoría IT/OT" in Neuquén.
   - Add services, photos, business hours.
   - Collect reviews from clients/colleagues.

2. **Local directories**
   - Register in Argentine business directories.
   - Industry-specific directories (cybersecurity, Oil & Gas).

3. **Backlinks**
   - Publish articles on LinkedIn with links to portfolio.
   - Guest posts on industry blogs.
   - Participate in local tech communities.

4. **Social signals**
   - Consistent NAP (Name, Address, Phone) across all platforms.
   - Regular LinkedIn activity linking to portfolio.

### Target keywords (Neuquén)
- "consultoría ciberseguridad Neuquén"
- "ciberseguridad industrial Vaca Muerta"
- "consultor IT/OT Neuquén Argentina"
- "seguridad SCADA Oil & Gas Argentina"
- "arquitecto redes industriales Neuquén"
- "IEC 62443 consultor Argentina"
- "SIEM Security Onion implementación"

### Files affected
- `src/app/layout.tsx` (metadata, JSON-LD)
- `src/lib/constants.ts` (keywords, SITE)
- `src/app/sitemap.ts` (entries)
- `src/app/robots.ts` (rules)
- `src/features/portfolio/*` (content, headings, alt text)

### Success criteria
- Google Search Console shows impressions for target keywords.
- Lighthouse SEO score >= 95.
- Page appears in Google Maps / local pack for Neuquén searches.
- Core Web Vitals all green.

---

## Implementation order

1. Phase 1 (Esthetics) — visual changes, lowest risk.
2. Phase 2 (Security) — requires careful testing, especially CSP.
3. Phase 3 (SEO) — content + metadata + external actions.

Each phase gets its own implementation plan via the writing-plans skill.

## Out of scope
- Complete redesign / new pages.
- Backend/database changes.
- Domain migration (staying on Vercel).
- Paid advertising.
