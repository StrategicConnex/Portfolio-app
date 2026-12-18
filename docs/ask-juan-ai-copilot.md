# Tanos AI — AI Cybersecurity Copilot

> Documento técnico del copilot integrado en el portfolio. Fuente de verdad de la arquitectura vigente: `README.md` (visión general) y `CONTEXT.md` (glosario de seams). Este doc profundiza en **el prompt, las tools y los tests golden** — las tres piezas que definen qué sabe y qué puede hacer el copilot.

**Ruta:** `POST /api/ask-ai` — streaming vía Vercel AI SDK v7 (`useChat` + `DefaultChatTransport` + `streamText` + `toUIMessageStreamResponse`).

---

## 1. Visión General del Pipeline

```
POST /api/ask-ai?lang={es|en}&mode={ask|analyze|osint|services|contact}&persona={general|ciso|soc|redteam}
  │
  ├─ 1. Validación Zod        → messages ≤ 50 · memoryContext ≤ 3000 · skipModels ≤ 5
  ├─ 2. Rate limit            → checkRateLimit(clientId, 10/60s)  [429 + Retry-After]
  ├─ 3. RAG                   → buildRagContext(query, lang, topK=5)
  ├─ 4. Prompt                → buildSystemPrompt({ language, mode, persona, ragContext, sources,
  │                              memoryContext, historySummary, historySources })
  ├─ 5. Model pool            → streamWithFallback(pool free-only → 503 si todo falla)
  └─ 6. Stream (SSE)          → UIMessage stream → render Markdown incremental
                                └─ onFinish → summarizeConversation → addSummary (memoria)
                                             → maybeCompact() cada 15 mensajes sin plegar
```

Estos seams hacen todo el trabajo pesado:

| Pieza | Módulo | Rol |
|---|---|---|
| **Prompt** | `src/features/ask-ai/lib/prompt/system-prompt.ts` | Ensambla el system prompt bilingüe: headers, bloque RAG, memoria, reglas de comportamiento y guía de tools |
| **Tools** | `src/features/ask-ai/lib/tools/` | 6 herramientas pasivas con Zod schema + `safe-fetch` anti-SSRF |
| **RAG + corpus** | `src/features/ask-ai/lib/rag/` | Retrieval fusionado (keyword + TF-IDF) sobre el corpus proyectado per-locale |
| **Compactación** | `src/features/ask-ai/lib/memory/compaction.ts` + `src/app/api/ask-ai/compact/route.ts` | Pliega el historial antiguo en un resumen de modelo y conserva las fuentes citadas |

### 1.1 Resiliencia del pool (free-only, con jitter)

El pool es **free-only por invariante de código**: `buildFreeModelPool()` descarta cualquier id que no sea `:free` o el router `openrouter/free`; si el pool queda vacío tras el saneamiento, la ruta responde **503** en lugar de gastar dinero. Un modelo cuenta como fallido solo si su stream **falla al arrancar** (read rechazado, stream vacío, primer evento SSE `{"type":"error"}` o 429 de rate limit); los errores mid-stream no se reintentan (requeriría buffering).

Los modelos free tienen rate limit propio (20 req/min por cuenta, límites más estrictos por modelo), así que un **429 al arrancar el stream no salta directamente al siguiente modelo**: el modelo entra en una **cola de reintentos con backoff exponencial** (600ms → 1200ms, **±50% de jitter**, máx. 2 reintentos por modelo) con un **presupuesto global de 5s**, para que el pool completo quepa dentro del `maxDuration` de la ruta (30s). Solo al agotar los reintentos el pool avanza al siguiente modelo.

Si un stream se corta a mitad, el panel **reintenta automáticamente** (máx. 2 por respuesta) con el siguiente modelo, enviando `skipModels` (los ids que fallaron mid-stream) para no repetirlos; si los skips vacían el pool, la ruta responde 503. El health-check del pool se persiste en localStorage (`ask-ai-failed-models`, TTL 24h): los modelos que fallaron mid-stream arrancan skippeados en la siguiente visita, y la lista se auto-cura al expirar cada entrada.

