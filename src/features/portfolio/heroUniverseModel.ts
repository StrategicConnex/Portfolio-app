/**
 * Pure model for the IT/OT universe that replaces the old hero ParticleCanvas.
 *
 * This module is deliberately dependency-free: no React, no Three.js/R3F and
 * no tsparticles. It owns the protocol catalog, seeded layout, flow policies
 * and the eligibility gate so the static fallback, the DOM legend and the
 * optional Canvas 2D enhancement all read the same source of truth.
 */

export type UniverseZone = 'it' | 'dmz' | 'ot'
export type FlowPolicy = 'allowed' | 'inspected' | 'blocked'
export type ColorToken = '--blue' | '--info' | '--gold'

export interface UniverseProtocol {
  id: string
  name: string
  zone: UniverseZone
  policy: FlowPolicy
  glossKey: string
  token: ColorToken
}

export interface UniverseZoneSpec {
  id: UniverseZone
  labelKey: string
  descriptionKey: string
  token: ColorToken
}

export const UNIVERSE_ZONES: readonly UniverseZoneSpec[] = [
  {
    id: 'it',
    labelKey: 'hero.universe.zone.it',
    descriptionKey: 'hero.universe.zone.it.desc',
    token: '--blue',
  },
  {
    id: 'dmz',
    labelKey: 'hero.universe.zone.dmz',
    descriptionKey: 'hero.universe.zone.dmz.desc',
    token: '--info',
  },
  {
    id: 'ot',
    labelKey: 'hero.universe.zone.ot',
    descriptionKey: 'hero.universe.zone.ot.desc',
    token: '--gold',
  },
]

/**
 * Illustrative catalog only: protocol names are proper nouns (not translated)
 * and each `policy` describes the allowed cross-zone route, never live
 * telemetry. Gloss text is translated under `hero.universe.gloss.*`.
 */
export const UNIVERSE_PROTOCOLS = [
  {
    id: 'https',
    name: 'HTTPS/TLS',
    zone: 'it',
    policy: 'allowed',
    glossKey: 'hero.universe.gloss.https',
    token: '--blue',
  },
  {
    id: 'syslog',
    name: 'Syslog',
    zone: 'it',
    policy: 'allowed',
    glossKey: 'hero.universe.gloss.syslog',
    token: '--blue',
  },
  {
    id: 'opcua',
    name: 'OPC UA',
    zone: 'dmz',
    policy: 'inspected',
    glossKey: 'hero.universe.gloss.opcua',
    token: '--info',
  },
  {
    id: 'mqtt',
    name: 'MQTT + TLS',
    zone: 'dmz',
    policy: 'inspected',
    glossKey: 'hero.universe.gloss.mqtt',
    token: '--info',
  },
  {
    id: 'modbus',
    name: 'Modbus TCP',
    zone: 'ot',
    policy: 'blocked',
    glossKey: 'hero.universe.gloss.modbus',
    token: '--gold',
  },
  {
    id: 'profinet',
    name: 'PROFINET',
    zone: 'ot',
    policy: 'blocked',
    glossKey: 'hero.universe.gloss.profinet',
    token: '--gold',
  },
] as const satisfies readonly UniverseProtocol[]

export type UniverseProtocolId = (typeof UNIVERSE_PROTOCOLS)[number]['id']

export type UniverseProtocolRecord = (typeof UNIVERSE_PROTOCOLS)[number]

export function protocolsForZone(zone: UniverseZone): readonly UniverseProtocolRecord[] {
  return UNIVERSE_PROTOCOLS.filter((protocol) => protocol.zone === zone)
}

export function protocolById(id: string): UniverseProtocol | undefined {
  return UNIVERSE_PROTOCOLS.find((protocol) => protocol.id === id)
}

/* ── Deterministic layout contract ─────────────────────────────────────── */

export const UNIVERSE_SEED = 0x5eed1a2b
export const MIN_DESKTOP_WIDTH = 1024
export const UNIVERSE_COUNTS: Record<UniverseZone, number> = {
  it: 34,
  dmz: 12,
  ot: 34,
}
export const PROBE_RADIUS = 0.17
export const PROBE_LIMIT = 8

