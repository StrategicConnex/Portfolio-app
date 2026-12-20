import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import Hero from './Hero'

vi.mock('framer-motion', async () => {
  const { createMotionMock } = await import('@/test-utils/framer-motion')
  return { motion: createMotionMock(['div', 'h1', 'p', 'span', 'a']), useReducedMotion: () => false }
})

vi.mock('next/image', async () => {
  const { createImageMock } = await import('@/test-utils/framer-motion')
  return createImageMock()
})

vi.mock('./HeroUniverseCanvas', async () => {
  const React = await import('react')
  return {
    default: function MockHeroUniverseCanvas({ onLive }: { onLive: () => void }) {
      React.useEffect(() => {
        onLive()
      }, [onLive])
      return React.createElement('div', {
        'data-testid': 'hero-universe-canvas',
        'aria-hidden': 'true',
      })
    },
  }
})

const mockT = vi.fn((key: string) => {
  const m: Record<string, string> = {
    'hero.system_active': 'SISTEMA ACTIVO',
    'hero.protocol': 'PROTOCOLO DE SEGURIDAD',
    'hero.title.first': 'Juan Felipe',
    'hero.title.last': 'Palacios',
    'hero.subtitle': 'Arquitecto IT/OT | Ciberseguridad Industrial',
    'hero.role': 'Especialista en Ciberseguridad OT',
    'hero.role_details': 'Protegiendo infraestructuras críticas',
    'hero.tagline': 'Seguridad y resiliencia para la industria',
    'hero.cta.history': 'TRAYECTORIA',
    'hero.cta.architecture': 'ARQUITECTURA',
    'hero.scroll': 'SCROLL',
    'profile.photo_alt': 'Foto de perfil de Juan Palacios',
  }
  return m[key] || key
})

vi.mock('@/context/LanguageContext', () => ({
  useLanguage: () => ({ language: 'es', setLanguage: vi.fn(), t: mockT }),
}))

const originalMatchMedia = window.matchMedia
const originalGetContext = HTMLCanvasElement.prototype.getContext

function setMatchMedia(matches: Record<string, boolean>) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: matches[query] ?? false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

const ELIGIBLE_MEDIA: Record<string, boolean> = {
  '(min-width: 1024px)': true,
  '(prefers-reduced-motion: reduce)': false,
  '(pointer: coarse)': false,
  '(hover: hover) and (pointer: fine)': true,
}

