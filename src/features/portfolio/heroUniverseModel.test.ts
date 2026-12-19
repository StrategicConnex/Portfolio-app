import { describe, it, expect } from 'vitest'
import {
  DEFAULT_EXCLUSION,
  DMZ_BOUNDARY_X,
  MIN_DESKTOP_WIDTH,
  UNIVERSE_BANDS,
  UNIVERSE_COUNTS,
  UNIVERSE_PROTOCOLS,
  UNIVERSE_ZONES,
  STATIC_UNIVERSE_SCENE,
  buildUniverseScene,
  clamp,
  createRng,
  findProbeNeighbors,
  isInsideExclusion,
  protocolById,
  resolveUniverseMode,
  type UniverseEnv,
  type UniverseScene,
} from './heroUniverseModel'

const ELIGIBLE_ENV: UniverseEnv = {
  viewportWidth: 1280,
  reducedMotion: false,
  coarsePointer: false,
  hasHover: true,
  hasCanvas2D: true,
}

describe('resolveUniverseMode', () => {
  it('enables the canvas enhancement only when every desktop condition holds', () => {
    expect(resolveUniverseMode(ELIGIBLE_ENV)).toEqual({
      mode: 'enhance',
      reason: 'eligible',
    })
    expect(
      resolveUniverseMode({ ...ELIGIBLE_ENV, viewportWidth: MIN_DESKTOP_WIDTH }),
    ).toEqual({ mode: 'enhance', reason: 'eligible' })
  })

  it.each<[string, Partial<UniverseEnv>, string]>([
    ['below the desktop breakpoint', { viewportWidth: 1023 }, 'viewport'],
    ['reduced motion', { reducedMotion: true }, 'reduced-motion'],
    ['coarse pointer', { coarsePointer: true }, 'coarse-pointer'],
    ['no fine hover', { hasHover: false }, 'no-hover'],
    ['no 2D context', { hasCanvas2D: false }, 'no-canvas-2d'],
  ])('stays static for %s', (_label, patch, reason) => {
    expect(resolveUniverseMode({ ...ELIGIBLE_ENV, ...patch })).toEqual({
      mode: 'static',
      reason,
    })
  })

  it('uses a deterministic precedence: viewport first, geometry before capability', () => {
    expect(
      resolveUniverseMode({
        viewportWidth: 390,
        reducedMotion: true,
        coarsePointer: true,
        hasHover: false,
        hasCanvas2D: false,
      }),
    ).toEqual({ mode: 'static', reason: 'viewport' })

    expect(
      resolveUniverseMode({
        ...ELIGIBLE_ENV,
        reducedMotion: true,
        coarsePointer: true,
        hasHover: false,
        hasCanvas2D: false,
      }),
    ).toEqual({ mode: 'static', reason: 'reduced-motion' })

    expect(
      resolveUniverseMode({
        ...ELIGIBLE_ENV,
        coarsePointer: true,
        hasHover: false,
        hasCanvas2D: false,
      }),
    ).toEqual({ mode: 'static', reason: 'coarse-pointer' })

    expect(
      resolveUniverseMode({ ...ELIGIBLE_ENV, hasHover: false, hasCanvas2D: false }),
    ).toEqual({ mode: 'static', reason: 'no-hover' })
  })
})

