import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import SCAudit from './SCAudit'

vi.mock('framer-motion', async () => {
  const { createMotionMock } = await import('@/test-utils/framer-motion')
  return {
    motion: createMotionMock(['div', 'span']),
    AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
    useInView: () => true,
  }
})

vi.mock('next/image', async () => {
  const { createImageMock } = await import('@/test-utils/framer-motion')
  return createImageMock()
})

const mockT = vi.fn((key: string) => {
  const m: Record<string, string> = {
    'scaudit.label': 'Productos SaaS',
    'scaudit.title': 'Monitor',
    'scaudit.highlight': 'Inteligente',
    'scaudit.description': 'Descripción de SCAudit',
    'scaudit.status.live': 'LIVE',
    'scaudit.img.alt': 'SCAudit Dashboard',
    'scaudit.feat.discovery.name': 'Descubrimiento',
    'scaudit.feat.discovery.desc': 'Activos expuestos',
    'scaudit.feat.mitre.name': 'MITRE Mapping',
    'scaudit.feat.mitre.desc': 'ATT&CK por táctica',
    'scaudit.feat.api.name': 'API',
    'scaudit.feat.api.desc': 'REST v1',
    'scaudit.feat.siem.name': 'SIEM',
    'scaudit.feat.siem.desc': 'Alertas multi-canal',
    'scaudit.feat.ai.name': 'AI Insights',
    'scaudit.feat.ai.desc': 'Recomendaciones IA',
    'scaudit.feat.reports.name': 'Reportes',
    'scaudit.feat.reports.desc': 'PDF white-label',
    'scaudit.feat.defense.name': 'Hardening',
    'scaudit.feat.defense.desc': 'CSP + rate limit',
    'scaudit.feat.pwa.name': 'PWA',
    'scaudit.feat.pwa.desc': 'Offline + push',
    'scaudit.metrics.title': 'MÉTRICAS',
    'scaudit.metrics.source': 'scaudit.vercel.app',
    'scaudit.cta.badge': 'BETA PÚBLICA',
    'scaudit.cta.title': 'Probá SCAudit',
    'scaudit.cta.desc': 'Monitoreá tu sitio',
    'scaudit.cta.primary': 'Ir a SCAudit',
    'scaudit.cta.secondary': 'Más info',
    'sentinel.label': 'Proyecto Personal',
    'sentinel.title': 'SC-Sentinel',
    'sentinel.highlight': 'Strategic Connex',
    'sentinel.description': 'Descripción de SC-Sentinel',
    'sentinel.status.live': 'SENTINEL LIVE',
    'sentinel.gallery.label': 'Capturas SC-Sentinel',
    'sentinel.shot.overview.label': 'Overview',
    'sentinel.shot.overview.alt': 'Overview alt',
    'sentinel.shot.alerts.label': 'Alertas',
    'sentinel.shot.alerts.alt': 'Alertas alt',
    'sentinel.shot.ot.label': 'Mapa OT',
    'sentinel.shot.ot.alt': 'OT alt',
    'sentinel.shot.hosts.label': 'Hosts',
    'sentinel.shot.hosts.alt': 'Hosts alt',
    'sentinel.flow.title': 'ARQUITECTURA',
    'sentinel.flow.local.title': 'Agente local',
    'sentinel.flow.local.desc': 'Rust + PCAP',
    'sentinel.flow.cloud.title': 'Nube',
    'sentinel.flow.cloud.desc': 'Solo agregados',
    'sentinel.flow.note': 'Sin paquetes crudos',
    'sentinel.feat.motor.name': 'Motor',
    'sentinel.feat.motor.desc': '9 reglas',
    'sentinel.feat.privacy.name': 'Privacidad',
    'sentinel.feat.privacy.desc': 'Zero-Raw-Packet',
    'sentinel.feat.anon.name': 'Anonimización',
    'sentinel.feat.anon.desc': 'HMAC-SHA-256',
    'sentinel.feat.ai.name': 'Copiloto',
    'sentinel.feat.ai.desc': 'Fallback IA',
    'sentinel.feat.flows.name': 'Flujos',
    'sentinel.feat.flows.desc': 'NetFlow/IPFIX',
    'sentinel.feat.ot.name': 'OT',
    'sentinel.feat.ot.desc': 'Modbus, DNP3, IEC-104, S7',
    'sentinel.feat.agent.name': 'Agente',
    'sentinel.feat.agent.desc': 'Windows y Linux',
    'sentinel.feat.dashboard.name': 'Dashboard',
    'sentinel.feat.dashboard.desc': '10 vistas',
    'sentinel.benefits.title': 'BENEFICIOS',
    'sentinel.benefits.1': 'Beneficio 1',
    'sentinel.benefits.2': 'Beneficio 2',
    'sentinel.benefits.3': 'Beneficio 3',
    'sentinel.benefits.4': 'Beneficio 4',
    'sentinel.benefits.5': 'Beneficio 5',
    'sentinel.benefits.6': 'Beneficio 6',
    'sentinel.benefits.7': 'Beneficio 7',
    'sentinel.benefits.8': 'Beneficio 8',
    'sentinel.benefits.9': 'Beneficio 9',
    'sentinel.benefits.10': 'Beneficio 10',
    'sentinel.metrics.title': 'MÉTRICAS SENTINEL',
    'sentinel.metrics.source': 'sc-sentinel.vercel.app',
    'sentinel.cta.badge': 'DEMO PÚBLICA',
    'sentinel.cta.title': 'Probá SC-Sentinel',
    'sentinel.cta.desc': 'Demo en vivo',
    'sentinel.cta.primary': 'Abrir demo',
    'sentinel.cta.secondary': 'Ver SC-Sentinel',
  }
  return m[key] || key
})

