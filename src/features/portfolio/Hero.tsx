'use client'

import React from 'react'
import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { useLanguage } from '@/context/LanguageContext'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

const ParticleCanvas = dynamic(() => import('./ParticleCanvas'), { ssr: false })
const RadarSweep     = dynamic(() => import('./RadarSweep'),     { ssr: false })

/**
 * Deferrable wrapper: renders `children` once the main hero content has
 * painted (idle delay). Keeps the LCP/TBT cost of the heavy canvas layers
 * out of the critical rendering path.
 */
function DeferAfter({ delay, children }: { delay: number; children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), delay)
    return () => window.clearTimeout(t)
  }, [delay])
  return ready ? <>{children}</> : null
}

/**
 * Radar sweep is hidden below lg purely via CSS, yet its rAF loop still
 * burns main-thread time on phones. Mount it only on real desktops, honoring
 * prefers-reduced-motion, after the page is interactive.
 */
function LazyRadarSweep() {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    if (!window.matchMedia('(min-width: 1024px)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = window.setTimeout(() => setEnabled(true), 2500)
    return () => window.clearTimeout(t)
  }, [])
  if (!enabled) return null
  return <RadarSweep />
}

const TEXT_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.15,
      duration: 0.7,
      ease: 'easeOut',
    },
  }),
}

