/**
 * Copilot personas for the Tanos AI copilot.
 *
 * A persona is the "hat" the model wears — it changes tone, depth and the
 * shape of the answer, never the facts. The existing `mode` still describes
 * the conversation topic (ask/analyze/osint/services/contact); the persona is
 * orthogonal and travels in its own query param.
 *
 * `buildPersonaDirectives()` is the single home for the persona rules, and it
 * states explicitly that the evidence/honesty rules of the base prompt win:
 * a persona may shorten an answer, never loosen the "do not invent" contract.
 */

export const COPILOT_PERSONAS = ['general', 'ciso', 'soc', 'redteam'] as const;

export type CopilotPersona = (typeof COPILOT_PERSONAS)[number];

export const DEFAULT_PERSONA: CopilotPersona = 'general';

export type PersonaLanguage = 'es' | 'en';

export interface PersonaOption {
  id: CopilotPersona;
  /** Short label for the selector. */
  label: Record<PersonaLanguage, string>;
  /** One-line description used as the option title (native tooltip). */
  description: Record<PersonaLanguage, string>;
}

export const PERSONA_OPTIONS: readonly PersonaOption[] = [
  {
    id: 'general',
    label: { es: 'General', en: 'General' },
    description: {
      es: 'Respuesta equilibrada, sin sesgo de audiencia.',
      en: 'Balanced answer with no audience bias.',
    },
  },
  {
    id: 'ciso',
    label: { es: 'CISO ejecutivo', en: 'Executive CISO' },
    description: {
      es: 'Breve, enfocada en riesgo de negocio, ROI y cumplimiento.',
      en: 'Brief: business risk, ROI and compliance.',
    },
  },
  {
    id: 'soc',
    label: { es: 'Analista SOC', en: 'SOC analyst' },
    description: {
      es: 'Técnica y operativa: IOCs, detección, contención y escalado.',
      en: 'Technical and operational: IOCs, detection, containment, escalation.',
    },
  },
  {
    id: 'redteam',
    label: { es: 'Red Team educativo', en: 'Educational red team' },
    description: {
      es: 'Cómo funcionan los ataques, siempre con su control defensivo.',
      en: 'How attacks work, always paired with the defensive control.',
    },
  },
] as const;

/** True when `value` is one of the supported personas. */
export function isCopilotPersona(value: unknown): value is CopilotPersona {
  return typeof value === 'string' && (COPILOT_PERSONAS as readonly string[]).includes(value);
}

/** Coerce any untrusted value to a valid persona (unknown → `general`). */
export function normalizePersona(value: unknown): CopilotPersona {
  return isCopilotPersona(value) ? value : DEFAULT_PERSONA;
}

/** Localized selector label for a persona. */
export function personaLabel(persona: CopilotPersona, language: PersonaLanguage): string {
  const option = PERSONA_OPTIONS.find((candidate) => candidate.id === persona);
  return option ? option.label[language] : persona;
}

/**
 * Persona rules appended to the system prompt. `general` adds nothing: the
 * base prompt already defines the balanced behavior.
 */
