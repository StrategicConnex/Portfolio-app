import { NextResponse } from 'next/server'
import { getThreatIntelSnapshot } from '@/features/threat-intel/server'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'

/** Requests per minute and client (the dashboard polls the snapshot). */
const RATE_LIMIT_PER_MIN = 60

/**
 * Inteligencia de amenazas en vivo (transporte HTTP).
 *
 * Toda la lógica de datos (fuentes, caché, coalesce, degradación) vive en
 * `src/features/threat-intel/server.ts` — la misma implementación que consume
 * la tool `getThreatIntel` del copilot, de modo que panel, API y chatbot
 * reportan exactamente los mismos eventos (source única de verdad).
 *
 * El JSON de respuesta conserva el contrato público histórico: mismas claves,
 * mismos estados por fuente y mismos TTLs.
 */
export async function GET(request: Request) {
  const limit = await checkRateLimit(
    `threat-intel:${getClientId(request)}`,
    RATE_LIMIT_PER_MIN,
  )
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, Math.ceil(limit.resetIn / 1000))),
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  const snapshot = await getThreatIntelSnapshot()

  return NextResponse.json({
    events: snapshot.events,
    lastUpdated: snapshot.generatedAt,
    /** 'live' = IPs reales geolocalizadas; 'degraded' = muestra sin atribución. */
    dataSource: snapshot.dataSource,
    geolocatedCount: snapshot.geolocatedCount,
    sources: ['DShield (SANS ISC)', 'CISA KEV', 'ipwho.is (respaldo de geolocalización)'],
    /**
     * Estado real de cada fuente. La interfaz se apoya en esto para no
     * afirmar que hay datos de un feed que no respondió.
     */
    sourceStatus: snapshot.sourceStatus,
    /** TTLs aplicados, para que el comportamiento de caché sea auditable. */
    cacheTtlSeconds: snapshot.cacheTtlSeconds,
  })
}