export default function Hero() {
  const { t } = useLanguage()
  const reduce = useReducedMotion()

  return (
    <section
      id="home"
      className="min-h-[88svh] flex items-center justify-center text-center relative overflow-hidden bg-[var(--bg)] px-6 py-20 sm:py-28"
    >
      <DeferAfter delay={1500}>
        {/* pointer-events left ON so the `grab` hover interaction actually
            reaches the canvas (it was dead behind `pointer-events-none`). The
            hero content sits at z-10 above this z-0 layer, so CTAs/text stay
            fully clickable — only empty hero areas trigger the effect. */}
        <div className="opacity-60">
          <ParticleCanvas />
        </div>
      </DeferAfter>

      <div className="hero-radar invisible lg:visible">
        <LazyRadarSweep />
      </div>

      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-[radial-gradient(circle,var(--hero-glow)_0%,transparent_70%)] pointer-events-none z-0"
      />

      <div className="hero-content relative z-10 max-w-6xl w-full flex flex-col lg:flex-row items-center justify-center gap-12 lg:gap-24 px-4">
        
        <motion.div
          className="hero-avatar relative z-10"
          custom={0} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
        >
          <div className="relative w-[150px] h-[150px] sm:w-[200px] sm:h-[200px] md:w-[240px] md:h-[240px] lg:w-[360px] lg:h-[360px] rounded-3xl overflow-hidden border border-[var(--surface-border)] shadow-[var(--glow-blue)] bg-[var(--surface)] group">
            <Image
              src="/JuanPalacios.webp"
              alt={t('profile.photo_alt')}
              fill
              className="object-cover transition-all duration-1000 scale-105 group-hover:scale-100"
              sizes="(max-width: 640px) 150px, (max-width: 768px) 200px, (max-width: 1024px) 240px, 360px"
              quality={75}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent opacity-60" />
            <div className="absolute top-3 right-3 w-6 h-6 border-t border-r border-[color-mix(in_srgb,var(--blue)_55%,transparent)] rounded-tr-md sm:top-4 sm:right-4 sm:w-8 sm:h-8 sm:border-t-2 sm:border-r-2" />
            <div className="absolute bottom-3 left-3 w-6 h-6 border-b border-l border-[color-mix(in_srgb,var(--blue)_55%,transparent)] rounded-bl-md sm:bottom-4 sm:left-4 sm:w-8 sm:h-8 sm:border-b-2 sm:border-l-2" />
            
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-0.5 bg-black/60 backdrop-blur-md rounded-full border border-[var(--surface-border)] sm:bottom-4 sm:right-4 sm:gap-2 sm:px-3 sm:py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]" />
              <span className="text-xs text-white/70 uppercase tracking-tighter">{t('hero.system_active')}</span>
            </div>
          </div>
        </motion.div>

        <div className="hero-copy text-center lg:text-left flex-1 space-y-5 sm:space-y-6">
          
          <motion.div
            custom={1} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
          >
            <span className="inline-flex items-center gap-2 border border-blue-500/30 bg-blue-500/5 text-[var(--primary)] text-xs tracking-[2px] sm:tracking-[4px] py-1 px-3 sm:py-1.5 sm:px-4 rounded-full uppercase font-bold">
              {t('hero.protocol')}
            </span>
          </motion.div>

          <motion.h1
            custom={1} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
            className="text-[clamp(1.6rem,7vw,2.75rem)] lg:text-[clamp(2.4rem,5vw,4rem)] font-bold leading-[1.07] tracking-tight text-foreground"
          >
            {t('hero.title.first')}{' '}
            <span className="text-[var(--blue)]">
              {t('hero.title.last')}
            </span>
            <span className="block text-[0.32em] sm:text-[0.38em] mt-3 sm:mt-4 text-[var(--gold)] font-medium tracking-[0.1em] sm:tracking-[0.14em] uppercase leading-relaxed max-w-[280px] sm:max-w-xl mx-auto lg:mx-0">
              {t('hero.subtitle').split(' | ').map((s, i) => (
                <React.Fragment key={i}>
                  {s} {i < t('hero.subtitle').split(' | ').length - 1 && <span className="mx-2 text-[var(--text-muted)]">|</span>}
                  {i === 0 && <br className="hidden sm:block" />}
                </React.Fragment>
              ))}
            </span>
          </motion.h1>

          <motion.div
            custom={3} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
            className="flex flex-col gap-2 sm:gap-3"
          >
            <p className="text-sm sm:text-base text-foreground font-semibold tracking-[0.12em] uppercase">
              {t('hero.role')}
            </p>
            <div className="flex justify-center lg:justify-start">
              <p className="text-xs sm:text-sm text-[var(--text-muted)] font-medium max-w-2xl border-l-2 border-blue-600/40 pl-3 sm:pl-4 py-0.5 sm:py-1 text-left">
                {t('hero.role_details')} | <span className="text-[var(--blue)]">#CulturaSegura</span>
              </p>
            </div>
          </motion.div>

          <motion.p
            custom={4} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
            className="text-[var(--text-muted)] text-xs sm:text-sm max-w-md mx-auto lg:mx-0 mb-6 sm:mb-8 leading-relaxed"
          >
            {t('hero.tagline')}
          </motion.p>

          <motion.div
            custom={5} variants={TEXT_VARIANTS} initial="hidden" animate="visible"
            className="flex flex-wrap gap-3 sm:gap-4 justify-center lg:justify-start pt-4"
          >
            <motion.a
              href="#experiencia"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="min-h-11 px-7 sm:px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm uppercase tracking-[0.1em] transition-all shadow-lg shadow-blue-900/20 hover:bg-[color-mix(in_srgb,var(--primary)_88%,black)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {t('hero.cta.history')}
            </motion.a>

            <motion.a
              href="#arquitectura"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="min-h-11 px-7 sm:px-8 py-3 rounded-xl bg-transparent text-foreground font-semibold text-xs sm:text-sm uppercase tracking-[0.1em] border border-[var(--border-interactive)] hover:bg-muted transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {t('hero.cta.architecture')}
            </motion.a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 1 }}
            className="pt-8 flex flex-col items-center gap-1.5 lg:items-start"
          >
            <span className="text-[0.7rem] text-muted-foreground uppercase tracking-[2px]">{t('hero.scroll')}</span>
            <motion.div
              animate={reduce ? undefined : { y: [0, 8, 0] }}
              transition={reduce ? undefined : { repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              className="w-[1.5px] h-7 bg-gradient-to-b from-[var(--blue)] to-transparent rounded"
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}