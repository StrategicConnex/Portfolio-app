import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import './globals.css'
import { LanguageProvider } from '@/context/LanguageContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { SITE } from '@/lib/constants'
import { LANGUAGE_COOKIE, detectLanguageServer } from '@/lib/language'
import { THEME_COOKIE, THEME_INIT_SCRIPT, detectThemeServer } from '@/lib/theme'
import React from 'react'
import { ObservabilityProvider } from '@/components/observability/ObservabilityProvider'
import MotionProvider from '@/components/ui/MotionProvider'
import { RumScript } from '@/components/observability/RumScript'
import { ConsentBanner } from '@/components/consent/ConsentBanner'
import { HtmlLangUpdater } from '@/features/portfolio/HtmlLangUpdater'
import { SkipToContent } from '@/components/ui/SkipToContent'
import Navbar from '@/features/portfolio/Navbar'
import Footer from '@/features/portfolio/Footer'
import { AskAICopilotShell } from '@/features/ask-ai/components/ask-ai/AskAICopilotShell'

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: 'Juan Felipe Palacios – Consultoría IT/OT Neuquén | Ciberseguridad para Oil & Gas en Vaca Muerta',
  description: SITE.description,
  keywords: SITE.keywords,
  authors: [{ name: SITE.name, url: SITE.social.linkedin }],
  creator: SITE.creator,
  applicationName: SITE.applicationName,
  publisher: SITE.publisher,
  openGraph: {
    title: 'Juan Felipe Palacios – Consultoría IT/OT Neuquén | Ciberseguridad para Oil & Gas en Vaca Muerta',
    description: 'Referente en ciberseguridad industrial y consultoría IT/OT para Oil & Gas en Neuquén y Vaca Muerta.',
    type: 'website',
    locale: SITE.locale,
    url: SITE.url,
    siteName: SITE.applicationName,
    images: [
      {
        // Default social card for routes without page metadata; pages override
        // it through `buildPageMetadata()` with their own 1200×630 card.
        url: `${SITE.url}/og/home-es.jpg`,
        type: 'image/jpeg',
        alt: 'Juan Felipe Palacios — Ciberseguridad Industrial IT/OT',
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Juan Felipe Palacios – Consultoría IT/OT Neuquén | Ciberseguridad para Oil & Gas',
    description: 'Consultoría IT/OT y Ciberseguridad Industrial para Oil & Gas en Vaca Muerta y Neuquén.',
    creator: '@juanfpalacios',
    site: '@juanfpalacios',
    images: [`${SITE.url}/og/home-es.jpg`],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: SITE.url, languages: { 'es-AR': SITE.url, en: `${SITE.url}?lang=en` } },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': `${SITE.url}/#person`,
      name: SITE.name,
      jobTitle: 'Arquitecto IT/OT – Ciberseguridad Industrial',
      description: 'Especialista en ciberseguridad industrial con 20+ años en Oil & Gas. IEC 62443, NIST CSF, SCADA, Modelo Purdue. Basado en Neuquén, Argentina.',
      url: SITE.url,
      sameAs: [SITE.social.linkedin, SITE.social.github, SITE.social.twitter],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Neuquén',
        addressRegion: 'Neuquén',
        addressCountry: 'AR',
      },
      knowsAbout: [
        'Ciberseguridad Industrial Argentina', 'IEC 62443', 'NIST CSF', 'SCADA', 'Modelo Purdue',
        'Oil & Gas Vaca Muerta', 'SIEM Security Onion', 'Arquitectura IT/OT',
        'Infraestructura Crítica', 'Seguridad de Redes', 'Continuidad de Negocio',
      ],
    },
    {
      '@type': 'ProfessionalService',
      name: 'Juan Felipe Palacios – Consultoría IT/OT Neuquén',
      serviceType: 'Ciberseguridad para Oil & Gas en Vaca Muerta',
      description: 'Servicios de consultoría en ciberseguridad industrial, arquitectura de redes IT/OT y gestión de infraestructura crítica para el sector Oil & Gas en Vaca Muerta.',
      url: SITE.url,
      // Perfiles verificados del dueño (LinkedIn confirmado 2026-12-18). GBP /
      // Bing Places se sumarán aquí cuando el dueño los cree (Fase 4 / T15).
      sameAs: [SITE.social.linkedin, SITE.social.github, SITE.social.twitter],
      areaServed: ['Neuquén', 'Argentina', 'Vaca Muerta'],
      // Servicio de área (service-area business): sin dirección postal calle
      // ni coordenadas geo, porque no hay un local público declarado y las
      // coordenadas no deben inventarse (decisión D4). Solo se afirma el área
      // servida y la ciudad/región/país de residencia, que sí son reales.
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Neuquén',
        addressRegion: 'Neuquén',
        addressCountry: 'AR',
      },
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Servicios de Ciberseguridad IT/OT',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Auditoría de Seguridad OT/IT' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Implementación SIEM' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Diseño Arquitectura Purdue' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Consultoría IEC 62443 / NIST' } },
        ],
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
    {
      '@type': 'BreadcrumbList',
      '@id': `${SITE.url}/breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: 'Perfil Profesional', item: `${SITE.url}/#perfil` },
        { '@type': 'ListItem', position: 3, name: 'Experiencia IT/OT', item: `${SITE.url}/#experiencia` },
        { '@type': 'ListItem', position: 4, name: 'Servicios', item: `${SITE.url}/#servicios` },
        { '@type': 'ListItem', position: 5, name: 'Certificaciones', item: `${SITE.url}/#certificaciones` },
        { '@type': 'ListItem', position: 6, name: 'Contacto', item: `${SITE.url}/#contacto` },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE.url}/faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: '¿Qué servicios de ciberseguridad industrial ofreces?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Ofrezco auditorías de seguridad OT/IT, implementación de SIEM (Security Onion), diseño de arquitectura basada en el modelo Purdue, consultoría en IEC 62443 y NIST CSF, análisis de vulnerabilidades y respuesta a incidentes para infraestructura crítica.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Qué experiencia tienes en el sector Oil & Gas en Vaca Muerta?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Cuento con más de 20 años de trayectoria en operación y seguridad de infraestructura TI y OT en el sector Oil & Gas en Vaca Muerta, Neuquén. He liderado proyectos de seguridad perimetral, segmentación de redes y monitoreo continuo con Security Onion, cumpliendo con estándares internacionales como IEC 62443 y SOX.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Qué es el modelo Purdue en ciberseguridad OT?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'El modelo Purdue (ISA-95) es una arquitectura de referencia para redes industriales (OT) que segmenta los sistemas de control en seis niveles, desde sensores y actuadores (Nivel 0) hasta la red corporativa (Nivel 4). Su correcta implementación es clave para la seguridad de infraestructura crítica como la de Vaca Muerta.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cómo puedo contactarte para consultoría IT/OT?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Puedes contactarme a través del formulario de contacto en mi sitio web, enviarme un mensaje por LinkedIn o descargar mi CV completo desde la sección de contacto. También puedes usar el asistente AI en la esquina inferior derecha para consultas rápidas.',
          },
        },
      ],
    },
  ],
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const headersStore = await headers()
  const langCookie = cookieStore.get(LANGUAGE_COOKIE)
  const themeCookie = cookieStore.get(THEME_COOKIE)

  // Initial language via the shared seam: cookie → Accept-Language header → default.
  // Same rule as detectLanguageClient() — both live in src/lib/language.ts.
  const initialLang = detectLanguageServer(
    langCookie?.value,
    headersStore.get('accept-language'),
  )

  // Initial theme preference via the theme seam (cookie → 'system' default).
  // The concrete theme is resolved client-side by the inline no-flash script
  // before first paint; the provider hydrates to the same value.
  const initialTheme = detectThemeServer(themeCookie?.value)

  // RUM stays off localhost even in `next start` runs of the production
  // build: local dev traffic must not land in the production SCAudit
  // dataset. The same-origin `/api/rum` proxy would accept it.
  const host = headersStore.get('host') ?? ''
  const isLocalHost =
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('[::1]') ||
    host.startsWith('0.0.0.0')

  return (
    <html lang={initialLang} suppressHydrationWarning>
      <head>
        {/* The no-flash script sets the class + color-scheme before first
            paint (cookie → prefers-color-scheme → light/dark). The meta is
            rendered without a value and updated by the script — the
            suppressHydrationWarning keeps React from diffing it. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <meta name="color-scheme" suppressHydrationWarning />
        {/* Canonical/hreflang are emitted by `metadata.alternates` (per page),
            so there is intentionally no hand-written <link rel="canonical">. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground">
        <SkipToContent />
        <LanguageProvider initialLanguage={initialLang}>
          <ThemeProvider initialPreference={initialTheme}>
            <MotionProvider>
              <HtmlLangUpdater />
              <ObservabilityProvider>
              {/* Chrome global en TODAS las rutas: sin esto, cualquier página
                  fuera de la home (p. ej. /recursos) queda huérfana — sin menú,
                  sin footer y sin copiloto, un callejón sin salida para quien
                  llega desde buscadores. */}
              <Navbar />
              {children}
              <AskAICopilotShell />
              <Footer />
              <ConsentBanner />
              {/* SCAudit RUM: consent-gated + SRI. Localhost never loads it.
                  The script posts to the same-origin `/api/rum` proxy, so the
                  browser never talks to scaudit.vercel.app. */}
              {process.env.NODE_ENV === 'production' && !isLocalHost && (
                <RumScript
                  src={SITE.scaudit.scriptUrl}
                  projectId={SITE.scaudit.projectId}
                  apiUrl={SITE.scaudit.proxyUrl}
                  integrity={SITE.scaudit.integrity}
                />
              )}
            </ObservabilityProvider>
            </MotionProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
