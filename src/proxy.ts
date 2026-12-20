import { NextResponse, type NextRequest } from 'next/server'
import {
  LANGUAGE_COOKIE,
  LANGUAGE_COOKIE_MAX_AGE,
  detectLanguageServer,
  isLanguage,
} from '@/lib/language'
import {
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  detectThemeServer,
  isThemePreference,
} from '@/lib/theme'
import { shouldUseSecureCookies } from '@/lib/cookie-flags'
import {
  buildCspPolicy,
  generateNonce,
  isCspNonceReportOnlyEnabled,
} from '@/lib/csp'
import {
  PANEL_COOKIE,
  isPanelAuthConfigured,
  matchesPanelToken,
  verifyPanelCookie,
} from '@/features/stats/panel-auth'

const PANEL_PATH = '/estadisticas-privadas'

/**
 * Proxy (Next 16 — formerly middleware): guarantees the language cookie exists
 * on every page response.
 *
 * The root layout cannot set cookies during Server Component rendering (this
 * Next version does not support it), so the proxy is the only server-side
 * channel that establishes `portfolio_lang`. It derives the missing value with
 * the same seam rule the layout uses (cookie → Accept-Language → default), so
 * the cookie the client reads from `document.cookie` always matches what SSR
 * painted — and the client can render that language on hydration without ever
 * flipping the first paint.
 *
 * API routes are excluded: their responses do not carry the language cookie.
 */
export function proxy(request: NextRequest) {
  // Private stats panel gate. Returning a real 404 before the streaming
  // boundary (root loading.tsx) keeps unauthenticated requests from flushing
  // a 200; the page-level notFound() stays as defense in depth.
  const pathname = request.nextUrl.pathname
  if (
    (pathname === PANEL_PATH || pathname === `${PANEL_PATH}/`) &&
    isPanelAuthConfigured()
  ) {
    const cookie = request.cookies.get(PANEL_COOKIE)?.value
    if (!verifyPanelCookie(cookie)) {
      const k = request.nextUrl.searchParams.get('k')
      if (matchesPanelToken(k)) {
        // Legacy `?k=` links exchange the token for a signed session cookie
        // before the panel renders; redirecting here keeps the status a real
        // 307 (the page-level redirect would flush a streamed 200).
        const session = request.nextUrl.clone()
        session.pathname = `${PANEL_PATH}/sesion`
        session.search = `?k=${encodeURIComponent(String(k))}`
        return NextResponse.redirect(session)
      }
      const missing = request.nextUrl.clone()
      missing.pathname = '/__panel-no-existe'
      missing.search = ''
      return NextResponse.rewrite(missing)
    }
  }

  const existing = request.cookies.get(LANGUAGE_COOKIE)?.value
  const langParam = request.nextUrl.searchParams.get('lang')
  const requestedLang = isLanguage(langParam) ? langParam : null

  // `?lang=` is the crawlable language variant advertised by hreflang and the
  // sitemap. Crawlers do not keep cookies between requests, so the override is
  // forwarded to THIS render as a request cookie, and also persisted for the
  // browser session (SSR and hydration then agree on the same language).
  const requestHeaders = new Headers(request.headers)

  // CSP nonce (Report-Only, behind a flag). Generates a per-request nonce and
  // exposes it to the layout via `x-nonce` so theme/JSON-LD scripts can carry
  // it. When the flag is off this is a no-op and the enforced CSP from
  // next.config.ts remains the only policy.
  // Nonce is always generated so the layout can attach it to inline scripts
  // and so the enforced CSP (set below in production) can use it.
  const nonce = generateNonce()
  requestHeaders.set('x-nonce', nonce)

  if (requestedLang) {
    const cookieParts = (requestHeaders.get('cookie') ?? '')
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((part) => !part.startsWith(`${LANGUAGE_COOKIE}=`))
    cookieParts.push(`${LANGUAGE_COOKIE}=${requestedLang}`)
    requestHeaders.set('cookie', cookieParts.join('; '))
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } })

  // Only (re)establish the cookie when it is missing or invalid — a valid
  // cookie is the user's persisted choice and must be left untouched.
  if (!isLanguage(existing) || requestedLang) {
    const lang =
      requestedLang ??
      detectLanguageServer(existing, request.headers.get('accept-language'))
    response.cookies.set(LANGUAGE_COOKIE, lang, {
      path: '/',
      maxAge: LANGUAGE_COOKIE_MAX_AGE,
      sameSite: 'lax',
      secure: shouldUseSecureCookies(),
    })
  }

  // Theme cookie — same contract as the language cookie: establish it when
  // missing so the inline no-flash script in the layout always has a value.
  // Valid persisted choices are left untouched.
  const existingTheme = request.cookies.get(THEME_COOKIE)?.value
  if (!isThemePreference(existingTheme)) {
    response.cookies.set(THEME_COOKIE, detectThemeServer(existingTheme), {
      path: '/',
      maxAge: THEME_COOKIE_MAX_AGE,
      sameSite: 'lax',
      secure: shouldUseSecureCookies(),
    })
  }

  const isDev =
    process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined

  // Enforced CSP with nonce (overrides the next.config.ts fallback for HTML
  // pages): removes `unsafe-inline` from script-src in production.
  if (!isDev) {
    const enforcedPolicy = buildCspPolicy({ nonce, isDev, reportOnly: false })
    response.headers.set('Content-Security-Policy', enforcedPolicy)
  }

  // Optional Report-Only policy (behind flag) for rollout validation.
  if (isCspNonceReportOnlyEnabled()) {
    const reportOnlyPolicy = buildCspPolicy({ nonce, isDev, reportOnly: true })
    response.headers.set('Content-Security-Policy-Report-Only', reportOnlyPolicy)
  }

  return response
}

export const config = {
  matcher: [
    // Page routes only: exclude API routes, Next internals and static assets.
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}
