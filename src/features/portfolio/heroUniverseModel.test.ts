import { describe, it, expect } from 'vitest'
import {
  DEFAULT_EXCLUSION,
  DMZ_BOUNDARY_X,
  MIN_DESKTOP_WIDTH,
  UNIVERSE_BANDS,
  UNIVERSE_CATEGORIES,
  UNIVERSE_COUNTS,
  UNIVERSE_PROTOCOLS,
  UNIVERSE_ZONES,
  STATIC_UNIVERSE_SCENE,
  buildUniverseScene,
  clamp,
  createRng,
  findProbeNeighbors,
  isInsideExclusion,
  labelWindow,
  placeUniverseLabels,
  protocolById,
  protocolsForZone,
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

  it('ships 36 popular protocols: 15 IT, 6 DMZ and 15 OT, each with category and gloss key', () => {
    expect(UNIVERSE_PROTOCOLS).toHaveLength(36)
    expect(protocolsForZone('it')).toHaveLength(15)
    expect(protocolsForZone('dmz')).toHaveLength(6)
    expect(protocolsForZone('ot')).toHaveLength(15)
    const categoryIds = new Set(UNIVERSE_CATEGORIES.map((category) => category.id))
    for (const protocol of UNIVERSE_PROTOCOLS) {
      expect(categoryIds.has(protocol.category), protocol.id).toBe(true)
      expect(protocol.glossKey).toBe(`hero.universe.gloss.${protocol.id}`)
    }
  })

  it('keeps six featured chips and gives every protocol at least one node in its zone', () => {
    const featured = UNIVERSE_PROTOCOLS.filter(
      (protocol) => 'featured' in protocol && protocol.featured === true,
    )
    expect(featured).toHaveLength(6)
    for (const zone of UNIVERSE_ZONES) {
      const nodeProtocols = new Set(
        STATIC_UNIVERSE_SCENE.nodes
          .filter((node) => node.zone === zone.id)
          .map((node) => node.protocolId),
      )
      for (const protocol of protocolsForZone(zone.id)) {
        expect(nodeProtocols.has(protocol.id), `${zone.id}:${protocol.id}`).toBe(true)
      }
    }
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

describe('labelWindow', () => {
  it('shows up to eight labels per page, fades at page edges and wraps around', () => {
    expect(labelWindow(0, 0)).toEqual({ start: 0, count: 0, alpha: 0 })
    const early = labelWindow(36, 0.4)
    expect(early.start).toBe(0)
    expect(early.count).toBe(8)
    expect(early.alpha).toBeCloseTo(0.5)
    expect(labelWindow(36, 3).alpha).toBe(1)
    const second = labelWindow(36, 6.4)
    expect(second.start).toBe(8)
    expect(second.count).toBe(8)
    const last = labelWindow(36, 24.4)
    expect(last.start).toBe(32)
    expect(last.count).toBe(4)
    const wrapped = labelWindow(36, 30.4)
    expect(wrapped.start).toBe(0)
  })
})

describe('placeUniverseLabels', () => {
  const exclusion = { x0: 0.1, y0: 0.2, x1: 0.9, y1: 0.8 }

  it('keeps labels below the navbar inset and outside the content exclusion', () => {
    const requests = [
      { nodeId: 'top', protocolId: 'tcp' as const, label: 'TCP', nodeX: 40, nodeY: 20, width: 30 },
      { nodeId: 'near-top', protocolId: 'opcua' as const, label: 'OPC UA', nodeX: 500, nodeY: 158, width: 48 },
      { nodeId: 'center', protocolId: 'modbus' as const, label: 'Modbus TCP', nodeX: 500, nodeY: 400, width: 70 },
      { nodeId: 'below', protocolId: 'mqtt' as const, label: 'MQTT + TLS', nodeX: 500, nodeY: 700, width: 75 },
    ]
    const placed = placeUniverseLabels(requests, {
      width: 1000,
      height: 800,
      exclusion,
      topInset: 80,
    })
    expect(placed.map((label) => label.nodeId)).toEqual(['top', 'near-top', 'center', 'below'])
    for (const label of placed) {
      expect(label.y).toBeGreaterThanOrEqual(84)
      const intersects =
        label.x < exclusion.x1 * 1000 &&
        label.x + label.boxWidth > exclusion.x0 * 1000 &&
        label.y < exclusion.y1 * 800 &&
        label.y + label.boxHeight > exclusion.y0 * 800
      expect(intersects, label.nodeId).toBe(false)
    }
  })

  it('avoids the legend rect and never overlaps two labels', () => {
    const excludedLegend = [{ x0: 0, y0: 700, x1: 1000, y1: 800 }]
    const requests = [
      { nodeId: 'a', protocolId: 'modbus' as const, label: 'Modbus TCP', nodeX: 60, nodeY: 740, width: 70 },
      { nodeId: 'b', protocolId: 'profinet' as const, label: 'PROFINET', nodeX: 60, nodeY: 60, width: 60 },
      { nodeId: 'c', protocolId: 'dnp3' as const, label: 'DNP3', nodeX: 62, nodeY: 62, width: 30 },
    ]
    const placed = placeUniverseLabels(requests, {
      width: 1000,
      height: 800,
      exclusion,
      topInset: 80,
      avoid: excludedLegend,
    })
    const labelA = placed.find((label) => label.nodeId === 'a')
    expect(labelA).toBeDefined()
    expect((labelA?.y ?? 0) + (labelA?.boxHeight ?? 0)).toBeLessThanOrEqual(700)
    for (const label of placed) {
      expect(label.x + label.boxWidth).toBeLessThanOrEqual(1000 - 4)
      expect(label.y + label.boxHeight).toBeLessThanOrEqual(800 - 4)
    }
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const b = placed[j]
        const overlap =
          a.x < b.x + b.boxWidth &&
          a.x + a.boxWidth > b.x &&
          a.y < b.y + b.boxHeight &&
          a.y + a.boxHeight > b.y
        expect(overlap).toBe(false)
      }
    }
  })
})
