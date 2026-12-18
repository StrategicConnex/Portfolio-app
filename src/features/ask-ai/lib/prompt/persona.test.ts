import { describe, it, expect } from 'vitest'
import {
  COPILOT_PERSONAS,
  DEFAULT_PERSONA,
  PERSONA_OPTIONS,
  buildPersonaDirectives,
  isCopilotPersona,
  normalizePersona,
  personaLabel,
} from './persona'

describe('persona vocabulary', () => {
  it('ships the four personas with general as default', () => {
    expect(COPILOT_PERSONAS).toEqual(['general', 'ciso', 'soc', 'redteam'])
    expect(DEFAULT_PERSONA).toBe('general')
    expect(PERSONA_OPTIONS.map((option) => option.id)).toEqual([...COPILOT_PERSONAS])
  })

  it('answers the type guard for known and unknown values', () => {
    expect(isCopilotPersona('ciso')).toBe(true)
    expect(isCopilotPersona('soc')).toBe(true)
    expect(isCopilotPersona('redteam')).toBe(true)
    expect(isCopilotPersona('CISO')).toBe(false)
    expect(isCopilotPersona('hacker')).toBe(false)
    expect(isCopilotPersona(null)).toBe(false)
    expect(isCopilotPersona(undefined)).toBe(false)
  })

  it('normalizes untrusted values to the default persona', () => {
    expect(normalizePersona('soc')).toBe('soc')
    expect(normalizePersona('nope')).toBe('general')
    expect(normalizePersona(null)).toBe('general')
    expect(normalizePersona(undefined)).toBe('general')
  })

  it('labels every persona in both languages', () => {
    expect(personaLabel('ciso', 'es')).toBe('CISO ejecutivo')
    expect(personaLabel('ciso', 'en')).toBe('Executive CISO')
    expect(personaLabel('soc', 'es')).toBe('Analista SOC')
    expect(personaLabel('soc', 'en')).toBe('SOC analyst')
    expect(personaLabel('redteam', 'es')).toBe('Red Team educativo')
    expect(personaLabel('redteam', 'en')).toBe('Educational red team')

    for (const option of PERSONA_OPTIONS) {
      expect(option.label.es.length).toBeGreaterThan(0)
      expect(option.label.en.length).toBeGreaterThan(0)
      expect(option.description.es.length).toBeGreaterThan(0)
      expect(option.description.en.length).toBeGreaterThan(0)
    }
  })
})

describe('buildPersonaDirectives', () => {
  it('adds no directive for the balanced general persona', () => {
    expect(buildPersonaDirectives('general', 'es')).toBe('')
    expect(buildPersonaDirectives('general', 'en')).toBe('')
  })

  it('renders the executive CISO block per language', () => {
    const es = buildPersonaDirectives('ciso', 'es')
    expect(es).toContain('PERSONA ACTIVA — CISO EJECUTIVO')
    expect(es).toContain('180 palabras')
    expect(es).toContain('IEC 62443')
    expect(es).toContain('riesgo residual')
    expect(es).not.toContain('EXECUTIVE CISO')

    const en = buildPersonaDirectives('ciso', 'en')
    expect(en).toContain('ACTIVE PERSONA — EXECUTIVE CISO')
    expect(en).toContain('180 words')
    expect(en).toContain('residual risk')
    expect(en).not.toContain('CISO EJECUTIVO')
  })

  it('renders the SOC analyst block per language', () => {
    const es = buildPersonaDirectives('soc', 'es')
    expect(es).toContain('PERSONA ACTIVA — ANALISTA SOC')
    expect(es).toContain('IOCs')
    expect(es).toContain('contención')
    expect(es).toContain('escalado')
    expect(es).not.toContain('SOC ANALYST')

    const en = buildPersonaDirectives('soc', 'en')
    expect(en).toContain('ACTIVE PERSONA — SOC ANALYST')
    expect(en).toContain('containment')
    expect(en).toContain('escalation')
    expect(en).not.toContain('ANALISTA SOC')
  })

  it('keeps the educational red team persona defensive and conceptual', () => {
    const es = buildPersonaDirectives('redteam', 'es')
    expect(es).toContain('PERSONA ACTIVA — RED TEAM EDUCATIVO')
    expect(es).toContain('control defensivo')
    expect(es).toContain('Sin código de exploit weaponizado')
    expect(es).toContain('autorización escrita')

    const en = buildPersonaDirectives('redteam', 'en')
    expect(en).toContain('ACTIVE PERSONA — EDUCATIONAL RED TEAM')
    expect(en).toContain('No weaponized exploit code')
    expect(en).toContain('written authorization')
    expect(en).not.toContain('RED TEAM EDUCATIVO')
  })

  it('subordinates every persona to the evidence and honesty rules', () => {
    for (const persona of ['ciso', 'soc', 'redteam'] as const) {
      expect(buildPersonaDirectives(persona, 'es')).toContain(
        'Las reglas de evidencia y honestidad de arriba siempre ganan',
      )
      expect(buildPersonaDirectives(persona, 'en')).toContain(
        'The evidence and honesty rules above always win',
      )
    }
  })
})
