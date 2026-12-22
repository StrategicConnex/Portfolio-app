import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

const store = vi.hoisted(() => ({
  isOpen: true,
  setIsOpen: vi.fn(),
  mode: 'ask',
  persona: 'general',
  setPersona: vi.fn(),
}))

vi.mock('@/features/ask-ai/ask-ai-store', () => ({
  useAskAIStore: () => store,
}))

vi.mock('@/context/LanguageContext', () => ({
  useLanguage: () => ({ language: 'es' }),
}))

vi.mock('framer-motion', async () => {
  const { createMotionMock } = await import('@/test-utils/framer-motion')
  return {
    motion: createMotionMock(['div']),
    AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
  }
})

vi.mock('./AskAIHeader', () => ({
  AskAIHeader: () => <button type="button">Cerrar</button>,
}))

vi.mock('./AskAIPromptInput', () => ({
  AskAIPromptInput: () => <button type="button">Enviar</button>,
}))

vi.mock('./AskAIMessageList', () => ({
  AskAIMessageList: () => <div>Mensajes</div>,
}))

vi.mock('./AskAISourcesSidebar', () => ({
  AskAISourcesSidebar: () => <div>Fuentes</div>,
}))

vi.mock('./hooks/useAskAIChat', () => ({
  useAskAIChat: () => ({
    messages: [],
    input: '',
    expanded: false,
    isLoading: false,
    retrying: false,
    fellBack: false,
    error: null,
    messageCount: 0,
    modelLabel: null,
    handleSubmit: vi.fn(),
    handleSuggestion: vi.fn(),
    handleClear: vi.fn(),
    handleToggleExpand: vi.fn(),
    handleInputChange: vi.fn(),
    stop: vi.fn(),
  }),
}))

import { AskAIPanel } from './AskAIPanel'

describe('AskAIPanel focus trap', () => {
  beforeEach(() => {
    store.isOpen = true
    store.setIsOpen.mockReset()
  })

  it('focuses the first control when it opens', async () => {
    render(<AskAIPanel />)
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cerrar' }))
    })
  })

  it('loops Tab and Shift+Tab inside the dialog', async () => {
    render(<AskAIPanel />)
    const first = screen.getByRole('button', { name: 'Cerrar' })
    const last = screen.getByRole('button', { name: 'Enviar' })
    await waitFor(() => expect(document.activeElement).toBe(first))

    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)

    first.focus()
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('closes on Escape', () => {
    render(<AskAIPanel />)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Cerrar' }), { key: 'Escape' })
    expect(store.setIsOpen).toHaveBeenCalledWith(false)
  })

  it('exposes dialog semantics', () => {
    render(<AskAIPanel />)
    const dialog = screen.getByRole('dialog', { name: 'Panel Tanos AI' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
  })
})
