/**
 * Registro de descargas de la biblioteca (`/recursos/**`).
 *
 * Dos backends, elegidos por entorno (sin dependencias nuevas):
 *
 * 1. **Upstash Redis REST** — si están las env `UPSTASH_REDIS_REST_URL` y
 *    `UPSTASH_REDIS_REST_TOKEN`. Es el camino **durable en Vercel**, donde
 *    el filesystem de la función es de solo lectura y efímero.
 * 2. **Archivo NDJSON local** — `.data/descargas.ndjson` (o `DOWNLOAD_STATS_FILE`).
 *    Vale en dev y en cualquier self-host; en Vercel falla sin drama
 *    (se captura y se avisa por consola) mientras no haya Redis configurado.
 *
 * El log se limita a los últimos 10.000 eventos en ambos backends; el panel
 * privado agrega los contajes sobre ese log.
 */

import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { RECURSO_FILES, type RecursoCat } from '@/data/recursos'
import { upstashRest, upstashConfig, isUpstashConfigured } from './upstash-rest'
import { emitSecurityEvent } from '@/lib/security-events'

export interface DownloadEvent {
  /** Ruta pública del archivo, p. ej. `/recursos/estandares/IEC_62443_resumen.docx`. */
  file: string
  /** ISO timestamp. */
  ts: string
  /** IP del cliente: último salto de `x-forwarded-for` (edge confiable), nunca el primer hop (spoofeable). */
  ip: string
  /** País según el edge (Vercel/Cloudflare), si lo hay. */
  country?: string
  /** User-Agent truncado. */
  ua?: string
  /** Página de origen. */
  ref?: string
}

const TRACKED_EXT = /\.(docx|xlsx|pdf|md|csv|zip)$/i
const REDIS_KEY = 'downloads:log'

/**
 * Retención del log de descargas: se conservan los últimos MAX_EVENTS eventos
 * (count-based). En Redis se aplica con LTRIM; en el backend de archivo se
 * recorta el fichero a las últimas MAX_EVENTS líneas en cada append. No hay
 * TTL temporal: la ventana es por cantidad de eventos, no por fecha.
 *
 * Política de privacidad asociada: el log guarda IP (último salto de
 * x-forwarded-for, el que añade el edge confiable — nunca el primer hop,
 * spoofeable), país de baja resolución, user-agent truncado y referrer. Esa
 * telemetría cruda vive ÚNICAMENTE en este log y en el panel privado
 * `/estadisticas-privadas`; nunca llega a las agregaciones públicas
 * (`/estadisticas`), a los logs del servidor ni a la URL. Sujeta a la misma
 * retención de MAX_EVENTS eventos.
 */
export const MAX_EVENTS = 10_000
export const DOWNLOAD_STATS_MAX_EVENTS = MAX_EVENTS
export const DOWNLOAD_STATS_RETENTION_EVENTS = MAX_EVENTS

/**
 * Solo se registra y redirige rutas saneables bajo `/recursos/` con extensión
 * de documento conocida — nunca sirve archivos por este endpoint, solo redirige.
 */
export function isTrackableFile(f: string | null | undefined): f is string {
  if (!f || !f.startsWith('/recursos/')) return false
  if (f.includes('..') || f.includes('\0')) return false
  return TRACKED_EXT.test(f)
}

/**
 * ¿Backend durable de Redis configurado? (para el aviso del panel).
 */
export const isDurableBackend = isUpstashConfigured

/**
 * Disponibilidad del backend de almacenamiento (best-effort, por instancia).
 * Solo tiene sentido para el backend durable (Redis): en el backend de
 * archivo se asume disponible. Se actualiza en cada operación de lectura/
 * escritura que toca Redis.
 */
let storageAvailableFlag = true

export function isStorageAvailable(): boolean {
  // Sin Redis configurado, el backend de archivo se asume disponible.
  if (!isUpstashConfigured()) return true
  return storageAvailableFlag
}

export function setStorageAvailable(value: boolean): void {
  storageAvailableFlag = value
}

/**
 * Default path is statically scoped under `.data/` so Turbopack only traces
 * that subfolder instead of the whole project (deployment size). The env
 * override remains available for self-hosting.
 */
const DEFAULT_LOG_FILE = join(process.cwd(), '.data', 'descargas.ndjson')

function logFile(): string {
  return process.env.DOWNLOAD_STATS_FILE ?? DEFAULT_LOG_FILE
}

/** Registra un evento. Fire-safe: nunca tira la descarga si falla el log. */
export async function recordDownload(ev: DownloadEvent): Promise<void> {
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
        console.warn('[download-stats] no se pudo registrar la descarga:', err)
        emitSecurityEvent('storage_unavailable', { backend: 'redis', op: 'record' })
        return
      }
    }
    const file = logFile()
    await mkdir(dirname(file), { recursive: true })
    await appendFile(file, `${line}\n`, 'utf8')
    // Retención count-based: recortar el fichero a las últimas MAX_EVENTS
    // líneas para que el almacenamiento no crezca sin límite en self-host.
    try {
      const raw = await readFile(/* turbopackIgnore: true */ file, 'utf8')
      const lines = raw.split('\n')
      if (lines[lines.length - 1] === '') lines.pop()
      if (lines.length > MAX_EVENTS) {
        const kept = lines.slice(-MAX_EVENTS).join('\n') + '\n'
        await writeFile(file, kept, 'utf8')
      }
    } catch {
      // El recorte es best-effort; no rompe la descarga.
    }
  } catch (err) {
    if (durable) storageAvailableFlag = false
    console.warn('[download-stats] no se pudo registrar la descarga:', err)
    emitSecurityEvent('storage_unavailable', { backend: durable ? 'redis' : 'file', op: 'record' })
  }
}

