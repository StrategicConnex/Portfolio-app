/**
 * Autenticación del panel privado de descargas (`/estadisticas-privadas`).
 *
 * Modelo: **login único que emite una cookie firmada HMAC-SHA256** en lugar
 * del patrón `?k=<token>` en cada visita — el token en la URL queda en logs
 * de servidor, historial del navegador y referrers; la cookie httpOnly no.
 *
 * - La clave de firma es la misma env `DOWNLOAD_STATS_TOKEN` (no se introduce
 *   ninguna credencial nueva: quien la conoce puede abrir sesión).
 * - El valor de la cookie es `<expiresMs>.<hmac(expiresMs)>` — sin PII, con
 *   expiración verificada en tiempo constante junto con la firma.
 * - Las cookies las establece el route handler `/estadisticas-privadas/sesion`
 *   (GET con `?k=` para automatización, POST del formulario sin JS que vive en
 *   `/estadisticas-privadas/login`); en esta versión de Next ni las páginas ni
 *   el layout pueden setear cookies.
 * - Sin env configurada, todo el subsistema reporta "no configurado" y el
 *   panel sigue respondiendo 404 (la ruta no existe).
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

export const PANEL_COOKIE = 'panel_auth'

/** 30 días — la sesión debe sobrevivir a un uso esporádico del panel. */
export const PANEL_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

/**
 * Fortaleza y rotación del token del panel (política documentada).
 *
 * - Mínimo para que el HMAC no sea trivialmente fuerza-brutable:
 *   PANEL_TOKEN_MIN_LENGTH (16). Por debajo, el panel no existe (404).
 * - Recomendado para producción: PANEL_TOKEN_RECOMMENDED_LENGTH (16). Por
 *   debajo se emite un aviso (best-effort) pero se acepta, para no romper
 *   despliegues existentes.
 * - Rotación: cambiar DOWNLOAD_STATS_TOKEN invalida TODAS las sesiones activas
 *   (la clave HMAC cambia y verifyPanelCookie deja de validarlas). Las sesiones
 *   expiran a los 30 días (PANEL_COOKIE_MAX_AGE). Recomendado rotar cada 90
 *   días o ante sospecha de compromiso. No hay revocación individual de sesión:
 *   para revocar, rotar el token.
 */
export const PANEL_TOKEN_MIN_LENGTH = 16
export const PANEL_TOKEN_RECOMMENDED_LENGTH = 16

export type PanelTokenStrength = 'missing' | 'weak' | 'ok'

/** Fuerza del token configurado (sin efectos secundarios). */
export function panelTokenStrength(token?: string | null): PanelTokenStrength {
  const t = token === undefined ? process.env.DOWNLOAD_STATS_TOKEN : token
  if (!t) return 'missing'
  if (t.length < PANEL_TOKEN_MIN_LENGTH) return 'missing'
  if (t.length < PANEL_TOKEN_RECOMMENDED_LENGTH) return 'weak'
  return 'ok'
}

let warnedWeakToken = false

function panelSecret(): string | null {
  const token = process.env.DOWNLOAD_STATS_TOKEN
  if (!token || token.length < PANEL_TOKEN_MIN_LENGTH) return null
  if (token.length < PANEL_TOKEN_RECOMMENDED_LENGTH && !warnedWeakToken) {
    warnedWeakToken = true
    console.warn(
      `[panel-auth] DOWNLOAD_STATS_TOKEN tiene ${token.length} caracteres; se recomiendan al menos ${PANEL_TOKEN_RECOMMENDED_LENGTH} en producción.`,
    )
  }
  return token
}

/** ¿Hay backend de autenticación configurado? (si no, el panel no existe). */
export function isPanelAuthConfigured(): boolean {
  return panelSecret() !== null
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('hex')
}

/** Comparación en tiempo constante (evita el oráculo de timing). */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/** Genera el valor firmado de la cookie para un nuevo login. */
export function createPanelCookieValue(): string | null {
  const secret = panelSecret()
  if (!secret) return null
  const expires = String(Date.now() + PANEL_COOKIE_MAX_AGE * 1000)
  return `${expires}.${sign(expires, secret)}`
}

/** ¿La cookie provista es válida y no expirada? (tiempo constante). */
export function verifyPanelCookie(value: string | undefined | null): boolean {
  const secret = panelSecret()
  if (!secret || !value) return false
  const dot = value.indexOf('.')
  if (dot <= 0) return false
  const expires = value.slice(0, dot)
  const sig = value.slice(dot + 1)
  if (!/^\d+$/.test(expires) || !/^[0-9a-f]{64}$/.test(sig)) return false
  if (!safeEqual(sign(expires, secret), sig)) return false
  return Number(expires) > Date.now()
}

/** ¿El `?k=`/password provisto coincide con el token? (tiempo constante). */
export function matchesPanelToken(k: string | undefined | null): boolean {
  const secret = panelSecret()
  if (!secret || !k) return false
  return safeEqual(k, secret)
}

/**
 * ¿Hay sesión válida en la cookie del request actual? (Server Component /
 * Route Handler). En tests `next/headers` se mockea.
 */
export async function hasValidPanelSession(): Promise<boolean> {
  const { cookies } = await import('next/headers')
  const store = await cookies()
  return verifyPanelCookie(store.get(PANEL_COOKIE)?.value)
}

/** Opciones de la cookie de sesión (httpOnly: invisible para JS del cliente). */
export function panelCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: PANEL_COOKIE_MAX_AGE,
  }
}
