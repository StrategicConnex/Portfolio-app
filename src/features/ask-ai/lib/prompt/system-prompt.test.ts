import { describe, it, expect } from 'vitest'
import { buildSystemPrompt, buildToolDescriptions } from './system-prompt'

describe('buildToolDescriptions', () => {
  it('renders the Spanish tool guide for es', () => {
    const guide = buildToolDescriptions('es')
    expect(guide).toContain('Guía de Selección de Herramientas:')
    expect(guide).toContain('dnsAnalyzer: Analiza registros DNS')
    expect(guide).toContain('Reglas de Formato de Salida:')
    expect(guide).not.toContain('Tool Selection Guide:')
  })

  it('renders the English tool guide for en', () => {
    const guide = buildToolDescriptions('en')
    expect(guide).toContain('Tool Selection Guide:')
    expect(guide).toContain('dnsAnalyzer: Analyze DNS records')
    expect(guide).toContain('Output Format Rules:')
    expect(guide).not.toContain('Guía de Selección de Herramientas:')
  })

  it('names all seven analysis tools in both languages', () => {
    const tools = [
      'dnsAnalyzer',
      'sslChecker',
      'httpHeadersAnalyzer',
      'whoisLookup',
      'techStackDetector',
      'portAnalyzer',
      'querySiem',
    ]
    for (const lang of ['es', 'en'] as const) {
      const guide = buildToolDescriptions(lang)
      for (const tool of tools) {
        expect(guide).toContain(tool)
      }
    }
  })

  it('documents the Chat-to-UI tools in both languages', () => {
    for (const lang of ['es', 'en'] as const) {
      const guide = buildToolDescriptions(lang)
      expect(guide).toContain('controlMapView')
      expect(guide).toContain('controlSiemView')
    }
  })

  it('states the live-feed honesty disclaimer for querySiem in both languages', () => {
    for (const lang of ['es', 'en'] as const) {
      const guide = buildToolDescriptions(lang)
      // Los datos son una agregación global real, nunca logs de la red del usuario.
      expect(guide).toContain('Abuse.ch Feodo Tracker + DShield/SANS ISC')
    }
    expect(buildToolDescriptions('en')).toContain("not the user's private-network logs")
    expect(buildToolDescriptions('es')).toContain('no los logs de la red privada del usuario')
  })
})

