import { SITE } from './constants'

/**
 * Root structured data for the service-area business (Phase 3).
 *
 * Emits only facts confirmed by the owner: Person, ProfessionalService with
 * areaServed + Service offers, and WebSite. It never emits a street address,
 * geo coordinates, opening hours, telephone, ratings or reviews (decision D4),
 * nor FAQPage/BreadcrumbList while those are not visible on the page.
 */
const AREA_SERVED = ['Neuquén', 'Vaca Muerta', 'Patagonia', 'Argentina']

const SERVICES = [
  'Auditoría de Seguridad OT/IT',
  'Implementación SIEM',
  'Diseño Arquitectura Purdue',
  'Consultoría IEC 62443 / NIST',
]

export function buildRootJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${SITE.url}/#person`,
        name: SITE.name,
        jobTitle: 'Arquitecto IT/OT – Ciberseguridad Industrial',
        description:
          'Especialista en ciberseguridad industrial con 20+ años en Oil & Gas. IEC 62443, NIST CSF, SCADA, Modelo Purdue. Basado en Neuquén, Argentina.',
        url: SITE.url,
        sameAs: [SITE.social.linkedin, SITE.social.github, SITE.social.twitter],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Neuquén',
          addressRegion: 'Neuquén',
          addressCountry: 'AR',
        },
        knowsAbout: [
          'Ciberseguridad Industrial Argentina',
          'IEC 62443',
          'NIST CSF',
          'SCADA',
          'Modelo Purdue',
          'Oil & Gas Vaca Muerta',
          'SIEM Security Onion',
          'Arquitectura IT/OT',
          'Infraestructura Crítica',
          'Seguridad de Redes',
          'Continuidad de Negocio',
        ],
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${SITE.url}/#service`,
        name: 'Juan Felipe Palacios – Consultoría IT/OT Neuquén',
        serviceType: 'Ciberseguridad para Oil & Gas en Vaca Muerta',
        description:
          'Servicios de consultoría en ciberseguridad industrial, arquitectura de redes IT/OT y gestión de infraestructura crítica para el sector Oil & Gas en Vaca Muerta.',
        url: SITE.url,
        // Perfiles verificados del dueño. GBP / Bing Places se sumarán aquí
        // cuando el dueño los cree y aporte las URLs reales.
        sameAs: [SITE.social.linkedin, SITE.social.github, SITE.social.twitter],
        areaServed: AREA_SERVED,
        // Service-area business: sin calle ni coordenadas porque no hay local
        // público declarado. Solo se afirma localidad/región/país reales (D4).
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Neuquén',
          addressRegion: 'Neuquén',
          addressCountry: 'AR',
        },
        founder: { '@id': `${SITE.url}/#person` },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Servicios de Ciberseguridad IT/OT',
          itemListElement: SERVICES.map((name) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name,
              areaServed: AREA_SERVED,
              provider: { '@id': `${SITE.url}/#service` },
            },
          })),
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        url: SITE.url,
        name: SITE.applicationName,
        inLanguage: ['es-AR', 'en'],
        publisher: { '@id': `${SITE.url}/#person` },
      },
    ],
  }
}

/** Serializes JSON-LD safely for inline `<script>` tags. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
