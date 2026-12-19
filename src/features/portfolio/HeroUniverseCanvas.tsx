'use client'

import { useEffect, useRef } from 'react'
import {
  DEFAULT_EXCLUSION,
  UNIVERSE_BANDS,
  UNIVERSE_PROTOCOLS,
  buildUniverseScene,
  clamp,
  findProbeNeighbors,
  type ColorToken,
  type ExclusionRect,
  type ProbeNeighbor,
  type UniverseNode,
  type UniverseScene,
} from './heroUniverseModel'

export interface HeroUniverseCanvasProps {
  /** Fired once the first enhanced frame has painted. */
  onLive: () => void
  /** Fired on any canvas/lifecycle failure; the parent reverts to static. */
  onFailure: (reason: string) => void
}

interface Palette {
  bg: string
  blue: string
  info: string
  gold: string
  warn: string
  text: string
  border: string
}

const PROTOCOL_MAP = new Map(UNIVERSE_PROTOCOLS.map((protocol) => [protocol.id, protocol]))
const LABEL_FONT = '600 11px Inter, system-ui, sans-serif'
const TAU = Math.PI * 2
const MAX_DPR = 2
const MAX_FRAME_DELTA = 0.05

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback

  return {
    bg: read('--bg', '#F4F6FA'),
    blue: read('--blue', '#0D5FA9'),
    info: read('--info', '#0369A1'),
    gold: read('--gold', '#82652C'),
    warn: read('--warn', '#B45309'),
    text: read('--text-primary', '#0F172A'),
    border: read('--surface-border', 'rgba(15, 23, 42, 0.08)'),
  }
}

function tokenColor(token: ColorToken, palette: Palette): string {
  if (token === '--blue') return palette.blue
  if (token === '--info') return palette.info
  return palette.gold
}

function measureExclusion(
  canvasRect: DOMRect,
  contentRect: DOMRect | null,
): ExclusionRect | null {
  if (!contentRect || canvasRect.width <= 0 || canvasRect.height <= 0) return null
  if (contentRect.width <= 0 || contentRect.height <= 0) return null

  const padX = 14 / canvasRect.width
  const padY = 14 / canvasRect.height
  const x0 = clamp((contentRect.left - canvasRect.left) / canvasRect.width - padX, 0, 1)
  const x1 = clamp((contentRect.right - canvasRect.left) / canvasRect.width + padX, 0, 1)
  const y0 = clamp((contentRect.top - canvasRect.top) / canvasRect.height - padY, 0, 1)
  const y1 = clamp((contentRect.bottom - canvasRect.top) / canvasRect.height + padY, 0, 1)

  if (x1 <= x0 || y1 <= y0) return null
  return { x0, y0, x1, y1 }
}

function exclusionKey(rect: ExclusionRect): string {
  return `${rect.x0.toFixed(3)}|${rect.y0.toFixed(3)}|${rect.x1.toFixed(3)}|${rect.y1.toFixed(3)}`
}

/**
 * Optional Canvas 2D enhancement for the hero IT/OT universe. Mounted only
 * after the parent's eligibility gate passes and its chunk is requested on
 * idle; the static SVG + DOM legend remain the source of truth.
 */
