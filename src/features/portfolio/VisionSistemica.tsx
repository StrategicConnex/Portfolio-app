'use client'

import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { useRef, useState, useCallback, useMemo, useEffect } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import FadeIn from '@/components/ui/FadeIn'
import { useLanguage } from '@/context/LanguageContext'
import {
  VISION_LAYERS,
  VISION_NODES,
  VISION_ATTACK_STEPS,
  getNodeById,
  getDependencies,
  getAttackPath,
  getLayerColor,
  type VisionLayerId,
} from './visionSistemicaModel'

/* ─── Posiciones de nodos en el SVG (viewBox 900×520) ─── */
const NODE_POS: Record<string, { x: number; y: number }> = {
  // Capa OT (abajo)
  purdue: { x: 150, y: 450 },
  plc: { x: 450, y: 450 },
  scada: { x: 750, y: 450 },
  // Capa IDMZ
  idmz: { x: 450, y: 320 },
  // Capa Infra
  firewall: { x: 200, y: 190 },
  virtual: { x: 700, y: 190 },
  // Capa Security (arriba)
  siem: { x: 150, y: 60 },
  nist: { x: 450, y: 60 },
  grc: { x: 750, y: 60 },
}

const BAND_Y: Record<VisionLayerId, number> = {
  security: 60,
  infra: 190,
  idmz: 320,
  ot: 450,
}

/* ─── Color por rol de ataque ─── */
const ATTACK_COLOR: Record<string, string> = {
  entry: '#EF4444',
  pivot: '#F59E0B',
  detector: '#FBBF24',
  blocker: '#10B981',
  contained: '#6B7280',
  neutral: '#94A3B8',
}

const ROLE_LEGEND_KEY: Record<string, string> = {
  entry: 'arch.vision.legend.entry',
  detector: 'arch.vision.legend.detector',
  blocker: 'arch.vision.legend.blocker',
  contained: 'arch.vision.legend.contained',
  pivot: 'arch.vision.legend.normal',
  neutral: 'arch.vision.legend.normal',
}

/* ─── Aristas (paths curvos) ─── */
function buildPath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const midY = (a.y + b.y) / 2
  return `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`
}

