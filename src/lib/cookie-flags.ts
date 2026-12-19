/**
 * Cookie hardening seam for the functional preference cookies (language,
 * theme, consent). They stay readable by client-side JS (no `httpOnly`), but
 * in production they are only sent over HTTPS (`Secure`). Local dev runs on
 * plain HTTP, so `Secure` is conditional on `NODE_ENV === 'production'`.
 *
 * The stats panel session cookie has its own `httpOnly`/`Secure` flags in
 * `src/features/stats/panel-auth.ts` and does not use this seam.
 */

/** True when cookies must carry the `Secure` attribute (production/HTTPS). */
export function shouldUseSecureCookies(): boolean {
  return process.env.NODE_ENV === 'production'
}

/** `;Secure` suffix for `document.cookie` strings, empty outside production. */
export function secureCookieSuffix(): string {
  return shouldUseSecureCookies() ? ';Secure' : ''
}
