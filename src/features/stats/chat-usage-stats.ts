/**
 * Registro de uso del chatbot (IP, país del edge, UA). Mismo esquema de
 * almacenamiento que `page-view-stats`: Upstash Redis REST si está
 * configurado, archivo NDJSON local en dev/self-host. Retención count-based.
 */

import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { upstashRest, upstashConfig, isUpstashConfigured } from './upstash-rest'

export interface ChatUsageEvent {
  ts: string
  ip: string
  country?: string
  ua?: string
}

const REDIS_KEY = 'chatusage:log'
const MAX_EVENTS = 10_000
const DEFAULT_LOG_FILE = join(process.cwd(), '.data', 'chat-usage.ndjson')

function logFile(): string {
  return process.env.CHAT_USAGE_STATS_FILE ?? DEFAULT_LOG_FILE
}

export async function recordChatUsage(ev: ChatUsageEvent): Promise<void> {
  const durable = upstashConfig() !== null
  try {
    const line = JSON.stringify(ev)
    if (durable) {
      try {
        await upstashRest(['RPUSH', REDIS_KEY, line])
        await upstashRest(['LTRIM', REDIS_KEY, -MAX_EVENTS, -1])
        return
      } catch {
        // fall through to local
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
  } catch {
    // best-effort; never throw
  }
}

function safeParse(line: string): ChatUsageEvent | null {
  try {
    const ev = JSON.parse(line) as ChatUsageEvent
    return ev && typeof ev.ip === 'string' ? ev : null
  } catch {
    return null
  }
}

export async function readChatUsage(limit = 500): Promise<ChatUsageEvent[]> {
  const take = Math.min(limit, MAX_EVENTS)
  const durable = upstashConfig() !== null
  try {
    if (durable) {
      try {
        const res = (await upstashRest(['LRANGE', REDIS_KEY, -take, -1])) as { result?: string[] }
        return (res.result ?? []).map(safeParse).filter((e): e is ChatUsageEvent => e !== null)
      } catch {
        return []
      }
    }
    const raw = await readFile(/* turbopackIgnore: true */ logFile(), 'utf8')
    const lines = raw.trim().split('\n').filter(Boolean).slice(-take)
    return lines.map(safeParse).filter((e): e is ChatUsageEvent => e !== null)
  } catch {
    return []
  }
}

export function countChatByCountry(events: ChatUsageEvent[]): { country: string; count: number }[] {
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

export function countChatByIp(events: ChatUsageEvent[]): { ip: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const ev of events) counts.set(ev.ip, (counts.get(ev.ip) ?? 0) + 1)
  return [...counts.entries()]
    .map(([ip, count]) => ({ ip, count }))
    .sort((a, b) => b.count - a.count || a.ip.localeCompare(b.ip))
}