/** Normalized horizontal bands. Content may never sit inside these bounds. */
export const UNIVERSE_BANDS: Record<UniverseZone, { x0: number; x1: number }> = {
  it: { x0: 0.02, x1: 0.34 },
  dmz: { x0: 0.42, x1: 0.58 },
  ot: { x0: 0.66, x1: 0.98 },
}

export const DMZ_BOUNDARY_X = {
  itSide: UNIVERSE_BANDS.dmz.x0,
  otSide: UNIVERSE_BANDS.dmz.x1,
} as const

/**
 * Conservative SSR exclusion matching the centered `.hero-content` at
 * 1024-1440 px. At runtime the canvas measures the real bounds and passes a
 * tighter or wider rect to `buildUniverseScene`.
 */
export const DEFAULT_EXCLUSION: ExclusionRect = {
  x0: 0.08,
  y0: 0.17,
  x1: 0.92,
  y1: 0.83,
}

export interface ExclusionRect {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface UniversePoint {
  x: number
  y: number
}

export interface UniverseNode {
  id: string
  zone: UniverseZone
  protocolId: UniverseProtocolId
  x: number
  y: number
  radius: number
  phase: number
  speed: number
  driftX: number
  driftY: number
}

export interface UniverseLink {
  a: string
  b: string
  zone: UniverseZone
}

export interface UniverseFlow {
  id: string
  protocolId: UniverseProtocolId
  policy: FlowPolicy
  fromNodeId: string
  /** Present for allowed/inspected flows; null when the packet stops at the DMZ edge. */
  toNodeId: string | null
  from: UniversePoint
  to: UniversePoint
  control: UniversePoint
  phase: number
  speed: number
}

export interface UniverseScene {
  seed: number
  exclusion: ExclusionRect
  nodes: UniverseNode[]
  links: UniverseLink[]
  flows: UniverseFlow[]
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function isInsideExclusion(x: number, y: number, rect: ExclusionRect): boolean {
  return x > rect.x0 && x < rect.x1 && y > rect.y0 && y < rect.y1
}

function fallbackPoint(
  band: { x0: number; x1: number },
  exclusion: ExclusionRect,
): UniversePoint {
  const xs = [band.x0, (band.x0 + band.x1) / 2, band.x1]
  const ys = [0.03, 0.08, 0.92, 0.97]
  for (const y of ys) {
    for (const x of xs) {
      if (!isInsideExclusion(x, y, exclusion)) return { x, y }
    }
  }
  return { x: band.x0, y: 0.03 }
}

function sampleNodePosition(
  rng: () => number,
  band: { x0: number; x1: number },
  exclusion: ExclusionRect,
): UniversePoint {
  for (let attempt = 0; attempt < 80; attempt++) {
    const x = band.x0 + rng() * (band.x1 - band.x0)
    const y = 0.02 + rng() * 0.96
    if (!isInsideExclusion(x, y, exclusion)) return { x, y }
  }
  return fallbackPoint(band, exclusion)
}

function distanceSq(a: UniversePoint, b: UniversePoint): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}

function buildIntraZoneLinks(nodes: UniverseNode[]): UniverseLink[] {
  const seen = new Set<string>()
  const links: UniverseLink[] = []

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    if (node.zone === 'dmz') continue
    const nearest = nodes
      .map((candidate) => ({ candidate, d: distanceSq(node, candidate) }))
      .filter(({ candidate }) => candidate.id !== node.id && candidate.zone === node.zone)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)

    for (const { candidate } of nearest) {
      const a = node.id
      const b = candidate.id
      const key = a < b ? `${a}|${b}` : `${b}|${a}`
      if (seen.has(key)) continue
      seen.add(key)
      links.push({ a, b, zone: node.zone })
    }
  }

  return links
}

function pickExtremeNode(
  nodes: UniverseNode[],
  predicate: (node: UniverseNode) => boolean,
  side: 'top' | 'bottom',
): UniverseNode {
  const candidates = nodes.filter(predicate)
  if (candidates.length === 0) {
    throw new Error('Universe scene requires at least one node per flow endpoint')
  }
  return candidates.reduce((best, current) => {
    if (side === 'top') return current.y < best.y ? current : best
    return current.y > best.y ? current : best
  })
}

