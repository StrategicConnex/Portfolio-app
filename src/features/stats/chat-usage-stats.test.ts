import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  recordChatUsage,
  readChatUsage,
  countChatByCountry,
  countChatByIp,
} from './chat-usage-stats'

describe('chat-usage-stats', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'chatusage-'))
    vi.stubEnv('CHAT_USAGE_STATS_FILE', join(dir, 'chat-usage.ndjson'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('round-trips a recorded chat usage event', async () => {
    await recordChatUsage({
      ts: '2026-01-01T00:00:00.000Z',
      ip: '203.0.113.9',
      country: 'AR',
      ua: 'test-agent',
    })
    const events = await readChatUsage()
    expect(events).toHaveLength(1)
    expect(events[0].ip).toBe('203.0.113.9')
    expect(events[0].country).toBe('AR')
  })

  it('aggregates by country and groups unknown countries', async () => {
    await recordChatUsage({ ts: 't', ip: '1', country: 'AR' })
    await recordChatUsage({ ts: 't', ip: '2', country: 'ar' })
    await recordChatUsage({ ts: 't', ip: '3', country: 'CL' })
    await recordChatUsage({ ts: 't', ip: '4' })
    const agg = countChatByCountry(await readChatUsage())
    expect(agg).toContainEqual({ country: 'AR', count: 2 })
    expect(agg).toContainEqual({ country: 'CL', count: 1 })
    expect(agg).toContainEqual({ country: '??', count: 1 })
  })

  it('aggregates by IP with descending counts', async () => {
    await recordChatUsage({ ts: 't', ip: '203.0.113.2' })
    await recordChatUsage({ ts: 't', ip: '203.0.113.1' })
    await recordChatUsage({ ts: 't', ip: '203.0.113.2' })
    const agg = countChatByIp(await readChatUsage())
    expect(agg).toEqual([
      { ip: '203.0.113.2', count: 2 },
      { ip: '203.0.113.1', count: 1 },
    ])
  })

  it('returns empty when no log exists', async () => {
    expect(await readChatUsage()).toEqual([])
  })
})
