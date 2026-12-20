// Modelo de datos puro para la sección "Visión sistémica" (IT/OT).
// Sin dependencias de React ni de traducciones: solo ids y keys.
// Valores nuevos confirmados por el usuario el 2026-12-20.

export type VisionLayerId = 'ot' | 'idmz' | 'infra' | 'security'

export type VisionAttackRole =
  | 'entry'
  | 'pivot'
  | 'detector'
  | 'blocker'
  | 'contained'
  | 'neutral'

export interface VisionMetric {
  value: string
  labelKey: string
}

export interface VisionNode {
  id: string
  layer: VisionLayerId
  labelKey: string
  descKey: string
  metrics: VisionMetric[]
  connectsTo: string[]
  attackRole: VisionAttackRole
}

export interface VisionLayer {
  id: VisionLayerId
  titleKey: string
  color: string
}

export interface VisionAttackStep {
  order: number
  nodeId: string
  titleKey: string
  descKey: string
}

/* ─── Capas (de abajo a arriba) ─── */
export const VISION_LAYERS: VisionLayer[] = [
  { id: 'ot', titleKey: 'arch.vision.layer.ot', color: '#F97316' },
  { id: 'idmz', titleKey: 'arch.vision.layer.idmz', color: '#C5A46D' },
  { id: 'infra', titleKey: 'arch.vision.layer.infra', color: '#8B5CF6' },
  { id: 'security', titleKey: 'arch.vision.layer.security', color: '#EF4444' },
]

/* ─── Nodos (9 total) ─── */
export const VISION_NODES: VisionNode[] = [
  // Capa OT
  {
    id: 'purdue',
    layer: 'ot',
    labelKey: 'arch.vision.node.purdue.label',
    descKey: 'arch.vision.node.purdue.desc',
    metrics: [
      { value: 'Nivel 0-2', labelKey: 'arch.vision.metric.purdue.level' },
      { value: '200+ tags', labelKey: 'arch.vision.metric.purdue.tags' },
    ],
    connectsTo: ['plc'],
    attackRole: 'contained',
  },
  {
    id: 'plc',
    layer: 'ot',
    labelKey: 'arch.vision.node.plc.label',
    descKey: 'arch.vision.node.plc.desc',
    metrics: [
      { value: '40 PLCs', labelKey: 'arch.vision.metric.plc.count' },
      { value: '<5ms', labelKey: 'arch.vision.metric.plc.latency' },
    ],
    connectsTo: ['purdue', 'firewall'],
    attackRole: 'entry',
  },
  {
    id: 'scada',
    layer: 'ot',
    labelKey: 'arch.vision.node.scada.label',
    descKey: 'arch.vision.node.scada.desc',
    metrics: [
      { value: '99.9%', labelKey: 'arch.vision.metric.scada.uptime' },
      { value: '12 HMI', labelKey: 'arch.vision.metric.scada.hmi' },
    ],
    connectsTo: ['plc', 'virtual'],
    attackRole: 'pivot',
  },
  // Capa IDMZ
  {
    id: 'idmz',
    layer: 'idmz',
    labelKey: 'arch.vision.node.idmz.label',
    descKey: 'arch.vision.node.idmz.desc',
    metrics: [
      { value: '0 saltos', labelKey: 'arch.vision.metric.idmz.hops' },
      { value: '6 protocolos', labelKey: 'arch.vision.metric.idmz.protocols' },
    ],
    connectsTo: ['firewall', 'siem'],
    attackRole: 'blocker',
  },
  // Capa Infra
  {
    id: 'firewall',
    layer: 'infra',
    labelKey: 'arch.vision.node.firewall.label',
    descKey: 'arch.vision.node.firewall.desc',
    metrics: [
      { value: '0 incidentes', labelKey: 'arch.vision.metric.firewall.incidents' },
      { value: '4 zonas', labelKey: 'arch.vision.metric.firewall.zones' },
    ],
    connectsTo: ['idmz', 'plc', 'siem'],
    attackRole: 'blocker',
  },
  {
    id: 'virtual',
    layer: 'infra',
    labelKey: 'arch.vision.node.virtual.label',
    descKey: 'arch.vision.node.virtual.desc',
    metrics: [
      { value: '+25%', labelKey: 'arch.vision.metric.virtual.efficiency' },
      { value: '3 hosts', labelKey: 'arch.vision.metric.virtual.hosts' },
    ],
    connectsTo: ['scada', 'firewall'],
    attackRole: 'pivot',
  },
  // Capa Security
  {
    id: 'siem',
    layer: 'security',
    labelKey: 'arch.vision.node.siem.label',
    descKey: 'arch.vision.node.siem.desc',
    metrics: [
      { value: '-30%', labelKey: 'arch.vision.metric.siem.incidents' },
      { value: '24/7 SOC', labelKey: 'arch.vision.metric.siem.soc' },
    ],
    connectsTo: ['firewall', 'idmz', 'nist'],
    attackRole: 'detector',
  },
  {
    id: 'nist',
    layer: 'security',
    labelKey: 'arch.vision.node.nist.label',
    descKey: 'arch.vision.node.nist.desc',
    metrics: [
      { value: '5 funciones', labelKey: 'arch.vision.metric.nist.functions' },
      { value: '4 estándares', labelKey: 'arch.vision.metric.nist.standards' },
    ],
    connectsTo: ['siem', 'grc'],
    attackRole: 'neutral',
  },
  {
    id: 'grc',
    layer: 'security',
    labelKey: 'arch.vision.node.grc.label',
    descKey: 'arch.vision.node.grc.desc',
    metrics: [
      { value: '100% auditorías', labelKey: 'arch.vision.metric.grc.audits' },
      { value: 'SOX/ISO', labelKey: 'arch.vision.metric.grc.frameworks' },
    ],
    connectsTo: ['nist'],
    attackRole: 'neutral',
  },
]

