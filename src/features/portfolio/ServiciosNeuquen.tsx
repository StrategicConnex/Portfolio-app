'use client'

import Link from 'next/link'
import SectionHeader from '@/components/ui/SectionHeader'
import FadeIn from '@/components/ui/FadeIn'
import { useLanguage } from '@/context/LanguageContext'

const SERVICES = [
  { title: 'local.service.audit.title', desc: 'local.service.audit.desc' },
  { title: 'local.service.siem.title', desc: 'local.service.siem.desc' },
  { title: 'local.service.purdue.title', desc: 'local.service.purdue.desc' },
  { title: 'local.service.consulting.title', desc: 'local.service.consulting.desc' },
]

const LINKS = [
  { href: '/recursos', key: 'local.links.resources' },
  { href: '/recursos/vol2', key: 'local.links.ot' },
  { href: '/recursos/vol3', key: 'local.links.integration' },
  { href: '/recursos/vol4', key: 'local.links.security' },
  { href: '/estadisticas', key: 'local.links.stats' },
  { href: '/cyber-attack-map', key: 'local.links.map' },
  { href: '#contacto', key: 'local.links.contact' },
]

/**
 * Phase 3 on-site local SEO section: IT/OT services in Neuquén.
 * Uses only facts already stated on the site (no invented clients, numbers,
 * street address or phone). Internal links point to real routes and anchors.
 */
export default function ServiciosNeuquen() {
  const { t } = useLanguage()

  return (
    <section
      id="servicios-neuquen"
      className="py-20 sm:py-28 px-6 lg:px-8"
      style={{ background: 'var(--bg)' }}
    >
      <div className="max-w-[1100px] mx-auto">
        <SectionHeader
          label={t('local.label')}
          title={t('local.title')}
          highlight={t('local.highlight')}
        />

        <FadeIn>
          <p
            className="max-w-3xl text-sm leading-relaxed mb-10"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('local.intro')}
          </p>
        </FadeIn>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SERVICES.map((s, i) => (
            <FadeIn key={s.title} delay={i * 0.08}>
              <article
                className="h-full rounded-2xl p-6"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
              >
                <h3
                  className="text-base font-bold mb-2"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {t(s.title)}
                </h3>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t(s.desc)}
                </p>
              </article>
            </FadeIn>
          ))}
        </div>

        <FadeIn delay={0.2}>
          <nav aria-label={t('local.links.title')} className="mt-12">
            <h3
              className="text-xs font-bold uppercase tracking-[3px] mb-4"
              style={{ color: 'var(--blue)' }}
            >
              {t('local.links.title')}
            </h3>
            <ul className="flex flex-wrap gap-2 list-none p-0 m-0">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex items-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors hover:border-[var(--blue)]/50 hover:text-[var(--blue)]"
                    style={{
                      borderColor: 'var(--border-interactive)',
                      background: 'var(--card)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {t(l.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p
            className="mt-8 text-xs leading-relaxed"
            style={{ color: 'var(--text-subtle)' }}
          >
            {t('local.note')}
          </p>
        </FadeIn>
      </div>
    </section>
  )
}
