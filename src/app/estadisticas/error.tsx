'use client'

import { useEffect } from 'react'

import { DegradedStats } from './DegradedStats'

export default function EstadisticasError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error('[estadisticas] error boundary caught:', error)
  }, [error])

  const message = error?.message || 'Error desconocido'

  return (
    <DegradedStats message={message} digest={error?.digest}>
      <button
        onClick={retry}
        className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
        style={{ background: 'var(--gold)', color: '#0a0d12' }}
      >
        Reintentar
      </button>
    </DegradedStats>
  )
}