export default function VisionSistemica() {
  const { t } = useLanguage()
  const reduce = useReducedMotion()
  const ref = useRef(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [attackMode, setAttackMode] = useState(false)
  const [attackStep, setAttackStep] = useState(0)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const selectedNode = selectedId ? getNodeById(selectedId) : null
  const deps = selectedId ? getDependencies(selectedId) : []
  const depIds = new Set(deps.map((n) => n.id))

  const attackPath = useMemo(() => getAttackPath(), [])
  const attackNodeIds = useMemo(
    () => new Set(attackPath.map((n) => n.id)),
    [attackPath]
  )

  const handleNodeClick = useCallback((id: string) => {
    setSelectedId((prev) => (prev === id ? null : id))
    if (attackMode) {
      setAttackMode(false)
      setAttackStep(0)
    }
  }, [attackMode])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, id: string) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleNodeClick(id)
      } else if (e.key === 'Escape') {
        setSelectedId(null)
      }
    },
    [handleNodeClick]
  )

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t))
    timersRef.current = []
  }, [])

  const toggleAttack = useCallback(() => {
    clearTimers()
    if (attackMode) {
      setAttackMode(false)
      setAttackStep(0)
      return
    }
    setAttackMode(true)
    setAttackStep(0)
    // Secuencia animada
    if (!reduce) {
      VISION_ATTACK_STEPS.forEach((step, i) => {
        const id = setTimeout(() => setAttackStep(i + 1), (i + 1) * 900)
        timersRef.current.push(id)
      })
    } else {
      setAttackStep(VISION_ATTACK_STEPS.length)
    }
  }, [attackMode, reduce, clearTimers])

  useEffect(() => () => clearTimers(), [clearTimers])

  const isAttackActive = attackMode && attackStep > 0

  return (
    <section
      id="vision-sistemica"
      className="py-20 sm:py-28 px-6 lg:px-8"
      style={{ background: 'var(--bg)' }}
    >
      <div className="max-w-[1100px] mx-auto" ref={ref}>
        <SectionHeader
          label={t('arch.vision.label')}
          title={t('arch.vision.title')}
          highlight={t('arch.vision.highlight')}
        />

        <FadeIn delay={0.05}>
          <p className="text-sm md:text-[0.92rem] mb-4 max-w-[620px]" style={{ color: 'var(--text-secondary)' }}>
            {t('arch.vision.desc')}
          </p>

          {/* Toggle modo ataque */}
          <div className="flex items-center gap-3 mb-6">
            <button
              type="button"
              role="switch"
              aria-checked={attackMode}
              onClick={toggleAttack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              style={{
                background: attackMode ? 'rgba(239,68,68,0.15)' : 'var(--surface-fill)',
                color: attackMode ? '#EF4444' : 'var(--text)',
                border: `1px solid ${attackMode ? '#EF4444' : 'var(--surface-border)'}`,
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: attackMode ? '#EF4444' : '#94A3B8' }}
                aria-hidden="true"
              />
              {attackMode ? t('arch.vision.toggle.attack') : t('arch.vision.toggle.normal')}
            </button>
            {isAttackActive && (
              <span className="text-xs" style={{ color: 'var(--text-muted)' }} aria-live="polite">
                {VISION_ATTACK_STEPS[Math.min(attackStep, VISION_ATTACK_STEPS.length) - 1]?.titleKey
                  ? t(VISION_ATTACK_STEPS[Math.min(attackStep, VISION_ATTACK_STEPS.length) - 1].titleKey)
                  : ''}
              </span>
            )}
          </div>
        </FadeIn>

        {/* Diagrama SVG */}
        <FadeIn delay={0.1}>
          <div
            className="relative w-full overflow-hidden rounded-2xl"
            style={{
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid var(--border)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <svg
              viewBox="0 0 900 520"
              className="w-full h-auto"
              role="group"
              aria-label={t('arch.vision.title')}
            >
              {/* Bandas de capa */}
              {VISION_LAYERS.map((layer) => {
                const y = BAND_Y[layer.id]
                return (
                  <g key={layer.id}>
                    <rect
                      x={0}
                      y={y - 45}
                      width={900}
                      height={90}
                      fill={`${layer.color}08`}
                      stroke={`${layer.color}22`}
                      strokeWidth={1}
                    />
                    <text
                      x={16}
                      y={y - 28}
                      fontSize={11}
                      fontWeight={800}
                      letterSpacing={2}
                      fill={layer.color}
                      style={{ textTransform: 'uppercase' }}
                    >
                      {t(layer.titleKey)}
                    </text>
                  </g>
                )
              })}

              {/* Aristas */}
              {VISION_NODES.flatMap((node) =>
                node.connectsTo.map((depId) => {
                  const a = NODE_POS[node.id]
                  const b = NODE_POS[depId]
                  if (!a || !b) return null
                  const isDep = selectedId === node.id && depIds.has(depId)
                  const isInAttack = isAttackActive && attackNodeIds.has(node.id) && attackNodeIds.has(depId)
                  return (
                    <motion.path
                      key={`${node.id}-${depId}`}
                      d={buildPath(a, b)}
                      fill="none"
                      stroke={
                        isInAttack
                          ? ATTACK_COLOR[getNodeById(node.id)?.attackRole ?? 'neutral'] ?? '#94A3B8'
                          : isDep
                          ? getLayerColor(node.layer)
                          : 'rgba(255,255,255,0.12)'
                      }
                      strokeWidth={isDep || isInAttack ? 2 : 1}
                      strokeDasharray={isDep || isInAttack ? '6 4' : 'none'}
                      initial={false}
                      animate={
                        reduce
                          ? {}
                          : isDep || isInAttack
                          ? { strokeDashoffset: [10, 0] }
                          : {}
                      }
                      transition={
                        reduce
                          ? {}
                          : { repeat: Infinity, duration: 1.2, ease: 'linear' }
                      }
                      opacity={selectedId && !isDep && !isInAttack ? 0.3 : 1}
                    />
                  )
                })
              )}

              {/* Nodos */}
              {VISION_NODES.map((node) => {
                const pos = NODE_POS[node.id]
                if (!pos) return null
                const layerColor = getLayerColor(node.layer)
                const isSelected = selectedId === node.id
                const isDep = depIds.has(node.id)
                const inAttack = isAttackActive && attackNodeIds.has(node.id)
                const attackRole = node.attackRole
                const attackColor = ATTACK_COLOR[attackRole] ?? layerColor

                let nodeColor = layerColor
                if (inAttack) nodeColor = attackColor
                else if (isDep) nodeColor = layerColor

                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${t(node.labelKey)} — ${node.metrics.map((m) => m.value).join(', ')}`}
                    aria-pressed={isSelected}
                    onClick={() => handleNodeClick(node.id)}
                    onKeyDown={(e) => handleKeyDown(e, node.id)}
                    style={{ cursor: 'pointer', outline: 'none' }}
                  >
                    {/* Glow */}
                    {(isSelected || inAttack) && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={34}
                        fill={`${nodeColor}22`}
                        stroke={nodeColor}
                        strokeWidth={2}
                        opacity={0.6}
                      />
                    )}
                    {/* Nodo principal */}
                    <motion.circle
                      cx={pos.x}
                      cy={pos.y}
                      r={24}
                      fill={isSelected || inAttack ? `${nodeColor}33` : 'rgba(255,255,255,0.05)'}
                      stroke={nodeColor}
                      strokeWidth={isSelected ? 3 : 2}
                      animate={
                        reduce
                          ? {}
                          : inAttack
                          ? { scale: [1, 1.15, 1] }
                          : isSelected
                          ? { scale: [1, 1.08, 1] }
                          : {}
                      }
                      transition={
                        reduce
                          ? {}
                          : { repeat: inAttack ? Infinity : 0, duration: 1.2, ease: 'easeInOut' }
                      }
                      style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
                    />
                    {/* Métrica dentro del nodo */}
                    <text
                      x={pos.x}
                      y={pos.y + 4}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={700}
                      fill={nodeColor}
                    >
                      {node.metrics[0]?.value ?? ''}
                    </text>
                    {/* Etiqueta debajo */}
                    <text
                      x={pos.x}
                      y={pos.y + 42}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={600}
                      fill="rgba(255,255,255,0.85)"
                    >
                      {t(node.labelKey)}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </FadeIn>

        {/* Leyenda */}
        <FadeIn delay={0.15}>
          <div className="flex flex-wrap gap-3 mt-4 mb-6" role="list" aria-label={t('arch.vision.legend.normal')}>
            {[
              { key: 'arch.vision.legend.normal', color: '#94A3B8' },
              { key: 'arch.vision.legend.dependency', color: 'var(--blue)' },
              { key: 'arch.vision.legend.entry', color: '#EF4444' },
              { key: 'arch.vision.legend.detector', color: '#FBBF24' },
              { key: 'arch.vision.legend.blocker', color: '#10B981' },
              { key: 'arch.vision.legend.contained', color: '#6B7280' },
            ].map((item) => (
              <span
                key={item.key}
                className="inline-flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--text-muted)' }}
                role="listitem"
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ background: item.color }}
                  aria-hidden="true"
                />
                {t(item.key)}
              </span>
            ))}
          </div>
        </FadeIn>

        {/* Panel de detalle */}
        <AnimatePresence mode="wait">
          {selectedNode && (
            <motion.div
              key={selectedNode.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl p-5 md:p-6 mb-6"
              style={{
                background: 'var(--card)',
                border: '1px solid var(--border)',
              }}
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h4
                    className="text-lg font-bold"
                    style={{ color: getLayerColor(selectedNode.layer) }}
                  >
                    {t(selectedNode.labelKey)}
                  </h4>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t(`arch.vision.layer.${selectedNode.layer}`)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Cerrar"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm cursor-pointer"
                  style={{
                    background: 'var(--surface-fill)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--surface-border)',
                  }}
                >
                  ✕
                </button>
              </div>

              <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                {t(selectedNode.descKey)}
              </p>

              {/* Métricas */}
              <div className="mb-4">
                <p className="text-[0.65rem] uppercase tracking-wider mb-2" style={{ color: 'var(--text-subtle)' }}>
                  {t('arch.vision.panel.metrics')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedNode.metrics.map((m, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold"
                      style={{
                        background: `${getLayerColor(selectedNode.layer)}15`,
                        color: getLayerColor(selectedNode.layer),
                        border: `1px solid ${getLayerColor(selectedNode.layer)}40`,
                      }}
                    >
                      {m.value}{' '}
                      <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                        {t(m.labelKey)}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Dependencias */}
              {deps.length > 0 && (
                <div className="mb-4">
                  <p className="text-[0.65rem] uppercase tracking-wider mb-2" style={{ color: 'var(--text-subtle)' }}>
                    {t('arch.vision.panel.deps')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {deps.map((dep) => (
                      <button
                        key={dep.id}
                        type="button"
                        onClick={() => handleNodeClick(dep.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                        style={{
                          background: 'var(--surface-fill)',
                          color: 'var(--text)',
                          border: '1px solid var(--surface-border)',
                        }}
                      >
                        {t(dep.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Rol en ataque (solo en modo ataque) */}
              {attackMode && (
                <div>
                  <p className="text-[0.65rem] uppercase tracking-wider mb-2" style={{ color: 'var(--text-subtle)' }}>
                    {t('arch.vision.panel.role')}
                  </p>
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                    style={{
                      background: `${ATTACK_COLOR[selectedNode.attackRole]}22`,
                      color: ATTACK_COLOR[selectedNode.attackRole],
                      border: `1px solid ${ATTACK_COLOR[selectedNode.attackRole]}44`,
                    }}
                  >
                    {t(ROLE_LEGEND_KEY[selectedNode.attackRole] ?? 'arch.vision.legend.normal')}
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Resultado del escenario de ataque */}
        {isAttackActive && attackStep >= VISION_ATTACK_STEPS.length && (
          <FadeIn delay={0.1}>
            <div
              className="rounded-2xl p-5 mb-6"
              style={{
                background: 'rgba(16,185,129,0.08)',
                border: '1px solid rgba(16,185,129,0.3)',
              }}
              aria-live="polite"
            >
              <p className="text-sm font-semibold" style={{ color: '#10B981' }}>
                {t('arch.vision.scenario.result')}
              </p>
            </div>
          </FadeIn>
        )}
      </div>
    </section>
  )
}