---

## 2. El Prompt (`system-prompt.ts`)

Dos funciones puras (sin red, testeables):

### 2.1 `buildSystemPrompt(options)`

**Firma:**

```ts
interface BuildSystemPromptOptions {
  language: 'es' | 'en';
  mode: string;                    // ask | analyze | osint | services | contact
  persona?: 'general' | 'ciso' | 'soc' | 'redteam';  // default: general
  ragContext: string;              // bloque RAG pre-formateado (o '')
  sources: { title: string }[];    // fuentes para la línea "fuentes disponibles"
  memoryContext?: string;          // bloque de memoria pre-localizado (o '')
}
```

**Estructura del prompt resultante (en orden):**

```
You are Tanos AI, an enterprise-grade Infrastructure & Cybersecurity Copilot…
EL USUARIO ESTÁ NAVEGANDO EN: ES|EN. Responde preferentemente en este idioma…
MODO ACTIVO: {MODE}
PERSONA ACTIVA: {GENERAL|CISO|SOC|REDTEAM}

Role:
- AI Infrastructure & Cybersecurity Copilot
- Expert in IT/OT cybersecurity, industrial networks, IEC 62443, NIST CSF,
  SIEM, OSINT, cloud, networking and SaaS engineering.

[RAG block — solo si hay contexto recuperado]
Contexto del portfolio / Portfolio context
[FUENTE: {title}]
{content}
IMPORTANTE / IMPORTANT:
- Usa estas fuentes como base factual…
- Si no encuentras información en las fuentes, indícalo…
- No inventes certificaciones, empleadores, métricas o detalles personales…
- Si el usuario pregunta sobre servicios, experiencia o perfil, prioriza las fuentes.

Behavior:
- Responde en el idioma del usuario…
- No inventes datos personales, certificaciones o métricas…
- Para contactos, deriva a LinkedIn o la sección de contacto.

[Memory block — solo si memoryContext viene del cliente]
{memoryContext}   ← embebido verbatim, ya pre-localizado por el seam de memoria

[Evidence and honesty rules — siempre]
- Toda afirmación factual se respalda en una fuente o en el resultado de una tool.
- No inventar métricas, eventos, países, KEVs, empleadores ni fechas.
- El panel SIEM es inteligencia global real, no telemetría privada del usuario.

[Persona block — buildPersonaDirectives(language, persona); vacío en `general`]
PERSONA ACTIVA — CISO EJECUTIVO / ANALISTA SOC / RED TEAM EDUCATIVO
- Reglas de audiencia, estructura y longitud.
- "Las reglas de evidencia y honestidad de arriba siempre ganan."

[Tool guide — buildToolDescriptions(language)]
Guía de Selección de Herramientas / Tool Selection Guide
Lista de herramientas / Tool list
Reglas de Formato de Salida / Output Format Rules

[Fuentes disponibles / Available sources — solo si sources.length > 0]
Fuentes disponibles para esta consulta: {títulos, separados por coma}.
```

**Reglas de comportamiento clave que el prompt le impone al modelo:**
- Responder en el idioma del usuario (con la cabecera ES/EN del contexto).
- **No inventar**: certificaciones, empleadores, métricas o detalles personales solo si están en las fuentes.
- Priorizar las fuentes recuperadas para preguntas de perfil/servicios/experiencia.
- Contactos → LinkedIn o sección de contacto del sitio.

### 2.2 Personas (`persona.ts`)

El `mode` describe el **tema** de la conversación; la persona describe la **audiencia** y el formato. Son ortogonales y viajan en parámetros distintos. `COPILOT_PERSONAS` es la única fuente del vocabulario; la ruta valida el param con `isCopilotPersona()` (desconocido → **400**) y el builder falla cerrado con `normalizePersona()` (desconocido → `general`).

