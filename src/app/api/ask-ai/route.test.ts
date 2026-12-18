import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

/**
 * The route's outbound call to OpenRouter happens server-side (inside the
 * Next.js process), so a browser-level `page.route` cannot intercept it. The
 * clean seam to mock the provider is the `ai` SDK: `streamText` is replaced
 * here, while the route, the RAG retrieval and the system-prompt builder run
 * for real. The assertions verify the RAG payload that reaches the model.
 */
const mocks = vi.hoisted(() => ({
  streamText: vi.fn(),
  convertToModelMessages: vi.fn(async (messages: unknown[]) => messages),
}))

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>()
  return {
    ...actual,
    streamText: mocks.streamText,
    convertToModelMessages: mocks.convertToModelMessages,
  }
})

import { POST } from './route'
import { resetRateLimit } from '@/lib/rate-limit'
import { askAiTools } from '@/features/ask-ai/lib/tools/registry'
import { setTelemetryTransport, type AskAiTelemetryTransport } from '@/features/ask-ai/lib/telemetry'

const ORIGINAL_KEY = process.env.OPENROUTER_API_KEY

/** A real SSE payload so the pool's `ensureStreamStarts` validation passes. */
const MOCK_STREAM = 'data: {"type":"text-delta","delta":"mocked stream"}\n\n'

