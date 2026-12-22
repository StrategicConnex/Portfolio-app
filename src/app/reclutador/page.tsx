import ReclutadorView from '@/features/reclutador/ReclutadorView'
import { getServerT } from '@/lib/server-i18n'
import { buildPageMetadata } from '@/lib/seo'
import { serializeJsonLd } from '@/lib/structured-data'
import { SITE } from '@/lib/constants'

export const generateMetadata = () => buildPageMetadata('reclutador')

export default async function ReclutadorPage() {
  const { language, dict } = await getServerT()
  const profile = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${SITE.url}/reclutador`,
    inLanguage: language,
    mainEntity: { '@id': `${SITE.url}/#person` },
  }
  const jsonLd = serializeJsonLd(profile)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <ReclutadorView dict={dict} language={language} />
    </>
  )
}
