import { NextResponse } from 'next/server'
import { getSiemFeedData } from '@/lib/siem-feed'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'

/** Feed SIEM agregado en tiempo real (Abuse.ch Feodo Tracker + DShield/SANS ISC). */

/** Presupuesto total de la ruta: si los feeds no responden a tiempo se degrada rápido. */
const TOTAL_BUDGET_MS = 10_000

/** Solicitudes por minuto y cliente (el dashboard sondea cada 30 s). */
const RATE_LIMIT_PER_MIN = 60

/** TTL de la caché a nivel de ruta: coincide con el payload (30 s). */
const ROUTE_CACHE_TTL_MS = 30_000

interface RouteCacheEntry {
  payload: unknown
  expiresAt: number
}

let routeCache: RouteCacheEntry | null = null

/** Limpia la caché de ruta (para tests). */
export function resetSiemFeedRouteCache(): void {
  routeCache = null
}

function degraded() {
  return NextResponse.json({
    logs: [],
    lastUpdated: new Date().toISOString(),
    source: 'Agregación en tiempo real: Abuse.ch Feodo Tracker + DShield (SANS ISC)',
    usingLiveData: false,
    summary: { critical: 0, alert: 0, warn: 0, info: 0, c2Unique: 0, targetedPorts: 0, scanReports: 0 },
    attackers: [],
    ports: [],
    malware: [],
    // Ninguna fuente aportó datos en ESTA respuesta. Se declara, no se inventa.
    feedsStatus: { feodo: 'unavailable' as const, dshield: 'unavailable' as const },
    cacheTtlSeconds: { feodo: 60, dshield: 300, payload: 30 },
  })
}

export async function GET(request: Request) {
  const now = Date.now()

  // Cache hit: sirve el payload cacheado. Se aplica rate limit también en
  // cache hit para evitar lecturas ilimitadas del caché (F-05); el coste es
  // un INCR en Redis (o en memoria) por petición.
  if (routeCache && routeCache.expiresAt > now) {
    const limit = await checkRateLimit(`siem-feed:${getClientId(request)}`, RATE_LIMIT_PER_MIN)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(limit.resetIn / 1000)),
            'Cache-Control': 'no-store',
          },
        },
      )
    }
    return NextResponse.json(routeCache.payload)
  }

  // Cache miss: aplica rate limit antes de hacer trabajo caro.
  const limit = await checkRateLimit(`siem-feed:${getClientId(request)}`, RATE_LIMIT_PER_MIN)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(limit.resetIn / 1000)),
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  let budgetTimer: ReturnType<typeof setTimeout> | undefined
  const budget = new Promise<never>((_, reject) => {
    budgetTimer = setTimeout(
      () => reject(new Error('siem-feed: time budget exceeded')),
      TOTAL_BUDGET_MS,
    )
  })

  try {
    const data = await Promise.race([getSiemFeedData(), budget])
    routeCache = { payload: data, expiresAt: Date.now() + ROUTE_CACHE_TTL_MS }
    return NextResponse.json(data)
  } catch {
    // Feed lento o caído: degradar rápido dejando claro que no hubo datos,
    // sin fingir un stream simulado. No se cachea el degradado.
    return degraded()
  } finally {
    if (budgetTimer) clearTimeout(budgetTimer)
  }
}
