import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  COMPACTION_THRESHOLD_MESSAGES,
  KEEP_RECENT_MESSAGES,
  MAX_COMPACTED_SOURCES,
  MAX_COMPACTED_SUMMARY_CHARS,
  clampCoveredCount,
  clearCompaction,
  collectCitedSources,
  compactRequest,
  foldableMessages,
  loadCompaction,
  mergeCompaction,
  reconcileCompaction,
  saveCompaction,
  shouldCompact,
  toCompactRequestMessage,
  type HistoryCompaction,
} from './compaction'

const STORAGE_KEY = 'ask-ai-compaction'

function message(role: string, text: string, metadata?: unknown) {
  return { role, parts: [{ type: 'text', text }], metadata }
}

/** Alternating user/assistant conversation of `count` messages. */
function conversation(count: number) {
  return Array.from({ length: count }, (_, index) =>
    message(index % 2 === 0 ? 'user' : 'assistant', `m${index}`),
  )
}

function compaction(overrides: Partial<HistoryCompaction> = {}): HistoryCompaction {
  return {
    summary: 'Resumen previo.',
    sources: [{ title: 'IEC 62443-4-2' }],
    coveredCount: 9,
    updatedAt: '2026-10-25T10:00:00.000Z',
    ...overrides,
  }
}

