import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { recordPageView, readPageViews, countByCountry, countByPath, countByIp } from './page-view-stats'

describe('page-view-stats', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'pvstats-'))
    vi.stubEnv('PAGE_VIEW_STATS_FILE', join(dir, 'views.ndjson'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('round-trips a recorded page view', async () => {
    await recordPageView({ path: '/recursos', ts: '2026-01-01T00:00:00.000Z', ip: '203.0.113.9', country: 'AR' })
    const events = await readPageViews()
    expect(events).toHaveLength(1)
    expect(events[0].path).toBe('/recursos')
    expect(events[0].country).toBe('AR')
  })

  it('aggregates by country', async () => {
    await recordPageView({ path: '/', ts: 't', ip: '1', country: 'AR' })
    await recordPageView({ path: '/', ts: 't', ip: '2', country: 'AR' })
    await recordPageView({ path: '/', ts: 't', ip: '3', country: 'CL' })
    const agg = countByCountry(await readPageViews())
    expect(agg).toContainEqual({ country: 'AR', count: 2 })
    expect(agg).toContainEqual({ country: 'CL', count: 1 })
  })

  it('aggregates by path', async () => {
    await recordPageView({ path: '/', ts: 't', ip: '1' })
    await recordPageView({ path: '/recursos', ts: 't', ip: '2' })
    await recordPageView({ path: '/', ts: 't', ip: '3' })
    const agg = countByPath(await readPageViews())
    expect(agg).toContainEqual({ path: '/', count: 2 })
    expect(agg).toContainEqual({ path: '/recursos', count: 1 })
  })

  it('aggregates by IP', async () => {
    await recordPageView({ path: '/', ts: 't', ip: '203.0.113.2' })
    await recordPageView({ path: '/', ts: 't', ip: '203.0.113.1' })
    await recordPageView({ path: '/recursos', ts: 't', ip: '203.0.113.2' })
    const agg = countByIp(await readPageViews())
    expect(agg).toEqual([
      { ip: '203.0.113.2', count: 2 },
      { ip: '203.0.113.1', count: 1 },
    ])
  })

  it('returns empty when no log exists', async () => {
    expect(await readPageViews()).toEqual([])
  })
})