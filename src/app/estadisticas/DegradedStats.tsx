import React from 'react'

// Degraded UI shared by the public stats page and its segment error boundary.
// Kept presentational (no hooks) so it can render in both Server and Client
// contexts.

type DegradedStatsProps = {
  message: string
  stack?: string
  digest?: string
  children?: React.ReactNode
}

export function DegradedStats({ message, stack, digest, children }: DegradedStatsProps) {
  return (
    <main id="main-content" className="min-h-screen bg-[var(--bg)] px-4 pt-28 pb-20 sm:px-6">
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
          {stack ? `\n\n${stack}` : ''}
        </pre>
        {digest ? (
          <p className="mt-4 font-mono text-[10px] tracking-wider text-muted-foreground">
            DIGEST {digest}
          </p>
        ) : null}
        {children ? <div className="mt-6 flex items-center gap-3">{children}</div> : null}
      </div>
    </main>
  )
}