function makeFlow(options: {
  id: string
  protocolId: UniverseProtocolId
  policy: FlowPolicy
  from: UniverseNode
  to?: UniverseNode
  toPoint?: UniversePoint
  phase: number
  speed: number
}): UniverseFlow {
  const target: UniversePoint = options.to
    ? { x: options.to.x, y: options.to.y }
    : options.toPoint ?? { x: 0.5, y: options.from.y }
  const from: UniversePoint = { x: options.from.x, y: options.from.y }
  const arc = from.y < 0.5 ? -0.035 : 0.035
  const control: UniversePoint = {
    x: (from.x + target.x) / 2,
    y: clamp((from.y + target.y) / 2 + arc, 0.012, 0.988),
  }

  return {
    id: options.id,
    protocolId: options.protocolId,
    policy: options.policy,
    fromNodeId: options.from.id,
    toNodeId: options.to ? options.to.id : null,
    from,
    to: target,
    control,
    phase: options.phase,
    speed: options.speed,
  }
}

export function buildUniverseScene(options: {
  seed?: number
  exclusion?: ExclusionRect
} = {}): UniverseScene {
  const seed = options.seed ?? UNIVERSE_SEED
  const exclusion = options.exclusion ?? DEFAULT_EXCLUSION
  const rng = createRng(seed)

  const nodes: UniverseNode[] = []
  for (const zone of UNIVERSE_ZONES) {
    const band = UNIVERSE_BANDS[zone.id]
    const protocols = protocolsForZone(zone.id)
    const count = UNIVERSE_COUNTS[zone.id]

    for (let i = 0; i < count; i++) {
      const point = sampleNodePosition(rng, band, exclusion)
      const protocol = protocols[i % protocols.length]
      nodes.push({
        id: `${zone.id}-${i}`,
        zone: zone.id,
        protocolId: protocol.id,
        x: point.x,
        y: point.y,
        radius: 0.9 + rng() * 1.8,
        phase: rng() * Math.PI * 2,
        speed: 0.5 + rng() * 0.9,
        driftX: 0.002 + rng() * 0.006,
        driftY: 0.002 + rng() * 0.006,
      })
    }
  }

  const links = buildIntraZoneLinks(nodes)

  const itTop = pickExtremeNode(nodes, (node) => node.zone === 'it', 'top')
  const itHttpsTop = pickExtremeNode(
    nodes,
    (node) => node.zone === 'it' && node.protocolId === 'https',
    'top',
  )
  const itSyslogBottom = pickExtremeNode(
    nodes,
    (node) => node.zone === 'it' && node.protocolId === 'syslog',
    'bottom',
  )
  const dmzTop = pickExtremeNode(nodes, (node) => node.zone === 'dmz', 'top')
  const dmzBottom = pickExtremeNode(nodes, (node) => node.zone === 'dmz', 'bottom')
  const dmzOpcuaTop = pickExtremeNode(
    nodes,
    (node) => node.zone === 'dmz' && node.protocolId === 'opcua',
    'top',
  )
  const dmzMqttBottom = pickExtremeNode(
    nodes,
    (node) => node.zone === 'dmz' && node.protocolId === 'mqtt',
    'bottom',
  )
  const otTop = pickExtremeNode(nodes, (node) => node.zone === 'ot', 'top')
  const otBottom = pickExtremeNode(nodes, (node) => node.zone === 'ot', 'bottom')
  const otProfinetBottom = pickExtremeNode(
    nodes,
    (node) => node.zone === 'ot' && node.protocolId === 'profinet',
    'bottom',
  )

  const flows: UniverseFlow[] = [
    makeFlow({
      id: 'allowed-https-to-dmz',
      protocolId: 'https',
      policy: 'allowed',
      from: itHttpsTop,
      to: dmzTop,
      phase: rng(),
      speed: 0.16,
    }),
    makeFlow({
      id: 'allowed-syslog-to-dmz',
      protocolId: 'syslog',
      policy: 'allowed',
      from: itSyslogBottom,
      to: dmzBottom,
      phase: rng(),
      speed: 0.13,
    }),
    makeFlow({
      id: 'inspected-opcua-conduit',
      protocolId: 'opcua',
      policy: 'inspected',
      from: dmzOpcuaTop,
      to: otTop,
      phase: rng(),
      speed: 0.12,
    }),
    makeFlow({
      id: 'inspected-mqtt-conduit',
      protocolId: 'mqtt',
      policy: 'inspected',
      from: otBottom,
      to: dmzMqttBottom,
      phase: rng(),
      speed: 0.14,
    }),
    makeFlow({
      id: 'blocked-direct-it-to-ot',
      protocolId: 'modbus',
      policy: 'blocked',
      from: itTop,
      toPoint: { x: DMZ_BOUNDARY_X.itSide, y: itTop.y },
      phase: rng(),
      speed: 0.22,
    }),
    makeFlow({
      id: 'blocked-direct-ot-to-it',
      protocolId: 'profinet',
      policy: 'blocked',
      from: otProfinetBottom,
      toPoint: { x: DMZ_BOUNDARY_X.otSide, y: otProfinetBottom.y },
      phase: rng(),
      speed: 0.19,
    }),
  ]

  return { seed, exclusion, nodes, links, flows }
}

