'use client'

import { memo, useState } from 'react'
import { motion } from 'framer-motion'
import Image from 'next/image'
import SectionHeader from '@/components/ui/SectionHeader'
import FadeIn from '@/components/ui/FadeIn'
import { useLanguage } from '@/context/LanguageContext'

/* ─── Feature card data ─── */
type FeatureKey =
  | 'discovery'
  | 'mitre'
  | 'api'
  | 'siem'
  | 'ai'
  | 'reports'
  | 'defense'
  | 'pwa'

interface Feature {
  key: FeatureKey
  icon: string
  color: string
  accent: string
}

const FEATURES: Feature[] = [
  { key: 'discovery', icon: '⟳',  color: 'text-[var(--info)]',   accent: 'border-cyan-500/20 bg-cyan-500/5 hover:border-cyan-500/40' },
  { key: 'mitre',     icon: '◎',  color: 'text-[var(--teal)]',   accent: 'border-teal-500/20 bg-teal-500/5 hover:border-teal-500/40' },
  { key: 'api',       icon: '⊞',  color: 'text-[var(--indigo)]', accent: 'border-indigo-500/20 bg-indigo-500/5 hover:border-indigo-500/40' },
  { key: 'siem',      icon: '⚠',  color: 'text-[var(--warn)]',   accent: 'border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40' },
  { key: 'ai',        icon: '✦',  color: 'text-[var(--rose)]',   accent: 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/40' },
  { key: 'reports',   icon: '⊕',  color: 'text-[var(--blue)]',   accent: 'border-blue-500/20 bg-blue-500/5 hover:border-blue-500/40' },
  { key: 'defense',   icon: '⬡',  color: 'text-[var(--ok)]',     accent: 'border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/40' },
  { key: 'pwa',       icon: '◈',  color: 'text-[var(--violet)]', accent: 'border-violet-500/20 bg-violet-500/5 hover:border-violet-500/40' },
]

/* ─── Metric pill data ─── */
interface Metric {
  label: string
  value: string
  sub: string
  status: 'good' | 'warn' | 'info'
}

/**
 * Cifras verificadas contra el producto en vivo (scaudit.vercel.app, 2026-11-01).
 * Si cambian allá, este bloque y su test tienen que cambiar acá.
 */
const METRICS: Metric[] = [
  { label: 'MITRE',        value: '23',   sub: 'Técnicas ATT&CK v15',      status: 'good' },
  { label: 'Tácticas',     value: '7/14', sub: 'Cobertura Enterprise',      status: 'info' },
  { label: 'Herramientas', value: '46',   sub: 'Escaneo mapeado a MITRE',   status: 'good' },
  { label: 'API REST',     value: '10',   sub: 'Endpoints · OpenAPI 1.1.0', status: 'info' },
  { label: 'Rate limit',   value: '60/m', sub: 'Por API key · ventana 60s', status: 'good' },
  { label: 'Estado',       value: 'Beta', sub: 'Roadmap público abierto',   status: 'warn' },
]

const statusColor = (s: Metric['status']) =>
  s === 'good' ? 'text-[var(--ok)] border-emerald-500/20 bg-emerald-500/5'
  : s === 'warn' ? 'text-[var(--warn)] border-amber-500/20 bg-amber-500/5'
  : 'text-[var(--info)] border-cyan-500/20 bg-cyan-500/5'

/* ─── SC-Sentinel data ─── */
type SentinelFeatureKey =
  | 'motor'
  | 'privacy'
  | 'anon'
  | 'ai'
  | 'flows'
  | 'ot'
  | 'agent'
  | 'dashboard'

interface SentinelFeature {
  key: SentinelFeatureKey
  icon: string
  color: string
  accent: string
}

const SENTINEL_FEATURES: SentinelFeature[] = [
  { key: 'motor',     icon: '⚙',  color: 'text-[var(--info)]',   accent: 'border-cyan-500/20 bg-cyan-500/5 hover:border-cyan-500/40' },
  { key: 'privacy',   icon: '⬡',  color: 'text-[var(--ok)]',     accent: 'border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/40' },
  { key: 'anon',      icon: '◈',  color: 'text-[var(--violet)]', accent: 'border-violet-500/20 bg-violet-500/5 hover:border-violet-500/40' },
  { key: 'ai',        icon: '✦',  color: 'text-[var(--rose)]',   accent: 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/40' },
  { key: 'flows',     icon: '⇄',  color: 'text-[var(--teal)]',   accent: 'border-teal-500/20 bg-teal-500/5 hover:border-teal-500/40' },
  { key: 'ot',        icon: '◎',  color: 'text-[var(--warn)]',   accent: 'border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40' },
  { key: 'agent',     icon: '⊞',  color: 'text-[var(--indigo)]', accent: 'border-indigo-500/20 bg-indigo-500/5 hover:border-indigo-500/40' },
  { key: 'dashboard', icon: '◉',  color: 'text-[var(--blue)]',   accent: 'border-blue-500/20 bg-blue-500/5 hover:border-blue-500/40' },
]

const SENTINEL_METRICS: Metric[] = [
  { label: 'Reglas',      value: '9',     sub: 'Deterministas y explicables', status: 'good' },
  { label: 'Ventana',     value: '30s',   sub: 'Agregación continua',         status: 'info' },
  { label: 'Protocolos',  value: '4',     sub: 'OT pasivos · Modbus, DNP3, IEC-104, S7', status: 'good' },
  { label: 'Crates Rust', value: '12',    sub: 'Agente local modular',        status: 'info' },
  { label: 'Modos',       value: '2',     sub: 'PCAP + NetFlow/IPFIX',        status: 'good' },
  { label: 'Versión',     value: 'v0.1.17', sub: 'Windows · Linux',           status: 'info' },
]

type SentinelShotKey = 'overview' | 'alerts' | 'ot' | 'hosts'

const SENTINEL_SHOTS: { key: SentinelShotKey; src: string }[] = [
  { key: 'overview', src: '/sentinel-overview.webp' },
  { key: 'alerts',   src: '/sentinel-alerts.webp' },
  { key: 'ot',       src: '/sentinel-ot.webp' },
  { key: 'hosts',    src: '/sentinel-hosts.webp' },
]

const SENTINEL_BENEFITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

/* ─── Component ─── */
const SCAudit = () => {
  const { t } = useLanguage()
  const [activeShot, setActiveShot] = useState<SentinelShotKey>('overview')
  const shot = SENTINEL_SHOTS.find((s) => s.key === activeShot) ?? SENTINEL_SHOTS[0]

  return (
    <section
      id="scaudit"
      className="py-20 sm:py-28 px-6 lg:px-8 relative overflow-hidden"
      aria-label={t('scaudit.label')}
    >
      {/* ── Background separators ── */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#1E90FF30] to-transparent" />
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#C5A46D20] to-transparent" />

      {/* ── Decorative gradient orb ── */}
      <div
        className="absolute top-1/3 right-0 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(30,144,255,0.04) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="container px-4 mx-auto max-w-7xl">

        {/* ════════════════════════════════════════════════════════════
            Producto 1 · StrategicAudit Pro (SaaS)
           ════════════════════════════════════════════════════════════ */}

        {/* ── Section header ── */}
        <FadeIn>
          <SectionHeader
            label={t('scaudit.label')}
            title={t('scaudit.title')}
            highlight={t('scaudit.highlight')}
            center={false}
          />
        </FadeIn>

        {/* ── Description + Badge row ── */}
        <FadeIn delay={0.1}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-14 -mt-4">
            <p className="text-[var(--text-muted)] text-[0.9rem] leading-relaxed max-w-2xl">
              {t('scaudit.description')}
            </p>
            <div className="flex flex-wrap gap-2 sm:ml-auto flex-shrink-0">
              {['MITRE ATT&CK', 'API REST v1', 'BETA'].map(badge => (
                <span
                  key={badge}
                  className="text-[0.6rem] font-bold uppercase tracking-widest px-2.5 py-1 rounded border border-[var(--surface-border)] bg-[var(--surface-fill)] text-[var(--text-muted)]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* ── Main grid: image left + features right ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10 xl:gap-16 items-start mb-16">

          {/* Left: product visual */}
          <FadeIn direction="left" delay={0.1}>
            <div className="relative rounded-2xl overflow-hidden border border-[var(--surface-border)] shadow-[0_30px_80px_rgba(0,0,0,0.6)] group">
              {/* Scanline effect overlay */}
              <div
                className="absolute inset-0 z-10 pointer-events-none"
                style={{
                  background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(30,144,255,0.015) 2px, rgba(30,144,255,0.015) 4px)',
                }}
                aria-hidden="true"
              />
              {/* Status bar */}
              <div className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-[var(--surface-overlay)] backdrop-blur-sm rounded-md px-2.5 py-1.5 border border-[var(--surface-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[0.6rem] font-mono font-bold text-[var(--ok)] uppercase tracking-widest">
                  {t('scaudit.status.live')}
                </span>
              </div>
              <Image
                src="/scaudit-dashboard.webp"
                alt={t('scaudit.img.alt')}
                width={960}
                height={600}
                className="w-full h-auto block transition-transform duration-700 group-hover:scale-[1.01]"
                priority={false}
              />
              {/* Bottom gradient overlay */}
              <div
                className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
                style={{ background: 'linear-gradient(to top, var(--bg) 0%, transparent 100%)' }}
                aria-hidden="true"
              />
            </div>
          </FadeIn>

          {/* Right: feature cards grid */}
          <FadeIn direction="right" delay={0.2}>
            <div className="grid grid-cols-2 gap-3">
              {FEATURES.map((f, i) => (
                <motion.div
                  key={f.key}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: 0.05 * i }}
                  className={`glass rounded-xl p-4 border transition-all duration-300 cursor-default group ${f.accent}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`text-xl leading-none mt-0.5 flex-shrink-0 ${f.color}`}
                      aria-hidden="true"
                    >
                      {f.icon}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-[0.72rem] font-bold mb-0.5 transition-colors ${f.color}`}>
                        {t(`scaudit.feat.${f.key}.name`)}
                      </div>
                      <div className="text-[0.65rem] text-[var(--text-subtle)] leading-relaxed line-clamp-2 group-hover:text-[var(--text-muted)] transition-colors">
                        {t(`scaudit.feat.${f.key}.desc`)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </FadeIn>
        </div>

        {/* ── Metrics bar ── */}
        <FadeIn delay={0.3}>
          <div className="glass scanline-container rounded-2xl border border-[var(--surface-border)] overflow-hidden mb-10">
            {/* Bar header */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-fill)]">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-[0.6rem] font-mono font-bold text-[var(--blue)] uppercase tracking-[2px]">
                  {t('scaudit.metrics.title')}
                </span>
              </div>
              <span className="text-[0.58rem] text-[var(--text-faint)] font-mono">{t('scaudit.metrics.source')}</span>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-[var(--surface-border)]">
              {METRICS.map((m) => (
                <div key={m.label} className="px-5 py-4 flex flex-col gap-1 hover:bg-[var(--surface-fill)] transition-colors">
                  <span className="text-[0.58rem] text-[var(--text-subtle)] uppercase tracking-widest font-bold">{m.label}</span>
                  <span className={`text-xl font-bold font-mono ${statusColor(m.status).split(' ')[0]}`}>{m.value}</span>
                  <span className="text-[0.58rem] text-[var(--text-faint)] leading-tight">{m.sub}</span>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* ── CTA block ── */}
        <FadeIn delay={0.35}>
          <div
            className="relative rounded-2xl border border-[var(--surface-border)] overflow-hidden p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
            style={{ background: 'linear-gradient(135deg, rgba(30,144,255,0.06) 0%, rgba(197,164,109,0.04) 100%)' }}
          >
            {/* Left copy */}
            <div className="max-w-lg">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[0.58rem] font-bold uppercase tracking-[3px] text-[var(--blue)]">
                  {t('scaudit.cta.badge')}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mb-1.5 tracking-tight">
                {t('scaudit.cta.title')}
              </h3>
              <p className="text-[0.82rem] text-[var(--text-muted)] leading-relaxed">
                {t('scaudit.cta.desc')}
              </p>
            </div>

            {/* Right CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
              <a
                href="https://scaudit.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold tracking-tight text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                style={{ background: `linear-gradient(135deg, var(--blue), color-mix(in srgb, var(--blue) 70%, black))`, boxShadow: `0 0 24px color-mix(in srgb, var(--blue) 30%, transparent)` }}
              >
                <span aria-hidden="true">→</span>
                {t('scaudit.cta.primary')}
              </a>
              <a
                href="https://scaudit.vercel.app/disclaimer"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold tracking-tight text-[var(--text-secondary)] border border-[var(--border-interactive)] hover:border-[var(--surface-border-strong)] hover:text-[var(--text-primary)] transition-all duration-200 bg-[var(--surface-fill)] hover:bg-[var(--surface-fill-strong)]"
              >
                {t('scaudit.cta.secondary')}
              </a>
            </div>
          </div>
        </FadeIn>

        {/* ════════════════════════════════════════════════════════════
            Producto 2 · SC-Sentinel (proyecto personal)
           ════════════════════════════════════════════════════════════ */}

        <div className="my-20 h-[1px] bg-gradient-to-r from-transparent via-[#1E90FF30] to-transparent" />

        <FadeIn>
          <SectionHeader
            label={t('sentinel.label')}
            title={t('sentinel.title')}
            highlight={t('sentinel.highlight')}
            center={false}
          />
        </FadeIn>

        {/* ── Description + Badge row ── */}
        <FadeIn delay={0.1}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-14 -mt-4">
            <p className="text-[var(--text-muted)] text-[0.9rem] leading-relaxed max-w-2xl">
              {t('sentinel.description')}
            </p>
            <div className="flex flex-wrap gap-2 sm:ml-auto flex-shrink-0">
              {['RUST', 'IT + OT', 'ZERO-RAW-PACKET'].map(badge => (
                <span
                  key={badge}
                  className="text-[0.6rem] font-bold uppercase tracking-widest px-2.5 py-1 rounded border border-[var(--surface-border)] bg-[var(--surface-fill)] text-[var(--text-muted)]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* ── Main grid: architecture flow left + features right ── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10 xl:gap-16 items-start mb-12">

          {/* Left: dashboard screenshot gallery */}
          <FadeIn direction="left" delay={0.1}>
            <div>
              <div className="relative rounded-2xl overflow-hidden border border-[var(--surface-border)] shadow-[0_30px_80px_rgba(0,0,0,0.6)] group">
                <div className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-[var(--surface-overlay)] backdrop-blur-sm rounded-md px-2.5 py-1.5 border border-[var(--surface-border)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[0.6rem] font-mono font-bold text-[var(--ok)] uppercase tracking-widest">
                    {t('sentinel.status.live')}
                  </span>
                </div>
                <Image
                  src={shot.src}
                  alt={t(`sentinel.shot.${shot.key}.alt`)}
                  width={1440}
                  height={720}
                  sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw"
                  className="w-full h-auto block transition-transform duration-700 group-hover:scale-[1.01]"
                />
                <div
                  className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none"
                  style={{ background: 'linear-gradient(to top, var(--bg) 0%, transparent 100%)' }}
                  aria-hidden="true"
                />
              </div>

              {/* Thumbnails */}
              <div
                className="grid grid-cols-4 gap-2 sm:gap-3 mt-3"
                role="group"
                aria-label={t('sentinel.gallery.label')}
              >
                {SENTINEL_SHOTS.map((s) => {
                  const active = s.key === activeShot
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setActiveShot(s.key)}
                      aria-pressed={active}
                      className={`relative rounded-lg overflow-hidden border transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${active ? 'border-[var(--blue)]' : 'border-[var(--surface-border)] hover:border-[var(--surface-border-strong)]'}`}
                    >
                      <Image
                        src={s.src}
                        alt=""
                        width={1440}
                        height={720}
                        sizes="150px"
                        className={`w-full h-auto block transition-opacity duration-200 ${active ? '' : 'opacity-60 hover:opacity-100'}`}
                      />
                      <span className="block bg-[var(--surface-fill)] px-2 py-1 text-center text-xs font-medium text-[var(--text-secondary)] truncate">
                        {t(`sentinel.shot.${s.key}.label`)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </FadeIn>

          {/* Right: feature cards grid */}
          <FadeIn direction="right" delay={0.2}>
            <div className="grid grid-cols-2 gap-3">
              {SENTINEL_FEATURES.map((f, i) => (
                <motion.div
                  key={f.key}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: 0.05 * i }}
                  className={`glass rounded-xl p-4 border transition-all duration-300 cursor-default group ${f.accent}`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`text-xl leading-none mt-0.5 flex-shrink-0 ${f.color}`}
                      aria-hidden="true"
                    >
                      {f.icon}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-[0.72rem] font-bold mb-0.5 transition-colors ${f.color}`}>
                        {t(`sentinel.feat.${f.key}.name`)}
                      </div>
                      <div className="text-[0.65rem] text-[var(--text-subtle)] leading-relaxed line-clamp-2 group-hover:text-[var(--text-muted)] transition-colors">
                        {t(`sentinel.feat.${f.key}.desc`)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </FadeIn>
        </div>

        {/* ── Architecture flow ── */}
        <FadeIn delay={0.22}>
          <div className="glass rounded-2xl border border-[var(--surface-border)] overflow-hidden mb-10">
            <div className="flex items-center gap-2 px-6 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-fill)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[0.6rem] font-mono font-bold text-[var(--blue)] uppercase tracking-[2px]">
                {t('sentinel.flow.title')}
              </span>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 md:items-center">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="text-[0.72rem] font-bold text-[var(--ok)] mb-1">
                  {t('sentinel.flow.local.title')}
                </div>
                <p className="text-[0.68rem] text-[var(--text-muted)] leading-relaxed">
                  {t('sentinel.flow.local.desc')}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-[var(--text-subtle)]" aria-hidden="true">
                <span className="h-[1px] w-8 bg-[var(--surface-border)] hidden md:block" />
                <span className="text-[0.6rem] font-mono uppercase tracking-widest text-center">solo agregados + HMAC</span>
                <span className="h-[1px] w-8 bg-[var(--surface-border)] hidden md:block" />
              </div>
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="text-[0.72rem] font-bold text-[var(--info)] mb-1">
                  {t('sentinel.flow.cloud.title')}
                </div>
                <p className="text-[0.68rem] text-[var(--text-muted)] leading-relaxed">
                  {t('sentinel.flow.cloud.desc')}
                </p>
              </div>
            </div>
            <div className="px-6 pb-6">
              <p className="text-[0.65rem] text-[var(--text-subtle)] leading-relaxed border-l-2 border-emerald-500/40 pl-3">
                {t('sentinel.flow.note')}
              </p>
            </div>
          </div>
        </FadeIn>

        {/* ── Benefits panel ── */}
        <FadeIn delay={0.25}>
          <div className="glass rounded-2xl border border-[var(--surface-border)] overflow-hidden mb-10">
            <div className="flex items-center gap-2 px-6 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-fill)]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[0.6rem] font-mono font-bold text-[var(--ok)] uppercase tracking-[2px]">
                {t('sentinel.benefits.title')}
              </span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 p-6 list-none">
              {SENTINEL_BENEFITS.map((n) => (
                <li key={n} className="flex items-start gap-3 text-[0.78rem] text-[var(--text-muted)] leading-relaxed">
                  <span
                    className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-[0.55rem] font-bold text-[var(--ok)]"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  {t(`sentinel.benefits.${n}`)}
                </li>
              ))}
            </ul>
          </div>
        </FadeIn>

        {/* ── Metrics bar ── */}
        <FadeIn delay={0.3}>
          <div className="glass scanline-container rounded-2xl border border-[var(--surface-border)] overflow-hidden mb-10">
            <div className="flex items-center justify-between px-6 py-3 border-b border-[var(--surface-border)] bg-[var(--surface-fill)]">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-[0.6rem] font-mono font-bold text-[var(--blue)] uppercase tracking-[2px]">
                  {t('sentinel.metrics.title')}
                </span>
              </div>
              <span className="text-[0.58rem] text-[var(--text-faint)] font-mono">{t('sentinel.metrics.source')}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-[var(--surface-border)]">
              {SENTINEL_METRICS.map((m) => (
                <div key={m.label} className="px-5 py-4 flex flex-col gap-1 hover:bg-[var(--surface-fill)] transition-colors">
                  <span className="text-[0.58rem] text-[var(--text-subtle)] uppercase tracking-widest font-bold">{m.label}</span>
                  <span className={`text-xl font-bold font-mono ${statusColor(m.status).split(' ')[0]}`}>{m.value}</span>
                  <span className="text-[0.58rem] text-[var(--text-faint)] leading-tight">{m.sub}</span>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* ── CTA block ── */}
        <FadeIn delay={0.35}>
          <div
            className="relative rounded-2xl border border-[var(--surface-border)] overflow-hidden p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
            style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.06) 0%, rgba(30,144,255,0.04) 100%)' }}
          >
            <div className="max-w-lg">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[0.58rem] font-bold uppercase tracking-[3px] text-[var(--ok)]">
                  {t('sentinel.cta.badge')}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mb-1.5 tracking-tight">
                {t('sentinel.cta.title')}
              </h3>
              <p className="text-[0.82rem] text-[var(--text-muted)] leading-relaxed">
                {t('sentinel.cta.desc')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
              <a
                href="https://sc-sentinel.vercel.app/demo"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold tracking-tight text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
                style={{ background: `linear-gradient(135deg, var(--ok), color-mix(in srgb, var(--ok) 70%, black))`, boxShadow: `0 0 24px color-mix(in srgb, var(--ok) 30%, transparent)` }}
              >
                <span aria-hidden="true">→</span>
                {t('sentinel.cta.primary')}
              </a>
              <a
                href="https://sc-sentinel.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold tracking-tight text-[var(--text-secondary)] border border-[var(--border-interactive)] hover:border-[var(--surface-border-strong)] hover:text-[var(--text-primary)] transition-all duration-200 bg-[var(--surface-fill)] hover:bg-[var(--surface-fill-strong)]"
              >
                {t('sentinel.cta.secondary')}
              </a>
            </div>
          </div>
        </FadeIn>

      </div>
    </section>
  )
}

export default memo(SCAudit)
