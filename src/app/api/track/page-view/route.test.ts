import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { resetRateLimit } from '@/lib/rate-limit'

function makeRequest(headers: Record<string, string> = {}, body?: unknown) {
  return new NextRequest('http://localhost:3000/api/track/page-view', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body ?? { path: '/' }),
  })
}

describe('POST /api/track/page-view', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'pvroute-'))
    vi.stubEnv('PAGE_VIEW_STATS_FILE', join(dir, 'views.ndjson'))
    vi.stubEnv('SITE_COUNTS_FILE', join(dir, 'counts.json'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    resetRateLimit()
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('records a page view and returns 204', async () => {
    const res = await POST(makeRequest({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))
    expect(res.status).toBe(204)
  })

  it('rejects non-internal paths with 400', async () => {
    const res = await POST(makeRequest({}, { path: 'https://evil.example/x' }))
    expect(res.status).toBe(400)
  })

  it('rejects path traversal with 400', async () => {
    const res = await POST(makeRequest({}, { path: '/../etc/passwd' }))
    expect(res.status).toBe(400)
  })

  it('rate-limits at 60 requests per minute per client', async () => {
    const ip = { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }
    for (let i = 0; i < 60; i++) {
      const r = await POST(makeRequest(ip))
      expect(r.status).toBe(204)
    }
    const blocked = await POST(makeRequest(ip))
    expect(blocked.status).toBe(429)
  })

  it('counts the visit counter at most once per client per minute', async () => {
    const { readCounts } = await import('@/features/stats/site-counters')
    const ip = { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }
    await POST(makeRequest(ip))
    await POST(makeRequest(ip))
    const counts = await readCounts()
    expect(counts.visits).toBe(1)
  })
})