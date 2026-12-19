'use client'

import { useMemo, useCallback, useRef, useEffect } from 'react'
import { useReducedMotion } from 'framer-motion'
import Particles, { ParticlesProvider, useParticlesProvider } from '@tsparticles/react'
import { loadLinksPreset } from '@tsparticles/preset-links'
import type { Engine, Container } from '@tsparticles/engine'

function ParticlesInner({ options }: { options: Record<string, unknown> }) {
  const { loaded } = useParticlesProvider()
  const wrapRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<Container | null>(null)

  // Pause the rAF loop when the hero scrolls out of view: the field is a
  // background decoration, so it must not keep burning main-thread/GPU time
  // once the user has scrolled past it. `pauseOnBlur` (in options) covers the
  // hidden-tab case; this covers "visible tab, hero offscreen".
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        const c = containerRef.current
        if (!c) return
        if (entries[0]?.isIntersecting) void c.play()
        else void c.pause()
      },
      { threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [loaded])

  if (!loaded) {
    return (
      <div
        ref={wrapRef}
        style={{ position: 'absolute', inset: 0, zIndex: 0 }}
        aria-hidden="true"
      />
    )
  }

  return (
    <div
      ref={wrapRef}
      style={{ position: 'absolute', inset: 0, zIndex: 0, overflow: 'hidden' }}
      aria-hidden="true"
    >
      <Particles
        id="tsparticles"
        options={options}
        particlesLoaded={(c) => {
          containerRef.current = c ?? null
        }}
        style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}
      />
      {/* Vignette fades to the page background token, so it works in BOTH
          themes (the old hard-coded #000000 painted a dark box in light mode). */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 0%, var(--bg) 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
    </div>
  )
}

export default function ParticleCanvas() {
  const reduce = useReducedMotion()

  const options = useMemo(
    () => ({
      preset: 'links',
      // Perf: cap the loop at 30fps (imperceptible for a slow drift) and pause
      // when the tab loses focus. Aesthetics: no hard background — the hero's
      // own `var(--bg)` shows through, so light/dark both work.
      fpsLimit: 30,
      pauseOnBlur: true,
      // Accessibility: honor prefers-reduced-motion by rendering a static field
      // instead of an always-running animation (matches RadarSweep's gating).
      motion: { disable: !!reduce },
      fullScreen: { enable: false, zIndex: 0 },
      particles: {
        number: { value: 55, density: { enable: true, area: 900 } },
        // Brand-aligned, static color (the old hue-cycling animation cost a
        // per-particle HSL recompute every frame and drifted off-palette).
        color: { value: ['#1E90FF', '#C5A46D'] },
        links: { enable: true, distance: 120, blink: false, consent: false, opacity: 0.3, width: 1 },
        move: {
          enable: !reduce,
          speed: 1,
          direction: 'none',
          random: true,
          straight: false,
          outModes: { default: 'bounce' },
        },
        size: { value: { min: 1.5, max: 3 } },
        opacity: { value: { min: 0.3, max: 0.6 } },
      },
      interactivity: {
        // Only `grab` is kept: it draws links toward the cursor (thematically
        // fitting for an IT/OT network) without the per-frame resize cost of
        // `bubble` or the unbounded particle growth of `push`.
        detectsOn: 'canvas',
        events: { onHover: { enable: true, mode: 'grab' } },
        modes: { grab: { distance: 160, links: { opacity: 0.6 } } },
      },
    }),
    [reduce],
  )

  const initFn = useCallback(async (engine: Engine) => {
    await loadLinksPreset(engine)
  }, [])

  return (
    <ParticlesProvider init={initFn}>
      <ParticlesInner options={options as Record<string, unknown>} />
    </ParticlesProvider>
  )
}