function safeParse(line: string): DownloadEvent | null {
  try {
    const ev = JSON.parse(line) as DownloadEvent
    return ev && typeof ev.file === 'string' && typeof ev.ip === 'string' ? ev : null
  } catch {
    return null
  }
}

/** Últimos eventos (el más reciente al final), de más a menos recientes. */
export async function readRecent(limit = 500): Promise<DownloadEvent[]> {
  const take = Math.min(limit, MAX_EVENTS)
  const durable = upstashConfig() !== null
  try {
    if (durable) {
      try {
        const res = (await upstashRest(['LRANGE', REDIS_KEY, -take, -1])) as { result?: string[] }
        storageAvailableFlag = true
        return (res.result ?? []).map(safeParse).filter((e): e is DownloadEvent => e !== null)
      } catch (err) {
        storageAvailableFlag = false
        console.warn('[download-stats] no se pudo leer el log:', err)
        emitSecurityEvent('storage_unavailable', { backend: 'redis', op: 'read' })
        return []
      }
    }
    // `turbopackIgnore` keeps the runtime path dynamic (env override) without
    // making Turbopack trace the whole project as a static dependency.
    const raw = await readFile(/* turbopackIgnore: true */ logFile(), 'utf8')
    const lines = raw.trim().split('\n').filter(Boolean).slice(-take)
    return lines.map(safeParse).filter((e): e is DownloadEvent => e !== null)
  } catch {
    // Sin log todavía (o FS efímero) — el panel muestra "sin datos".
    return []
  }
}

/** Total de descargas por archivo, ordenado de más a menos descargado. */
export function countByFile(events: DownloadEvent[]): { file: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) counts.set(ev.file, (counts.get(ev.file) ?? 0) + 1)
  return [...counts.entries()]
    .map(([file, count]) => ({ file, count }))
    .sort((a, b) => b.count - a.count || a.file.localeCompare(b.file))
}

const CATEGORY_BY_PATH = new Map<string, RecursoCat>(
  RECURSO_FILES.map((f) => [f.path, f.category]),
)

/** Categoría de volumen de un archivo del log (`/recursos/…` → vol1…project). */
export function categoryForFile(file: string): RecursoCat | 'otros' {
  return CATEGORY_BY_PATH.get(file.replace(/^\//, '')) ?? 'otros'
}

/** Orden fijo de las categorías para las gráficas del panel. */
export const VOLUME_ORDER = [
  'vol1',
  'vol2',
  'vol3',
  'vol4',
  'vol5',
  'standards',
  'project',
] as const satisfies readonly RecursoCat[]

/**
 * Descargas por día calendario (UTC, `YYYY-MM-DD`) de los últimos `days` días,
 * con los días sin eventos en cero para un eje continuo en la gráfica.
 */
export function countByDay(
  events: DownloadEvent[],
  opts: { days?: number; now?: Date } = {},
): { day: string; count: number }[] {
  const days = Math.max(1, opts.days ?? 30)
  const now = opts.now ?? new Date()
  const counts = new Map<string, number>()
  for (const ev of events) {
    const day = ev.ts.slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  const out: { day: string; count: number }[] = []
  const y = now.getUTCFullYear()
  const m = now.getUTCMonth()
  const d = now.getUTCDate()
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(Date.UTC(y, m, d - i)).toISOString().slice(0, 10)
    out.push({ day: key, count: counts.get(key) ?? 0 })
  }
  return out
}

/**
 * Descargas por volumen/categoría en orden fijo (`vol1`…`project` + `otros`),
 * incluyendo las categorías en cero para una gráfica completa.
 */
export function countByVolume(
  events: DownloadEvent[],
): { category: RecursoCat | 'otros'; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) {
    const cat = categoryForFile(ev.file)
    counts.set(cat, (counts.get(cat) ?? 0) + 1)
  }
  const order = [...VOLUME_ORDER, 'otros'] as (RecursoCat | 'otros')[]
  return order.map((category) => ({
    category,
    count: counts.get(category) ?? 0,
  }))
}

/**
 * Descargas por país (código ISO-3166 alpha-2 del edge, p. ej. `AR`).
 *
 * Aislado para la página pública: **nunca** expone la IP ni el user-agent —
 * el país es el único dato geográfico que viaja en el evento y es una
 * agregación de baja resolución. Los eventos sin país van a `??`.
 */
export function countByCountry(events: DownloadEvent[]): { country: string; count: number }[] {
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