function makeRequest(
  messages: unknown[],
  lang = 'es',
  mode = 'ask',
  extraBody: Record<string, unknown> = {},
): Request {
  return new Request(`http://localhost:3000/api/ask-ai?lang=${lang}&mode=${mode}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages, ...extraBody }),
  })
}

function userMessage(text: string): unknown[] {
  return [{ role: 'user', parts: [{ type: 'text', text }] }]
}

/** The mocked model call options captured by streamText. */
function lastCall(): { system?: string; tools?: unknown; maxOutputTokens?: number } {
  const calls = mocks.streamText.mock.calls
  expect(calls.length).toBeGreaterThan(0)
  return calls[calls.length - 1][0] as { system?: string; tools?: unknown; maxOutputTokens?: number }
}

// Keep the route's telemetry events silent by default (each suite that cares
// installs its own collecting transport).
const silentTransport: AskAiTelemetryTransport = { emit: () => {} }

beforeEach(() => {
  process.env.OPENROUTER_API_KEY = 'test-key'
  resetRateLimit()
  mocks.streamText.mockReset()
  mocks.streamText.mockImplementation(() => ({
    toUIMessageStreamResponse: () => new Response(MOCK_STREAM, { status: 200 }),
  }))
  setTelemetryTransport(silentTransport)
})

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.OPENROUTER_API_KEY
  else process.env.OPENROUTER_API_KEY = ORIGINAL_KEY
  setTelemetryTransport(null)
})

describe('POST /api/ask-ai — RAG context in the system prompt', () => {
  it('injects the Spanish RAG context for a Spanish query', async () => {
    const res = await POST(makeRequest(userMessage('¿Qué es IEC 62443?')))
    expect(res.status).toBe(200)
    expect(await res.text()).toBe(MOCK_STREAM)

    const { system } = lastCall()
    expect(system).toBeDefined()
    // Language + mode header of the system prompt
    expect(system).toContain('EL USUARIO ESTÁ NAVEGANDO EN: ES')
    expect(system).toContain('MODO ACTIVO: ASK')
    // The RAG context block carries the retrieved source verbatim
    expect(system).toContain('[FUENTE: IEC 62443-4-2]')
    // The "available sources" list names the same source
    expect(system).toContain('Fuentes disponibles para esta consulta:')
    expect(system).toContain('IEC 62443-4-2')
  })

  it('injects the English RAG context for an English query', async () => {
    const res = await POST(makeRequest(userMessage('PMP certification'), 'en'))
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain('EL USUARIO ESTÁ NAVEGANDO EN: EN')
    expect(system).toContain('Portfolio context (use these sources as factual references):')
    // Per-locale corpus (C2): the EN query retrieves the EN certifications entry
    expect(system).toContain('[FUENTE: Main Certifications]')
    expect(system).toContain('Available sources for this query:')
    expect(system).toContain('Main Certifications')
  })

  it('omits the RAG block when the query has no retrieval signal', async () => {
    // All stop words → no query tokens → empty retrieval
    const res = await POST(makeRequest(userMessage('el la y de en')))
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain('EL USUARIO ESTÁ NAVEGANDO EN: ES')
    expect(system).not.toContain('[FUENTE:')
    expect(system).not.toContain('Fuentes disponibles para esta consulta:')
  })

  it('forwards the mode flag and the passive analysis tools to the model', async () => {
    await POST(makeRequest(userMessage('hola'), 'es', 'analyze'))

    const call = lastCall()
    expect(call.system).toContain('MODO ACTIVO: ANALYZE')
    expect(call.maxOutputTokens).toBe(4096)

    const tools = call.tools as Record<string, unknown> | undefined
    expect(tools).toBeDefined()
    for (const name of ['dnsAnalyzer', 'sslChecker', 'httpHeadersAnalyzer', 'whoisLookup', 'techStackDetector', 'portAnalyzer']) {
      expect(tools![name]).toBeDefined()
    }
    for (const name of ['getThreatIntel', 'searchLibrary', 'generateReport']) {
      expect(tools![name]).toBeDefined()
    }
    // The tools are wrapped for telemetry (`withToolTelemetry`), so identity
    // differs — the surface (names, descriptions, schemas) must match.
    expect(Object.keys(tools!)).toEqual(Object.keys(askAiTools))
    for (const [name, tool] of Object.entries(askAiTools)) {
      expect(tools![name]).toMatchObject({
        description: tool.description,
        inputSchema: tool.inputSchema,
      })
    }
  })

  it('enforces the free-only pool: drops paid entries from the configured pool', async () => {
    const original = process.env.OPENROUTER_MODEL_POOL
    process.env.OPENROUTER_MODEL_POOL = 'inclusionai/ling-3.0-flash:free,google/gemini-3.6-flash'
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(makeRequest(userMessage('hola')))
      expect(res.status).toBe(200)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('google/gemini-3.6-flash'))
    } finally {
      warn.mockRestore()
      if (original === undefined) delete process.env.OPENROUTER_MODEL_POOL
      else process.env.OPENROUTER_MODEL_POOL = original
    }
  })

  it('fails closed with 503 when every configured model is paid (never spends)', async () => {
    const original = process.env.OPENROUTER_MODEL_POOL
    process.env.OPENROUTER_MODEL_POOL = 'google/gemini-3.6-flash,anthropic/claude-sonnet-5'
    try {
      const res = await POST(makeRequest(userMessage('hola')))
      expect(res.status).toBe(503)
      expect(mocks.streamText).not.toHaveBeenCalled()
    } finally {
      if (original === undefined) delete process.env.OPENROUTER_MODEL_POOL
      else process.env.OPENROUTER_MODEL_POOL = original
    }
  })

  it('excludes skipModels from the pool so an auto-retry lands on another model', async () => {
    const original = process.env.OPENROUTER_MODEL_POOL
    process.env.OPENROUTER_MODEL_POOL =
      'inclusionai/ling-3.0-flash:free,google/gemma-4-31b-it:free'
    try {
      const res = await POST(
        makeRequest(userMessage('hola'), 'es', 'ask', {
          skipModels: ['inclusionai/ling-3.0-flash:free'],
        }),
      )
      expect(res.status).toBe(200)
    } finally {
      if (original === undefined) delete process.env.OPENROUTER_MODEL_POOL
      else process.env.OPENROUTER_MODEL_POOL = original
    }
  })

  it('returns 503 when every pool model is skipped', async () => {
    const original = process.env.OPENROUTER_MODEL_POOL
    process.env.OPENROUTER_MODEL_POOL =
      'inclusionai/ling-3.0-flash:free,google/gemma-4-31b-it:free'
    try {
      const res = await POST(
        makeRequest(userMessage('hola'), 'es', 'ask', {
          skipModels: [
            'inclusionai/ling-3.0-flash:free',
            'google/gemma-4-31b-it:free',
          ],
        }),
      )
      expect(res.status).toBe(503)
      expect(mocks.streamText).not.toHaveBeenCalled()
    } finally {
      if (original === undefined) delete process.env.OPENROUTER_MODEL_POOL
      else process.env.OPENROUTER_MODEL_POOL = original
    }
  })

  it('rejects an invalid skipModels payload with 400', async () => {
    const res = await POST(
      new Request('http://localhost:3000/api/ask-ai?lang=es', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: userMessage('hola'), skipModels: 'not-an-array' }),
      }),
    )
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects an invalid JSON body with 400', async () => {
    const res = await POST(
      new Request('http://localhost:3000/api/ask-ai?lang=es', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{invalid json',
      }),
    )
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects an unknown lang query param with 400', async () => {
    const res = await POST(makeRequest(userMessage('hola'), 'zz'))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects an unknown mode query param with 400', async () => {
    const res = await POST(makeRequest(userMessage('hola'), 'es', 'chat'))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects more than 50 messages with 400', async () => {
    const messages = Array.from({ length: 51 }, (_, i) => ({
      role: 'user',
      parts: [{ type: 'text', text: String(i) }],
    }))
    const res = await POST(makeRequest(messages))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects a message with an invalid role with 400', async () => {
    const res = await POST(makeRequest([{ role: 'root', parts: [{ type: 'text', text: 'hola' }] }]))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })
})

describe('POST /api/ask-ai — memory context', () => {
  it('forwards the memory context into the system prompt', async () => {
    const memoryContext = '\nConversaciones anteriores:\n- IEC 62443: El usuario preguntó: "IEC 62443".\n'
    const res = await POST(makeRequest(userMessage('¿Qué es IEC 62443?'), 'es', 'ask', { memoryContext }))
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain('Conversaciones anteriores:')
    expect(system).toContain('- IEC 62443: El usuario preguntó: "IEC 62443".')
    // The RAG block is still there — memory is additive background, not a replacement
    expect(system).toContain('[FUENTE: IEC 62443-4-2]')
  })

  it('rejects an empty messages array with 400 (zod min)', async () => {
    const memoryContext = '\nPast conversations:\n- PMP: User asked: "PMP certification?".\n'
    const res = await POST(
      new Request('http://localhost:3000/api/ask-ai?lang=en', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: [], memoryContext }),
      }),
    )
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects an oversized memory context with 400 (zod cap)', async () => {
    const oversized = 'x'.repeat(3001)
    const res = await POST(makeRequest(userMessage('hola'), 'es', 'ask', { memoryContext: oversized }))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('accepts a memory context at the cap boundary', async () => {
    const atCap = 'x'.repeat(3000)
    const res = await POST(makeRequest(userMessage('hola'), 'es', 'ask', { memoryContext: atCap }))
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain(atCap)
  })
})

describe('POST /api/ask-ai — compacted history', () => {
  it('injects the fold summary and the sources it cited', async () => {
    const res = await POST(
      makeRequest(userMessage('¿y el feed del SIEM?'), 'es', 'ask', {
        historySummary: 'El usuario preguntó por IEC 62443 y se citó IEC 62443-4-2.',
        historySources: [{ title: 'IEC 62443-4-2' }, { title: 'CISA KEV' }],
      }),
    )
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain('Contexto compactado de ESTA conversación')
    expect(system).toContain('El usuario preguntó por IEC 62443 y se citó IEC 62443-4-2.')
    expect(system).toContain('Fuentes citadas en esa parte: IEC 62443-4-2, CISA KEV.')
  })

  it('omits the block when the request carries no summary', async () => {
    const res = await POST(makeRequest(userMessage('hola')))
    expect(res.status).toBe(200)
    expect(lastCall().system).not.toContain('Contexto compactado de ESTA conversación')
  })

  it('rejects a summary over the storage cap with 400', async () => {
    const res = await POST(
      makeRequest(userMessage('hola'), 'es', 'ask', { historySummary: 'x'.repeat(2001) }),
    )
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('rejects more than 20 compacted sources with 400', async () => {
    const historySources = Array.from({ length: 21 }, (_, i) => ({ title: `source-${i}` }))
    const res = await POST(
      makeRequest(userMessage('hola'), 'es', 'ask', {
        historySummary: 'Resumen.',
        historySources,
      }),
    )
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })
})

describe('POST /api/ask-ai — response persona', () => {
  function personaRequest(persona: string, lang = 'es'): Request {
    return new Request(
      `http://localhost:3000/api/ask-ai?lang=${lang}&mode=ask&persona=${persona}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: userMessage('analiza el feed del SIEM') }),
      },
    )
  }

  it('defaults to the general persona when the param is absent', async () => {
    const res = await POST(makeRequest(userMessage('hola')))
    expect(res.status).toBe(200)
    expect(lastCall().system).toContain('PERSONA ACTIVA: GENERAL')
  })

  it('forwards the CISO persona into the system prompt', async () => {
    const res = await POST(personaRequest('ciso'))
    expect(res.status).toBe(200)

    const { system } = lastCall()
    expect(system).toContain('PERSONA ACTIVA: CISO')
    expect(system).toContain('PERSONA ACTIVA — CISO EJECUTIVO')
    expect(system).toContain('riesgo residual')
  })

  it('forwards the SOC and red team personas per language', async () => {
    expect((await POST(personaRequest('soc', 'en'))).status).toBe(200)
    expect(lastCall().system).toContain('ACTIVE PERSONA — SOC ANALYST')

    expect((await POST(personaRequest('redteam'))).status).toBe(200)
    expect(lastCall().system).toContain('PERSONA ACTIVA — RED TEAM EDUCATIVO')
  })

  it('rejects an unknown persona with 400 before calling the model', async () => {
    const res = await POST(personaRequest('hacker'))
    expect(res.status).toBe(400)
    expect(mocks.streamText).not.toHaveBeenCalled()
  })

  it('tags telemetry with the active persona', async () => {
    const events: Array<[string, Record<string, unknown>]> = []
    setTelemetryTransport({ emit: (name, props) => events.push([name, props]) })

    const res = await POST(personaRequest('soc'))
    expect(res.status).toBe(200)

    const rag = events.find(([name]) => name === 'ask_ai_rag_retrieved')
    expect(rag![1]).toMatchObject({ locale: 'es', mode: 'ask', persona: 'soc' })
  })

  it('re-derives a valid persona in the outer 500 catch', async () => {
    const events: Array<[string, Record<string, unknown>]> = []
    setTelemetryTransport({ emit: (name, props) => events.push([name, props]) })
    mocks.convertToModelMessages.mockRejectedValueOnce(new Error('boom'))
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const res = await POST(personaRequest('soc'))
      expect(res.status).toBe(500)

      const errorEvent = events.find(([name]) => name === 'ask_ai_error')
      expect(errorEvent![1]).toMatchObject({ stage: 'route', status: 500, persona: 'soc' })
      expect(errorLog).toHaveBeenCalled()
    } finally {
      errorLog.mockRestore()
    }
  })
})

