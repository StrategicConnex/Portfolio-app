'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { readConsent, subscribeConsent, type ConsentState } from '@/lib/consent'

/**
 * Registra una vista de página en `/api/track/page-view` (IP, país del edge,
 * UA, referrer), solo cuando el visitante aceptó analytics (M-05). Fire-and-
 * forget: nunca bloquea la navegación.
 */
export function PageViewTracker() {
  const pathname = usePathname()
  const [consent, setConsent] = useState<ConsentState>('unknown')

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(readConsent())
    return subscribeConsent(setConsent)
  }, [])

  useEffect(() => {
    if (consent !== 'granted') return
    if (typeof window === 'undefined') return
    const path = pathname || '/'
    const ref = document.referrer || undefined
    fetch('/api/track/page-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, ref }),
      keepalive: true,
    }).catch(() => {
      // best-effort; never surface to the user
    })
  }, [consent, pathname])

  return null
}