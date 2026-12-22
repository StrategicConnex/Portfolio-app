import type { MetadataRoute } from 'next'
import { VOLUMES } from '@/features/recursos/recursos-volumes'
import { absoluteUrl, languageAlternates } from '@/lib/seo'

/**
 * Public, indexable pages only. No hash fragments, no private/noindex routes
 * and no request-time `lastModified` (the sitemap must stay static).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: '/', changeFrequency: 'weekly' as const, priority: 1 },
    { path: '/recursos', changeFrequency: 'weekly' as const, priority: 0.9 },
    { path: '/estadisticas', changeFrequency: 'daily' as const, priority: 0.5 },
    { path: '/cyber-attack-map', changeFrequency: 'daily' as const, priority: 0.6 },
    { path: '/reclutador', changeFrequency: 'monthly' as const, priority: 0.7 },
    ...VOLUMES.map((v) => ({
      path: `/recursos/${v.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ]

  return pages.map(({ path, changeFrequency, priority }) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
    alternates: { languages: languageAlternates(path) },
  }))
}