describe('buildSystemPrompt', () => {
  const base = { mode: 'ask', ragContext: '', sources: [] }

  it('sets the language and mode headers', () => {
    const es = buildSystemPrompt({ ...base, language: 'es' })
    expect(es).toContain('You are Tanos AI')
    expect(es).toContain('EL USUARIO ESTÁ NAVEGANDO EN: ES')
    expect(es).toContain('MODO ACTIVO: ASK')

    const en = buildSystemPrompt({ ...base, language: 'en', mode: 'chat' })
    expect(en).toContain('EL USUARIO ESTÁ NAVEGANDO EN: EN')
    expect(en).toContain('MODO ACTIVO: CHAT')
  })

  it('omits the RAG block and the source line when there is no context', () => {
    const prompt = buildSystemPrompt({ ...base, language: 'es' })
    expect(prompt).not.toContain('Contexto del portfolio')
    expect(prompt).not.toContain('IMPORTANTE:')
    expect(prompt).not.toContain('Fuentes disponibles para esta consulta:')
  })

  it('embeds the RAG block and the source line in Spanish', () => {
    const prompt = buildSystemPrompt({
      language: 'es',
      mode: 'ask',
      ragContext: '[FUENTE: IEC 62443-4-2]\nContenido del estándar...',
      sources: [{ title: 'IEC 62443-4-2' }, { title: 'SIEM Dashboard' }],
    })
    expect(prompt).toContain('Contexto del portfolio (usa estas fuentes como referencia factual):')
    expect(prompt).toContain('[FUENTE: IEC 62443-4-2]')
    expect(prompt).toContain('IMPORTANTE:')
    expect(prompt).toContain(
      'No inventes certificaciones, empleadores, métricas o detalles personales que no estén en las fuentes.',
    )
    expect(prompt).toContain('Fuentes disponibles para esta consulta: IEC 62443-4-2, SIEM Dashboard.')
  })

  it('embeds the RAG block and the source line in English', () => {
    const prompt = buildSystemPrompt({
      language: 'en',
      mode: 'ask',
      ragContext: '[SOURCE: Main Certifications]\nContent...',
      sources: [{ title: 'Main Certifications' }],
    })
    expect(prompt).toContain('Portfolio context (use these sources as factual references):')
    expect(prompt).toContain('[SOURCE: Main Certifications]')
    expect(prompt).toContain('IMPORTANT:')
    expect(prompt).toContain(
      'Do not invent certifications, employers, metrics or personal details not present in the sources.',
    )
    expect(prompt).toContain('Available sources for this query: Main Certifications.')
  })

  it('includes the tool guide in the prompt language', () => {
    expect(buildSystemPrompt({ ...base, language: 'es' })).toContain('Guía de Selección de Herramientas:')
    expect(buildSystemPrompt({ ...base, language: 'en' })).toContain('Tool Selection Guide:')
  })

  it('embeds the memory context block verbatim when provided', () => {
    const memoryContext = '\nConversaciones anteriores:\n- IEC 62443: El usuario preguntó: "IEC 62443".\n'
    const prompt = buildSystemPrompt({
      language: 'es',
      mode: 'ask',
      ragContext: '',
      sources: [],
      memoryContext,
    })
    // The pre-localized block is embedded as-is (already trimmed of outer whitespace)
    expect(prompt).toContain('Conversaciones anteriores:')
    expect(prompt).toContain('- IEC 62443: El usuario preguntó: "IEC 62443".')
  })

  it('embeds the English memory context block verbatim when provided', () => {
    const memoryContext = '\nPast conversations:\n- PMP: User asked: "PMP certification?".\n'
    const prompt = buildSystemPrompt({
      language: 'en',
      mode: 'ask',
      ragContext: '',
      sources: [],
      memoryContext,
    })
    expect(prompt).toContain('Past conversations:')
    expect(prompt).toContain('- PMP: User asked: "PMP certification?".')
  })

  it('omits the memory block when no memory context is provided', () => {
    const prompt = buildSystemPrompt({ ...base, language: 'es' })
    expect(prompt).not.toContain('Conversaciones anteriores:')
    expect(prompt).not.toContain('Past conversations:')
  })
})

describe('response personas', () => {
  const base = { mode: 'ask', ragContext: '', sources: [] }

  it('defaults to the general persona with no directive block', () => {
    const prompt = buildSystemPrompt({ ...base, language: 'es' })
    expect(prompt).toContain('PERSONA ACTIVA: GENERAL')
    expect(prompt).not.toContain('PERSONA ACTIVA —')
    expect(prompt).not.toContain('ACTIVE PERSONA —')
  })

  it('injects the CISO directive block in the prompt language', () => {
    const es = buildSystemPrompt({ ...base, language: 'es', persona: 'ciso' })
    expect(es).toContain('PERSONA ACTIVA: CISO')
    expect(es).toContain('PERSONA ACTIVA — CISO EJECUTIVO')
    expect(es).toContain('riesgo residual')

    const en = buildSystemPrompt({ ...base, language: 'en', persona: 'ciso' })
    expect(en).toContain('PERSONA ACTIVA: CISO')
    expect(en).toContain('ACTIVE PERSONA — EXECUTIVE CISO')
    expect(en).toContain('residual risk')
  })

  it('injects the SOC and red team directives', () => {
    const soc = buildSystemPrompt({ ...base, language: 'es', persona: 'soc' })
    expect(soc).toContain('PERSONA ACTIVA: SOC')
    expect(soc).toContain('PERSONA ACTIVA — ANALISTA SOC')

    const redteam = buildSystemPrompt({ ...base, language: 'en', persona: 'redteam' })
    expect(redteam).toContain('PERSONA ACTIVA: REDTEAM')
    expect(redteam).toContain('ACTIVE PERSONA — EDUCATIONAL RED TEAM')
  })

  it('keeps the evidence rules above the persona rules', () => {
    const prompt = buildSystemPrompt({ ...base, language: 'en', persona: 'ciso' })
    // The honesty block is rendered before the persona block, and the persona
    // block states that the honesty rules win.
    expect(prompt.indexOf('Evidence and honesty rules:')).toBeLessThan(
      prompt.indexOf('ACTIVE PERSONA — EXECUTIVE CISO'),
    )
    expect(prompt).toContain('always win')
  })

  it('falls back to the general persona for an unknown value', () => {
    // The route validates the param; the builder still fails closed.
    const prompt = buildSystemPrompt({
      ...base,
      language: 'es',
      persona: 'unknown' as never,
    })
    expect(prompt).toContain('PERSONA ACTIVA: GENERAL')
    expect(prompt).not.toContain('PERSONA ACTIVA —')
  })
})

