import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

const store = vi.hoisted(() => ({ isOpen: false, setIsOpen: vi.fn() }))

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

import { AskAILauncher } from './AskAILauncher'

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', {
    value,
    writable: true,
    configurable: true,
  })
  fireEvent.scroll(window)
}

function launcherButton(container: HTMLElement) {
  return container.querySelector('button[aria-label="Tanos AI"]')
}

describe('AskAILauncher', () => {
  beforeEach(() => {
    store.isOpen = false
    store.setIsOpen.mockReset()
    window.localStorage.clear()
    Object.defineProperty(window, 'scrollY', {
      value: 0,
      writable: true,
      configurable: true,
    })
  })

  it('hides on any downward scroll, including slow scrolling', () => {
    const { container } = render(<AskAILauncher />)
    const button = launcherButton(container)
    expect(button).not.toBeNull()

    setScrollY(100)
    expect(button!.parentElement?.getAttribute('aria-hidden')).toBe('true')

    setScrollY(101)
    expect(button!.parentElement?.getAttribute('aria-hidden')).toBe('true')
  })

  it('shows again when scrolling up', () => {
    const { container } = render(<AskAILauncher />)
    const button = launcherButton(container)

    setScrollY(200)
    expect(button!.parentElement?.getAttribute('aria-hidden')).toBe('true')

    setScrollY(150)
    expect(button!.parentElement?.getAttribute('aria-hidden')).toBe('false')
  })

  it('blurs the button before hiding it', () => {
    const { container } = render(<AskAILauncher />)
    const button = launcherButton(container) as HTMLButtonElement
    button.focus()
    expect(document.activeElement).toBe(button)

    setScrollY(120)
    expect(document.activeElement).not.toBe(button)
  })

  it('dismisses and restores the launcher using localStorage', () => {
    const { container } = render(<AskAILauncher />)
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar asistente Tanos' }))

    expect(window.localStorage.getItem('tanos-launcher-dismissed')).toBe('1')
    expect(launcherButton(container)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar asistente Tanos' }))
    expect(window.localStorage.getItem('tanos-launcher-dismissed')).toBeNull()
    expect(launcherButton(container)).not.toBeNull()
  })

  it('returns focus to the launcher when the chat closes', async () => {
    store.isOpen = true
    const { container, rerender } = render(<AskAILauncher />)
    expect(launcherButton(container)).toBeNull()

    store.isOpen = false
    rerender(<AskAILauncher />)
    await waitFor(() => {
      expect(document.activeElement).toBe(launcherButton(container))
    })
  })

  it('opens with Alt+T and exposes dialog attributes', () => {
    const { container } = render(<AskAILauncher />)
    const button = launcherButton(container)
    expect(button?.getAttribute('aria-haspopup')).toBe('dialog')
    expect(button?.getAttribute('aria-expanded')).toBe('false')

    fireEvent.keyDown(window, { key: 't', altKey: true })
    expect(store.setIsOpen).toHaveBeenCalledWith(true)
  })
})
