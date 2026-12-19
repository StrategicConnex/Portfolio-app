# ADR-003: Panel Policy — Retention, IP Handling, Token Strength & Rotation

**Status:** Applied 2026-12-19
**Date:** 2026-12-19
**Branch:** `main`

---

## Context

The private downloads panel (`/estadisticas-privadas`) stores every download as a
`DownloadEvent` (file, timestamp, IP, country, user-agent, referrer) in one of two
backends (Upstash Redis REST or local NDJSON). Before this ADR the policy was
implicit: a 10.000-event cap existed in code but was not documented or tested on
the file backend, the IP was described as "first hop" while the code actually
stored the trusted edge hop, and `DOWNLOAD_STATS_TOKEN` required only 8
characters while a comment promised a warning at 16.

## Decision

### Retention
- **Count-based, not time-based:** the log keeps the **last 10.000 events**
  (`MAX_EVENTS` / `DOWNLOAD_STATS_MAX_EVENTS` / `DOWNLOAD_STATS_RETENTION_EVENTS`).
  Redis applies it with `LTRIM downloads:log -10000 -1`; the file backend now
  trims the NDJSON file to the last 10.000 lines on every append (best-effort).
  `readRecent()` never returns more than `MAX_EVENTS`.
- No temporal TTL is introduced: Vercel's function storage is ephemeral and the
  Redis key is bounded by count, which is simpler and predictable.

### IP handling
- The recorded IP is `getClientId()` — the **last, trusted edge hop** of
  `x-forwarded-for` (or `x-real-ip`), aligned with the rate limit. It is never
  the client-spoofable first hop.
- Raw IP is retained **only** in this private event log and in the private
  panel. It never reaches public aggregates (`/estadisticas` uses
  `countByCountry`, which only carries the low-resolution country code), server
  logs, or URLs.
- IP is not hashed: the panel's purpose is to let the owner see who downloaded.
  The trade-off (raw IP retained up to 10.000 events) is documented here and
  accepted. Retention bounds the exposure window.

### Token strength & rotation
- Minimum: `PANEL_TOKEN_MIN_LENGTH = 8` (below that the panel does not exist —
  404). Recommended for production: `PANEL_TOKEN_RECOMMENDED_LENGTH = 16`;
  below that a one-time `console.warn` is emitted but the token is accepted.
- `panelTokenStrength()` exposes `missing | weak | ok` for UI/tests.
- Rotating `DOWNLOAD_STATS_TOKEN` invalidates **all** active sessions (the HMAC
  key changes and `verifyPanelCookie` stops validating them). There is no
  per-session revocation: rotate to revoke.
- Session lifetime: 30 days (`PANEL_COOKIE_MAX_AGE`).

### Backend detection
- The panel uses the shared seam `isDurableBackend()` instead of re-reading
  `process.env` directly.

## Consequences

- All existing tests keep passing; new exports (`MAX_EVENTS`, token constants,
  `panelTokenStrength`) are additive.
- File backend no longer grows without bound.
- IP policy is now explicit and testable.

## Validation

```text
npm run typecheck → exit 0
npm run test      → suite verde
npm run build     → OK
```