/**
 * Registro de vistas de página (visitas generales al sitio).
 *
 * Mismo esquema de almacenamiento que `download-stats.ts`: Upstash Redis REST
 * si está configurado, archivo NDJSON local en dev/self-host. Retención
 * count-based de MAX_EVENTS eventos.
 *
 * El log guarda IP (último salto de x-forwarded-for), país del edge, UA
 * truncado y referrer. Solo se expone en el panel privado.
 */

import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { upstashRest, upstashConfig, isUpstashConfigured } from './upstash-rest'
import { emitSecurityEvent } from '@/lib/security-events'

export interface PageViewEvent {
  /** Ruta visitada, p. ej. `/` o `/recursos`. */
  path: string
  /** ISO timestamp. */
  ts: string
  /** IP del cliente: último salto de `x-forwarded-for`. */
  ip: string
  /** País según el edge (Vercel/Cloudflare), si lo hay. */
  country?: string
  /** User-Agent truncado. */
  ua?: string
  /** Página de origen. */
  ref?: string
}

const REDIS_KEY = 'pageviews:log'
const MAX_EVENTS = 10_000
const DEFAULT_LOG_FILE = join(process.cwd(), '.data', 'visitas.ndjson')

function logFile(): string {
  return process.env.PAGE_VIEW_STATS_FILE ?? DEFAULT_LOG_FILE
}

export const isDurableBackend = isUpstashConfigured

let storageAvailableFlag = true
export function isStorageAvailable(): boolean {
  if (!isUpstashConfigured()) return true
  return storageAvailableFlag
}
export function setStorageAvailable(value: boolean): void {
  storageAvailableFlag = value
}

export async function recordPageView(ev: PageViewEvent): Promise<void> {
  const durable = upstashConfig() !== null
  try {
    const line = JSON.stringify(ev)
    if (durable) {
      try {
        await upstashRest(['RPUSH', REDIS_KEY, line])
        await upstashRest(['LTRIM', REDIS_KEY, -MAX_EVENTS, -1])
        storageAvailableFlag = true
        return
      } catch (err) {
        storageAvailableFlag = false
        console.warn('[page-view-stats] no se pudo registrar la visita:', err)
        emitSecurityEvent('storage_unavailable', { backend: 'redis', op: 'record' })
        return
      }
    }
    const file = logFile()
    await mkdir(dirname(file), { recursive: true })
    await appendFile(file, `${line}\n`, 'utf8')
    try {
      const raw = await readFile(/* turbopackIgnore: true */ file, 'utf8')
      const lines = raw.split('\n')
      if (lines[lines.length - 1] === '') lines.pop()
      if (lines.length > MAX_EVENTS) {
        const kept = lines.slice(-MAX_EVENTS).join('\n') + '\n'
        await writeFile(file, kept, 'utf8')
      }
    } catch {
      // best-effort trim
    }
  } catch (err) {
    if (durable) storageAvailableFlag = false
    console.warn('[page-view-stats] no se pudo registrar la visita:', err)
    emitSecurityEvent('storage_unavailable', { backend: durable ? 'redis' : 'file', op: 'record' })
  }
}

function safeParse(line: string): PageViewEvent | null {
  try {
    const ev = JSON.parse(line) as PageViewEvent
    return ev && typeof ev.path === 'string' && typeof ev.ip === 'string' ? ev : null
  } catch {
    return null
  }
}

export async function readPageViews(limit = 500): Promise<PageViewEvent[]> {
  const take = Math.min(limit, MAX_EVENTS)
  const durable = upstashConfig() !== null
  try {
    if (durable) {
      try {
        const res = (await upstashRest(['LRANGE', REDIS_KEY, -take, -1])) as { result?: string[] }
        storageAvailableFlag = true
        return (res.result ?? []).map(safeParse).filter((e): e is PageViewEvent => e !== null)
      } catch (err) {
        storageAvailableFlag = false
        console.warn('[page-view-stats] no se pudo leer el log:', err)
        emitSecurityEvent('storage_unavailable', { backend: 'redis', op: 'read' })
        return []
      }
    }
    const raw = await readFile(/* turbopackIgnore: true */ logFile(), 'utf8')
    const lines = raw.trim().split('\n').filter(Boolean).slice(-take)
    return lines.map(safeParse).filter((e): e is PageViewEvent => e !== null)
  } catch {
    return []
  }
}

export function countByCountry(events: PageViewEvent[]): { country: string; count: number }[] {
  const counts = new Map<string, number>()
  let unknown = 0
  for (const ev of events) {
    const c = ev.country?.trim().toUpperCase()
    if (c && /^[A-Z]{2}$/.test(c)) counts.set(c, (counts.get(c) ?? 0) + 1)
    else unknown += 1
  }
  return [...counts.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country))
    .concat(unknown > 0 ? [{ country: '??', count: unknown }] : [])
}

export function countByPath(events: PageViewEvent[]): { path: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) counts.set(ev.path, (counts.get(ev.path) ?? 0) + 1)
  return [...counts.entries()]
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
}

export function countByIp(events: PageViewEvent[]): { ip: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) counts.set(ev.ip, (counts.get(ev.ip) ?? 0) + 1)
  return [...counts.entries()]
    .map(([ip, count]) => ({ ip, count }))
    .sort((a, b) => b.count - a.count || a.ip.localeCompare(b.ip))
}