export default function HeroUniverseCanvas({
  onLive,
  onFailure,
}: HeroUniverseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const section = canvas.closest('section')
    if (!section) {
      onFailure('missing-section')
      return
    }

    const legend = section.querySelector<HTMLElement>('[data-hero-universe-legend]')
    const content = section.querySelector<HTMLElement>('.hero-content')

    let ctx: CanvasRenderingContext2D | null
    try {
      ctx = canvas.getContext('2d')
    } catch {
      ctx = null
    }
    if (!ctx) {
      onFailure('no-2d-context')
      return
    }

    const context = ctx
    let disposed = false
    let running = false
    let visible = true
    let rafId = 0
    let lastFrameTime = 0
    let elapsed = 0
    let firstFrame = true
    let width = 1
    let height = 1
    let dpr = 1

    let palette = readPalette()
    let scene: UniverseScene = buildUniverseScene()
    let sceneKey = exclusionKey(DEFAULT_EXCLUSION)
    let nodeById = new Map(scene.nodes.map((node) => [node.id, node]))

    const pointer = {
      active: false,
      x: 0,
      y: 0,
      neighbors: [] as ProbeNeighbor[],
    }
    let highlightedProtocol: string | null = null

    const labelWidths = new Map<string, number>()
    context.font = LABEL_FONT
    for (const protocol of UNIVERSE_PROTOCOLS) {
      labelWidths.set(protocol.name, context.measureText(protocol.name).width)
    }

    const clearChips = () => {
      if (!legend) return
      const chips = legend.querySelectorAll<HTMLElement>('[data-hero-universe-chip]')
      chips.forEach((chip) => chip.removeAttribute('data-active'))
    }

    const updateChipsFromProbe = () => {
      if (!legend) return
      const activeProtocols = new Set<string>()
      if (pointer.active) {
        for (const neighbor of pointer.neighbors) {
          activeProtocols.add(neighbor.node.protocolId)
        }
      }
      const chips = legend.querySelectorAll<HTMLElement>('[data-hero-universe-chip]')
      chips.forEach((chip) => {
        const protocol = chip.dataset.protocol
        if (protocol && activeProtocols.has(protocol)) {
          chip.setAttribute('data-active', 'true')
        } else {
          chip.removeAttribute('data-active')
        }
      })
    }

    const rebuildSceneIfNeeded = (nextExclusion: ExclusionRect) => {
      const nextKey = exclusionKey(nextExclusion)
      if (nextKey === sceneKey) return
      sceneKey = nextKey
      scene = buildUniverseScene({ exclusion: nextExclusion })
      nodeById = new Map(scene.nodes.map((node) => [node.id, node]))
      pointer.neighbors.length = 0
      updateChipsFromProbe()
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const pixelWidth = Math.max(1, Math.round(width * dpr))
      const pixelHeight = Math.max(1, Math.round(height * dpr))

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      const contentRect = content ? content.getBoundingClientRect() : null
      const measured = measureExclusion(rect, contentRect) ?? DEFAULT_EXCLUSION
      rebuildSceneIfNeeded(measured)
    }

    const nodeX = (node: UniverseNode) =>
      (node.x + Math.sin(elapsed * node.speed + node.phase) * node.driftX) * width
    const nodeY = (node: UniverseNode) =>
      (node.y + Math.cos(elapsed * node.speed * 0.8 + node.phase) * node.driftY) * height

    const drawDmzBand = () => {
      const x0 = UNIVERSE_BANDS.dmz.x0 * width
      const x1 = UNIVERSE_BANDS.dmz.x1 * width
      context.save()
      context.globalAlpha = 0.16
      context.strokeStyle = palette.info
      context.lineWidth = 1
      context.setLineDash([3, 7])
      context.beginPath()
      context.moveTo(x0, 0)
      context.lineTo(x0, height)
      context.moveTo(x1, 0)
      context.lineTo(x1, height)
      context.stroke()
      context.restore()
    }

    const drawLinks = () => {
      context.save()
      context.globalAlpha = 0.32
      context.strokeStyle = palette.border
      context.lineWidth = 0.8
      context.beginPath()
      for (const link of scene.links) {
        const a = nodeById.get(link.a)
        const b = nodeById.get(link.b)
        if (!a || !b) continue
        context.moveTo(nodeX(a), nodeY(a))
        context.lineTo(nodeX(b), nodeY(b))
      }
      context.stroke()
      context.restore()
    }

    const drawFlows = (time: number) => {
      for (const flow of scene.flows) {
        const protocol = PROTOCOL_MAP.get(flow.protocolId)
        const isHighlighted = highlightedProtocol === flow.protocolId
        const color =
          flow.policy === 'blocked'
            ? palette.warn
            : tokenColor(protocol?.token ?? '--blue', palette)
        const fx = flow.from.x * width
        const fy = flow.from.y * height
        const cx = flow.control.x * width
        const cy = flow.control.y * height
        const tx = flow.to.x * width
        const ty = flow.to.y * height

        context.save()
        context.strokeStyle = color
        context.lineWidth = isHighlighted ? 2.1 : 1.2
        context.globalAlpha = isHighlighted
          ? 0.95
          : flow.policy === 'allowed'
            ? 0.42
            : flow.policy === 'inspected'
              ? 0.55
              : 0.5
        context.beginPath()
        context.moveTo(fx, fy)
        context.quadraticCurveTo(cx, cy, tx, ty)
        context.stroke()

        const raw = (time * flow.speed + flow.phase) % 1
        const progress =
          flow.policy === 'blocked' ? Math.min(raw / 0.78, 1) * 0.9 : raw
        const inv = 1 - progress
        const px = inv * inv * fx + 2 * inv * progress * cx + progress * progress * tx
        const py = inv * inv * fy + 2 * inv * progress * cy + progress * progress * ty

        context.globalAlpha = 1
        context.fillStyle = color
        context.beginPath()
        context.arc(px, py, flow.policy === 'blocked' ? 1.9 : 2.3, 0, TAU)
        context.fill()

        if (flow.policy === 'blocked') {
          const half = 4
          context.globalAlpha = isHighlighted ? 0.95 : 0.8
          context.strokeStyle = palette.warn
          context.lineWidth = 1.2
          context.beginPath()
          context.moveTo(tx - half, ty - half)
          context.lineTo(tx + half, ty + half)
          context.moveTo(tx + half, ty - half)
          context.lineTo(tx - half, ty + half)
          context.stroke()
        }
        context.restore()
      }
    }

    const drawNodes = () => {
      for (const node of scene.nodes) {
        const protocol = PROTOCOL_MAP.get(node.protocolId)
        const color = tokenColor(protocol?.token ?? '--blue', palette)
        const isHighlighted = highlightedProtocol === node.protocolId
        const x = nodeX(node)
        const y = nodeY(node)
        const radius = node.radius * (isHighlighted ? 1.45 : 1)

        context.save()
        context.globalAlpha = isHighlighted ? 1 : node.zone === 'dmz' ? 0.85 : 0.72
        context.fillStyle = color
        context.beginPath()
        context.arc(x, y, radius, 0, TAU)
        context.fill()

        if (isHighlighted) {
          context.globalAlpha = 0.7
          context.strokeStyle = color
          context.lineWidth = 1
          context.beginPath()
          context.arc(x, y, radius + 3.5, 0, TAU)
          context.stroke()
        }
        context.restore()
      }
    }

    const drawProbe = () => {
      if (!pointer.active || pointer.neighbors.length === 0) return

      const px = pointer.x * width
      const py = pointer.y * height

      context.save()
      context.strokeStyle = palette.blue
      context.lineWidth = 1
      context.globalAlpha = 0.55
      context.beginPath()
      for (const neighbor of pointer.neighbors) {
        context.moveTo(px, py)
        context.lineTo(nodeX(neighbor.node), nodeY(neighbor.node))
      }
      context.stroke()

      if (pointer.neighbors.length > 1) {
        context.strokeStyle = palette.info
        context.globalAlpha = 0.22
        context.beginPath()
        const first = pointer.neighbors[0].node
        context.moveTo(nodeX(first), nodeY(first))
        for (let i = 1; i < pointer.neighbors.length; i++) {
          const node = pointer.neighbors[i].node
          context.lineTo(nodeX(node), nodeY(node))
        }
        context.stroke()
      }

      for (const neighbor of pointer.neighbors) {
        const node = neighbor.node
        const protocol = PROTOCOL_MAP.get(node.protocolId)
        context.globalAlpha = 0.85
        context.strokeStyle = tokenColor(protocol?.token ?? '--blue', palette)
        context.lineWidth = 1.2
        context.beginPath()
        context.arc(nodeX(node), nodeY(node), node.radius + 3, 0, TAU)
        context.stroke()
      }

      const nearest = pointer.neighbors[0].node
      const nearestProtocol = PROTOCOL_MAP.get(nearest.protocolId)
      if (nearestProtocol) {
        const label = nearestProtocol.name
        const textWidth = labelWidths.get(label) ?? context.measureText(label).width
        const boxWidth = textWidth + 10
        const boxHeight = 18
        const nx = nodeX(nearest)
        const ny = nodeY(nearest)
        const lx = clamp(nx + 8, 4, Math.max(4, width - boxWidth - 4))
        const ly = clamp(ny - boxHeight - 6, 4, Math.max(4, height - boxHeight - 4))

        context.globalAlpha = 0.9
        context.fillStyle = palette.bg
        context.fillRect(lx, ly, boxWidth, boxHeight)
        context.globalAlpha = 0.85
        context.strokeStyle = palette.border
        context.lineWidth = 1
        context.strokeRect(lx, ly, boxWidth, boxHeight)
        context.globalAlpha = 1
        context.fillStyle = palette.text
        context.font = LABEL_FONT
        context.textBaseline = 'middle'
        context.fillText(label, lx + 5, ly + boxHeight / 2 + 0.5)
      }

      context.globalAlpha = 0.35
      context.strokeStyle = palette.blue
      context.lineWidth = 1
      context.beginPath()
      context.arc(px, py, 10, 0, TAU)
      context.stroke()
      context.restore()
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)
      drawDmzBand()
      drawFlows(elapsed)
      drawLinks()
      drawNodes()
      drawProbe()
    }

    const shouldRun = () => !disposed && visible && !document.hidden

    const stop = () => {
      running = false
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const frame = (now: number) => {
      if (!running) return

      const delta =
        lastFrameTime === 0 ? 0 : Math.min((now - lastFrameTime) / 1000, MAX_FRAME_DELTA)
      lastFrameTime = now
      elapsed += delta

      try {
        draw()
      } catch {
        disposed = true
        stop()
        onFailure('render-error')
        return
      }

      if (firstFrame) {
        firstFrame = false
        canvas.style.opacity = '1'
        onLive()
      }

      rafId = requestAnimationFrame(frame)
    }

    const start = () => {
      if (running || !shouldRun()) return
      running = true
      lastFrameTime = 0
      rafId = requestAnimationFrame(frame)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const x = clamp((event.clientX - rect.left) / rect.width, 0, 1)
      const y = clamp((event.clientY - rect.top) / rect.height, 0, 1)
      pointer.active = true
      pointer.x = x
      pointer.y = y
      pointer.neighbors = findProbeNeighbors(scene.nodes, x, y)
      updateChipsFromProbe()
    }

    const onPointerLeave = () => {
      pointer.active = false
      pointer.neighbors.length = 0
      updateChipsFromProbe()
    }

    const chipFromEvent = (event: Event): HTMLElement | null => {
      const target = event.target
      if (!(target instanceof Element)) return null
      return target.closest<HTMLElement>('[data-hero-universe-chip]')
    }

    const onLegendPointerOver = (event: Event) => {
      const chip = chipFromEvent(event)
      if (chip) highlightedProtocol = chip.dataset.protocol ?? null
    }
    const onLegendFocusIn = (event: Event) => {
      const chip = chipFromEvent(event)
      if (chip) highlightedProtocol = chip.dataset.protocol ?? null
    }
    const onLegendFocusOut = (event: Event) => {
      const next = (event as FocusEvent).relatedTarget
      if (next instanceof Element) {
        const chip = next.closest<HTMLElement>('[data-hero-universe-chip]')
        if (chip) {
          highlightedProtocol = chip.dataset.protocol ?? null
          return
        }
      }
      highlightedProtocol = null
    }
    const onLegendPointerLeave = () => {
      highlightedProtocol = null
    }

    const onVisibilityChange = () => {
      if (document.hidden) stop()
      else start()
    }

    const onContextLost = (event: Event) => {
      event.preventDefault()
      if (disposed) return
      disposed = true
      stop()
      onFailure('context-lost')
    }

    let intersectionObserver: IntersectionObserver | null = null
    let resizeObserver: ResizeObserver | null = null
    let themeObserver: MutationObserver | null = null

    resize()
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        resize()
        if (!running) start()
      })
      resizeObserver.observe(canvas)
    }
    window.addEventListener('resize', resize)

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          if (!entry) return
          visible = entry.isIntersecting
          if (visible) start()
          else stop()
        },
        { threshold: 0 },
      )
      intersectionObserver.observe(section)
    }

    section.addEventListener('pointermove', onPointerMove, { passive: true })
    section.addEventListener('pointerleave', onPointerLeave, { passive: true })
    section.addEventListener('pointercancel', onPointerLeave, { passive: true })
    document.addEventListener('visibilitychange', onVisibilityChange)
    canvas.addEventListener('contextlost', onContextLost)

    if (legend) {
      legend.addEventListener('pointerover', onLegendPointerOver)
      legend.addEventListener('pointerleave', onLegendPointerLeave)
      legend.addEventListener('focusin', onLegendFocusIn)
      legend.addEventListener('focusout', onLegendFocusOut)
    }

    themeObserver = new MutationObserver(() => {
      palette = readPalette()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    start()

    return () => {
      disposed = true
      stop()
      resizeObserver?.disconnect()
      intersectionObserver?.disconnect()
      themeObserver?.disconnect()
      window.removeEventListener('resize', resize)
      section.removeEventListener('pointermove', onPointerMove)
      section.removeEventListener('pointerleave', onPointerLeave)
      section.removeEventListener('pointercancel', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      canvas.removeEventListener('contextlost', onContextLost)
      if (legend) {
        legend.removeEventListener('pointerover', onLegendPointerOver)
        legend.removeEventListener('pointerleave', onLegendPointerLeave)
        legend.removeEventListener('focusin', onLegendFocusIn)
        legend.removeEventListener('focusout', onLegendFocusOut)
      }
      clearChips()
    }
    // Callbacks are memoized by the parent; remounting on identity change is
    // intentionally avoided because the canvas owns a single rAF lifecycle.
  }, [onFailure, onLive])

  return (
    <canvas
      ref={canvasRef}
      data-hero-universe-canvas="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ease-out"
    />
  )
}
