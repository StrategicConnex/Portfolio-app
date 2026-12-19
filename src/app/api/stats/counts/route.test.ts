import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GET } from './route'
import { incrementCounter } from '@/features/stats/site-counters'

describe('GET /api/stats/counts', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'countsroute-'))
    vi.stubEnv('SITE_COUNTS_FILE', join(dir, 'counts.json'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('returns zero counts initially', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toEqual({ visits: 0, chat: 0 })
  })

  it('reflects incremented counters', async () => {
    await incrementCounter('visits')
    await incrementCounter('visits')
    await incrementCounter('chat')
    const res = await GET()
    const body = await res.json()
    expect(body).toEqual({ visits: 2, chat: 1 })
  })
})