/* ─── Escenario de ataque ─── */
export const VISION_ATTACK_STEPS: VisionAttackStep[] = [
  {
    order: 1,
    nodeId: 'plc',
    titleKey: 'arch.vision.scenario.step1.title',
    descKey: 'arch.vision.scenario.step1.desc',
  },
  {
    order: 2,
    nodeId: 'siem',
    titleKey: 'arch.vision.scenario.step2.title',
    descKey: 'arch.vision.scenario.step2.desc',
  },
  {
    order: 3,
    nodeId: 'firewall',
    titleKey: 'arch.vision.scenario.step3.title',
    descKey: 'arch.vision.scenario.step3.desc',
  },
  {
    order: 4,
    nodeId: 'idmz',
    titleKey: 'arch.vision.scenario.step4.title',
    descKey: 'arch.vision.scenario.step4.desc',
  },
  {
    order: 5,
    nodeId: 'purdue',
    titleKey: 'arch.vision.scenario.step5.title',
    descKey: 'arch.vision.scenario.step5.desc',
  },
]

/* ─── Helpers ─── */
export function getNodeById(id: string): VisionNode | undefined {
  return VISION_NODES.find((n) => n.id === id)
}

export function getNodesByLayer(layer: VisionLayerId): VisionNode[] {
  return VISION_NODES.filter((n) => n.layer === layer)
}

export function getDependencies(id: string): VisionNode[] {
  const node = getNodeById(id)
  if (!node) return []
  return node.connectsTo
    .map((depId) => getNodeById(depId))
    .filter((n): n is VisionNode => n !== undefined)
}

export function getAttackPath(): VisionNode[] {
  return VISION_ATTACK_STEPS.map((s) => getNodeById(s.nodeId)).filter(
    (n): n is VisionNode => n !== undefined
  )
}

export function getAllNodeIds(): string[] {
  return VISION_NODES.map((n) => n.id)
}

export function getLayerColor(layer: VisionLayerId): string {
  return VISION_LAYERS.find((l) => l.id === layer)?.color ?? '#94A3B8'
}
