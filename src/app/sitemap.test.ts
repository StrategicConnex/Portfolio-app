import { describe, expect, it } from 'vitest'
import sitemap from './sitemap'
import robots from './robots'
import { VOLUMES } from '@/features/recursos/recursos-volumes'
import { SITE } from '@/lib/constants'

describe('sitemap.xml', () => {
  const entries = sitemap()
  const urls = entries.map((e) => e.url)

  it('lists only clean public URLs without hash fragments or private routes', () => {
    expect(urls.length).toBeGreaterThanOrEqual(5 + VOLUMES.length)
    for (const url of urls) {
      expect(url).not.toContain('#')
      expect(url).not.toContain('/estadisticas-privadas')
      expect(url).not.toContain('/api/')
      expect(url.startsWith(SITE.url)).toBe(true)
    }
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('includes home, recursos, estadisticas, map, reclutador and every volume', () => {
    expect(urls).toContain(SITE.url)
    expect(urls).toContain(`${SITE.url}/recursos`)
    expect(urls).toContain(`${SITE.url}/estadisticas`)
    expect(urls).toContain(`${SITE.url}/cyber-attack-map`)
    expect(urls).toContain(`${SITE.url}/reclutador`)
    for (const vol of VOLUMES) {
      expect(urls).toContain(`${SITE.url}/recursos/${vol.slug}`)
    }
  })

  it('uses the shared hreflang alternates with x-default and no dynamic lastModified', () => {
    for (const entry of entries) {
      expect(entry.lastModified).toBeUndefined()
      expect(entry.alternates?.languages).toHaveProperty('es-AR')
      expect(entry.alternates?.languages).toHaveProperty('en')
      expect(entry.alternates?.languages).toHaveProperty('x-default')
    }
  })
})

describe('robots.txt', () => {
  it('disallows the API and the private stats panel', () => {
    const result = robots()
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules]
    const disallow = rules.flatMap((r) => r.disallow ?? [])
    expect(disallow).toContain('/api/')
    expect(disallow).toContain('/estadisticas-privadas')
    expect(result.sitemap).toBe(`${SITE.url}/sitemap.xml`)
  })
})
