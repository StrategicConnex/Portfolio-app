import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import React from 'react'

vi.mock('framer-motion', () => ({
  MotionConfig: ({ children, reducedMotion }: { children: React.ReactNode; reducedMotion?: string }) => (
    <div data-testid="motion-config" data-reduced-motion={reducedMotion}>
      {children}
    </div>
  ),
}))

import MotionProvider from './MotionProvider'

describe('MotionProvider', () => {
  it('renders children inside MotionConfig with reducedMotion="user"', () => {
    render(
      <MotionProvider>
        <span>child</span>
      </MotionProvider>,
    )
    expect(screen.getByText('child')).toBeTruthy()
    const cfg = screen.getByTestId('motion-config')
    expect(cfg.getAttribute('data-reduced-motion')).toBe('user')
  })
})
