'use client'

import { useEffect } from 'react'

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
    <main
      id="main-content"
      className="min-h-screen bg-[var(--bg)] px-4 pt-28 pb-20 sm:px-6"
    >
      <div className="mx-auto max-w-5xl">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[4px] text-[var(--blue)]">
          Sistema degradado
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Estadísticas no disponibles
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Ocurrió un error al cargar las métricas. La causa real se registró en el servidor.
        </p>
        <pre
          className="mt-6 overflow-x-auto rounded-2xl border border-[var(--surface-border)] bg-[var(--card)] p-4 text-xs text-foreground"
          data-testid="estadisticas-error-cause"
        >
          {message}
        </pre>
        {error?.digest ? (
          <p className="mt-4 font-mono text-[10px] tracking-wider text-muted-foreground">
            DIGEST {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={retry}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
            style={{ background: 'var(--gold)', color: '#0a0d12' }}
          >
            Reintentar
          </button>
        </div>
      </div>
    </main>
  )
}
