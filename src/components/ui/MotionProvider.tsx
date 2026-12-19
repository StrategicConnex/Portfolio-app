'use client'

import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/**
 * Global Framer Motion policy: honour the OS `prefers-reduced-motion`
 * setting for every motion component (pointer, layout and transform
 * animations). Opacity pulses are guarded per component (Contacto, Hero).
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
