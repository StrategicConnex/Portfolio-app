import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { incrementCounter, readCounts } from './site-counters'

describe('site-counters', () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'sitecounters-'))
    vi.stubEnv('SITE_COUNTS_FILE', join(dir, 'counts.json'))
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it('starts at zero', async () => {
    expect(await readCounts()).toEqual({ visits: 0, chat: 0 })
  })

  it('increments visits independently of chat', async () => {
    expect(await incrementCounter('visits')).toBe(1)
    expect(await incrementCounter('visits')).toBe(2)
    expect(await incrementCounter('chat')).toBe(1)
    expect(await readCounts()).toEqual({ visits: 2, chat: 1 })
  })

  it('increments chat independently', async () => {
    expect(await incrementCounter('chat')).toBe(1)
    expect(await incrementCounter('chat')).toBe(2)
    expect(await readCounts()).toEqual({ visits: 0, chat: 2 })
  })
})