function createMockStorage() {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { store = {} },
    get length() { return Object.keys(store).length },
    key: (i: number) => Object.keys(store)[i] ?? null,
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createMockStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('shouldCompact', () => {
  it('triggers every 15 unfolded messages', () => {
    expect(COMPACTION_THRESHOLD_MESSAGES).toBe(15)
    expect(shouldCompact(14, 0)).toBe(false)
    expect(shouldCompact(15, 0)).toBe(true)
    // 15 more messages beyond the folded prefix trigger the next fold.
    expect(shouldCompact(23, 9)).toBe(false)
    expect(shouldCompact(24, 9)).toBe(true)
  })
})

describe('foldableMessages', () => {
  it('folds the oldest turns and keeps at least the last six verbatim', () => {
    const messages = conversation(15)
    const { foldable, coveredCount } = foldableMessages(messages, 0)
    // The six-from-the-end boundary lands on an assistant message, so the kept
    // window starts at the previous user turn instead of splitting the pair.
    expect(coveredCount).toBe(8)
    expect(foldable).toHaveLength(8)
    expect(foldable[0]).toBe(messages[0])
    // The kept window starts with a user message and keeps ≥ 6 messages.
    expect(messages[coveredCount].role).toBe('user')
    expect(messages.slice(coveredCount).length).toBeGreaterThanOrEqual(KEEP_RECENT_MESSAGES)
  })

  it('backs up to the previous user turn instead of splitting a pair', () => {
    const messages = conversation(15)
    // Assistant turns at 7, 8 and 9: the boundary walks back to the user at 6.
    messages[8] = message('assistant', 'extra assistant')
    const { foldable, coveredCount } = foldableMessages(messages, 0)
    expect(messages[coveredCount].role).toBe('user')
    expect(coveredCount).toBe(6)
    expect(foldable).toHaveLength(6)
  })

  it('folds only the new tail when a prefix is already covered', () => {
    const messages = conversation(24)
    const { foldable, coveredCount } = foldableMessages(messages, 9)
    expect(coveredCount).toBe(18)
    expect(foldable[0]).toBe(messages[9])
    expect(foldable).toHaveLength(9)
  })

  it('returns nothing to fold when the thread is within the kept window', () => {
    const messages = conversation(5)
    const { foldable, coveredCount } = foldableMessages(messages, 0)
    expect(foldable).toEqual([])
    expect(coveredCount).toBe(0)
  })
})

describe('clampCoveredCount / reconcileCompaction', () => {
  it('clamps invalid offsets into range', () => {
    expect(clampCoveredCount(Number.NaN, 10)).toBe(0)
    expect(clampCoveredCount(-3, 10)).toBe(0)
    expect(clampCoveredCount(4.7, 10)).toBe(4)
    expect(clampCoveredCount(99, 10)).toBe(10)
  })

  it('discards a compaction that no longer matches the visible thread', () => {
    expect(reconcileCompaction(null, 20)).toBeNull()
    expect(reconcileCompaction(compaction({ coveredCount: 0 }), 20)).toBeNull()
    expect(reconcileCompaction(compaction({ coveredCount: 40 }), 20)).toBeNull()
    expect(reconcileCompaction(compaction({ summary: '   ' }), 20)).toBeNull()
    expect(reconcileCompaction(compaction({ coveredCount: 9 }), 20)).not.toBeNull()
  })
})

describe('mergeCompaction', () => {
  it('caps the summary and the union of sources', () => {
    const merged = mergeCompaction(
      compaction({ sources: [{ title: 'CISA KEV' }] }),
      'x'.repeat(MAX_COMPACTED_SUMMARY_CHARS + 50),
      18,
      [{ title: 'cisa kev' }, { title: 'DShield (SANS ISC)' }],
      new Date('2026-10-25T12:00:00.000Z'),
    )
    expect(merged.summary.length).toBe(MAX_COMPACTED_SUMMARY_CHARS)
    expect(merged.coveredCount).toBe(18)
    expect(merged.sources.map((s) => s.title)).toEqual(['CISA KEV', 'DShield (SANS ISC)'])
    expect(merged.updatedAt).toBe('2026-10-25T12:00:00.000Z')
  })

  it('bounds the number of carried sources', () => {
    const many = Array.from({ length: MAX_COMPACTED_SOURCES + 5 }, (_, i) => ({ title: `s${i}` }))
    expect(mergeCompaction(null, 'resumen', 9, many).sources).toHaveLength(MAX_COMPACTED_SOURCES)
  })
})

describe('collectCitedSources', () => {
  it('keeps the source titles cited by assistant messages, deduplicated', () => {
    const sources = collectCitedSources([
      message('user', 'hola', { sources: [{ title: 'ignored' }] }),
      message('assistant', 'a', { sources: [{ title: 'DShield (SANS ISC)' }, { title: 42 }] }),
      message('assistant', 'b', { sources: [{ title: 'dshield (sans isc)' }, { title: 'CISA KEV' }] }),
      message('assistant', 'c'),
    ])
    expect(sources).toEqual([{ title: 'DShield (SANS ISC)' }, { title: 'CISA KEV' }])
  })
})

describe('compactRequest', () => {
  it('sends the full history when nothing is folded', () => {
    const messages = conversation(10)
    expect(compactRequest(messages, null)).toEqual({ messages })
    expect(compactRequest(messages, compaction({ coveredCount: 0 }))).toEqual({ messages })
  })

  it('uploads only the unfolded tail plus the summary and its sources', () => {
    const messages = conversation(15)
    const request = compactRequest(messages, compaction({ coveredCount: 9 }))
    expect(request.messages).toHaveLength(6)
    expect(request.messages[0]).toBe(messages[9])
    expect(request.historySummary).toBe('Resumen previo.')
    expect(request.historySources).toEqual([{ title: 'IEC 62443-4-2' }])
  })

  it('falls back to the full history when the offset covers everything', () => {
    const messages = conversation(4)
    expect(compactRequest(messages, compaction({ coveredCount: 4 }))).toEqual({ messages })
  })
})

describe('toCompactRequestMessage', () => {
  it('keeps text and tool parts only, capped', () => {
    const stripped = toCompactRequestMessage({
      role: 'assistant',
      parts: [
        { type: 'text', text: 'y'.repeat(5000) },
        { type: 'tool-getThreatIntel' },
        { type: 'reasoning' },
      ],
      metadata: { sources: [{ title: 'dropped' }] },
    })
    expect(stripped.parts).toHaveLength(2)
    expect(stripped.parts[0]).toEqual({ type: 'text', text: 'y'.repeat(4000) })
    expect(stripped.parts[1]).toEqual({ type: 'tool-getThreatIntel' })
  })
})

describe('compaction persistence', () => {
  it('round-trips a compaction', () => {
    const state = compaction()
    saveCompaction(state)
    expect(loadCompaction()).toEqual(state)
  })

  it('returns null for corrupt or incomplete storage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadCompaction()).toBeNull()
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ summary: 'x' }))
    expect(loadCompaction()).toBeNull()
  })

  it('caps a stored summary and drops malformed sources', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        summary: 'z'.repeat(MAX_COMPACTED_SUMMARY_CHARS + 100),
        coveredCount: 9,
        sources: [{ title: 'CISA KEV' }, { title: 1 }, null],
        updatedAt: '2026-10-25T10:00:00.000Z',
      }),
    )
    const loaded = loadCompaction()!
    expect(loaded.summary.length).toBe(MAX_COMPACTED_SUMMARY_CHARS)
    expect(loaded.sources).toEqual([{ title: 'CISA KEV' }])
  })

  it('clears the stored compaction', () => {
    saveCompaction(compaction())
    clearCompaction()
    expect(loadCompaction()).toBeNull()
  })
})