| Persona | Regla que impone el prompt |
|---|---|
| `general` | Sin bloque extra: comportamiento equilibrado del prompt base |
| `ciso` | ≤180 palabras · veredicto → impacto de negocio → 2–3 decisiones con esfuerzo y responsable · control IEC 62443 / NIST CSF 2.0 / ISO 27001 · riesgo residual · sin volcados de comandos |
| `soc` | Veredicto de triage con confianza → IOCs tal como los devolvieron las tools → detección (fuente de log) → contención → criterio de escalado · comandos en bloques marcados solo lectura |
| `redteam` | Concepto → por qué funciona → control defensivo → telemetría que lo revela · sin exploits weaponizados, payloads ni evasión · sin pruebas contra terceros sin autorización escrita |

Cada bloque cierra con la precedencia explícita: la persona cambia tono, extensión y estructura, **nunca** las reglas de evidencia. Así el CISO no puede «resumir» una cifra que la tool no devolvió ni el Red Team puede convertir una explicación en una receta ofensiva.

### 2.3 Contexto compactado (`historySummary`)

Cuando la conversación acumula **15 mensajes sin plegar**, el panel pide a `POST /api/ask-ai/compact` un resumen del tramo más antiguo (modelo free del mismo pool, `generateText`, 500 tokens) y guarda `{ summary, sources, coveredCount }`. A partir de ahí el transport envía `messages.slice(coveredCount)` + `historySummary` + `historySources` en vez del historial completo; la ventana viva conserva **≥ 6 mensajes** y empieza siempre en un turno de usuario, para que el request no arranque con un mensaje del asistente.

`buildSystemPrompt({ historySummary, historySources })` inserta el bloque **antes** de las reglas de evidencia:

```
Contexto compactado de ESTA conversación (los mensajes más antiguos…):
{summary}

Fuentes citadas en esa parte: {títulos}.

Reglas del contexto compactado:
- Es contexto de la conversación, no una fuente nueva…
- Mantené los nombres de fuentes, ids CVE/KEV, IOCs y cifras…
- Si el usuario retoma un tema, podés citar la fuente allí indicada…
```

Las fuentes **no dependen del modelo**: el cliente las extrae de `metadata.sources` de los mensajes plegados, las deduplica y las conserva, así una respuesta posterior puede citarlas por nombre aunque el mensaje original ya no viaje. El endpoint también recibe `previousSummary` para plegar resúmenes sucesivos en lugar de descartar el contexto anterior. Un `coveredCount` que no encaja con el hilo restaurado se descarta: nunca recorta turnos vivos.

### 2.4 `buildToolDescriptions(language)`

Genera la guía de tools en el idioma pedido. Contiene tres bloques:

1. **Guía de selección** — cuándo usar cada tool (p. ej. "Usa `dnsAnalyzer` cuando el usuario pregunte sobre: registros DNS, enrutamiento de correo (MX), configuración DNS…").
2. **Lista de tools** — una línea por herramienta con su propósito.
3. **Reglas de formato de salida** — tablas para comparaciones, viñetas para pasos, code blocks solo para comandos, negrita para el hallazgo principal, y explicar errores de tools con alternativas.

> Las descriptions de las tools en el **registry** (`askAiTools`) también son bilingües-agnósticas (inglés técnico estándar); la **guía** en el prompt sí se localiza.

---

## 3. Las Tools (`src/features/ask-ai/lib/tools/`)

### 3.1 Registry — `registry.ts`

`askAiTools: ToolSet` exporta las 6 tools como objetos del SDK `ai`: `description` + `inputSchema` (Zod) + `execute`. Cada `execute` envuelve el implementador en try/catch y **devuelve un objeto de error estructurado** en vez de lanzar (el modelo recibe `{ error: string, ... }` y lo explica al usuario).

### 3.2 Las 6 herramientas