describe('compacted history', () => {
  const base = { mode: 'ask', ragContext: '', sources: [] }

  it('omits the block when there is no summary', () => {
    const prompt = buildSystemPrompt({ ...base, language: 'es' })
    expect(prompt).not.toContain('Contexto compactado de ESTA conversación')
    expect(prompt).not.toContain('Compacted context of THIS conversation')
  })

  it('embeds the summary, its cited sources and the rules in Spanish', () => {
    const prompt = buildSystemPrompt({
      ...base,
      language: 'es',
      historySummary: 'El usuario preguntó por IEC 62443 y se citó IEC 62443-4-2.',
      historySources: [{ title: 'IEC 62443-4-2' }, { title: 'CISA KEV' }],
    })
    expect(prompt).toContain('Contexto compactado de ESTA conversación')
    expect(prompt).toContain('El usuario preguntó por IEC 62443 y se citó IEC 62443-4-2.')
    expect(prompt).toContain('Fuentes citadas en esa parte: IEC 62443-4-2, CISA KEV.')
    expect(prompt).toContain('no una fuente nueva')
    expect(prompt).toContain('ids CVE/KEV')
    expect(prompt).not.toContain('Compacted context of THIS conversation')
  })

  it('embeds the English block', () => {
    const prompt = buildSystemPrompt({
      ...base,
      language: 'en',
      historySummary: 'The user asked about the SIEM feed.',
      historySources: [{ title: 'SIEM Dashboard' }],
    })
    expect(prompt).toContain('Compacted context of THIS conversation')
    expect(prompt).toContain('The user asked about the SIEM feed.')
    expect(prompt).toContain('Sources cited in that part: SIEM Dashboard.')
    expect(prompt).toContain('not a new source')
  })

  it('omits the sources line when the folded turns cited none', () => {
    const prompt = buildSystemPrompt({
      ...base,
      language: 'es',
      historySummary: 'Resumen sin fuentes.',
    })
    expect(prompt).toContain('Resumen sin fuentes.')
    expect(prompt).not.toContain('Fuentes citadas en esa parte:')
  })

  it('places the compacted block before the evidence rules', () => {
    const prompt = buildSystemPrompt({
      ...base,
      language: 'en',
      historySummary: 'Summary.',
    })
    expect(prompt.indexOf('Compacted context of THIS conversation')).toBeLessThan(
      prompt.indexOf('Evidence and honesty rules:'),
    )
  })
})

describe('evidence and honesty rules', () => {
  it('documents provenance, citations and the SIEM boundary (es/en)', () => {
    const es = buildSystemPrompt({ language: 'es', mode: 'ask', ragContext: '', sources: [] })
    expect(es).toContain('procedencia')
    expect(es).toContain('no inventes')
    expect(es).toContain('SIEM')
    const en = buildSystemPrompt({ language: 'en', mode: 'ask', ragContext: '', sources: [] })
    expect(en).toContain('provenance')
    // Nota: el plan escribía 'GetThreatIntel'; el id real de la tool es
    // camelCase (`getThreatIntel`) y así debe documentarlo el prompt.
    expect(en).toContain('do not invent')
    expect(en).toContain('getThreatIntel')
  })

  it('describes the real SIEM panel instead of the old simulation caveat', () => {
    const es = buildSystemPrompt({ language: 'es', mode: 'ask', ragContext: '', sources: [] })
    expect(es).toContain('inteligencia global real')
    expect(es).not.toContain('demo/simulación')

    const en = buildSystemPrompt({ language: 'en', mode: 'ask', ragContext: '', sources: [] })
    expect(en).toContain('real global intelligence')
    expect(en).not.toMatch(/demo\/simulation/i)
  })
})
