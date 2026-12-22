'use client'

import { trackRecruiterEvent } from '@/lib/observability/reclutador'

interface PrintButtonProps {
  label: string
  hint: string
}

export default function PrintButton({ label, hint }: PrintButtonProps) {
  return (
    <>
      <button
        type="button"
        data-print-hide
        aria-describedby="reclutador-print-hint"
        onClick={() => {
          trackRecruiterEvent('print')
          window.print()
        }}
        className="inline-flex cursor-pointer items-center rounded-lg bg-[var(--blue)] px-4 py-2 text-sm font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
      >
        {label}
      </button>
      <span id="reclutador-print-hint" className="sr-only">
        {hint}
      </span>
    </>
  )
}
