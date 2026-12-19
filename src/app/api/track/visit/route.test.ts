import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { resetRateLimit } from '@/lib/rate-limit'

function makeRequest(headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost:3000/api/track/visit', {
    method: 'POST',
    headers,
  })
}

describe('POST /api/track/visit', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'visitroute-'))
    vi.stubEnv('SITE_COUNTS_FILE', join(dir, 'counts.json'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    resetRateLimit()
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('counts the first visit', async () => {
    const res = await POST(makeRequest({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.ok).toBe(true)
    expect(body.counted).toBe(true)
    expect(body.visits).toBe(1)
  })

  it('does not double-count within the per-client window', async () => {
    await POST(makeRequest({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))
    const res = await POST(makeRequest({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))
    const body = await res.json()
    expect(body.counted).toBe(false)
  })

  it('counts different clients separately', async () => {
    await POST(makeRequest({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))
    const res = await POST(makeRequest({ 'x-forwarded-for': '198.51.100.7, 10.0.0.2' }))
    const body = await res.json()
    expect(body.counted).toBe(true)
  })
})