/** Canonical SSR fallback scene. Deterministic across server and client. */
export const STATIC_UNIVERSE_SCENE: UniverseScene = buildUniverseScene()

export interface ProbeNeighbor {
  node: UniverseNode
  distanceSq: number
}

/**
 * Nearest-node search used by the cursor probe. Pure and small (n=80);
 * draws reuse the result until the next pointer move.
 */
export function findProbeNeighbors(
  nodes: readonly UniverseNode[],
  x: number,
  y: number,
  radius = PROBE_RADIUS,
  limit = PROBE_LIMIT,
): ProbeNeighbor[] {
  const maxDistanceSq = radius * radius
  const matches: ProbeNeighbor[] = []

  for (const node of nodes) {
    const dx = node.x - x
    const dy = node.y - y
    const d = dx * dx + dy * dy
    if (d <= maxDistanceSq) matches.push({ node, distanceSq: d })
  }

  matches.sort((a, b) => a.distanceSq - b.distanceSq)
  return matches.slice(0, limit)
}

/* ── Eligibility gate ──────────────────────────────────────────────────── */

export interface UniverseEnv {
  viewportWidth: number
  reducedMotion: boolean
  coarsePointer: boolean
  hasHover: boolean
  hasCanvas2D: boolean
}

export type StaticUniverseReason =
  | 'viewport'
  | 'reduced-motion'
  | 'coarse-pointer'
  | 'no-hover'
  | 'no-canvas-2d'

export type UniverseDecision =
  | { mode: 'enhance'; reason: 'eligible' }
  | { mode: 'static'; reason: StaticUniverseReason }

export function resolveUniverseMode(env: UniverseEnv): UniverseDecision {
  if (env.viewportWidth < MIN_DESKTOP_WIDTH) {
    return { mode: 'static', reason: 'viewport' }
  }
  if (env.reducedMotion) {
    return { mode: 'static', reason: 'reduced-motion' }
  }
  if (env.coarsePointer) {
    return { mode: 'static', reason: 'coarse-pointer' }
  }
  if (!env.hasHover) {
    return { mode: 'static', reason: 'no-hover' }
  }
  if (!env.hasCanvas2D) {
    return { mode: 'static', reason: 'no-canvas-2d' }
  }
  return { mode: 'enhance', reason: 'eligible' }
}

/**
 * Browser hint reader. Safe when matchMedia is absent (jsdom, old browsers):
 * without concrete evidence of a fine pointer the hero stays on the static
 * fallback, so the enhancement is opt-in only.
 */
export function readUniverseEnv(): UniverseEnv {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 0,
      reducedMotion: true,
      coarsePointer: true,
      hasHover: false,
      hasCanvas2D: false,
    }
  }

  const mq = (query: string): boolean =>
    typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false

  const viewportWidth = window.innerWidth || 0
  const reducedMotion = mq('(prefers-reduced-motion: reduce)')
  const coarsePointer = mq('(pointer: coarse)')
  const hasHover = mq('(hover: hover) and (pointer: fine)')

  let hasCanvas2D = false
  if (viewportWidth >= MIN_DESKTOP_WIDTH && !reducedMotion && !coarsePointer && hasHover) {
    try {
      const canvas = document.createElement('canvas')
      hasCanvas2D =
        typeof canvas.getContext === 'function' && Boolean(canvas.getContext('2d'))
    } catch {
      hasCanvas2D = false
    }
  }

  return { viewportWidth, reducedMotion, coarsePointer, hasHover, hasCanvas2D }
}
