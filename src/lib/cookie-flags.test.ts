import { afterEach, describe, expect, it, vi } from 'vitest'
import { secureCookieSuffix, shouldUseSecureCookies } from './cookie-flags'
import { persistLanguage } from './language'
import { persistTheme } from './theme'
import { writeConsent } from './consent'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('cookie hardening flags', () => {
  it('sets Secure only in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    expect(shouldUseSecureCookies()).toBe(true)
    expect(secureCookieSuffix()).toBe(';Secure')

    vi.stubEnv('NODE_ENV', 'development')
    expect(shouldUseSecureCookies()).toBe(false)
    expect(secureCookieSuffix()).toBe('')
  })

  it('appends Secure to the language, theme and consent cookies in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const writes: string[] = []
    const proto = Document.prototype
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'cookie')
    if (descriptor?.set) {
      Object.defineProperty(proto, 'cookie', {
        configurable: true,
        get: descriptor.get,
        set: (value: string) => {
          writes.push(value)
        },
      })
    }
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value)
      },
    })
    try {
      persistLanguage('en')
      persistTheme('dark')
      writeConsent('granted')
      expect(writes).toHaveLength(3)
      for (const cookie of writes) {
        expect(cookie).toContain(';Secure')
        expect(cookie).toContain('SameSite=Lax')
        expect(cookie).not.toContain('HttpOnly')
      }
    } finally {
      if (descriptor) Object.defineProperty(proto, 'cookie', descriptor)
      vi.unstubAllGlobals()
    }
  })
})
