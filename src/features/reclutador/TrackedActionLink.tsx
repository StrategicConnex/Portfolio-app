'use client'

import type { ReactNode } from 'react'
import { trackRecruiterEvent, type RecruiterEvent } from '@/lib/observability/reclutador'

interface TrackedActionLinkProps {
  href: string
  event: RecruiterEvent
  external?: boolean
  download?: boolean
  className?: string
  children: ReactNode
}

export function TrackedActionLink({
  href,
  event,
  external,
  download,
  className,
  children,
}: TrackedActionLinkProps) {
  return (
    <a
      href={href}
      download={download || undefined}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={className}
      onClick={() => trackRecruiterEvent(event)}
    >
      {children}
    </a>
  )
}