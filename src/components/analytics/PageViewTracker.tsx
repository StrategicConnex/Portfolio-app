'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Registra una vista de página en `/api/track/page-view` (IP, país del edge,
 * UA, referrer). Fire-and-forget: nunca bloquea la navegación.
 */
export function PageViewTracker() {
  const pathname = usePathname()

  useEffect(() => {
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
  }, [pathname])

  return null
}