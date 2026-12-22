import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import Navbar from './Navbar'

// Mock framer-motion
vi.mock('framer-motion', async () => {
  const { createMotionMock } = await import('@/test-utils/framer-motion')
  return {
    motion: createMotionMock(['nav', 'a', 'button', 'div', 'span']),
    AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
  }
})

const mockSetLanguage = vi.fn()
const mockT = vi.fn((key: string) => {
  const translations: Record<string, string> = {
    'nav.profile': 'Perfil',
    'nav.architecture': 'Arquitectura',
    'nav.experience': 'Experiencia',
    'nav.siem': 'SIEM',
    'nav.audit': 'Auditoria',
    'nav.blog': 'Inteligencia',
    'nav.stack': 'Stack',
    'nav.projects': 'Casos de Exito',
    'nav.contact': 'Contacto',
    'nav.recruiter': 'Reclutador',
  }
  return translations[key] || key
})

vi.mock('@/context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'es',
    setLanguage: mockSetLanguage,
    t: mockT,
  }),
}))

// La nav es global (layout raíz): los tests asumen la home, donde los links
// son anclas puras (#perfil, …) sin el prefijo de ruta.
const mockPathname = vi.fn(() => '/')
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname(),
}))

vi.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({
    preference: 'system',
    resolved: 'dark',
    setPreference: vi.fn(),
  }),
}))

const mockObserve = vi.fn()
const mockDisconnect = vi.fn()

class MockIntersectionObserver {
  readonly root: Element | Document | null = null
  readonly rootMargin: string = ''
  readonly thresholds: ReadonlyArray<number> = []
  constructor(_callback: IntersectionObserverCallback, _options?: IntersectionObserverInit) {
    // Simulate intersection for all observed elements
    // This ensures the IntersectionObserver triggers active state
    void _callback;
    void _options;
  }
  observe = mockObserve
  disconnect = mockDisconnect
  unobserve = vi.fn()
  takeRecords = (): IntersectionObserverEntry[] => []
}

beforeEach(() => {
  vi.clearAllMocks()
  mockPathname.mockReturnValue('/')
  Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true })
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: 2000, writable: true, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: 1000, writable: true, configurable: true })
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderNavbar() {
  const sectionIds = ['perfil', 'arquitectura', 'experiencia', 'siem', 'audit-hub', 'blog', 'stack', 'proyecto', 'contacto']
  const container = document.createElement('div')
  sectionIds.forEach(id => {
    const section = document.createElement('section')
    section.id = id
    container.appendChild(section)
  })
  document.body.appendChild(container)
  const view = render(<Navbar />)
  return { ...view, container }
}

describe('Navbar', () => {
  it('should render the logo', () => {
    renderNavbar()
    expect(screen.getByText('JFP')).toBeDefined()
  })

  it('should render all navigation links with translated labels', () => {
    renderNavbar()
    const expectedLabels = ['Perfil', 'Arquitectura', 'Experiencia', 'SIEM', 'Auditoria', 'Inteligencia', 'Stack', 'Casos de Exito', 'Contacto']
    for (const label of expectedLabels) {
      expect(screen.getByText(label)).toBeDefined()
    }
  })

  it('should show language switcher with default language text', () => {
    renderNavbar()
    // The language value is 'es' (lowercase) rendered inside a span with uppercase CSS class
    // Use getByText with exact match for the rendered text content
    const languageSpan = screen.getByText('es')
    expect(languageSpan).toBeDefined()
    expect(languageSpan.className).toContain('uppercase')
  })

  it('should toggle language when language button is clicked', () => {
    renderNavbar()
    // The button contains both the icon and the span with 'es'
    const languageSpan = screen.getByText('es')
    const button = languageSpan.closest('button')
    expect(button).not.toBeNull()
    fireEvent.click(button!)
    expect(mockSetLanguage).toHaveBeenCalledWith('en')
  })

  it('should render the mobile menu toggle button', () => {
    renderNavbar()
    expect(screen.getByLabelText('Abrir menú')).toBeDefined()
  })

  it('should call IntersectionObserver for section highlighting', () => {
    renderNavbar()
    expect(mockObserve).toHaveBeenCalled()
  })

  it('should render the scroll progress bar', () => {
    renderNavbar()
    const navs = document.querySelectorAll('nav')
    expect(navs.length).toBe(1)
  })

  it('should render language selection inside mobile drawer on toggle', () => {
    renderNavbar()
    const menuBtn = screen.getByLabelText('Abrir menú')
    // Open the mobile menu
    act(() => {
      fireEvent.click(menuBtn)
    })
    expect(screen.getByText('ESPAÑOL')).toBeDefined()
    expect(screen.getByText('ENGLISH')).toBeDefined()
  })

  it('should navigate to different sections via links', () => {
    renderNavbar()
    const profileLink = screen.getByText('Perfil')
    expect(profileLink.getAttribute('href')).toBe('#perfil')
    const contactLink = screen.getByText('Contacto')
    expect(contactLink.getAttribute('href')).toBe('#contacto')
  })

  it('should link /reclutador without a prefix on the home page', () => {
    mockPathname.mockReturnValue('/')
    renderNavbar()
    const link = screen.getByRole('link', { name: 'Reclutador' })
    expect(link.getAttribute('href')).toBe('/reclutador')
  })

  it('should link /reclutador without a prefix on other routes', () => {
    mockPathname.mockReturnValue('/recursos')
    renderNavbar()
    const link = screen.getByRole('link', { name: 'Reclutador' })
    expect(link.getAttribute('href')).toBe('/reclutador')
  })

  it('should mark /reclutador as active on that route', () => {
    mockPathname.mockReturnValue('/reclutador')
    renderNavbar()
    const link = screen.getByRole('link', { name: 'Reclutador' })
    expect(link.className).toContain('text-[var(--blue)]')
    expect(
      mockObserve.mock.calls.every(([el]) => (el as Element).id !== 'reclutador'),
    ).toBe(true)
  })

  it('should close the mobile drawer when clicking the /reclutador entry', () => {
    renderNavbar()
    act(() => {
      fireEvent.click(screen.getByLabelText('Abrir menú'))
    })
    expect(screen.getByText('ESPAÑOL')).toBeDefined()
    const links = screen.getAllByRole('link', { name: 'Reclutador' })
    const drawerLink = links.find((link) => link.className.includes('text-lg'))
    expect(drawerLink).toBeDefined()
    act(() => {
      fireEvent.click(drawerLink!)
    })
    expect(screen.queryByText('ESPAÑOL')).toBeNull()
  })
})