| Tool | Schema (inputs) | Qué devuelve | Implementación |
|---|---|---|---|
| `dnsAnalyzer` | `domain` (≤253), `recordTypes` opcional: `A/AAAA/MX/TXT/NS/CNAME` | Registros por tipo | `node:dns` promisificado (`dns-analyzer.ts`) |
| `sslChecker` | `hostname` (≤253), `port` (default 443) | Issuer, subject, validez, días restantes, SAN, protocolo | `node:tls` con timeout 10s (`ssl-checker.ts`) |
| `httpHeadersAnalyzer` | `url` (≤2048) | Estado + 8 headers de seguridad (HSTS, CSP, XFO, XCTO, XSS, Referrer-Policy, Permissions-Policy, CORS) + otros notables | `safeFetch` con `HEAD` (`http-headers.ts`) |
| `whoisLookup` | `domain` (≤253) | Registrar, fechas (registro/expiración/último cambio), name servers, status | RDAP vía `safeFetch`, multi-servidor en secuencia (`whois-lookup.ts`) |
| `techStackDetector` | `url` (≤2048) | Server, framework, CDN, analytics, headers con hint | `safeFetch` GET + firmas de headers (`tech-stack-detector.ts`) |
| `portAnalyzer` | `service` (≤100) | Puertos del servicio con riesgo (low/medium/high/critical) y recomendación | Base de datos local + aliases + fuzzy search (`port-analyzer.ts`) |

**`portAnalyzer` es la única sin red**: consulta una base de datos interna de ~15 servicios (SSH, HTTP, RDP, SMB, DNS, MySQL, PostgreSQL, MSSQL, Telnet, FTP, SMTP, Docker, Kubernetes, **Modbus** e **IEC 61850** — los OT) con riesgo y recomendación de hardening. Incluye aliases (`scada` → modbus, `substation` → IEC 61850).

### 3.3 `safe-fetch.ts` — capa anti-SSRF

Todas las tools que tocan red pasan por `safeFetch()`:

- **Validación sintáctica** (`validateUrl`, sync): solo `http:`/`https:`, bloqueo de hostnames (`localhost`, `localhost.localdomain`, `127.0.0.1`, `0.0.0.0`, `metadata.google.internal`, `169.254.169.254`) y de **rangos de IP privadas** (127/8, 10/8, 172.16/12, 192.168/16, 0/8, 169.254/16, CGNAT 100.64/10, benchmark 198.18/15, ::1, fc00:/7, fe80:/10, IPv6 con corchetes e IPv4-mapped `::ffff:`).
- **Validación con DNS** (`validateUrlResolved`, async, usada por `safeFetch`): resuelve el hostname y re-chequea **cada** IP resuelta contra los rangos privados — bloquea FQDNs que resuelven a loopback/privado (`localhost.localdomain`, `127.0.0.1.nip.io`). Fallo de resolución → fail-closed. La resolución es inyectable para tests.
- **Timeout** por defecto 10s (AbortController).
- **Redirects manuales** (`redirect: 'manual'`) con re-validación de cada salto.
- **`extractDomain`**: normaliza input del usuario (agrega `https://` si falta) y valida formato de dominio.

> La protección SSRF fue verificada por tests en `src/features/ask-ai/lib/tools/__tests__/safe-fetch.test.ts`.

---

## 4. Tests Golden — qué protegen

Los golden tests son la red de seguridad del copilot: definen **qué debe rankear primero** para las preguntas clave del portfolio y detectan cualquier regresión del corpus o del scoring. Viven en `src/features/ask-ai/lib/rag/retriever.test.ts`.

### 4.1 Los golden de ranking

| Query | Locale | Expectativa | Qué protege |
|---|---|---|---|
| `IEC 62443 seguridad industrial` | es | `compliance-iec62443` **#1** | El estándar debe ganar sobre el blog del mismo tema |
| `¿Qué es IEC 62443?` | es | `compliance-iec62443` en **top-2** | Limitación conocida documentada: TF-sin-IDF prefiere el doc corto (blog) por 1 punto |
| `Qué cubre IEC 62443` (sin ¿) | es | `compliance-iec62443` en **top-2** | Regresión del artefacto `qué` ⊂ `neuquén` (stop-words) |
| `PMP certification` | en | `certs-main-en` **#1** | El corpus per-locale (C2) resuelve la entrada EN |
| `perfil profesional` / `professional profile` | es/en | **cero** fuentes del otro locale | El filtro por idioma nunca filtra |
| `el la y de en` (solo stop-words) | es | **vacío** | Sin señal de retrieval → sin contexto RAG |

