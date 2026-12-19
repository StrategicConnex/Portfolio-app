import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from './proxy'
import { PANEL_COOKIE, createPanelCookieValue } from '@/features/stats/panel-auth'

const TOKEN = 'test-token-secret'

function request(path: string, headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost${path}`, { headers })
}

function panelRequest(path: string, headers: Record<string, string> = {}) {
  return request(path, { cookie: `${PANEL_COOKIE}=${createPanelCookieValue()!}`, ...headers })
}

function isRewriteTo404(response: Response) {
  return (response.headers.get('x-middleware-rewrite') ?? '').includes('/__panel-no-existe')
}

function isNext(response: Response) {
  return response.headers.get('x-middleware-next') === '1'
}

describe('proxy — private stats panel gate', () => {
  beforeEach(() => {
    vi.stubEnv('DOWNLOAD_STATS_TOKEN', TOKEN)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('rewrites an unauthenticated exact path to a 404 route', () => {
    const res = proxy(request('/estadisticas-privadas'))
    expect(isRewriteTo404(res)).toBe(true)
  })

  it('rewrites an invalid session cookie to a 404 route', () => {
    const res = proxy(
      request('/estadisticas-privadas', { cookie: `${PANEL_COOKIE}=invalid.value` }),
    )
    expect(isRewriteTo404(res)).toBe(true)
  })

  it('lets a valid signed session cookie through', () => {
    const res = proxy(panelRequest('/estadisticas-privadas'))
    expect(isNext(res)).toBe(true)
  })

  it('redirects the legacy valid ?k= token to /sesion with 307', () => {
    const res = proxy(request(`/estadisticas-privadas?k=${TOKEN}`))
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe(
      `http://localhost/estadisticas-privadas/sesion?k=${TOKEN}`,
    )
  })

  it('rewrites an invalid ?k= token to a 404 route', () => {
    const res = proxy(request('/estadisticas-privadas?k=wrong-token'))
    expect(isRewriteTo404(res)).toBe(true)
  })

  it('does not gate /estadisticas-privadas/login', () => {
    const res = proxy(request('/estadisticas-privadas/login'))
    expect(isNext(res)).toBe(true)
  })

  it('lets the request through when panel auth is not configured', () => {
    vi.stubEnv('DOWNLOAD_STATS_TOKEN', '')
    const res = proxy(request('/estadisticas-privadas'))
    expect(isNext(res)).toBe(true)
  })
})

describe('proxy — functional preference cookies', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('marks language and theme cookies Secure in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const res = proxy(request('/'))
    const cookies = res.headers.getSetCookie()
    const lang = cookies.find((c) => c.startsWith('portfolio_lang='))
    const theme = cookies.find((c) => c.startsWith('portfolio_theme='))
    expect(lang).toBeDefined()
    expect(theme).toBeDefined()
    for (const cookie of [lang!, theme!]) {
      expect(cookie).toContain('; Secure')
      expect(cookie).toContain('; Path=/')
      expect(cookie).toMatch(/SameSite=lax/i)
      expect(cookie).not.toContain('HttpOnly')
    }
  })

  it('does not force Secure outside production (plain HTTP dev)', () => {
    vi.stubEnv('NODE_ENV', 'development')
    const res = proxy(request('/'))
    const cookies = res.headers.getSetCookie()
    const lang = cookies.find((c) => c.startsWith('portfolio_lang='))
    expect(lang).toBeDefined()
    expect(lang).not.toContain('Secure')
  })
})
