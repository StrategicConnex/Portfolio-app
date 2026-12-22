import { describe, it, expect, vi, beforeEach } from 'vitest'

const captureEvent = vi.hoisted(() => vi.fn())

vi.mock('./posthog', () => ({ captureEvent }))

import { trackRecruiterEvent } from './reclutador'

describe('trackRecruiterEvent', () => {
  beforeEach(() => {
    captureEvent.mockReset()
  })

  it.each(['print', 'cv', 'linkedin', 'credly'] as const)(
    'sends the %s event with the recruiter source',
    (event) => {
      trackRecruiterEvent(event)
      expect(captureEvent).toHaveBeenCalledWith(`recruiter_${event}`, {
        source: 'reclutador',
      })
    },
  )
})