### 4.2 Tests de invariantes del scoring

| Invariante | Test |
|---|---|
| Ranking descendente | `score[i-1] >= score[i]` para toda query |
| Fórmula de fusión | `score = keywordScore·0.6 + semanticScore·0.4` (dentro de 0.1) |
| Normalización | `keywordScore` en 0–100 y `score` ≤ 100; el top hit de keyword (tag match "siem") llega al techo (100) |
| Fusión semantic-only | Fuentes que solo encuentra TF-IDF entran con `keywordScore=0` (min-max mapea el mínimo a 0) |
| `buildRagContext` | El contexto y la lista de fuentes **siempre** salen de la misma retrieval (mismo orden, mismo contenido) |

### 4.3 Otros tests que protegen el copilot

| Archivo | Cubre |
|---|---|
| `rag/tokenizer.test.ts` | Tokenización y stop-words (incluidos interrogativos ES/EN acentuados) |
| `rag/sources.test.ts` | El corpus **proyectado** no drift: vectores SIEM verbatim, progresos de compliance, todos los jobs/posts, "20 años" del perfil, y la regla estructural (cero `both`, cada id `es` con su hermano `-en`) |
| `prompt/system-prompt.test.ts` | Guías ES/EN, las 6 tools en ambos idiomas, bloque RAG, línea de fuentes y `memoryContext` verbatim |
| `prompt/persona.test.ts` | Vocabulario de personas, normalización, etiquetas ES/EN y directivas bilingües (incluida la precedencia de las reglas de evidencia y los guardrails del Red Team) |
| `components/ask-ai/AskAIHeader.test.tsx` | Selector de persona accesible: valor activo, 4 opciones y cambio reportado al store |
| `model-pool.test.ts` | Fallback real (read rechazado, SSE `{"type":"error"}`, stream vacío, `ModelPoolError`) + invariante free-only (`sanitizeFreePool`, pool vacío → throw) + metadata del modelo ganador con índice de intento (badge de fallback) + **cola de rate-limit** (429 → backoff 600ms→1200ms con jitter, máx. 2 reintentos, avance al agotarlos) + **regresión del modelo muerto** (el error llega tras los eventos sintéticos `start` → el pool cae al siguiente) |
| `api/ask-ai/route.test.ts` | Payload RAG en el system prompt (ES/EN), mode+tools, cap de `memoryContext` (3000), 400/429/503 |
| `memory/*.test.ts` | `summarizeConversation`, hook conector, persistencia y refresh de contexto |
| `memory/compaction.test.ts` | Umbral de 15, ventana recortada al turno de usuario, límites de resumen/fuentes, fuentes citadas deduplicadas, payload recortado y persistencia |
| `memory/use-history-compaction.test.ts` | Endpoint, plegado sucesivo con `previousSummary`, fallo no destructivo, offset obsoleto descartado y reset |
| `api/ask-ai/compact/route.test.ts` | Transcript bilingüe, `previousSummary`, cap de 2000, fallback entre modelos free, pool pago → 503, 400/429 y telemetría |

---

## 5. Detalle del Scoring RAG

El retrieval es **puramente determinístico** (sin vector DB, sin embeddings externos):

### Keyword (`computeKeywordScore`) — pesos crudos

| Señal | Puntos |
|---|---|
| Tag exacto (`source.tags`) | +10 |
| Tag parcial (substring bidireccional) | +5 |
| Token presente en content | +3 |
| Substring en content | +1 |
| Frase exacta en title/content | +8 (boost final) |

### Semántico (TF-IDF)

- **TF** normalizado por longitud del documento (sin IDF — corpus pequeño, documentado como limitación).
- Similitud coseno entre el vector de la query y el de cada fuente; umbral `> 0.05`, score = `round(cosine·100)`.

### Fusión

1. `retrieveRelevant(query, locale, 10)` y `retrieveSemantic(query, locale, 10)` corren por separado.
2. Los scores keyword crudos se **min-max normalizan a 0–100** sobre los candidatos (los crudos son ~0–30, el semántico ya es 0–100 — sin normalización los pesos no significarían lo que dicen).
3. Se unen por `source.id`; cada fuente queda con `keywordScore` + `semanticScore`.
4. **Fused** = `keyword·0.6 + semantic·0.4` (`RAG_WEIGHTS`), redondeado a 1 decimal; orden descendente; top-K.

