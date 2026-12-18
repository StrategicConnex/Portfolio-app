import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'

const initPosthog = vi.hoisted(() => vi.fn())

vi.mock('@/lib/observability/posthog', () => ({ initPosthog }))

import { ObservabilityProvider } from './ObservabilityProvider'
import { CONSENT_COOKIE, writeConsent } from '@/lib/consent'

function clearConsentCookie() {
  document.cookie = `${CONSENT_COOKIE}=; path=/; max-age=0`
}

describe('ObservabilityProvider consent gate', () => {
  beforeEach(() => {
    clearConsentCookie()
    initPosthog.mockClear()
  })

  it('keeps PostHog off before consent (unknown counts as denied)', () => {
    render(
      <ObservabilityProvider>
        <div />
      </ObservabilityProvider>,
    )

    expect(initPosthog).not.toHaveBeenCalled()
  })

  it('starts PostHog when consent is granted, without a reload', () => {
    render(
      <ObservabilityProvider>
        <div />
      </ObservabilityProvider>,
    )

    act(() => writeConsent('granted'))
    expect(initPosthog).toHaveBeenCalledTimes(1)

    // Idempotent: a second grant event must not re-initialize the SDK.
    act(() => writeConsent('granted'))
    expect(initPosthog).toHaveBeenCalledTimes(1)
  })

  it('never starts PostHog after a rejection', () => {
    render(
      <ObservabilityProvider>
        <div />
      </ObservabilityProvider>,
    )

    act(() => writeConsent('denied'))
    expect(initPosthog).not.toHaveBeenCalled()
  })
})