vi.mock('@/context/LanguageContext', () => ({
  useLanguage: () => ({ language: 'es', setLanguage: vi.fn(), t: mockT }),
}))

vi.mock('@/components/ui/SectionHeader', () => ({
  default: ({ label, title, highlight, center }: { label: string; title: string; highlight?: string; center?: boolean }) => (
    <div data-testid="section-header" data-center={String(center)}>{label} - {title} {highlight}</div>
  ),
}))

vi.mock('@/components/ui/FadeIn', () => ({
  default: ({ children, delay }: { children: React.ReactNode; delay?: number }) => (
    <div data-testid="fade-in" data-delay={delay}>{children}</div>
  ),
}))

describe('SCAudit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('should render the section with correct id and aria-label', () => {
    render(<SCAudit />)
    const section = document.querySelector('section#scaudit')
    expect(section).toBeDefined()
    expect(section?.getAttribute('aria-label')).toBe('Productos SaaS')
  })

  it('should render the section header', () => {
    render(<SCAudit />)
    expect(screen.getAllByTestId('section-header').length).toBeGreaterThanOrEqual(2)
    const monitorTexts = screen.getAllByText(/Monitor/)
    expect(monitorTexts.length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Inteligente/)).toBeDefined()
  })

  it('should render the description', () => {
    render(<SCAudit />)
    expect(screen.getByText('Descripción de SCAudit')).toBeDefined()
  })

  it('should render the verified product badges', () => {
    render(<SCAudit />)
    expect(screen.getByText('MITRE ATT&CK')).toBeDefined()
    expect(screen.getByText('API REST v1')).toBeDefined()
    expect(screen.getByText('BETA')).toBeDefined()
  })

  it('should render the product image with correct alt text', () => {
    render(<SCAudit />)
    const img = screen.getByAltText('SCAudit Dashboard')
    expect(img).toBeDefined()
    expect(img.getAttribute('src')).toBe('/scaudit-dashboard.webp')
  })

  it('should render the LIVE status indicator', () => {
    render(<SCAudit />)
    expect(screen.getByText('LIVE')).toBeDefined()
  })

  it('should render all 8 feature cards with names and descriptions', () => {
    render(<SCAudit />)
    expect(screen.getByText('Descubrimiento')).toBeDefined()
    expect(screen.getByText('Activos expuestos')).toBeDefined()
    expect(screen.getByText('MITRE Mapping')).toBeDefined()
    expect(screen.getByText('ATT&CK por táctica')).toBeDefined()
    expect(screen.getByText('API')).toBeDefined()
    expect(screen.getByText('REST v1')).toBeDefined()
    expect(screen.getByText('SIEM')).toBeDefined()
    expect(screen.getByText('Alertas multi-canal')).toBeDefined()
    expect(screen.getByText('AI Insights')).toBeDefined()
    expect(screen.getByText('Reportes')).toBeDefined()
    expect(screen.getByText('PDF white-label')).toBeDefined()
    expect(screen.getByText('Hardening')).toBeDefined()
    expect(screen.getByText('CSP + rate limit')).toBeDefined()
    expect(screen.getByText('PWA')).toBeDefined()
    expect(screen.getByText('Offline + push')).toBeDefined()
  })

  it('should render metrics section title', () => {
    render(<SCAudit />)
    expect(screen.getByText('MÉTRICAS')).toBeDefined()
  })

  // Cifras verificadas contra scaudit.vercel.app (/mitre-coverage y /openapi.json).
  // Si cambian en el producto, este test debe fallar y forzar la actualización.
  it('should render the 6 verified capability pills with real values', () => {
    render(<SCAudit />)
    expect(screen.getByText('MITRE')).toBeDefined()
    expect(screen.getByText('23')).toBeDefined()
    expect(screen.getByText('Técnicas ATT&CK v15')).toBeDefined()
    expect(screen.getByText('Tácticas')).toBeDefined()
    expect(screen.getByText('7/14')).toBeDefined()
    expect(screen.getByText('Herramientas')).toBeDefined()
    expect(screen.getByText('46')).toBeDefined()
    expect(screen.getByText('API REST')).toBeDefined()
    expect(screen.getByText('10')).toBeDefined()
    expect(screen.getByText('Endpoints · OpenAPI 1.1.0')).toBeDefined()
    expect(screen.getByText('Rate limit')).toBeDefined()
    expect(screen.getByText('60/m')).toBeDefined()
    expect(screen.getByText('Estado')).toBeDefined()
    expect(screen.getByText('Beta')).toBeDefined()
  })

  it('should render the CTA block with badge, title, description', () => {
    render(<SCAudit />)
    expect(screen.getByText('BETA PÚBLICA')).toBeDefined()
    expect(screen.getByText('Probá SCAudit')).toBeDefined()
    expect(screen.getByText('Monitoreá tu sitio')).toBeDefined()
  })

  it('should render primary CTA link', () => {
    render(<SCAudit />)
    const primaryLink = screen.getByText('Ir a SCAudit')
    expect(primaryLink).toBeDefined()
    expect(primaryLink.getAttribute('href')).toBe('https://scaudit.vercel.app')
    expect(primaryLink.getAttribute('target')).toBe('_blank')
  })

  it('should render secondary CTA pointing at the public roadmap', () => {
    render(<SCAudit />)
    const secondaryLink = screen.getByText('Más info')
    expect(secondaryLink).toBeDefined()
    expect(secondaryLink.getAttribute('href')).toBe('https://scaudit.vercel.app/disclaimer')
    expect(secondaryLink.getAttribute('target')).toBe('_blank')
    expect(secondaryLink.getAttribute('rel')).toContain('noopener')
  })

  it('should render FadeIn wrappers', () => {
    render(<SCAudit />)
    const fadeElements = screen.getAllByTestId('fade-in')
    expect(fadeElements.length).toBeGreaterThanOrEqual(4)
  })

  it('should render decorative gradient orb with aria-hidden', () => {
    render(<SCAudit />)
    const decorativeElements = document.querySelectorAll('[aria-hidden="true"]')
    expect(decorativeElements.length).toBeGreaterThanOrEqual(3)
  })

  /* ─── SC-Sentinel (proyecto personal) ─── */

  it('should render the SC-Sentinel header, description and badges', () => {
    render(<SCAudit />)
    expect(screen.getAllByText(/Proyecto Personal/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/SC-Sentinel/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Strategic Connex/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Descripción de SC-Sentinel')).toBeDefined()
    expect(screen.getByText('RUST')).toBeDefined()
    expect(screen.getByText('IT + OT')).toBeDefined()
    expect(screen.getByText('ZERO-RAW-PACKET')).toBeDefined()
  })

  it('should render the SC-Sentinel dashboard gallery with overview active by default', () => {
    render(<SCAudit />)
    const main = screen.getByAltText('Overview alt')
    expect(main.getAttribute('src')).toBe('/sentinel-overview.webp')
    const group = screen.getByRole('group', { name: 'Capturas SC-Sentinel' })
    const thumbs = group.querySelectorAll('button')
    expect(thumbs.length).toBe(4)
    expect(thumbs[0].getAttribute('aria-pressed')).toBe('true')
    expect(thumbs[1].getAttribute('aria-pressed')).toBe('false')
  })

  it('should switch the main SC-Sentinel screenshot when a thumbnail is clicked', () => {
    render(<SCAudit />)
    const group = screen.getByRole('group', { name: 'Capturas SC-Sentinel' })
    const thumbs = group.querySelectorAll('button')
    fireEvent.click(thumbs[1])
    expect(screen.getByAltText('Alertas alt').getAttribute('src')).toBe('/sentinel-alerts.webp')
    expect(thumbs[1].getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(thumbs[2])
    expect(screen.getByAltText('OT alt').getAttribute('src')).toBe('/sentinel-ot.webp')
    fireEvent.click(thumbs[3])
    expect(screen.getByAltText('Hosts alt').getAttribute('src')).toBe('/sentinel-hosts.webp')
  })

  it('should render the SC-Sentinel architecture flow and status', () => {
    render(<SCAudit />)
    expect(screen.getByText('SENTINEL LIVE')).toBeDefined()
    expect(screen.getByText('ARQUITECTURA')).toBeDefined()
    expect(screen.getByText('Agente local')).toBeDefined()
    expect(screen.getByText('Nube')).toBeDefined()
    expect(screen.getByText('Sin paquetes crudos')).toBeDefined()
  })

  it('should render all 8 SC-Sentinel feature cards', () => {
    render(<SCAudit />)
    expect(screen.getByText('Motor')).toBeDefined()
    expect(screen.getByText('9 reglas')).toBeDefined()
    expect(screen.getByText('Privacidad')).toBeDefined()
    expect(screen.getByText('Zero-Raw-Packet')).toBeDefined()
    expect(screen.getByText('Anonimización')).toBeDefined()
    expect(screen.getByText('HMAC-SHA-256')).toBeDefined()
    expect(screen.getByText('Copiloto')).toBeDefined()
    expect(screen.getByText('Fallback IA')).toBeDefined()
    expect(screen.getByText('Flujos')).toBeDefined()
    expect(screen.getByText('NetFlow/IPFIX')).toBeDefined()
    expect(screen.getByText('OT')).toBeDefined()
    expect(screen.getByText('Modbus, DNP3, IEC-104, S7')).toBeDefined()
    expect(screen.getByText('Agente')).toBeDefined()
    expect(screen.getByText('Windows y Linux')).toBeDefined()
    expect(screen.getByText('Dashboard')).toBeDefined()
    expect(screen.getByText('10 vistas')).toBeDefined()
  })

  it('should render all 10 SC-Sentinel benefits', () => {
    render(<SCAudit />)
    expect(screen.getByText('BENEFICIOS')).toBeDefined()
    for (let i = 1; i <= 10; i++) {
      expect(screen.getByText(`Beneficio ${i}`)).toBeDefined()
    }
  })

  it('should render the SC-Sentinel metrics', () => {
    render(<SCAudit />)
    expect(screen.getByText('MÉTRICAS SENTINEL')).toBeDefined()
    expect(screen.getByText('9')).toBeDefined()
    expect(screen.getByText('30s')).toBeDefined()
    expect(screen.getByText('12')).toBeDefined()
    expect(screen.getByText('v0.1.17')).toBeDefined()
  })

  it('should render SC-Sentinel CTA links to the demo and the site', () => {
    render(<SCAudit />)
    const demoLink = screen.getByText('Abrir demo')
    expect(demoLink.getAttribute('href')).toBe('https://sc-sentinel.vercel.app/demo')
    expect(demoLink.getAttribute('target')).toBe('_blank')
    expect(demoLink.getAttribute('rel')).toContain('noopener')

    const siteLink = screen.getByText('Ver SC-Sentinel')
    expect(siteLink.getAttribute('href')).toBe('https://sc-sentinel.vercel.app')
    expect(siteLink.getAttribute('target')).toBe('_blank')
  })
})