### Limitaciones conocidas (documentadas, no defects)

- **TF sin IDF** prefiere documentos cortos — por eso el blog IEC 62443 supera al estándar por 1 punto en queries "what is" (el golden top-2 lo fija).
- El corpus se escanea una vez por request (sin caché de retrieval) — deliberado: el corpus es pequeño (**174 fuentes: 87 es + 87 en**; 122 de ellas son la biblioteca `/recursos`, 61 por locale).

**Versión Mermaid del pipeline de scoring** (renderiza en GitHub):

```mermaid
flowchart TD
    Q["Query del usuario"] --> T["tokenize()<br/>(stop-words ES/EN)"]
    T --> KR["retrieveRelevant(query, locale, 10)<br/>keyword scoring"]
    T --> SR["retrieveSemantic(query, locale, 10)<br/>TF-IDF cosine"]

    KR -->|tag exacto +10 · parcial +5 · token +3 · substring +1 · frase +8| KRAW["Scores keyword crudos<br/>(~0–30)"]
    SR --> SRAW["Scores semánticos<br/>(0–100)"]

    KRAW --> NORM["Min-max normalización a 0–100<br/>(escala compartida)"]
    NORM --> FUSE["Fusión por source.id<br/>fused = keyword·0.6 + semantic·0.4<br/>(RAG_WEIGHTS)"]
    SRAW --> FUSE

    FUSE --> SORT["Orden descendente · top-K"]
    SORT --> CTX["buildRagContext()<br/>contexto + lista de fuentes<br/>(misma retrieval, nunca divergen)"]

    classDef kw fill:#0f172a,stroke:#c5a46d,color:#e2e8f0;
    classDef sem fill:#0f172a,stroke:#1e90ff,color:#e2e8f0;
    classDef fuse fill:#0f172a,stroke:#f97316,color:#e2e8f0;
    class KR,KRAW kw;
    class SR,SRAW sem;
    class FUSE fuse;
```

---

## 6. Flujo de Ejecución de una Tool

```
Modelo decide usar dnsAnalyzer (via tool calling)
  → registry.ts: execute(input) → try/catch
      → dns-analyzer.ts: extractDomain() (valida/normaliza)
      → node:dns resolve*() con manejo de ENODATA/ENOTFOUND
  → resultado estructurado { domain, records[] }
  → tool part en el UIMessage stream
  → ToolCallCard renderiza DnsResultCard en el panel
  └─ error → { domain, records: [], error } → el modelo lo explica
```

**Versión Mermaid** (renderiza en GitHub):

```mermaid
sequenceDiagram
    participant M as "Modelo (LLM)"
    participant R as "registry.ts"
    participant I as "Implementador (ej. dns-analyzer.ts)"
    participant SF as "safe-fetch.ts"
    participant UI as "ToolCallCard (panel)"

    M->>R: tool call (toolName + args)
    R->>R: validación Zod del input
    R->>I: execute(input)

    alt tool con red (DNS/SSL/Headers/WHOIS/Stack)
        I->>SF: safeFetch(url)
        SF->>SF: validateUrl (SSRF guard)<br/>timeout 10s · redirects manuales
        SF-->>I: Response
    else tool sin red (portAnalyzer)
        I->>I: base de datos local + aliases + fuzzy
    end

    I-->>R: resultado estructurado
    alt error
        I-->>R: { error, ... } (no lanza)
    end

    R-->>M: resultado → el modelo continúa el razonamiento
    R-->>UI: tool part en el UIMessage stream
    UI->>UI: DnsResultCard / tarjeta dedicada renderiza
```

Todas las tools son **pasivas** (solo lectura de datos públicos): no escanean activamente, no requieren autorización del usuario, y `portAnalyzer` ni siquiera toca la red — es educacional.

---

