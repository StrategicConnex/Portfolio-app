'use client'

import { useEffect } from 'react'

import { DegradedStats } from './DegradedStats'

export default function EstadisticasError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[estadisticas] error boundary caught:', error)
  }, [error])

  const message = error?.message || 'Error desconocido'

  return (
    <DegradedStats message={message} digest={error?.digest}>
      <button
        onClick={reset}
        className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        style={{ background: 'var(--gold)', color: '#0a0d12' }}
      >
        Reintentar
      </button>
    </DegradedStats>
  )
}
