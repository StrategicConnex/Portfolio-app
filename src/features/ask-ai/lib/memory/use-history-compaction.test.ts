import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useHistoryCompaction } from './use-history-compaction'
import { loadCompaction, saveCompaction } from './compaction'

function message(role: string, text: string, metadata?: unknown) {
  return { role, parts: [{ type: 'text', text }], metadata }
}

function conversation(count: number) {
  return Array.from({ length: count }, (_, index) => {
    // The third assistant message cites a source, so the fold must carry it.
    if (index === 7) {
      return message('assistant', 'm7', { sources: [{ title: 'CISA KEV' }] })
    }
    return message(index % 2 === 0 ? 'user' : 'assistant', `m${index}`)
  })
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

function okResponse(summary: string) {
  return { ok: true, json: async () => ({ summary, modelId: 'test-model:free' }) }
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.stubGlobal('localStorage', createMockStorage())
  fetchMock = vi.fn().mockResolvedValue(okResponse('Resumen del tramo'))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useHistoryCompaction', () => {
  it('starts with no compaction', () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    expect(result.current.compaction).toBeNull()
  })

  it('does not call the endpoint below the threshold', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    let compacted = true
    await act(async () => {
      compacted = await result.current.maybeCompact(conversation(10))
    })
    expect(compacted).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('summarizes the folded tail and stores the sources it cited', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    let compacted = false
    await act(async () => {
      compacted = await result.current.maybeCompact(conversation(15))
    })

    expect(compacted).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/ask-ai/compact')
    const body = JSON.parse(init.body as string)
    expect(body.language).toBe('es')
    expect(body.messages).toHaveLength(8)
    expect(body.previousSummary).toBeUndefined()

    expect(result.current.compaction).toMatchObject({
      summary: 'Resumen del tramo',
      coveredCount: 8,
      sources: [{ title: 'CISA KEV' }],
    })
    expect(loadCompaction()).toEqual(result.current.compaction)
  })

  it('folds the previous summary into the next compaction', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    await act(async () => {
      await result.current.maybeCompact(conversation(15))
    })
    fetchMock.mockResolvedValue(okResponse('Resumen ampliado'))

    await act(async () => {
      await result.current.maybeCompact(conversation(24))
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const body = JSON.parse(fetchMock.mock.calls[1][1].body as string)
    expect(body.previousSummary).toBe('Resumen del tramo')
    expect(body.messages).toHaveLength(10)
    expect(result.current.compaction?.coveredCount).toBe(18)
    expect(result.current.compaction?.summary).toBe('Resumen ampliado')
  })

  it('keeps the previous compaction when the endpoint fails', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    await act(async () => {
      await result.current.maybeCompact(conversation(15))
    })
    const previous = result.current.compaction

    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) })
    let compacted = true
    await act(async () => {
      compacted = await result.current.maybeCompact(conversation(24))
    })

    expect(compacted).toBe(false)
    expect(result.current.compaction).toEqual(previous)
  })

  it('survives a network error without losing the previous summary', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    fetchMock.mockRejectedValue(new Error('offline'))
    let compacted = true
    await act(async () => {
      compacted = await result.current.maybeCompact(conversation(15))
    })
    expect(compacted).toBe(false)
    expect(result.current.compaction).toBeNull()
  })

  it('restores the stored compaction on mount', () => {
    saveCompaction({
      summary: 'Resumen persistido',
      sources: [{ title: 'IEC 62443-4-2' }],
      coveredCount: 9,
      updatedAt: '2026-10-25T10:00:00.000Z',
    })
    const { result } = renderHook(() => useHistoryCompaction('es'))
    expect(result.current.compaction?.summary).toBe('Resumen persistido')
  })

  it('discards a stale offset instead of trimming the live thread', async () => {
    saveCompaction({
      summary: 'Resumen viejo',
      sources: [],
      coveredCount: 40,
      updatedAt: '2026-10-25T10:00:00.000Z',
    })
    const { result } = renderHook(() => useHistoryCompaction('es'))

    await act(async () => {
      await result.current.maybeCompact(conversation(15))
    })

    // Re-folded from scratch: the whole visible thread is the fold source.
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.messages).toHaveLength(8)
    expect(body.previousSummary).toBeUndefined()
    expect(result.current.compaction?.coveredCount).toBe(8)
  })

  it('clears the stored compaction on reset', async () => {
    const { result } = renderHook(() => useHistoryCompaction('es'))
    await act(async () => {
      await result.current.maybeCompact(conversation(15))
    })
    expect(loadCompaction()).not.toBeNull()

    act(() => result.current.reset())
    expect(result.current.compaction).toBeNull()
    expect(loadCompaction()).toBeNull()
  })
})