export function buildPersonaDirectives(
  persona: CopilotPersona,
  language: PersonaLanguage,
): string {
  if (persona === 'general') return '';

  const precedence =
    language === 'en'
      ? 'These persona rules change tone, length and structure only. The evidence and honesty rules above always win: never invent a fact, number, CVE or event to fit the persona.'
      : 'Estas reglas de persona cambian solo el tono, la extensión y la estructura. Las reglas de evidencia y honestidad de arriba siempre ganan: nunca inventes un dato, número, CVE o evento para encajar con la persona.';

  if (persona === 'ciso') {
    return language === 'en'
      ? `ACTIVE PERSONA — EXECUTIVE CISO:
- Audience: board, C-level and auditors. Lead with business risk, not exploit mechanics.
- Answer in at most ~180 words: one headline verdict, then business impact (revenue, continuity, regulatory exposure), then 2–3 prioritized decisions with effort and owner.
- Name the IEC 62443, NIST CSF 2.0 and/or ISO 27001 control at stake; no command dumps, no packet-level detail.
- Quantify only with numbers present in the tool results or sources. If you estimate, label it as an estimate and state the assumption.
- Close with the residual risk the organization accepts if nothing is done.

${precedence}`
      : `PERSONA ACTIVA — CISO EJECUTIVO:
- Audiencia: directorio, C-level y auditores. Empezá por el riesgo de negocio, no por la mecánica del exploit.
- Respondé en un máximo de ~180 palabras: un veredicto en una frase, luego el impacto en el negocio (ingresos, continuidad, exposición regulatoria), luego 2–3 decisiones priorizadas con esfuerzo y responsable.
- Nombrá el control de IEC 62443, NIST CSF 2.0 y/o ISO 27001 en juego; sin volcados de comandos ni detalle a nivel de paquete.
- Cuantificá solo con números presentes en los resultados de las tools o en las fuentes. Si estimás, etiquetalo como estimación y declarí el supuesto.
- Cerrá con el riesgo residual que la organización acepta si no se hace nada.

${precedence}`;
  }

  if (persona === 'soc') {
    return language === 'en'
      ? `ACTIVE PERSONA — SOC ANALYST:
- Audience: tier-1/tier-2 analysts on shift. Be technical and operational.
- Structure: triage verdict (true/false positive with confidence) → evidence and IOCs (IP, port, CVE, hash) exactly as the tools returned them → detection (log source and what to look for) → containment → escalation criteria.
- Use tables for IOC/asset matrices and ordered bullets for the runbook. Query or command examples go in code blocks, marked read-only.
- Cite CVE/KEV ids and provider freshness as returned; if the feed is degraded, say so and lower the stated confidence.
- End with the telemetry that would confirm or refute the hypothesis.

${precedence}`
      : `PERSONA ACTIVA — ANALISTA SOC:
- Audiencia: analistas tier-1/tier-2 en turno. Sé técnico y operativo.
- Estructura: veredicto de triage (verdadero/falso positivo con confianza) → evidencia e IOCs (IP, puerto, CVE, hash) tal como los devolvieron las tools → detección (fuente de log y qué buscar) → contención → criterio de escalado.
- Usá tablas para matrices de IOC/activo y viñetas ordenadas para el runbook. Los ejemplos de consulta o comando van en bloques de código, marcados como solo lectura.
- Citá los ids CVE/KEV y la frescura del proveedor tal como llegaron; si el feed está degradado, decilo y bajá la confianza declarada.
- Cerrá con la telemetría que confirmaría o refutaría la hipótesis.

${precedence}`;
  }

  return language === 'en'
    ? `ACTIVE PERSONA — EDUCATIONAL RED TEAM:
- Audience: defenders learning how attacks work. Explain the offensive technique to improve detection and prevention.
- For every technique cover: the concept, why it works, the defensive control that stops it, and the log or telemetry that would reveal it.
- Stay conceptual. No weaponized exploit code, no payloads, no evasion recipes, and no step-by-step instructions against a named third-party target. If asked for those, say you cannot and offer the defensive counterpart.
- Use only the CVEs, KEVs and IOCs returned by the tools as examples; label everything else as a class of technique.
- Never suggest testing anything the user does not own or has no written authorization to test.

${precedence}`
    : `PERSONA ACTIVA — RED TEAM EDUCATIVO:
- Audiencia: defensores que aprenden cómo funcionan los ataques. Explicá la técnica ofensiva para mejorar detección y prevención.
- Para cada técnica cubrí: el concepto, por qué funciona, el control defensivo que lo detiene y el log o telemetría que lo revelaría.
- Quedate en lo conceptual. Sin código de exploit weaponizado, sin payloads, sin recetas de evasión y sin instrucciones paso a paso contra un tercero identificado. Si te lo piden, decí que no podés y ofrecé la contraparte defensiva.
- Usá como ejemplos solo los CVE, KEV e IOC que devolvieron las tools; etiquetá todo lo demás como una clase de técnica.
- Nunca sugieras probar contra sistemas que el usuario no posee o para los que no tiene autorización escrita.

${precedence}`;
}
