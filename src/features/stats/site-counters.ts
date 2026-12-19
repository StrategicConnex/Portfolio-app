/**
 * Contadores globales del sitio: visitas a la página y usos del chatbot.
 *
 * Mismo esquema de backends que `download-stats`: Upstash Redis REST si está
 * configurado (durable en Vercel), archivo JSON local en caso contrario.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { upstashConfig, upstashRest } from './upstash-rest'

export interface SiteCounts {
  visits: number
  chat: number
}

const REDIS_VISITS = 'site:visits'
const REDIS_CHAT = 'site:chat'
const DEFAULT_FILE = join(process.cwd(), '.data', 'site-counts.json')

function countsFile(): string {
  return process.env.SITE_COUNTS_FILE ?? DEFAULT_FILE
}

async function readLocal(): Promise<SiteCounts> {
  try {
    const raw = await readFile(countsFile(), 'utf8')
    const parsed = JSON.parse(raw) as Partial<SiteCounts>
    return {
      visits: Number.isFinite(parsed.visits) ? (parsed.visits as number) : 0,
      chat: Number.isFinite(parsed.chat) ? (parsed.chat as number) : 0,
    }
  } catch {
    return { visits: 0, chat: 0 }
  }
}

async function writeLocal(counts: SiteCounts): Promise<void> {
  const file = countsFile()
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(counts), 'utf8')
}

export async function incrementCounter(kind: 'visits' | 'chat'): Promise<number> {
  const cfg = upstashConfig()
  if (cfg) {
    try {
      const key = kind === 'visits' ? REDIS_VISITS : REDIS_CHAT
      const res = (await upstashRest(['INCR', key])) as { result?: number }
      return typeof res.result === 'number' ? res.result : 0
    } catch {
      // fall through to local
    }
  }
  const counts = await readLocal()
  if (kind === 'visits') counts.visits += 1
  else counts.chat += 1
  await writeLocal(counts).catch(() => {})
  return kind === 'visits' ? counts.visits : counts.chat
}

export async function readCounts(): Promise<SiteCounts> {
  const cfg = upstashConfig()
  if (cfg) {
    try {
      const [v, c] = await Promise.all([
        upstashRest(['GET', REDIS_VISITS]),
        upstashRest(['GET', REDIS_CHAT]),
      ])
      const vr = (v as { result?: string | number | null }).result
      const cr = (c as { result?: string | number | null }).result
      return {
        visits: vr == null ? 0 : Number(vr) || 0,
        chat: cr == null ? 0 : Number(cr) || 0,
      }
    } catch {
      // fall through
    }
  }
  return readLocal()
}
