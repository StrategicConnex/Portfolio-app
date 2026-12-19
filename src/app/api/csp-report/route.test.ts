import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from './route'
import { resetRateLimit } from '@/lib/rate-limit'

const cspObject = {
  'document-uri': 'https://juanpalacios.vercel.app/',
  referrer: '',
  'blocked-uri': 'inline',
  'violated-directive': 'script-src',
  'effective-directive': 'script-src',
  'original-policy': "default-src 'self'",
  disposition: 'report',
  'status-code': 200,
  'script-sample': '',
}

const cspBody = JSON.stringify({ 'csp-report': cspObject })

function cspRequest(
  body: string,
  init: { headers?: Record<string, string> } = {},
): Request {
  return new Request('http://localhost:3000/api/csp-report', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...init.headers },
    body,
  })
}

beforeEach(() => {
  resetRateLimit()
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
})

describe('POST /api/csp-report', () => {
  it('returns 204 with an empty body and logs the violation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(cspRequest(cspBody))
      expect(res.status).toBe(204)
      expect(await res.text()).toBe('')
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('returns 204 (never 500) on malformed JSON', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const res = await POST(cspRequest('{not json'))
      expect(res.status).toBe(204)
      expect(await res.text()).toBe('')
    } finally {
      error.mockRestore()
    }
  })

  it('rejects a declared body larger than 8 KiB without logging', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(
        cspRequest(cspBody, { headers: { 'content-length': '9000' } }),
      )
      expect(res.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('rejects a body larger than 8 KiB without logging', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const huge = JSON.stringify({ 'csp-report': { ...cspObject, referrer: 'x'.repeat(9000) } })
      const res = await POST(cspRequest(huge))
      expect(res.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('ignores non-JSON content types without logging', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(cspRequest(cspBody, { headers: { 'content-type': 'text/plain' } }))
      expect(res.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('accepts application/csp-report', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(
        cspRequest(cspBody, { headers: { 'content-type': 'application/csp-report' } }),
      )
      expect(res.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('ignores payloads without a csp-report object', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const res = await POST(cspRequest(JSON.stringify({ hello: 'world' })))
      expect(res.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('truncates logged fields to 500 chars', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const long = 'a'.repeat(900)
      const res = await POST(
        cspRequest(
          JSON.stringify({
            'csp-report': { ...cspObject, 'script-sample': long, 'blocked-uri': long },
          }),
        ),
      )
      expect(res.status).toBe(204)
      const logged = JSON.parse(warn.mock.calls[0][0] as string) as Record<string, unknown>
      expect((logged.scriptSample as string).length).toBe(500)
      expect((logged.blockedUri as string).length).toBe(500)
    } finally {
      warn.mockRestore()
    }
  })

  it('drops reports once the 60/min per-client limit is exhausted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      for (let i = 0; i < 60; i++) {
        const res = await POST(cspRequest(cspBody))
        expect(res.status, `iter ${i}`).toBe(204)
      }
      const blocked = await POST(cspRequest(cspBody))
      expect(blocked.status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(62)
    } finally {
      warn.mockRestore()
    }
  })
})

describe('GET /api/csp-report', () => {
  it('returns 204 with an empty body', async () => {
    const res = await GET()
    expect(res.status).toBe(204)
    expect(await res.text()).toBe('')
  })
})