## 7. Telemetría (Fase 5 — enterprise hardening)

**Seam:** `src/features/ask-ai/lib/telemetry.ts` — el único lugar que define el vocabulario de eventos del copilot (`ask_ai_*`). Un solo punto de entrada `emitAskAiEvent(name, props)` con **transporte inyectable** (tests) y un transporte default serverless: **línea JSON estructurada a stdout** (el host la drena a su pipeline de logs) + **línea JSON estructurada a stderr** para los eventos `ask_ai_error` (sin SaaS de errores; ADR-002 aplicado).

Los eventos se emiten en la **orquesta** (la ruta `/api/ask-ai`), nunca dentro de los seams puros: retriever, pool y tools siguen libres de side effects. El pool solo *reenvía* el hook `onFinish` (datos que solo él observa: modelo ganador, usage, finishReason).

### Eventos server (emitidos por la ruta)

| Evento | Campos | Cuándo |
|---|---|---|
| `ask_ai_rag_retrieved` | queryHash, topK, matched, sourceTypes, latencyMs, locale, mode, persona | Tras `buildRagContext` |
| `ask_ai_history_compacted` | modelId, messages, summaryChars, hadPreviousSummary, latencyMs, locale | Cuando `POST /api/ask-ai/compact` produce un resumen |
| `ask_ai_stream_started` | modelId, attemptIndex, retrievalMs, locale, mode, persona | Cuando el pool se compromete con un modelo |
| `ask_ai_stream_completed` | modelId, attemptIndex, tokensIn, tokensOut, totalTokens, finishReason, totalMs, locale, mode, persona | Cuando el stream termina (vía `onFinish` del pool) |
| `ask_ai_tool_called` | toolName, status (`ok`/`error`), latencyMs, errorCode | Cada ejecución de tool (wrapper `withToolTelemetry`; un resultado `{ error }` cuenta como fallo) |
| `ask_ai_error` | stage (`model-pool`/`route`/`compaction`), status, providerError, locale, mode, persona | 503 de pool agotado, 503 de compactación o 500 interno |

`queryHash` es un hash FNV-1a de la query normalizada — correlación sin loguear texto del usuario.

### Eventos client (vía PostHog, `posthog-js`)

| Evento | Campos | Cuándo |
|---|---|---|
| `ask_ai_opened` | language, mode, viewport | El panel se monta (se abre) |
| `ask_ai_message_sent` | language, mode, chars, source (`input`/`suggestion`) | Cada envío |

Se emiten con `trackAiEvent` (`src/lib/observability/posthog.ts`) desde `AskAIPanel` — no-op si no hay `NEXT_PUBLIC_POSTHOG_KEY`.

### Trace waterfall por request

```
request
  validate.input
  rate_limit.check
  rag.retrieve      → ask_ai_rag_retrieved
  pool.commit       → ask_ai_stream_started
  agent.stream
    model.call      → ask_ai_stream_completed (usage + finishReason)
    tool.call.*     → ask_ai_tool_called (por tool)
  error path        → ask_ai_error (503 pool / 500 route)
```

---

## 8. Referencias

| Tema | Ubicación |
|---|---|
| Prompt builder + tests | `src/features/ask-ai/lib/prompt/system-prompt.ts` · `system-prompt.test.ts` |
| Tools + registry + safe-fetch | `src/features/ask-ai/lib/tools/` · `__tests__/` |
| RAG (retriever/tokenizer/sources) + tests golden | `src/features/ask-ai/lib/rag/` |
| Model pool | `src/features/ask-ai/lib/model-pool.ts` · `model-pool.test.ts` — **free-only por invariante** (sin fallback pago; pool vacío → 503) · health-check persistido en `pool-health.ts` (localStorage, TTL 24h) |
| Memoria | `src/features/ask-ai/lib/memory/` |
| Telemetría | `src/features/ask-ai/lib/telemetry.ts` · `telemetry.test.ts` |
| Ruta | `src/app/api/ask-ai/route.ts` · `route.test.ts` |
| Glosario de seams | `CONTEXT.md` |
| Visión general + diagramas | `README.md` |
