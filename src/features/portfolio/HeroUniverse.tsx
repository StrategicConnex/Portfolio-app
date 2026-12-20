'use client'

import React, {
  Component,
  type ComponentType,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useLanguage } from '@/context/LanguageContext'
import {
  STATIC_UNIVERSE_SCENE,
  UNIVERSE_BANDS,
  UNIVERSE_CATEGORIES,
  UNIVERSE_PROTOCOLS,
  UNIVERSE_ZONES,
  protocolsForZone,
  resolveUniverseMode,
  readUniverseEnv,
  type ColorToken,
  type UniverseProtocol,
} from './heroUniverseModel'
import type { HeroUniverseCanvasProps } from './HeroUniverseCanvas'

type Phase = 'static' | 'loading' | 'live'

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (handle: number) => void
}

const STATIC_NODE_BY_ID = new Map(
  STATIC_UNIVERSE_SCENE.nodes.map((node) => [node.id, node]),
)
const PROTOCOL_TOKEN = new Map<string, ColorToken>(
  UNIVERSE_PROTOCOLS.map((protocol) => [protocol.id, protocol.token]),
)

function tokenClass(token: ColorToken | undefined): 'blue' | 'info' | 'gold' {
  if (token === '--info') return 'info'
  if (token === '--gold') return 'gold'
  return 'blue'
}

function svgFlowPath(flow: (typeof STATIC_UNIVERSE_SCENE.flows)[number]): string {
  const fx = flow.from.x * 1000
  const fy = flow.from.y * 600
  const cx = flow.control.x * 1000
  const cy = flow.control.y * 600
  const tx = flow.to.x * 1000
  const ty = flow.to.y * 600
  return `M ${fx.toFixed(1)} ${fy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`
}

/**
 * Deterministic static fallback: the same IT / DMZ / OT story as the
 * enhanced scene, rendered with tokenized SVG so it ships in the SSR HTML and
 * stays legible at every breakpoint, under reduced motion and without 2D
 * canvas support. Decorative only: the DOM legend carries the information.
 */
function StaticUniverseFallback() {
  const { nodes, links, flows } = STATIC_UNIVERSE_SCENE
  const dmzX0 = UNIVERSE_BANDS.dmz.x0 * 1000
  const dmzX1 = UNIVERSE_BANDS.dmz.x1 * 1000

  return (
    <svg
      className="hero-universe-fallback absolute inset-0 h-full w-full"
      viewBox="0 0 1000 600"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="hero-universe-dmz-fill" x1="0" x2="1">
          <stop offset="0%" className="hero-universe-stop-blue" stopOpacity="0.06" />
          <stop offset="50%" className="hero-universe-stop-info" stopOpacity="0.12" />
          <stop offset="100%" className="hero-universe-stop-gold" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      <rect
        x={dmzX0}
        y="0"
        width={dmzX1 - dmzX0}
        height="600"
        fill="url(#hero-universe-dmz-fill)"
      />

      <g className="hero-universe-dmz-line">
        <line x1={dmzX0} y1="0" x2={dmzX0} y2="600" />
        <line x1={dmzX1} y1="0" x2={dmzX1} y2="600" />
      </g>

      <g className="hero-universe-links">
        {links.map((link) => {
          const a = STATIC_NODE_BY_ID.get(link.a)
          const b = STATIC_NODE_BY_ID.get(link.b)
          if (!a || !b) return null
          return (
            <line
              key={`${link.a}-${link.b}`}
              x1={a.x * 1000}
              y1={a.y * 600}
              x2={b.x * 1000}
              y2={b.y * 600}
            />
          )
        })}
      </g>

      <g className="hero-universe-flows">
        {flows.map((flow) => (
          <path
            key={flow.id}
            d={svgFlowPath(flow)}
            className={`hero-universe-flow hero-universe-flow--${flow.policy}`}
          />
        ))}
        {flows
          .filter((flow) => flow.policy === 'blocked')
          .map((flow) => {
            const x = flow.to.x * 1000
            const y = flow.to.y * 600
            return (
              <g key={`${flow.id}-stop`} className="hero-universe-blocked-mark">
                <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y + 6} />
                <line x1={x + 6} y1={y - 6} x2={x - 6} y2={y + 6} />
              </g>
            )
          })}
      </g>

      <g className="hero-universe-nodes">
        {nodes.map((node) => (
          <circle
            key={node.id}
            cx={node.x * 1000}
            cy={node.y * 600}
            r={(node.radius * 1.35).toFixed(2)}
            className={`hero-universe-node hero-universe-node--${tokenClass(
              PROTOCOL_TOKEN.get(node.protocolId),
            )}`}
            opacity={node.zone === 'dmz' ? 0.9 : 0.78}
          />
        ))}
      </g>
    </svg>
  )
}

class UniverseErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Hero background slot. Owns the eligibility gate and the static → loading →
 * live → static lifecycle while keeping the fallback and DOM legend in place.
 */
export function HeroUniverse() {
  const [phase, setPhase] = useState<Phase>('static')
  const [reason, setReason] = useState('ssr')
  const [CanvasComponent, setCanvasComponent] =
    useState<ComponentType<HeroUniverseCanvasProps> | null>(null)

  const phaseRef = useRef<Phase>('static')
  const generationRef = useRef(0)

  const handleLive = useCallback(() => {
    if (phaseRef.current === 'live') return
    phaseRef.current = 'live'
    setPhase('live')
    setReason('eligible')
  }, [])

  const handleFailure = useCallback((failureReason: string) => {
    generationRef.current += 1
    setCanvasComponent(null)
    phaseRef.current = 'static'
    setPhase('static')
    setReason(failureReason)
  }, [])

  useEffect(() => {
    let cancelled = false
    let scheduledKind: 'idle' | 'timeout' | null = null
    let scheduledHandle: number | null = null

    const clearScheduled = () => {
      const win = window as IdleWindow
      if (scheduledKind === 'idle' && scheduledHandle !== null) {
        win.cancelIdleCallback?.(scheduledHandle)
      } else if (scheduledKind === 'timeout' && scheduledHandle !== null) {
        window.clearTimeout(scheduledHandle)
      }
      scheduledKind = null
      scheduledHandle = null
    }

    const loadChunk = (generation: number) => {
      if (cancelled || generation !== generationRef.current) return
      if (phaseRef.current === 'live' || phaseRef.current === 'loading') return

      phaseRef.current = 'loading'
      setPhase('loading')
      setReason('loading')

      import('./HeroUniverseCanvas')
        .then((module) => {
          if (cancelled || generation !== generationRef.current) return
          setCanvasComponent(() => module.default)
        })
        .catch(() => {
          if (cancelled || generation !== generationRef.current) return
          phaseRef.current = 'static'
          setPhase('static')
          setReason('chunk-failed')
        })
    }

    const scheduleLoad = (generation: number) => {
      const win = window as IdleWindow
      if (typeof win.requestIdleCallback === 'function') {
        scheduledKind = 'idle'
        scheduledHandle = win.requestIdleCallback(
          () => {
            scheduledKind = null
            scheduledHandle = null
            loadChunk(generation)
          },
          { timeout: 1500 },
        )
      } else {
        scheduledKind = 'timeout'
        scheduledHandle = window.setTimeout(() => {
          scheduledKind = null
          scheduledHandle = null
          loadChunk(generation)
        }, 1200)
      }
    }

    const evaluate = () => {
      if (cancelled) return
      const decision = resolveUniverseMode(readUniverseEnv())

      if (decision.mode === 'static') {
        generationRef.current += 1
        clearScheduled()
        setCanvasComponent(null)
        phaseRef.current = 'static'
        setPhase('static')
        setReason(decision.reason)
        return
      }

      if (phaseRef.current === 'live' || phaseRef.current === 'loading') return

      const generation = generationRef.current + 1
      generationRef.current = generation
      clearScheduled()
      phaseRef.current = 'static'
      setPhase('static')
      setReason('waiting-idle')
      scheduleLoad(generation)
    }

    evaluate()

    const mqMotion =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    const mqWidth =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 1024px)')
        : null
    const mqPointer =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: hover) and (pointer: fine)')
        : null

    const onEnvironmentChange = () => evaluate()
    mqMotion?.addEventListener?.('change', onEnvironmentChange)
    mqWidth?.addEventListener?.('change', onEnvironmentChange)
    mqPointer?.addEventListener?.('change', onEnvironmentChange)
    window.addEventListener('resize', onEnvironmentChange)

    return () => {
      cancelled = true
      generationRef.current += 1
      clearScheduled()
      mqMotion?.removeEventListener?.('change', onEnvironmentChange)
      mqWidth?.removeEventListener?.('change', onEnvironmentChange)
      mqPointer?.removeEventListener?.('change', onEnvironmentChange)
      window.removeEventListener('resize', onEnvironmentChange)
    }
  }, [])

  return (
    <div
      data-hero-universe={phase}
      data-hero-universe-reason={reason}
      className="hero-universe pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <StaticUniverseFallback />

      {CanvasComponent ? (
        <UniverseErrorBoundary onError={() => handleFailure('render-error')}>
          <CanvasComponent onLive={handleLive} onFailure={handleFailure} />
        </UniverseErrorBoundary>
      ) : null}

      <div className="hero-universe-scrim pointer-events-none absolute inset-0 z-[1]" />
    </div>
  )
}

