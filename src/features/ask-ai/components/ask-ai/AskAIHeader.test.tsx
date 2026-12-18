import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AskAIHeader } from './AskAIHeader'

function renderHeader(overrides: Partial<React.ComponentProps<typeof AskAIHeader>> = {}) {
  const props = {
    onClose: vi.fn(),
    onToggleExpand: vi.fn(),
    onClear: vi.fn(),
    expanded: false,
    isLoading: false,
    messageCount: 2,
    language: 'es' as const,
    mode: 'ask',
    persona: 'general' as const,
    onPersonaChange: vi.fn(),
    ...overrides,
  }
  render(<AskAIHeader {...props} />)
  return props
}

describe('AskAIHeader persona selector', () => {
  it('exposes an accessible selector with the active persona', () => {
    renderHeader({ persona: 'soc' })
    const select = screen.getByLabelText('Persona de respuesta') as HTMLSelectElement
    expect(select.value).toBe('soc')
    expect(select.options).toHaveLength(4)
    expect(screen.getByRole('option', { name: 'Analista SOC' })).toBeDefined()
  })

  it('reports the chosen persona to the store', () => {
    const { onPersonaChange } = renderHeader()
    fireEvent.change(screen.getByLabelText('Persona de respuesta'), {
      target: { value: 'redteam' },
    })
    expect(onPersonaChange).toHaveBeenCalledWith('redteam')
    expect(onPersonaChange).toHaveBeenCalledTimes(1)
  })

  it('localizes the label and the options in English', () => {
    renderHeader({ language: 'en', persona: 'ciso' })
    const select = screen.getByLabelText('Response persona') as HTMLSelectElement
    expect(select.value).toBe('ciso')
    expect(screen.getByRole('option', { name: 'Executive CISO' })).toBeDefined()
    expect(screen.getByRole('option', { name: 'Educational red team' })).toBeDefined()
  })
})
