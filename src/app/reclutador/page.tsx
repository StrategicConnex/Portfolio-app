import ReclutadorView from '@/features/reclutador/ReclutadorView'
import { getServerT } from '@/lib/server-i18n'
import { buildPageMetadata } from '@/lib/seo'

export const generateMetadata = () => buildPageMetadata('reclutador')

export default async function ReclutadorPage() {
  const { language, dict } = await getServerT()
  return <ReclutadorView dict={dict} language={language} />
}