function isFeatured(protocol: UniverseProtocol): boolean {
  return protocol.featured === true
}

const ZONE_SUMMARIES = UNIVERSE_ZONES.map((zone) => {
  const protocols = protocolsForZone(zone.id)
  return {
    zone,
    count: protocols.length,
    featured: protocols.filter(isFeatured),
    groups: UNIVERSE_CATEGORIES.map((category) => ({
      category,
      protocols: protocols.filter(
        (protocol) => !isFeatured(protocol) && protocol.category === category.id,
      ),
    })).filter((group) => group.protocols.length > 0),
  }
})

function ProtocolChip({ protocol }: { protocol: UniverseProtocol }) {
  const { t } = useLanguage()
  return (
    <button
      type="button"
      data-hero-universe-chip
      data-protocol={protocol.id}
      className="hero-universe-chip inline-flex flex-wrap items-baseline gap-x-1 gap-y-0.5 rounded-lg border border-[var(--surface-border)] px-2 py-1 text-left text-[11px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
    >
      <span className="font-semibold text-[var(--text-primary)]">{protocol.name}</span>
      <span>· {t(protocol.glossKey)}</span>
      <span className="sr-only">
        {' '}
        · {t(`hero.universe.policy.${protocol.policy}`)}
      </span>
    </button>
  )
}

/**
 * Always-visible DOM legend. It doubles as the accessible description of the
 * universe and the probe target surface: hovering/focusing a chip highlights
 * the matching protocol in the enhanced canvas. Six key chips stay visible and
 * the remaining catalog opens in a native details panel.
 */
export function HeroUniverseLegend() {
  const { t } = useLanguage()

  return (
    <div
      data-hero-universe-legend
      className="hero-universe-legend relative z-10 mx-auto mt-8 w-full max-w-6xl px-4 sm:mt-10"
    >
      <p className="sr-only">{t('hero.universe.sr_description')}</p>

      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
          {t('hero.universe.legend.title')}
        </h2>
        <p className="hero-universe-hint text-[11px] text-[var(--text-muted)]">
          {t('hero.universe.hint')}
        </p>
      </div>

      <ul className="m-0 mt-2.5 grid list-none grid-cols-1 gap-2 p-0 text-left sm:grid-cols-3 sm:gap-2.5">
        {ZONE_SUMMARIES.map(({ zone, count, featured }) => {
          return (
            <li
              key={zone.id}
              className="rounded-xl border border-[var(--surface-border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] px-3 py-2.5 backdrop-blur-sm"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: `var(${zone.token})` }}
                >
                  {t(zone.labelKey)}
                </span>
                <span className="text-right text-[11px] text-[var(--text-muted)]">
                  {t(zone.descriptionKey)} · {count}{' '}
                  {t('hero.universe.zone.count')}
                </span>
              </div>

              <div
                data-hero-universe-key-chips
                className="mt-1.5 flex flex-wrap gap-1.5"
              >
                {featured.map((protocol) => (
                  <ProtocolChip key={protocol.id} protocol={protocol} />
                ))}
              </div>
            </li>
          )
        })}
      </ul>

      <details
        data-hero-universe-catalog
        className="group mt-2 rounded-xl border border-[var(--surface-border)] bg-[color-mix(in_srgb,var(--surface)_72%,transparent)] backdrop-blur-sm"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors hover:text-[var(--blue)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)] [&::-webkit-details-marker]:hidden">
          <span>{t('hero.universe.show_all')}</span>
          <svg
            viewBox="0 0 12 12"
            width="12"
            height="12"
            aria-hidden="true"
            focusable="false"
            className="shrink-0 transition-transform group-open:rotate-180"
          >
            <path d="M2 4 L6 8 L10 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </summary>

        <div className="grid grid-cols-1 gap-3 border-t border-[var(--surface-border)] p-3 text-left sm:grid-cols-3">
          {ZONE_SUMMARIES.map(({ zone, groups }) => {
            return (
              <div key={zone.id}>
                <p
                  className="text-[11px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: `var(${zone.token})` }}
                >
                  {t(zone.labelKey)}
                </p>
                {groups.map(({ category, protocols }) => (
                  <div key={category.id} className="mt-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      {t(category.labelKey)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {protocols.map((protocol) => (
                        <ProtocolChip key={protocol.id} protocol={protocol} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </details>

      <p className="mt-2 text-left text-[11px] leading-relaxed text-[var(--text-muted)]">
        {t('hero.universe.note')}{' '}
        <a
          href="#arquitectura"
          className="underline decoration-[var(--blue)]/50 underline-offset-2 hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          {t('hero.universe.architecture')}
        </a>
      </p>
    </div>
  )
}
