import { captureEvent } from './posthog'

export type RecruiterEvent = 'print' | 'cv' | 'linkedin' | 'credly'

/** Sends a recruiter action event through the existing consent-gated analytics. */
export function trackRecruiterEvent(event: RecruiterEvent): void {
  captureEvent(`recruiter_${event}`, { source: 'reclutador' })
}