import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE } from './constants'

const localeState = vi.hoisted(() => ({ current: 'es' as 'es' | 'en' }))

vi.mock('./i18n-server', () => ({
  getServerLocale: async () => localeState.current,
}))

import { buildPageMetadata, absoluteUrl, localizedUrl, languageAlternates } from './seo'
import { buildRootJsonLd, serializeJsonLd } from './structured-data'

describe('seo.buildPageMetadata', () => {
  it('builds localized canonical, hreflang, Open Graph and Twitter metadata (es)', async () => {
    localeState.current = 'es'
    const meta = await buildPageMetadata('home')

    expect(meta.title).toBe('Juan Felipe Palacios — Ciberseguridad Industrial IT/OT · Neuquén')
    expect(meta.description).toContain('Oil & Gas')
    expect(meta.alternates?.canonical).toBe(SITE.url)
    expect(meta.alternates?.languages).toEqual({
      'es-AR': `${SITE.url}?lang=es`,
      en: `${SITE.url}?lang=en`,
      'x-default': SITE.url,
    })
    expect(meta.openGraph?.locale).toBe('es_AR')
    expect(meta.openGraph?.alternateLocale).toBe('en_US')
    expect(meta.openGraph?.siteName).toBe(SITE.name)
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', creator: '@juanfpalacios' })
    expect(meta.robots).toMatchObject({ index: true, follow: true })
  })

  it('switches title, description and OG locale when the seam resolves en', async () => {
    localeState.current = 'en'
    const meta = await buildPageMetadata('home')
    expect(meta.title).toContain('Industrial IT/OT Cybersecurity')
    expect(meta.openGraph?.locale).toBe('en_US')
    expect(meta.openGraph?.alternateLocale).toBe('es_AR')
  })

  it('scopes the canonical to the page path', async () => {
    localeState.current = 'es'
    const meta = await buildPageMetadata('cyber-attack-map')
    expect(meta.alternates?.canonical).toBe(`${SITE.url}/cyber-attack-map`)
    expect(meta.openGraph?.url).toBe(`${SITE.url}/cyber-attack-map`)
    const rec = await buildPageMetadata('recursos')
    expect(rec.alternates?.canonical).toBe(`${SITE.url}/recursos`)
    expect(rec.alternates?.languages).toEqual(languageAlternates('/recursos'))
    const stats = await buildPageMetadata('estadisticas')
    expect(stats.alternates?.canonical).toBe(`${SITE.url}/estadisticas`)
    const recruiter = await buildPageMetadata('reclutador')
    expect(recruiter.alternates?.canonical).toBe(`${SITE.url}/reclutador`)
    expect(recruiter.alternates?.languages).toEqual(languageAlternates('/reclutador'))
  })

  it('maps home to the bare origin and localized URLs to ?lang=', () => {
    expect(absoluteUrl('/')).toBe(SITE.url)
    expect(absoluteUrl('/recursos')).toBe(`${SITE.url}/recursos`)
    expect(localizedUrl('en', '/recursos')).toBe(`${SITE.url}/recursos?lang=en`)
  })

  it('uses one helper for hreflang including x-default', () => {
    expect(languageAlternates('/recursos')).toEqual({
      'es-AR': `${SITE.url}/recursos?lang=es`,
      en: `${SITE.url}/recursos?lang=en`,
      'x-default': `${SITE.url}/recursos`,
    })
  })
})

/**
 * Honesty guard for the root JSON-LD (service-area business, D4) and the
 * Phase 3 cleanup: no invented NAP/geometry/ratings, no placeholder tokens,
 * and no FAQPage/BreadcrumbList while those are not visible on the page.
 */
describe('root JSON-LD honesty (service-area business, D4)', () => {
  const layoutSource = readFileSync(join(process.cwd(), 'src/app/layout.tsx'), 'utf8')
  const jsonLd = buildRootJsonLd()
  const serialized = serializeJsonLd(jsonLd)

  it('emits Person, ProfessionalService, WebSite and Service offers with areaServed', () => {
    const types = jsonLd['@graph'].map((node) => node['@type'])
    expect(types).toEqual(['Person', 'ProfessionalService', 'WebSite'])

    const service = jsonLd['@graph'].find((n) => n['@type'] === 'ProfessionalService')
    expect(service?.areaServed).toContain('Neuquén')
    expect(service?.areaServed).toContain('Vaca Muerta')
    const offers = service?.hasOfferCatalog?.itemListElement ?? []
    expect(offers).toHaveLength(4)
    for (const offer of offers) {
      expect(offer.itemOffered['@type']).toBe('Service')
      expect(offer.itemOffered.areaServed).toEqual(service?.areaServed)
    }
  })

  it('does not emit FAQPage or BreadcrumbList while they are not visible', () => {
    expect(serialized).not.toMatch(/FAQPage/)
    expect(serialized).not.toMatch(/BreadcrumbList/)
    expect(layoutSource).not.toMatch(/FAQPage/)
    expect(layoutSource).not.toMatch(/BreadcrumbList/)
  })

  it('does not emit invented geo coordinates', () => {
    expect(layoutSource).not.toMatch(/GeoCoordinates/)
    expect(layoutSource).not.toMatch(/latitude\\s*:/)
    expect(layoutSource).not.toMatch(/longitude\\s*:/)
    expect(serialized).not.toMatch(/"GeoCoordinates"/)
    expect(serialized).not.toMatch(/"latitude"/)
    expect(serialized).not.toMatch(/"longitude"/)
  })

  it('does not emit a fabricated street address or postal code', () => {
    expect(layoutSource).not.toMatch(/streetAddress/)
    expect(layoutSource).not.toMatch(/postalCode/)
    expect(serialized).not.toMatch(/"streetAddress"/)
    expect(serialized).not.toMatch(/"postalCode"/)
  })

  it('does not emit invented ratings, reviews, hours or telephone', () => {
    for (const key of [
      'aggregateRating',
      'ratingValue',
      'reviewCount',
      'review',
      'openingHours',
      'telephone',
    ]) {
      expect(layoutSource).not.toMatch(new RegExp(`${key}\\s*:`))
      expect(serialized).not.toMatch(new RegExp(`"${key}"`))
    }
  })

  it('does not emit placeholder tokens', () => {
    expect(serialized).not.toMatch(/OWNER-PENDING|example|dummy|pendiente/i)
  })

  it('keeps the pending LocalBusiness NAP config out of the rendered layout', () => {
    expect(layoutSource).not.toMatch(/buildLocalBusinessJsonLd/)
    expect(layoutSource).not.toMatch(/LOCAL_BUSINESS_PROFILE/)
    expect(layoutSource).not.toMatch(/local-business/)
    expect(serialized).not.toMatch(/LocalBusiness/)
  })
})