describe('POST /api/ask-ai — telemetry events', () => {
  let events: Array<[string, Record<string, unknown>]>

  beforeEach(() => {
    events = []
    setTelemetryTransport({
      emit: (name, props) => events.push([name, props]),
    })
  })

  it('emits ask_ai_rag_retrieved and ask_ai_stream_started on success', async () => {
    const res = await POST(makeRequest(userMessage('¿Qué es IEC 62443?'), 'es', 'ask'))
    expect(res.status).toBe(200)

    const rag = events.find(([n]) => n === 'ask_ai_rag_retrieved')
    expect(rag).toBeDefined()
    expect(rag![1]).toMatchObject({
      topK: 5,
      locale: 'es',
      mode: 'ask',
    })
    expect(rag![1].matched).toBeGreaterThan(0)
    expect(Array.isArray(rag![1].sourceTypes)).toBe(true)
    expect(typeof rag![1].queryHash).toBe('string')
    expect(typeof rag![1].latencyMs).toBe('number')

    const started = events.find(([n]) => n === 'ask_ai_stream_started')
    expect(started).toBeDefined()
    // First model of the curated default pool — no fallback happened.
    expect(started![1]).toMatchObject({ modelId: 'nvidia/nemotron-3-super-120b-a12b:free', attemptIndex: 1, locale: 'es' })
  })

  it('emits ask_ai_stream_completed with token usage when the stream finishes', async () => {
    mocks.streamText.mockImplementation((opts: { onFinish?: (event: unknown) => void }) => {
      queueMicrotask(() =>
        opts.onFinish?.({
          usage: { promptTokens: 12, completionTokens: 8, totalTokens: 20 },
          finishReason: 'stop',
        }),
      )
      return { toUIMessageStreamResponse: () => new Response(MOCK_STREAM, { status: 200 }) }
    })

    const res = await POST(makeRequest(userMessage('hola')))
    expect(res.status).toBe(200)

    await vi.waitFor(() =>
      expect(events.some(([n]) => n === 'ask_ai_stream_completed')).toBe(true),
    )
    const completed = events.find(([n]) => n === 'ask_ai_stream_completed')
    expect(completed![1]).toMatchObject({
      modelId: 'nvidia/nemotron-3-super-120b-a12b:free',
      attemptIndex: 1,
      tokensIn: 12,
      tokensOut: 8,
      totalTokens: 20,
      finishReason: 'stop',
    })
  })

  it('emits ask_ai_error when the whole pool fails (503)', async () => {
    const original = process.env.OPENROUTER_MODEL_POOL
    process.env.OPENROUTER_MODEL_POOL = 'google/gemini-3.6-flash,anthropic/claude-sonnet-5'
    try {
      const res = await POST(makeRequest(userMessage('hola')))
      expect(res.status).toBe(503)
    } finally {
      if (original === undefined) delete process.env.OPENROUTER_MODEL_POOL
      else process.env.OPENROUTER_MODEL_POOL = original
    }

    const error = events.find(([n]) => n === 'ask_ai_error')
    expect(error).toBeDefined()
    expect(error![1]).toMatchObject({ stage: 'model-pool', status: 503, locale: 'es', mode: 'ask' })
    expect(typeof error![1].providerError).toBe('string')
  })
})
