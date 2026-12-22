import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'

vi.mock('@/lib/server-i18n', () => ({
  getServerT: async () => ({
    language: 'es' as const,
    dict: {
      'hero.title.first': 'Juan Felipe',
      'hero.title.last': 'Palacios',
      'hero.role': 'IT/OT Network Architect',
      'hero.tagline': 'Resiliencia digital para infraestructuras críticas.',
    },
  }),
}))

import ReclutadorPage from './page'

describe('ReclutadorPage JSON-LD', () => {
  it('publishes ProfilePage and references the layout Person', async () => {
    const ui = await ReclutadorPage()
    const { container } = render(ui)
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()

    const data = JSON.parse(script?.textContent || '{}')
    expect(data['@context']).toBe('https://schema.org')
    expect(data['@type']).toBe('ProfilePage')
    expect(data.url).toBe('https://juanpalacios.vercel.app/reclutador')
    expect(data.mainEntity).toEqual({ '@id': 'https://juanpalacios.vercel.app/#person' })
  })
})
