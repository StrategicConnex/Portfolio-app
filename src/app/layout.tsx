import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import './globals.css'
import { LanguageProvider } from '@/context/LanguageContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { SITE } from '@/lib/constants'
import { languageAlternates } from '@/lib/seo'
import { buildRootJsonLd, serializeJsonLd } from '@/lib/structured-data'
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
  alternates: { canonical: SITE.url, languages: languageAlternates('/') },
}

const jsonLd = serializeJsonLd(buildRootJsonLd())

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const headersStore = await headers()
  const nonce = headersStore.get('x-nonce') ?? undefined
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
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <meta name="color-scheme" suppressHydrationWarning />
        {/* Canonical/hreflang are emitted by `metadata.alternates` (per page),
            so there is intentionally no hand-written <link rel="canonical">. */}
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: jsonLd }}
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
                  nonce={nonce}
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
