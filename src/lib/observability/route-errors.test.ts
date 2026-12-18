import { describe, expect, it, vi, afterEach } from 'vitest'
import { reportRouteError } from './route-errors'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reportRouteError', () => {
  it('logs a structured JSON line with the route and extra context', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    reportRouteError('/api/contact', new Error('resend down'), { status: 500 })

    expect(errorSpy).toHaveBeenCalledTimes(1)
    const line = JSON.parse(errorSpy.mock.calls[0][0] as string)
    expect(line).toMatchObject({
      evt: 'route_error',
      route: '/api/contact',
      message: 'resend down',
      status: 500,
    })
  })

  it('normalizes non-Error thrown values instead of dropping them', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    reportRouteError('/api/ask-ai', 'unexpected string')

    const line = JSON.parse(errorSpy.mock.calls[0][0] as string)
    expect(line).toMatchObject({ route: '/api/ask-ai', message: 'unexpected string' })
  })

  it('never throws even if console.error fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {
      throw new Error('stderr closed')
    })
    expect(() => reportRouteError('/api/x', new Error('boom'))).not.toThrow()
  })
})