describe('Hero', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    HTMLCanvasElement.prototype.getContext = originalGetContext
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: originalMatchMedia,
      })
    } else {
      Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('should render the section with id home', () => {
    render(<Hero />)
    const section = document.querySelector('section#home')
    expect(section).toBeDefined()
  })

  it('should render protocol badge', () => {
    render(<Hero />)
    expect(screen.getByText('PROTOCOLO DE SEGURIDAD')).toBeDefined()
  })

  it('should render the title', () => {
    render(<Hero />)
    expect(screen.getByText('Juan Felipe')).toBeDefined()
    expect(screen.getByText('Palacios')).toBeDefined()
  })

  it('should render the subtitle', () => {
    render(<Hero />)
    expect(screen.getByText(/Arquitecto IT\/OT/)).toBeDefined()
    expect(screen.getByText(/Ciberseguridad Industrial/)).toBeDefined()
  })

  it('should render the role', () => {
    render(<Hero />)
    expect(screen.getByText('Especialista en Ciberseguridad OT')).toBeDefined()
  })

  it('should render the role details', () => {
    render(<Hero />)
    expect(screen.getByText(/Protegiendo infraestructuras críticas/)).toBeDefined()
  })

  it('should render the tagline', () => {
    render(<Hero />)
    expect(screen.getByText('Seguridad y resiliencia para la industria')).toBeDefined()
  })

  it('should render CTA buttons with correct hrefs', () => {
    render(<Hero />)
    const trayectoriaBtn = screen.getByText('TRAYECTORIA')
    expect(trayectoriaBtn.getAttribute('href')).toBe('#experiencia')

    const arquitecturaBtn = screen.getByText('ARQUITECTURA')
    expect(arquitecturaBtn.getAttribute('href')).toBe('#arquitectura')
  })

  it('should render scroll indicator', () => {
    render(<Hero />)
    expect(screen.getByText('SCROLL')).toBeDefined()
  })

  it('should render the profile image with correct alt', () => {
    render(<Hero />)
    const img = screen.getByAltText('Foto de perfil de Juan Palacios')
    expect(img).toBeDefined()
    expect(img.getAttribute('src')).toBe('/JuanPalacios.webp')
  })

  it('should render system active badge', () => {
    render(<Hero />)
    expect(screen.getByText('SISTEMA ACTIVO')).toBeDefined()
  })

  it('renders the static universe fallback and accessible DOM legend without eligibility', () => {
    const { container } = render(<Hero />)
    const universe = container.querySelector<HTMLElement>('[data-hero-universe]')
    expect(universe).not.toBeNull()
    expect(universe?.getAttribute('data-hero-universe')).toBe('static')
    expect(universe?.getAttribute('data-hero-universe-reason')).toBe('no-hover')

    const svg = universe?.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('[data-hero-universe-canvas]')).toBeNull()
    expect(screen.queryByTestId('hero-universe-canvas')).toBeNull()

    const legend = container.querySelector('[data-hero-universe-legend]')
    expect(legend).not.toBeNull()
    const keyChips = container.querySelectorAll(
      '[data-hero-universe-key-chips] [data-hero-universe-chip]',
    )
    expect(keyChips).toHaveLength(6)
    expect(container.querySelectorAll('[data-hero-universe-chip]')).toHaveLength(36)
    const catalog = container.querySelector<HTMLDetailsElement>('[data-hero-universe-catalog]')
    expect(catalog).not.toBeNull()
    expect(catalog?.open).toBe(false)
    for (const name of [
      'HTTPS/TLS',
      'Syslog',
      'OPC UA',
      'MQTT + TLS',
      'Modbus TCP',
      'PROFINET',
      'EtherCAT',
      'DNP3',
      'DNS',
    ]) {
      expect(screen.getByText(name)).toBeDefined()
    }
    expect(screen.getAllByText('hero.universe.zone.it').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('hero.universe.zone.dmz').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('hero.universe.zone.ot').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('hero.universe.sr_description')).toBeDefined()
    expect(screen.getByText(/hero\.universe\.note/)).toBeDefined()
  })

  it('lazy-loads one enhanced canvas layer after idle only when eligible', async () => {
    vi.useFakeTimers()
    setMatchMedia(ELIGIBLE_MEDIA)
    const getContext = vi.fn(() => ({}))
    HTMLCanvasElement.prototype.getContext = getContext as unknown as typeof HTMLCanvasElement.prototype.getContext

    const { container } = render(<Hero />)
    const universe = container.querySelector<HTMLElement>('[data-hero-universe]')

    expect(universe?.getAttribute('data-hero-universe')).toBe('static')
    expect(universe?.getAttribute('data-hero-universe-reason')).toBe('waiting-idle')
    expect(container.querySelector('[data-hero-universe-canvas]')).toBeNull()
    expect(screen.queryByTestId('hero-universe-canvas')).toBeNull()
    expect(getContext).toHaveBeenCalledTimes(1)

    await act(async () => {
      vi.advanceTimersByTime(1200)
    })
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(screen.getAllByTestId('hero-universe-canvas')).toHaveLength(1)
    await act(async () => {
      await Promise.resolve()
    })
    expect(universe?.getAttribute('data-hero-universe')).toBe('live')
    expect(universe?.getAttribute('data-hero-universe-reason')).toBe('eligible')
  })

  it('never mounts or requests the canvas under reduced motion', async () => {
    vi.useFakeTimers()
    setMatchMedia({
      ...ELIGIBLE_MEDIA,
      '(prefers-reduced-motion: reduce)': true,
    })
    const getContext = vi.fn(() => ({}))
    HTMLCanvasElement.prototype.getContext = getContext as unknown as typeof HTMLCanvasElement.prototype.getContext

    const { container } = render(<Hero />)
    await act(async () => {
      vi.advanceTimersByTime(2500)
    })
    await act(async () => {
      await Promise.resolve()
    })

    const universe = container.querySelector<HTMLElement>('[data-hero-universe]')
    expect(universe?.getAttribute('data-hero-universe')).toBe('static')
    expect(universe?.getAttribute('data-hero-universe-reason')).toBe('reduced-motion')
    expect(container.querySelector('[data-hero-universe-canvas]')).toBeNull()
    expect(screen.queryByTestId('hero-universe-canvas')).toBeNull()
    expect(getContext).not.toHaveBeenCalled()
  })

  it('should render decorative gradient orb', () => {
    render(<Hero />)
    const orbElements = document.querySelectorAll('[aria-hidden="true"]')
    expect(orbElements.length).toBeGreaterThanOrEqual(1)
  })
})
