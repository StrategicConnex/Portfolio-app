import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/**
 * The compaction route calls the provider server-side, so the seam to mock is
 * the `ai` SDK's `generateText`. The route, the free-only pool, the transcript
 * builder and the prompt assembly all run for real.
 */
const mocks = vi.hoisted(() => ({
  generateText: vi.fn(),
}))

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>()
  return { ...actual, generateText: mocks.generateText }
})

import { POST } from './route'
import { resetRateLimit } from '@/lib/rate-limit'
import { setTelemetryTransport } from '@/features/ask-ai/lib/telemetry'

const ORIGINAL_KEY = process.env.OPENROUTER_API_KEY
const ORIGINAL_POOL = process.env.OPENROUTER_MODEL_POOL

const MESSAGES = [
  {
    role: 'user',
    parts: [{ type: 'text', text: '¿Qué es IEC 62443?' }],
  },
  {
    role: 'assistant',
    parts: [
      { type: 'text', text: 'Es el estándar de ciberseguridad industrial.' },
      { type: 'tool-generateReport' },
    ],
    metadata: { sources: [{ title: 'IEC 62443-4-2' }] },
  },
]

function makeRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/ask-ai/compact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function validBody(overrides: Record<string, unknown> = {}) {
  return { language: 'es', messages: MESSAGES, ...overrides }
}

beforeEach(() => {
  process.env.OPENROUTER_API_KEY = 'test-key'
  resetRateLimit()
  mocks.generateText.mockReset()
  mocks.generateText.mockResolvedValue({ text: '  Resumen con IEC 62443 y DShield.  ' })
  setTelemetryTransport({ emit: () => {} })
})

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.OPENROUTER_API_KEY
  else process.env.OPENROUTER_API_KEY = ORIGINAL_KEY
  if (ORIGINAL_POOL === undefined) delete process.env.OPENROUTER_MODEL_POOL
  else process.env.OPENROUTER_MODEL_POOL = ORIGINAL_POOL
  setTelemetryTransport(null)
})

describe('POST /api/ask-ai/compact — summary generation', () => {
  it('returns the model summary and uses the first free model', async () => {
    const res = await POST(makeRequest(validBody()))
    expect(res.status).toBe(200)

    const json = (await res.json()) as { summary: string; modelId: string }
    expect(json.summary).toBe('Resumen con IEC 62443 y DShield.')
    expect(json.modelId).toBe('nvidia/nemotron-3-super-120b-a12b:free')

    const call = mocks.generateText.mock.calls[0][0] as {
      system: string
      prompt: string
      maxOutputTokens: number
    }
    expect(call.system).toContain('Conservá, literalmente cuando sea posible')
    expect(call.system).toContain('CVE/KEV')
    expect(call.system).toContain('fuentes citadas')
    expect(call.prompt).toContain('Conversación a compactar:')
    expect(call.prompt).toContain('USER: ¿Qué es IEC 62443?')
    expect(call.prompt).toContain('ASSISTANT: Es el estándar de ciberseguridad industrial.')
    expect(call.prompt).toContain('[tools: tool-generateReport]')
    expect(call.maxOutputTokens).toBe(500)
  })

  it('writes the system prompt in English for en', async () => {
    const res = await POST(makeRequest(validBody({ language: 'en' })))
    expect(res.status).toBe(200)

    const call = mocks.generateText.mock.calls[0][0] as { system: string; prompt: string }
    expect(call.system).toContain('Preserve, verbatim where possible')
    expect(call.system).toContain('source names')
    expect(call.prompt).toContain('Conversation to compact:')
    expect(call.prompt).not.toContain('Conversación a compactar:')
  })

  it('folds the previous summary into the prompt', async () => {
    const res = await POST(
      makeRequest(validBody({ previousSummary: 'El usuario preguntó por el SIEM.' })),
    )
    expect(res.status).toBe(200)

    const call = mocks.generateText.mock.calls[0][0] as { prompt: string }
    expect(call.prompt).toContain('Resumen previo (integralo):')
    expect(call.prompt).toContain('El usuario preguntó por el SIEM.')
  })

  it('caps the returned summary at the storage limit', async () => {
    mocks.generateText.mockResolvedValue({ text: 'x'.repeat(3000) })
    const res = await POST(makeRequest(validBody()))
    const json = (await res.json()) as { summary: string }
    expect(json.summary.length).toBe(2000)
  })

  it('falls back to the next free model when one fails', async () => {
    mocks.generateText
      .mockRejectedValueOnce(new Error('429 rate limit'))
      .mockResolvedValueOnce({ text: 'Resumen del segundo modelo.' })

    const res = await POST(makeRequest(validBody()))
    expect(res.status).toBe(200)
    expect(mocks.generateText).toHaveBeenCalledTimes(2)
    expect(((await res.json()) as { modelId: string }).modelId).toBe('openai/gpt-oss-20b:free')
  })

  it('fails with 503 when every model fails or answers empty', async () => {
    mocks.generateText
      .mockResolvedValueOnce({ text: '   ' })
      .mockRejectedValueOnce(new Error('upstream down'))
      .mockRejectedValueOnce(new Error('upstream down'))

    const res = await POST(makeRequest(validBody()))
    expect(res.status).toBe(503)
    expect(mocks.generateText).toHaveBeenCalledTimes(3)
  })
})

