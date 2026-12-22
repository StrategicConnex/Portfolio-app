import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const trackRecruiterEvent = vi.hoisted(() => vi.fn())

vi.mock('@/lib/observability/reclutador', () => ({
  trackRecruiterEvent,
}))

import { TrackedActionLink } from './TrackedActionLink'
import PrintButton from './PrintButton'

describe('reclutador analytics wiring', () => {
  beforeEach(() => {
    trackRecruiterEvent.mockReset()
  })

  it('tracks a click on an action link', () => {
    render(
      <TrackedActionLink href="/CV-JuanFelipePalacios.pdf" event="cv" download>
        Descargar CV
      </TrackedActionLink>,
    )
    fireEvent.click(screen.getByRole('link', { name: 'Descargar CV' }))
    expect(trackRecruiterEvent).toHaveBeenCalledWith('cv')
  })

  it('tracks print and opens the browser dialog', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<PrintButton label="Imprimir / Guardar PDF" hint="Abre el diálogo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir / Guardar PDF' }))
    expect(trackRecruiterEvent).toHaveBeenCalledWith('print')
    expect(print).toHaveBeenCalledTimes(1)
    print.mockRestore()
  })
})
