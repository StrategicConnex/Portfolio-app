import { describe, it, expect } from 'vitest'
import {
  VISION_LAYERS,
  VISION_NODES,
  VISION_ATTACK_STEPS,
  getNodeById,
  getNodesByLayer,
  getDependencies,
  getAttackPath,
  getAllNodeIds,
  getLayerColor,
  type VisionLayerId,
  type VisionAttackRole,
} from './visionSistemicaModel'

describe('visionSistemicaModel — capas', () => {
  it('tiene 4 capas en orden OT → IDMZ → Infra → Security', () => {
    expect(VISION_LAYERS).toHaveLength(4)
    expect(VISION_LAYERS.map((l) => l.id)).toEqual(['ot', 'idmz', 'infra', 'security'])
  })

  it('cada capa tiene color y titleKey', () => {
    for (const layer of VISION_LAYERS) {
      expect(layer.color).toMatch(/^#[0-9A-Fa-f]{6}$/)
      expect(layer.titleKey).toBeTruthy()
    }
  })

  it('getLayerColor devuelve el color de la capa', () => {
    expect(getLayerColor('ot')).toBe('#F97316')
    expect(getLayerColor('security')).toBe('#EF4444')
  })
})

describe('visionSistemicaModel — nodos', () => {
  it('tiene 9 nodos en total', () => {
    expect(VISION_NODES).toHaveLength(9)
  })

  it('no tiene ids duplicados', () => {
    const ids = VISION_NODES.map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cada nodo tiene al menos 1 métrica', () => {
    for (const node of VISION_NODES) {
      expect(node.metrics.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('cada nodo tiene labelKey y descKey', () => {
    for (const node of VISION_NODES) {
      expect(node.labelKey).toBeTruthy()
      expect(node.descKey).toBeTruthy()
    }
  })

  it('connectsTo referencia solo ids existentes (sin huérfanos)', () => {
    const ids = new Set(VISION_NODES.map((n) => n.id))
    for (const node of VISION_NODES) {
      for (const dep of node.connectsTo) {
        expect(ids.has(dep), `${node.id} -> ${dep}`).toBe(true)
      }
    }
  })

  it('getNodesByLayer devuelve la cantidad correcta por capa', () => {
    expect(getNodesByLayer('ot')).toHaveLength(3)
    expect(getNodesByLayer('idmz')).toHaveLength(1)
    expect(getNodesByLayer('infra')).toHaveLength(2)
    expect(getNodesByLayer('security')).toHaveLength(3)
  })

  it('getNodeById devuelve el nodo correcto o undefined', () => {
    expect(getNodeById('siem')?.id).toBe('siem')
    expect(getNodeById('no-existe')).toBeUndefined()
  })

  it('getDependencies devuelve los nodos conectados', () => {
    const deps = getDependencies('plc')
    const depIds = deps.map((n) => n.id)
    expect(depIds).toContain('purdue')
    expect(depIds).toContain('firewall')
  })

  it('getDependencies devuelve [] para nodo inexistente', () => {
    expect(getDependencies('no-existe')).toEqual([])
  })

  it('getAllNodeIds devuelve los 9 ids', () => {
    expect(getAllNodeIds()).toHaveLength(9)
  })
})

describe('visionSistemicaModel — escenario de ataque', () => {
  it('tiene 5 pasos en orden', () => {
    expect(VISION_ATTACK_STEPS).toHaveLength(5)
    expect(VISION_ATTACK_STEPS.map((s) => s.order)).toEqual([1, 2, 3, 4, 5])
  })

  it('cada paso referencia un nodo existente', () => {
    const ids = new Set(VISION_NODES.map((n) => n.id))
    for (const step of VISION_ATTACK_STEPS) {
      expect(ids.has(step.nodeId), `step ${step.order} -> ${step.nodeId}`).toBe(true)
      expect(step.titleKey).toBeTruthy()
      expect(step.descKey).toBeTruthy()
    }
  })

  it('getAttackPath devuelve 5 nodos en orden', () => {
    const path = getAttackPath()
    expect(path).toHaveLength(5)
    expect(path.map((n) => n.id)).toEqual(['plc', 'siem', 'firewall', 'idmz', 'purdue'])
  })

  it('el rol de ataque de cada nodo es válido', () => {
    const validRoles: VisionAttackRole[] = [
      'entry',
      'pivot',
      'detector',
      'blocker',
      'contained',
      'neutral',
    ]
    for (const node of VISION_NODES) {
      expect(validRoles).toContain(node.attackRole)
    }
  })

  it('plc es entry, siem es detector, firewall e idmz son blocker, purdue es contained', () => {
    expect(getNodeById('plc')?.attackRole).toBe('entry')
    expect(getNodeById('siem')?.attackRole).toBe('detector')
    expect(getNodeById('firewall')?.attackRole).toBe('blocker')
    expect(getNodeById('idmz')?.attackRole).toBe('blocker')
    expect(getNodeById('purdue')?.attackRole).toBe('contained')
  })
})

describe('visionSistemicaModel — capas por nodo', () => {
  it('cada nodo pertenece a una capa válida', () => {
    const layerIds = new Set(VISION_LAYERS.map((l) => l.id))
    for (const node of VISION_NODES) {
      expect(layerIds.has(node.layer), node.id).toBe(true)
    }
  })

  it('getNodesByLayer devuelve nodos de la capa correcta', () => {
    for (const layer of VISION_LAYERS) {
      const nodes = getNodesByLayer(layer.id)
      for (const node of nodes) {
        expect(node.layer).toBe(layer.id)
      }
    }
  })
})
