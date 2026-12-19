'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import { openConsentPreferences } from '@/lib/consent'

export default function Footer() {
  const { t, language } = useLanguage()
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
      <p className="mt-1 text-xs" style={{ color: 'var(--text-subtle)' }}>
        {t('footer.built_with')}
      </p>
      {counts && (
        <p className="mt-1 text-xs" style={{ color: 'var(--text-subtle)' }} data-testid="site-counts">
          {t('footer.visits')}: {counts.visits.toLocaleString()} · {t('footer.chat_uses')}: {counts.chat.toLocaleString()}
        </p>
      )}
      <p className="mt-3 text-xs" style={{ color: 'var(--text-subtle)' }}>
        <Link href="/recursos" className="underline mr-3" style={{ color: 'inherit' }}>{t('recursos.hub_label')}</Link>
        <Link href="/estadisticas" className="underline mr-3" style={{ color: 'inherit' }}>{t('stats.footer_link')}</Link>
        <a href="https://linkedin.com/in/juanfpalacios" target="_blank" rel="noopener noreferrer" className="underline mr-3" style={{ color: 'inherit' }}>LinkedIn</a>
        <a href="https://github.com/StrategicConnex/" target="_blank" rel="noopener noreferrer" className="underline mr-3" style={{ color: 'inherit' }}>GitHub</a>
        <a href="https://www.credly.com/users/juan-palacios.88e7ba6c" target="_blank" rel="noopener noreferrer" className="underline mr-3" style={{ color: 'inherit' }}>Credly</a>
        <button
          type="button"
          onClick={openConsentPreferences}
          className="underline cursor-pointer"
          style={{ color: 'inherit' }}
        >
          {t('footer.cookie_prefs')}
        </button>
      </p>
    </footer>
  )
}