describe('POST /api/ask-ai/compact — validation and limits', () => {
  it('rejects an invalid body with 400', async () => {
    const res = await POST(makeRequest('{not json'))
    expect(res.status).toBe(400)
    expect(mocks.generateText).not.toHaveBeenCalled()
  })

  it('rejects an unknown language with 400', async () => {
    const res = await POST(makeRequest(validBody({ language: 'fr' })))
    expect(res.status).toBe(400)
    expect(mocks.generateText).not.toHaveBeenCalled()
  })

  it('rejects more than 40 messages with 400', async () => {
    const many = Array.from({ length: 41 }, () => MESSAGES[0])
    const res = await POST(makeRequest(validBody({ messages: many })))
    expect(res.status).toBe(400)
    expect(mocks.generateText).not.toHaveBeenCalled()
  })

  it('rejects a chunk with no text to compact', async () => {
    const res = await POST(
      makeRequest(validBody({ messages: [{ role: 'assistant', parts: [{ type: 'reasoning' }] }] })),
    )
    expect(res.status).toBe(400)
    expect(mocks.generateText).not.toHaveBeenCalled()
  })

  it('returns 500 when the provider key is missing', async () => {
    delete process.env.OPENROUTER_API_KEY
    const res = await POST(makeRequest(validBody()))
    expect(res.status).toBe(500)
    expect(mocks.generateText).not.toHaveBeenCalled()
  })

  it('refuses to spend: a paid-only pool answers 503 without calling the model', async () => {
    process.env.OPENROUTER_MODEL_POOL = 'google/gemini-3.6-flash,anthropic/claude-sonnet-5'
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(makeRequest(validBody()))
      expect(res.status).toBe(503)
      expect(mocks.generateText).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })

  it('rate-limits compactions at 6 per minute', async () => {
    for (let i = 0; i < 6; i++) {
      expect((await POST(makeRequest(validBody()))).status).toBe(200)
    }
    const limited = await POST(makeRequest(validBody()))
    expect(limited.status).toBe(429)
    expect(limited.headers.get('Retry-After')).toBeTruthy()
  })
})

describe('POST /api/ask-ai/compact — telemetry', () => {
  it('emits ask_ai_history_compacted with the fold size', async () => {
    const events: Array<[string, Record<string, unknown>]> = []
    setTelemetryTransport({ emit: (name, props) => events.push([name, props]) })

    const res = await POST(
      makeRequest(validBody({ previousSummary: 'Resumen previo.' })),
    )
    expect(res.status).toBe(200)

    const event = events.find(([name]) => name === 'ask_ai_history_compacted')
    expect(event).toBeDefined()
    expect(event![1]).toMatchObject({
      modelId: 'nvidia/nemotron-3-super-120b-a12b:free',
      messages: 2,
      truncated: false,
      hadPreviousSummary: true,
      locale: 'es',
    })
    expect(typeof event![1].summaryChars).toBe('number')
  })

  it('caps an oversized summary and flags truncated: true in telemetry', async () => {
    const events: Array<[string, Record<string, unknown>]> = []
    setTelemetryTransport({ emit: (name, props) => events.push([name, props]) })
    mocks.generateText.mockResolvedValue({ text: 'x'.repeat(2500) })

    const res = await POST(makeRequest(validBody()))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { summary: string }
    expect(body.summary).toHaveLength(2000)

    const event = events.find(([name]) => name === 'ask_ai_history_compacted')
    expect(event![1]).toMatchObject({ summaryChars: 2000, truncated: true })
  })

  it('emits ask_ai_error when every model fails', async () => {
    const events: Array<[string, Record<string, unknown>]> = []
    setTelemetryTransport({ emit: (name, props) => events.push([name, props]) })
    mocks.generateText.mockRejectedValue(new Error('upstream down'))

    await POST(makeRequest(validBody()))

    const error = events.find(([name]) => name === 'ask_ai_error')
    expect(error![1]).toMatchObject({ stage: 'compaction', status: 503, locale: 'es' })
  })
})