describe('createRng', () => {
  it('is deterministic per seed and diverges across seeds', () => {
    const a = createRng(123)
    const b = createRng(123)
    const c = createRng(124)
    const seqA = Array.from({ length: 8 }, () => a())
    const seqB = Array.from({ length: 8 }, () => b())
    const seqC = Array.from({ length: 8 }, () => c())

    expect(seqA).toEqual(seqB)
    expect(seqA).not.toEqual(seqC)
    for (const value of seqA) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('protocol catalog and DMZ semantics', () => {
  it('only keeps allowed or inspected routes reaching the DMZ', () => {
    for (const protocol of UNIVERSE_PROTOCOLS) {
      if (protocol.zone === 'it') expect(protocol.policy).toBe('allowed')
      if (protocol.zone === 'dmz') expect(protocol.policy).toBe('inspected')
      if (protocol.zone === 'ot') expect(protocol.policy).toBe('blocked')
    }
    expect(
      UNIVERSE_PROTOCOLS.every((protocol) => protocolById(protocol.id) === protocol),
    ).toBe(true)
    expect(new Set(UNIVERSE_PROTOCOLS.map((protocol) => protocol.id)).size).toBe(
      UNIVERSE_PROTOCOLS.length,
    )
  })
})

function validateScene(scene: UniverseScene, exclusion = DEFAULT_EXCLUSION) {
  const byId = new Map(scene.nodes.map((node) => [node.id, node]))

  expect(scene.nodes).toHaveLength(
    UNIVERSE_COUNTS.it + UNIVERSE_COUNTS.dmz + UNIVERSE_COUNTS.ot,
  )
  expect(scene.exclusion).toEqual(exclusion)

  for (const zone of UNIVERSE_ZONES) {
    const band = UNIVERSE_BANDS[zone.id]
    const nodes = scene.nodes.filter((node) => node.zone === zone.id)
    expect(nodes).toHaveLength(UNIVERSE_COUNTS[zone.id])
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(band.x0)
      expect(node.x).toBeLessThanOrEqual(band.x1)
      expect(node.y).toBeGreaterThanOrEqual(0.02)
      expect(node.y).toBeLessThanOrEqual(0.98)
      expect(isInsideExclusion(node.x, node.y, exclusion)).toBe(false)
      expect(protocolById(node.protocolId)?.zone).toBe(node.zone)
    }
  }

  const linkKeys = new Set<string>()
  for (const link of scene.links) {
    const a = byId.get(link.a)
    const b = byId.get(link.b)
    expect(a).toBeDefined()
    expect(b).toBeDefined()
    expect(a?.zone).toBe(b?.zone)
    expect(a?.zone).toBe(link.zone)
    expect(link.zone).not.toBe('dmz')
    const key = link.a < link.b ? `${link.a}|${link.b}` : `${link.b}|${link.a}`
    expect(linkKeys.has(key)).toBe(false)
    linkKeys.add(key)
  }

  for (const flow of scene.flows) {
    expect(flow.protocolId).toBeTruthy()
    const from = byId.get(flow.fromNodeId)
    expect(from).toBeDefined()
    expect(flow.from).toEqual({ x: from?.x, y: from?.y })
    expect(flow.control.x).toBeGreaterThanOrEqual(0)
    expect(flow.control.x).toBeLessThanOrEqual(1)
    expect(flow.control.y).toBeGreaterThanOrEqual(0.012)
    expect(flow.control.y).toBeLessThanOrEqual(0.988)

    if (flow.policy === 'blocked') {
      expect(flow.toNodeId).toBeNull()
      if (flow.from.x < 0.5) {
        expect(flow.to.x).toBeCloseTo(DMZ_BOUNDARY_X.itSide)
        expect(from?.zone).toBe('it')
      } else {
        expect(flow.to.x).toBeCloseTo(DMZ_BOUNDARY_X.otSide)
        expect(from?.zone).toBe('ot')
      }
    } else {
      const to = byId.get(flow.toNodeId ?? '')
      expect(to).toBeDefined()
      expect(flow.to).toEqual({ x: to?.x, y: to?.y })
      if (flow.policy === 'allowed') {
        expect(from?.zone).toBe('it')
        expect(to?.zone).toBe('dmz')
      } else {
        const zones = new Set([from?.zone, to?.zone])
        expect(zones.has('dmz')).toBe(true)
        expect(zones.size).toBe(2)
        expect(zones.has('it')).toBe(false)
      }
    }
  }

  const flowPolicies = new Set(scene.flows.map((flow) => flow.policy))
  expect(flowPolicies).toEqual(new Set(['allowed', 'inspected', 'blocked']))
  expect(scene.flows.filter((flow) => flow.policy === 'blocked')).toHaveLength(2)
}

describe('buildUniverseScene', () => {
  it('is deterministic for a seed and exclusion', () => {
    expect(buildUniverseScene()).toEqual(STATIC_UNIVERSE_SCENE)
    expect(buildUniverseScene()).toEqual(buildUniverseScene())
    expect(buildUniverseScene({ seed: 7 })).not.toEqual(buildUniverseScene())
  })

  it('keeps every node in its zone band outside the SSR exclusion', () => {
    validateScene(STATIC_UNIVERSE_SCENE)
  })

  it('respects a tighter runtime exclusion measured from .hero-content', () => {
    const exclusion = { x0: 0.2, y0: 0.25, x1: 0.8, y1: 0.75 }
    const scene = buildUniverseScene({ exclusion })
    validateScene(scene, exclusion)
    expect(scene.nodes).not.toEqual(STATIC_UNIVERSE_SCENE.nodes)
  })
})

describe('findProbeNeighbors', () => {
  it('returns nearest nodes first, within the radius and capped by limit', () => {
    const nodes = STATIC_UNIVERSE_SCENE.nodes
    const anchor = nodes[0]
    const result = findProbeNeighbors(nodes, anchor.x, anchor.y, 0.4, 3)

    expect(result.length).toBeGreaterThan(0)
    expect(result.length).toBeLessThanOrEqual(3)
    expect(result[0].node.id).toBe(anchor.id)
    for (let i = 1; i < result.length; i++) {
      expect(result[i].distanceSq).toBeGreaterThanOrEqual(result[i - 1].distanceSq)
    }
    for (const neighbor of result) {
      expect(neighbor.distanceSq).toBeLessThanOrEqual(0.4 * 0.4)
    }
  })

  it('returns an empty list when the probe is far from every node', () => {
    const nodes = STATIC_UNIVERSE_SCENE.nodes
    const farNodes = nodes.map((node) => ({ ...node, x: 0, y: 0 }))
    expect(findProbeNeighbors(farNodes, 1, 1, 0.01)).toEqual([])
  })
})

describe('clamp', () => {
  it('bounds values inclusively', () => {
    expect(clamp(-1, 0, 1)).toBe(0)
    expect(clamp(2, 0, 1)).toBe(1)
    expect(clamp(0.5, 0, 1)).toBe(0.5)
  })
})
