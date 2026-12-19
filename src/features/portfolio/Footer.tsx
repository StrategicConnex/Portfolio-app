'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { openConsentPreferences } from '@/lib/consent'
import { SITE } from '@/lib/constants'

export default function Footer() {
  const { t } = useLanguage()
  const [counts, setCounts] = useState<{ visits: number; chat: number } | null>(null)

  useEffect(() => {
    // Count one visit per browser session.
    try {
      if (typeof window !== 'undefined' && !sessionStorage.getItem('site:visited')) {
        sessionStorage.setItem('site:visited', '1')
        void fetch('/api/track/visit', { method: 'POST' }).catch(() => {})
      }
    } catch {
      // ignore storage errors
    }

    // Load global counters.
    let cancelled = false
    fetch('/api/stats/counts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.visits === 'number') {
          setCounts({ visits: data.visits, chat: data.chat ?? 0 })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <footer
      className="text-center px-4 sm:px-8 md:px-12 py-4 md:py-6 pb-28 md:pb-24 text-xs md:text-sm border-t leading-relaxed"
      style={{
        color: 'var(--muted-foreground)',
        borderColor: 'var(--border)',
        background: 'var(--bg)',
      }}
    >
      <p>
        © {new Date().getFullYear()}{' '}
        <span className="font-semibold" style={{ color: 'var(--text)' }}>Juan Felipe Palacios</span>
        {' · '}IT/OT Cybersecurity Architect
        {' · '}Neuquén, Argentina
      </p>
      {counts && (
        <p className="mt-1 text-xs" style={{ color: 'var(--text-subtle)' }} data-testid="site-counts">
          {t('footer.visits')}: {counts.visits.toLocaleString()} · {t('footer.chat_uses')}: {counts.chat.toLocaleString()}
        </p>
      )}
      <nav aria-label={t('footer.nav_label')} className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/recursos" className="py-2 underline underline-offset-4 hover:underline">{t('recursos.hub_label')}</Link>
        <Link href="/estadisticas" className="py-2 underline underline-offset-4 hover:underline">{t('stats.footer_link')}</Link>
        <a href="https://linkedin.com/in/juanfpalacios" target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-4 hover:underline">LinkedIn</a>
        <a href={SITE.social.github} target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-4 hover:underline">GitHub</a>
        <a href="https://www.credly.com/users/juan-palacios.88e7ba6c" target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-4 hover:underline">Credly</a>
        <button
          type="button"
          onClick={openConsentPreferences}
          className="py-2 underline underline-offset-4 hover:underline cursor-pointer"
        >
          {t('footer.cookie_prefs')}
        </button>
      </nav>
    </footer>
  )
}
