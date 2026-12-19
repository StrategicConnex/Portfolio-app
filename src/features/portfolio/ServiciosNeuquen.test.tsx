import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import ServiciosNeuquen from './ServiciosNeuquen'

const mockT = vi.fn((key: string) => key)

vi.mock('@/context/LanguageContext', () => ({
  useLanguage: () => ({ language: 'es', setLanguage: vi.fn(), t: mockT }),
}))

vi.mock('@/components/ui/SectionHeader', () => ({
  default: ({ label, title, highlight }: { label: string; title: string; highlight?: string }) => (
    <div data-testid="local-header">{label} - {title} {highlight}</div>
  ),
}))

vi.mock('@/components/ui/FadeIn', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

describe('ServiciosNeuquen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the section with an id and heading', () => {
    render(<ServiciosNeuquen />)
    const section = document.querySelector('section#servicios-neuquen')
    expect(section).toBeDefined()
    expect(screen.getByTestId('local-header').textContent).toContain('local.title')
  })

  it('renders the four services from the structured data catalog', () => {
    render(<ServiciosNeuquen />)
    expect(screen.getByText('local.service.audit.title')).toBeDefined()
    expect(screen.getByText('local.service.siem.title')).toBeDefined()
    expect(screen.getByText('local.service.purdue.title')).toBeDefined()
    expect(screen.getByText('local.service.consulting.title')).toBeDefined()
  })

  it('links internally to resources, volumes, stats, map and contact', () => {
    render(<ServiciosNeuquen />)
    const hrefs = Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual([
      '/recursos',
      '/recursos/vol2',
      '/recursos/vol3',
      '/recursos/vol4',
      '/estadisticas',
      '/cyber-attack-map',
      '#contacto',
    ])
  })

  it('does not render invented contact data', () => {
    const { container } = render(<ServiciosNeuquen />)
    const html = container.innerHTML
    expect(html).not.toMatch(/tel:|mailto:/)
    expect(html).not.toMatch(/\+54|@gmail|@hotmail/i)
  })
})
