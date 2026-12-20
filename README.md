# Juan Felipe Palacios — Portfolio IT/OT

[![CI · security gate](https://github.com/StrategicConnex/Portfolio-app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/StrategicConnex/Portfolio-app/actions/workflows/ci.yml)
[![npm audit · producción](https://img.shields.io/badge/npm%20audit%20(producci%C3%B3n)-0%20vulnerabilities-2ea44f?style=flat-square)](docs/adr/ADR-001-production-hardening.md)

Portfolio de consultoría en **ciberseguridad industrial, IT/OT y redes para Oil & Gas** (Vaca Muerta, Neuquén, Argentina). Incluye un dashboard SIEM simulado, visualización del modelo Purdue, hub de compliance, sección de producto SaaS (StrategicAudit Pro), blog técnico y un **AI Cybersecurity Copilot bilingüe** con RAG del propio portfolio.

**URL de producción:** `https://juanpalacios.vercel.app`

---

## Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router + Turbopack), React 19, TypeScript 6 |
| Estilos | Tailwind CSS v4, Framer Motion, Three.js + @react-three/fiber (mapas 3D); hero IT/OT en SVG/DOM + Canvas 2D nativo |
| AI | Vercel AI SDK v7 (`ai`, `@ai-sdk/react`, `@ai-sdk/openai`), OpenRouter, Streamdown (Markdown) + Shiki |
| UI | shadcn/ui, Lucide Icons, use-stick-to-bottom |
| RAG | Keyword scoring + TF-IDF cosine (fusionado, sin vector DB) |
| State | Zustand (UI), Context API (i18n), localStorage (persistencia) |
| Datos | Zod (validación), Resend (email) |
| Rate limiting | Upstash Redis + fallback in-memory |
| Observabilidad | PostHog (analytics consent-gated), StrategicAudit RUM, telemetría del copilot (`ask_ai_*`: JSON a stdout/stderr; sin SaaS de errores) |
| Testing | Vitest + Testing Library + axe-core (unit), Playwright (e2e), Lighthouse CI (perf · a11y · best-practices · SEO) |
| CI/CD | GitHub Actions (`validate` → `lighthouse` → `e2e` → `deploy`), Husky + lint-staged |

---

## Arquitectura General

```
┌──────────────────────────────────────────────────────────────────────┐
│ Browser                                                              │
│  ┌─────────────┐   ┌──────────────────────────────────────────────┐  │
│  │ Portfolio    │   │ AskAICopilotShell (client)                  │  │
│  │ (SSR/CSR)    │   │  ├─ AskAIErrorBoundary                     │  │
│  │ Hero, Perfil │   │  ├─ AskAILauncher (botón flotante)         │  │
│  │ Arquitectura │   │  └─ AskAIPanel                              │  │
│  │ Experiencia  │   │      ├─ AskAIHeader / EmptyState           │  │
│  │ SIEM, Audit  │   │      ├─ Conversation + ToolCallCard        │  │
│  │ SCAudit, Blog│   │      ├─ AskAISuggestionBar                 │  │
│  │ Stack, Certs │   │      └─ AskAIPromptInput                    │  │
│  │ Proyecto     │   │      └─ useConversationMemory (memoria)     │  │
│  └──────┬───────┘   └──────────────────┬─────────────────────────┘  │
│         │                              │ useChat (UIMessage stream) │
└─────────┼──────────────────────────────┼────────────────────────────┘
          │                              │
          ▼                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Next.js 16 on Vercel                                                 │
│  ┌──────────────┐   ┌────────────────────────────────────────────┐  │
│  │ src/proxy.ts │   │ API routes                                  │  │
│  │ (Next Proxy) │   │  /api/ask-ai  (copilot, streaming)         │  │
│  │  - fija las  │   │  /api/contact (email vía Resend)           │  │
│  │    cookies   │   │  /api/siem-feed (feeds reales)              │  │
│  │    de idioma │   └───────────────┬────────────────────────────┘  │
│  │    y tema    │                   │                               │
│  └──────┬───────┘                   ▼                               │
│         │                           │                               │
│  ┌──────┴──────────────┐  ┌─────────────────────────────────────┐  │
│  │ seams de UI         │  │ Tanos AI seams (server)             │  │
│  │ src/lib/language.ts │  │  rag/retriever.ts  (RAG unificado)  │  │
│  │ src/lib/theme.ts    │  │  rag/sources.ts    (corpus derivado)│  │
│  │ idioma · tema       │  │  rag/tokenizer.ts  (stop-words)     │  │
│  │ cookie → header →   │  │  prompt/system-prompt.ts (prompt)   │  │
│  │ default (ES/EN)     │  │  model-pool.ts       (fallback real) │  │
│  └─────────────────────┘  │  tools/registry.ts   (12 tools)     │  │
│                           │  rate-limit.ts       (Upstash+mem)  │  │
│                           └─────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

**Versión Mermaid** (renderiza en GitHub):

```mermaid
flowchart TD
    subgraph Browser["Browser"]
        Portfolio["Portfolio (SSR/CSR)<br/>Hero · Perfil · SIEM · Audit · Blog"]
        Shell["AskAICopilotShell (client)"]
        Launcher["AskAILauncher<br/>(botón flotante)"]
        Panel["AskAIPanel"]
        Header["AskAIHeader / EmptyState"]
        Conv["Conversation + ToolCallCard"]
        Sug["AskAISuggestionBar"]
        Input["AskAIPromptInput"]
        Memory["useConversationMemory (memoria)"]
    end

    subgraph Vercel["Next.js 16 on Vercel"]
        Proxy["src/proxy.ts (Next Proxy)<br/>fija las cookies de idioma y tema"]
        Lang["i18n seam<br/>src/lib/language.ts"]
        Theme["theme seam<br/>src/lib/theme.ts"]
        AskAI["/api/ask-ai (copilot, streaming)"]
        Contact["/api/contact (email vía Resend)"]
        Seams["Tanos AI seams (server)<br/>rag · prompt · model-pool · tools · rate-limit"]
    end

    Portfolio --> Proxy
    Shell --> Launcher
    Shell --> Panel
    Panel --> Header
    Panel --> Conv
    Panel --> Sug
    Panel --> Input
    Panel --> Memory
    Shell -->|"useChat (UIMessage stream)"| AskAI
    Proxy --> Lang
    Proxy --> Theme
    AskAI --> Seams
    Contact --> Seams
```

### Seams (módulos profundos — ver `CONTEXT.md`)

| Seam | Módulo | Responsabilidad |
|---|---|---|
| **Detección de idioma** | `src/lib/language.ts` + `src/proxy.ts` | Regla única *cookie → Accept-Language → default*; el proxy garantiza `portfolio_lang` en cada respuesta de página (el layout no puede setear cookies en Server Components) |
| **Tema (theme)** | `src/lib/theme.ts` + `src/proxy.ts` | Misma regla que el idioma: cookie `portfolio_theme` → preferencia del SO → `light`/`dark`/`system`; el script no-flash del layout aplica el tema antes del primer paint |
| **Retrieval (RAG)** | `src/features/ask-ai/lib/rag/retriever.ts` | `retrieve()` fusiona keyword + TF-IDF (normalizados 0–100, pesos 0.6/0.4); contexto y lista de fuentes salen de la misma retrieval |
| **Tokenizer** | `src/features/ask-ai/lib/rag/tokenizer.ts` | `tokenize()` + `STOP_WORDS` (interrogativos ES/EN incluidos) |
| **Corpus** | `src/features/ask-ai/lib/rag/sources.ts` | Proyección derivada de `src/data/*` + traducciones (per-locale `es`/`en`, nunca `both` con contenido español). **174 entradas: 87 `es` + 87 `en`** (122 de ellas son la biblioteca `/recursos`, 61 por locale) |
| **Rate limit** | `src/lib/rate-limit.ts` | `checkRateLimit()` async: Upstash Redis con fallback in-memory; `getClientId()` lee la **última** IP de `x-forwarded-for` (ADR-001) |
| **Prompt builder** | `src/features/ask-ai/lib/prompt/system-prompt.ts` | `buildSystemPrompt()` + `buildToolDescriptions()` (templates bilingües, opción `memoryContext`) |
| **Model pool** | `src/features/ask-ai/lib/model-pool.ts` | `streamWithFallback()`: lee el primer chunk del stream antes de comprometerse (fallback real — `streamText` no lanza en la llamada); todo el pool falla → 503 |
| **Memoria** | `src/features/ask-ai/lib/memory/` | Client-side: `summarizeConversation` → `addSummary` en `onFinish`; `buildMemoryContext()` viaja en el body (cap 3000) y se embebe en el system prompt |
| **Compactación de historial** | `src/features/ask-ai/lib/memory/compaction.ts` + `use-history-compaction.ts` + `src/app/api/ask-ai/compact/route.ts` | Cada **15 mensajes sin plegar**, el tramo más antiguo se resume con un modelo free (`POST /api/ask-ai/compact`) y viaja como `historySummary` (cap 2000) + `historySources` (cap 20); el navegador sube solo `messages.slice(coveredCount)` y las fuentes citadas se conservan por nombre |
| **Panel privado** | `src/features/stats/panel-auth.ts` | Cookie de sesión HMAC-SHA256 (`panel_auth`, httpOnly, 30 días) emitida por `/estadisticas-privadas/sesion`; la clave de firma **es** `DOWNLOAD_STATS_TOKEN` (sin env configurada el panel responde 404) |
| **Registro de descargas** | `src/features/stats/download-stats.ts` | Backends Upstash Redis REST (durable en Vercel) o NDJSON local (`.data/descargas.ndjson`); log acotado a los últimos 10.000 eventos |
| **Biblioteca / recursos** | `src/features/recursos/recursos-volumes.ts` + `src/data/recursos.ts` | 61 documentos en 7 categorías: **5 volúmenes** con página de detalle (`/recursos/[volumen]`) + 2 colecciones sin volumen (estándares, proyecto). El texto se extrae con `scripts/extract-recursos-text.mjs` → `src/data/recursos-text.json` y alimenta el corpus del copilot |
| **Inteligencia de amenazas** | `src/app/api/threat-intel/route.ts` | Agrega **DShield (SANS ISC)** y **CISA KEV** en una sola respuesta con el estado real por fuente (`live` / `degraded` / `unavailable`). TTL 300 s (DShield) y 3600 s (KEV), coalesce de peticiones concurrentes y caché de datos de Next |
| **Caché de datos** | `src/lib/next-cache.ts` | `cachedData()` envuelve `unstable_cache` y degrada a cálculo directo cuando no hay contexto de Next (tests, scripts), en vez de lanzar el invariante `incrementalCache missing` |
| **Geometría del mapa** | `src/features/portfolio/attackArc.ts` + `src/data/countryCoords.ts` | Traduce eventos de amenazas en arcos: tipo de ataque por palabras clave, destino por pesos (5% Neuquén · 20% Argentina · 75% global ilustrativo) y separación explícita entre `hub` real e `illustrative` |
| **Rotación del globo** | `src/features/portfolio/globeRotation.ts` | Velocidad en radianes/segundo con delta real del frame (clamp a 100 ms). Garantiza que globo, etiquetas, pin y arcos roten **como una unidad** |
| **Controles del mapa** | `src/features/portfolio/mapControls.ts` | Barra flotante del mapa: acercar/alejar (cámara 3.5–9 · escala plana 1–2.6), girar 10° por paso, pausar/reanudar la rotación y alternar la vista plana. Funciones puras con límites acotados, testeadas sin montar WebGL |
| **Vista plana del mapa** | `src/features/portfolio/flatProjection.ts` + `CyberAttackMapFlat.tsx` | Proyección equirectangular (viewBox 360×180) con wrap del antimeridiano; al activarla se desmonta el `<Canvas>` de three.js y los mismos arcos/etiquetas se dibujan en SVG |
| **Canal Chat-to-UI** | `src/lib/ui-command.ts` + `src/lib/map-command*.ts` / `siem-command*.ts` | Única lectura de los comandos completados de `controlMapView`/`controlSiemView`: acepta `tool-<nombre>` (SDK actual) y `tool-invocation` (heredado), valida el comando en runtime y lo entrega a la UI montada por un bus con deduplicación por `toolCallId` (un comando restaurado no se reaplica) |
| **Partes del mensaje y tarjetas** | `src/features/ask-ai/lib/message-parts.ts` + `ask-ai/tools/ToolCallCard.tsx` | Normaliza las partes de tool (`output-available` / `output-error` / `input-available`) y delega en la tarjeta dedicada: `ReportViewer` para `generateReport` y `ThreatIntelCard` para `getThreatIntel`; un payload inválido cae al resultado genérico |

---

## Flujo del AI Copilot (`POST /api/ask-ai`)

```
Cliente (useChat)  ──POST──▶  /api/ask-ai?lang=es&mode=ask
                                   │
                                   ▼
                       1. Validación Zod (messages ≤50, memoryContext ≤3000)
                                   │
                                   ▼
                       2. Rate limit: checkRateLimit(clientId, 10/min)
                                   │ 429 → Retry-After + X-RateLimit-Remaining
                                   ▼
                       3. RAG: buildRagContext(última query del usuario, lang, top 5)
                                   │  corpus proyectado per-locale
                                   ▼
                       4. Prompt: buildSystemPrompt({ language, mode, ragContext,
                                   │            sources, memoryContext })
                                   ▼
                       5. Model pool: streamWithFallback(pool free-only → 503 si todo falla)
                                   │  commit al primer stream que arranca limpio
                                   ▼
                       6. UIMessage stream (SSE)  ──▶  Cliente (streaming Markdown)
                                   │
                                   └─ onFinish → summarizeConversation → addSummary
```

**Versión Mermaid** (renderiza en GitHub):

```mermaid
sequenceDiagram
    participant C as "Cliente (useChat)"
    participant R as "/api/ask-ai"
    participant RL as "Rate-limit seam"
    participant RAG as "RAG (retriever)"
    participant PB as "Prompt builder"
    participant MP as "Model pool"
    participant OR as "OpenRouter"

    C->>R: POST /api/ask-ai?lang=es&mode=ask
    R->>R: Validación Zod (messages ≤50, memoryContext ≤3000)
    alt body inválido
        R-->>C: 400 Formato de solicitud inválido
    end
    R->>RL: checkRateLimit(clientId, 10/min)
    alt límite superado
        RL-->>C: 429 Retry-After + X-RateLimit-Remaining
    end
    R->>RAG: buildRagContext(query, lang, top 5)
    RAG-->>R: context + sources
    R->>PB: buildSystemPrompt(language, mode, ragContext, sources, memoryContext)
    PB-->>R: system prompt
    R->>MP: streamWithFallback(pool free-only)
    loop modelo por modelo
        MP->>OR: streamText(model)
        alt primer chunk limpio
            MP-->>R: commit del stream
            R-->>C: UIMessage stream (SSE)
        else fallo de arranque
            MP->>MP: siguiente modelo
        end
    end
    C->>C: onFinish → summarizeConversation → addSummary
```

### Pool de modelos (OpenRouter)

| Orden | Modelo | Env var |
|---|---|---|
| 1–6 | Pool **free-only** (`:free`, costo $0 — invariante en código) | `OPENROUTER_MODEL_POOL` |

El copilot **siempre usa modelos gratis**: no existe fallback pago. `buildFreeModelPool()`
descarta cualquier entrada que no termine en `:free` (o el router `openrouter/free`,
usado como red de seguridad al final del pool); si tras el saneamiento el pool queda
vacío, responde **503** en vez de gastar dinero. Un modelo cuenta como fallido solo si
su stream **falla al arrancar** (read rechazado, stream vacío, primer evento SSE
`{"type":"error"}` o 429 de rate limit). Errores mid-stream no se reintentan
(requeriría buffering). El modelo ganador viaja al cliente como metadata del stream
y el panel lo muestra con su **latencia percibida** (ej. `gemma-4-31b-it · 1.4s · gratis`).
Cuando el primer modelo del pool falló y respondió un modelo posterior, el badge se
marca en **ámbar con un icono de fallback** (con tooltip explicativo).
Si un stream se corta a mitad, el panel **reintenta automáticamente** (máx. 2 por
respuesta) con el siguiente modelo del pool, enviando `skipModels` (los ids que
fallaron mid-stream) para no repetirlos; si los skips vacían el pool, la ruta
responde 503.

Los modelos free de OpenRouter tienen rate limit (20 req/min por cuenta, límites
por modelo más estrictos), así que un **429 al arrancar el stream** no salta
directo al siguiente modelo: el modelo entra en una **cola de reintentos con
backoff exponencial** (±50% de jitter, 600ms → 1200ms, máx. 2 reintentos por
modelo) antes de avanzar, con un **presupuesto global de 5s** para que el pool
quede dentro del `maxDuration` de la ruta (30s). Solo al agotar los reintentos el
pool avanza al siguiente modelo.

El **health-check del pool se persiste en localStorage** (`ask-ai-failed-models`, con
TTL de 24h): los modelos que fallaron mid-stream en visitas anteriores arrancan
skippeados desde el primer mensaje de la siguiente visita. La lista se auto-cura:
cada fallo nuevo desliza el reloj del TTL, y un modelo que dejó de fallar se
vuelve a probar al expirar su entrada (los rate limits de los free se resetean
a diario).

### Herramientas (pasivas)

`dnsAnalyzer` · `sslChecker` · `httpHeadersAnalyzer` · `whoisLookup` · `techStackDetector` · `portAnalyzer` — todas con Zod schema, `safe-fetch` (bloqueo de IPs privadas/SSRF) y tarjetas de resultado dedicadas en `src/features/ask-ai/components/ask-ai/tools/`.

### Chat-to-UI y resultados ricos

`controlMapView` y `controlSiemView` no describen el panel: lo controlan. La tool valida el comando, el chat lo entrega por un canal con deduplicación (`ask-ai:map-command`, `ask-ai:siem-command`) y el mapa o el SIEM lo aplica sobre datos reales; si el panel no está montado, el comando espera al montaje. En el mismo flujo, `generateReport` se renderiza como `ReportViewer` (export Markdown/JSON, PDF deshabilitado) y `getThreatIntel` como `ThreatIntelCard` con procedencia, estado de cada fuente y enlaces de solo lectura a VirusTotal. Ambos validan el payload antes de dibujarse: nunca inventan eventos, países ni conteos.

### Personas de respuesta

El selector `PERSONA` del header cambia el «sombrero» del copilot sin cambiar sus herramientas ni sus límites: **General** (equilibrado), **CISO ejecutivo** (≤180 palabras, riesgo de negocio, ROI y control IEC 62443/NIST/ISO), **Analista SOC** (IOC, detección, contención, escalado) y **Red Team educativo** (cómo funciona la técnica, siempre con su control defensivo y sin exploits weaponizados). Las reglas de evidencia del prompt base siguen ganando sobre cualquier persona.

---

## Skeleton del Proyecto

```
src/
├── proxy.ts                      # Next 16 Proxy: garantiza cookie de idioma y de tema
├── test-setup.ts                 # Setup global de Vitest (jsdom + jest-dom)
├── lighthouse-budget.test.ts     # Guard del presupuesto de Lighthouse (lee lighthouserc.json)
├── app/                          # Rutas (componen features; sin lógica de dominio)
│   ├── layout.tsx                # SSR i18n, JSON-LD, SCAudit RUM, Observability
│   ├── page.tsx                  # Composición home (secciones lazy + Suspense)
│   ├── loading.tsx / error.tsx / not-found.tsx
│   ├── robots.ts / sitemap.ts
│   ├── estadisticas/             # Métricas públicas de descargas (trend, sparkline)
│   ├── estadisticas-privadas/    # Panel privado (login/sesion/logout + cookie HMAC)
│   ├── recursos/                 # Biblioteca + volúmenes (/recursos/[volumen])
│   ├── cyber-attack-map/         # Mapa 3D a pantalla completa (SSR i18n + metadata)
│   ├── test-error/               # Solo con NEXT_PUBLIC_E2E_ERROR_ROUTE=1
│   └── api/
│       ├── ask-ai/route.ts       # Copilot (streaming + RAG + tools + pool)
│       ├── ask-ai/compact/route.ts # Compactación del historial (modelo free)
│       ├── contact/route.ts      # Formulario → Resend (rate limit 5/min)
│       ├── threat-intel/route.ts # Inteligencia de amenazas (DShield + CISA KEV)
│       ├── siem-feed/route.ts    # Feed SIEM real (Feodo + DShield; degradado honesto)
│       ├── rum/route.ts          # Proxy same-origin del RUM SCAudit
│       ├── track/download/route.ts # Registra descargas (rate limit 30/min) + 307
│       └── csp-report/route.ts   # Reportes CSP (POST) + health (GET)
├── features/                     # Módulos por dominio (la lógica vive aquí)
│   ├── ask-ai/
│   │   ├── ask-ai-store.ts       # Zustand: isOpen, mode, pendingPrompt
│   │   ├── lib/                  # rag/, prompt/, model-pool, pool-health, memory,
│   │   │                         #   tools/, telemetry
│   │   └── components/
│   │       ├── ask-ai/           # Copilot UI (shell, launcher, panel, tools cards…)
│   │       └── ai-elements/      # Conversación, mensajes, sources, prompt-input
│   ├── stats/                    # download-stats, panel-auth (HMAC), upstash-rest
│   ├── recursos/                 # Recursos.tsx (biblioteca UI) + recursos-volumes
│   └── portfolio/                # Hero, Perfil, Arquitectura (Purdue), Experiencia,
│                                 #   TrustBadges, SIEMDashboard, AuditHub, SCAudit,
│                                 #   Blog, Stack, Certificaciones, Proyecto,
│                                 #   CaseStudyDetail, Contacto, Footer, Navbar,
│                                 #   HtmlLangUpdater, MindMap3D, HeroUniverse,
│                                 #   PurdueModel2D, HeroUniverseCanvas, heroUniverseModel,
│                                 #   CyberAttackMap3D (globo WebGL + arcos),
│                                 #   ArcTooltipPanel + arcTooltip (detalle del arco),
│                                 #   attackArc (geometría) + globeRotation (giro),
│                                 #   CyberAttackMapFlat (vista plana equirectangular),
│                                 #   mapControls + flatProjection (controles y proyección 2D)
├── components/                   # Kernel compartido
│   ├── observability/            # ObservabilityProvider (PostHog consent-gated)
│   └── ui/                       # shadcn/ui primitives + SectionHeader/FadeIn/Icon
├── context/
│   ├── LanguageContext.tsx       # Proveedor i18n (usa el seam de idioma)
│   └── translations/             # Diccionarios ES/EN por sección (23 archivos)
├── data/                         # Contenido: siem, audit, blog, experiencia,
│                                 #   mindmap, caseStudyData, recursos* (lo genera
│                                 #   scripts/extract-recursos-text.mjs),
│                                 #   countryCoords (geocodificación del mapa)
├── lib/                          # Seams compartidos: language, rate-limit,
│                                 #   server-i18n, constants, theme, utils,
│                                 #   next-cache, observability/,
│                                 #   design-tokens test
└── test-utils/                   # Mocks de framer-motion y next/image

public/
├── fonts/DMMono-Regular.ttf      # Fuente local de las etiquetas 3D (CSP: font-src 'self')
└── textures/                     # Texturas del globo servidas en local (CSP: img-src 'self')
    ├── earth-blue-marble.jpg     #   color diurno (NASA Blue Marble)
    ├── earth-topology.jpg        #   relieve / bumpMap
    ├── earth-water.jpg           #   máscara de océanos / specularMap
    └── NOTICE.md                 #   procedencia y licencia

server/                        # Paquete hermano CONGELADO (2026-12-18): API Express 5 + TS
│                              #   experimental, no desplegada ni en CI (propios tests: `cd server && npm test`)
recursos/                      # Fuentes de autoría de la biblioteca (.docx, plantillas,
                               #   index.html + styles.css). La copia canónica que se sirve
                               #   vive en public/recursos/ — hoy difieren en un .xlsx)
```

---

## Internacionalización (ES/EN)

```
SSR:  cookie portfolio_lang → Accept-Language → 'es'  (detectLanguageServer)
        │  src/proxy.ts setea la cookie en cada respuesta de página
        ▼
Primer paint:  <html lang="es"> (layout)  ── sin flash ──
        │
Hidratación:  LanguageContext → resolveHydrationLanguage(cookie, localStorage)
        │  - sin preferencia guardada → adopta el idioma resuelto
        │  - divergencia → conserva el primer paint SSR y re-establece la cookie
        ▼
localStorage = canal diferido de preferencia (nunca pisa el primer paint)
```

**Versión Mermaid** (renderiza en GitHub):

```mermaid
flowchart LR
    Cookie["cookie portfolio_lang"]
    Hdr["Accept-Language"]
    Proxy["src/proxy.ts<br/>(setea la cookie en cada respuesta)"]
    SSR["detectLanguageServer<br/>cookie → header → default"]
    Paint["Primer paint SSR<br/>html lang=es — sin flash"]
    LS["localStorage<br/>(canal diferido)"]
    Hyd["LanguageContext<br/>resolveHydrationLanguage"]
    Adopt["Adopta idioma resuelto"]
    Keep["Conserva primer paint SSR<br/>y re-establece la cookie"]

    Proxy --> Cookie
    Cookie --> SSR
    Hdr --> SSR
    SSR --> Paint
    Paint --> Hyd
    LS --> Hyd
    Hyd -->|sin preferencia guardada| Adopt
    Hyd -->|divergencia| Keep
```

El seam vive en `src/lib/language.ts`; el layout (SSR), el proxy (cookie) y el `LanguageContext` (post-hidratación) lo consumen sin re-derivar la regla.

---

## Temas y Design Tokens (WCAG AA)

Un solo sistema de tokens vive en `src/app/globals.css` (configuración CSS-first de Tailwind v4 — no hay `tailwind.config.ts`). El script no-flash del layout aplica siempre `light` o `dark` antes del primer paint, así que cada página se pinta con un tema determinístico y sin flash. Los tokens semánticos se mapean a utilidades Tailwind vía `@theme inline` (p. ej. `--color-border-interactive` → `border-border-interactive`).

### Jerarquía (3 niveles)

| Nivel | Tokens | Ejemplos |
|---|---|---|
| L1 — Primitivas de marca | Intensidad ajustada por tema | `--blue`, `--gold` |
| L2 — Semánticos | Propósito, no color | `--bg`, `--text`, `--border`, `--ok`, `--danger`, ladder de texto |
| L3 — Superficies de componente | Vidrios, navbar, fills | `--surface`, `--glass-bg`, `--navbar-bg`, `--surface-fill` |

### Tres scopes

| Scope | Selector | Dónde se aplica |
|---|---|---|
| **Light** | `:root` | Secciones del portfolio en tema claro |
| **Dark** | `.dark` | Identidad console de todo el sitio en tema oscuro |
| **Console** | `.console` (clase) | Componentes deliberadamente oscuros **en ambos temas**: panel Ask AI, SIEM, tool cards, CaseStudyDetail. Re-fija los tokens de texto y shadcn a sus valores dark dentro del scope |

**Versión Mermaid** (renderiza en GitHub):

```mermaid
flowchart LR
    CSS["globals.css<br/>:root (light) · .dark · .console"]
    Theme["@theme inline<br/>--color-* → utilidades Tailwind"]
    Ladder["Text ladder AA<br/>primary…faint (≥ 4.5:1)"]
    Boundary["Boundaries 1.4.11<br/>--border-interactive · --input · --ring (≥ 3:1)"]
    Audit["design-tokens.contrast.test.ts<br/>parsea el CSS en vivo · 17 tests"]

    CSS --> Theme
    CSS --> Ladder
    CSS --> Boundary
    Ladder --> Audit
    Boundary --> Audit
```

### Ladder de texto — WCAG AA (≥ 4.5:1)

La escala reemplaza los `text-slate-*` hardcodeados (eran invisibles en light). Cada tier está calibrado contra las superficies reales donde se renderiza — blanco, `--bg`, `--bg2`, cards, fills translúcidos y glass — en los tres scopes. Contraste mínimo verificado (peor superficie):

| Token | Light | Dark / Console | Mín. verif. light | Mín. verif. dark | Uso |
|---|---|---|---|---|---|
| `--text-primary` | `#0F172A` | `#E2E8F0` | 15.9:1 | 12.6:1 | Títulos y cuerpo principal |
| `--text-secondary` | `#334155` | `#CBD5E1` | 9.2:1 | 10.5:1 | Descripciones |
| `--text-muted` | `#52617A` | `#94A3B8` | 5.6:1 | 6.1:1 | Metadatos, fechas, sub-labels |
| `--text-subtle` | `#5C6C85` | `#7C8CA3` | 4.8:1 | 4.6:1 | Eyebrows y captions |
| `--text-faint` | `#62728B` | `#7E8DA4` | 4.9:1 (cards/glass) | 4.6:1 | Labels ultra-faint (solo cards/glass) |

### Colores de estado y acento

Intensidad por tema: light usa la escala 700 (oscura, AA sobre superficies claras); dark/console re-pinan la 400 brillante (idéntica a la identidad slate original). Tokens: `--ok`, `--warn`, `--danger`, `--info`, `--violet`, `--teal`, `--rose`, `--indigo`, `--c-orange`, `--c-indigo`, `--gold` — todos verificados ≥ 4.5:1 en sus superficies (light: 5.0–7.9:1 sobre cards).

### Bordes interactivos — WCAG 1.4.11 (≥ 3:1)

`--border` se mantiene sutil y **decorativo** (cards y divisores, ~1.3:1 — intencional). Los límites clickeables usan tokens dedicados:

| Token | Light | Dark | Console | Contraste mín. |
|---|---|---|---|---|
| `--border-interactive` | `rgba(15,23,42,.5)` | `rgba(255,255,255,.35)` | `rgba(255,255,255,.4)` | 3.3:1 · 3.2:1 · 3.7:1 |
| `--input` | ídem border-interactive | ídem | ídem | ídem |
| `--ring` (foco) | `#0B5FBB` | `#1E90FF` | `#1E90FF` | 5.8:1 · 5.4:1 · 5.4:1 |

Migrados a `--border-interactive` (13 componentes): button outline, badge outline, ThemeToggle, pill de idioma del Navbar, CTA del Hero, pills de sugerencias Ask AI, retry del error-boundary, input del panel, close/CTA de CaseStudyDetail, CTA de SCAudit, tabs de AuditHub, CTA de Blog y tabs de Proyecto. Las tarjetas decorativas conservan el borde sutil.

### Auditoría permanente

`src/lib/design-tokens.contrast.test.ts` (17 tests) parsea `globals.css` en vivo (no puede desincronizarse del CSS), compone las superficies translúcidas reales (fill → glass → bg2) y falla si un tier de texto baja de 4.5:1 o un borde interactivo baja de 3:1, en light, dark y console. Ya atrapó casos marginales durante la implementación (p. ej. `--text-subtle` sobre el stack glass en light).

### Utilidades CSS

| Utility | Descripción | Uso |
|---|---|---|
| `.console` | Re-fija tokens a valores dark dentro del scope | Panel Ask AI, SIEM, tool cards, CaseStudyDetail |
| `.console-bg` | Fija `background: var(--background)` (equivale a `bg-slate-950`) | Secciones que necesitan identidad oscura en ambos temas |
| `.console-gold-tile` | Tile dorado con borde y glow | Header de Tanos AI, empty state |
| `.console-led` | LED circular con glow (cyan = link, amber = streaming) | Strip de telemetría |
| `.console-eq` | Equalizer de 3 barras animado | Indicador de transmisión TX |
| `.console-accent-line` | Línea de chasis dorada fading | Borde inferior del header |
| `.console-corners` | Esquinas de instrumento (pseudo-elements) | Marco del panel flotante |
| `.glass` | Glassmorphism con fallback sólido | Tarjetas con transparencia |
| `.gradient-text` | Texto con gradiente brand (blue → gold) | Títulos decorativos |
| `.tech-tag` | Tag de tecnología con color-mix | Stack tecnológico |
| `.mono` | Font family monospace (JetBrains Mono) | Readouts de consola |

### Reglas de migración de tokens

Para evitar hardcoding que rompa en light theme:

1. **Nunca** usar `text-slate-*`, `bg-slate-*`, `border-slate-*` → usar `--text-*`, `--bg-*`, `--border-*`
2. **Nunca** usar `style={{ color: '#hex' }}` → usar `className="text-[var(--text-primary)]"` o token correspondiente
3. **Nunca** usar `style={{ background: '#hex' }}` → usar `className="bg-[var(--card)]"` o `bg-[var(--background)]`
4. Para fondos oscuros fijos (instrument panels) → usar `.console-bg` en vez de `bg-slate-950`
5. Para scopes que necesitan tokens dark en ambos temas → usar `.console`

---

## Mapa global de ciberataques (`/cyber-attack-map`)

Visualización 3D de ataques en vivo con **datos reales de dos proveedores públicos**. La ruta es un Server Component: el idioma se resuelve en el servidor con el mismo seam que el resto del sitio (`cookie → Accept-Language → default`), de modo que el primer paint y el metadata ya salen en el idioma correcto.

### De dónde salen los datos

| Fuente | Qué aporta | TTL |
|---|---|---|
| **DShield (SANS ISC)** `topips` | IPs que más reportes generan contra los sensores de la red | 300 s |
| **DShield (SANS ISC)** `ip/<ip>` | ASN, país del ASN y en cuántas listas de bloqueo aparece la IP | 3600 s |
| **CISA KEV** | Vulnerabilidades con explotación confirmada (**sin atribución de origen**) | 3600 s |
| **ipwho.is** | Geolocalización de respaldo cuando SANS no conoce el país del ASN | 3600 s |

La ruta `/api/threat-intel` agrega las tres fuentes y publica el **estado real de cada una** (`live` / `degraded` / `unavailable`) junto con los TTLs aplicados. Si un feed falla, la respuesta lo dice: no se sustituye un origen caído por datos inventados.

### La regla de honestidad del mapa

Esta es la restricción de diseño central de la funcionalidad, y hay tests que la fijan:

1. **El origen del arco es un dato del proveedor.** Solo los eventos con `originIp` y `originCountry` reales pueden originar un arco; el resto se dibuja atenuado y marcado como `illustrative`.
2. **El destino no es un dato del proveedor.** DShield no publica a quién ataca. El extremo derecho del arco es la infraestructura que el autor dice proteger (Argentina / Neuquén) o un país global elegido al azar, y el mapa lo distingue visualmente.
3. **CISA KEV no tiene país de origen.** Publicarlo sin atribución es correcto; inventar un país convertiría un dato real en una afirmación falsa.
4. **El pie dice en qué modo está el feed.** «✓ Datos de inteligencia de amenazas reales» o «⚠ Feed sin datos: origen de los arcos ilustrativo» — nunca ambos a la vez.
5. **El tooltip distingue lo real de lo hueco.** Los campos que el proveedor no publicó se muestran como «—», no como un cero ni como un valor inventado.

**Versión Mermaid** (renderiza en GitHub):

```mermaid
flowchart LR
    DS["DShield / SANS ISC<br/>topips + ip/&lt;ip&gt;"] --> API["/api/threat-intel<br/>coalesce + caché de Next"]
    KEV["CISA KEV<br/>sin atribución de origen"] --> API
    IPWHO["ipwho.is<br/>geolocalización de respaldo"] --> API
    API -->|"events[] + sourceStatus{}"| MAP["CyberAttackMap3D<br/>globo WebGL + arcos"]
    MAP --> TOOL["ArcTooltipPanel<br/>IP · ASN · reportes · país"]
    MAP --> SIEM["SIEMDashboard<br/>mapa embebido"]
    MAP --> PAGE["/cyber-attack-map<br/>pantalla completa"]
```

### Componentes y seams

| Pieza | Archivo | Responsabilidad |
|---|---|---|
| Escena 3D | `src/features/portfolio/CyberAttackMap3D.tsx` | Globo, etiquetas de país, pin protegido, arcos, explosiones, leyenda y barra de estadísticas. Todo su texto sale del diccionario `threatmap.*` (la escena se dibuja en WebGL: no hay DOM que traducir) |
| Geometría del arco | `src/features/portfolio/attackArc.ts` | Tipo de ataque por palabras clave, elección de destino por pesos, flags `illustrative` / `destinationKind` |
| Geocodificación | `src/data/countryCoords.ts` | Coordenadas de ~110 países + ISO→nombre; toda posición del mapa sale de aquí |
| Rotación | `src/features/portfolio/globeRotation.ts` | Velocidad en rad/s con delta real del frame (clamp a 100 ms) |
| Controles | `src/features/portfolio/mapControls.ts` | Barra flotante (acercar, alejar, izquierda, derecha, pausar rotación, vista plana / volver al globo); aritmética pura con límites acotados y tests sin WebGL |
| Vista plana | `src/features/portfolio/CyberAttackMapFlat.tsx` + `flatProjection.ts` | Mapamundi equirectangular con la textura NASA del globo; arcos proyectados con wrap del antimeridiano (tres copias: lo que sale por un borde entra por el otro) |
| Tooltip | `src/features/portfolio/arcTooltip.ts` + `ArcTooltipPanel.tsx` | Lógica pura del tooltip (sin React) y panel que lo pinta con las etiquetas del diccionario |
| Caché | `src/lib/next-cache.ts` | `cachedData()`: `unstable_cache` con degradación a cálculo directo fuera de contexto Next |

### Detalles de implementación que importan

- **Rotación unificada.** El globo, las etiquetas, el pin, los arcos y las explosiones viven dentro del mismo grupo que gira (`RotatingEarth`). El defecto original —el globo rotando sobre su malla mientras los marcadores se quedaban quietos— hacía que los puntos flotaran sobre países que no les correspondían. `cyberAttackMap3D.guard.test.ts` fija el invariante sobre el árbol de JSX (no se puede montar WebGL en jsdom).
- **Velocidad independiente del framerate.** La rotación se aplica con el delta real del frame, no con `rotation.y += k`: en una máquina lenta el giro no puede descuadrarse de los marcadores.
- **Fuente local.** Las etiquetas 3D usan `/fonts/DMMono-Regular.ttf` (servida por la propia app). La CSP del proyecto solo permite `font-src 'self' data:`, y la fuente por defecto de troika (`fonts.gstatic.com`) quedaría bloqueada.
- **Texturas locales.** El globo usa `/textures/earth-*.jpg`, servidas por la app (`public/textures/`). La primera versión las pedía a `unpkg.com` en runtime, lo que contradecía ADR-001 y obligaba a dejar `img-src https:` abierto; ahora la directiva es `img-src 'self' data:` y ninguna visita sale a un host externo. Procedencia y licencia en `public/textures/NOTICE.md` (three-globe MIT; imágenes de la NASA, dominio público).
- **`blob:` en `script-src`.** Troika genera el SDF de las fuentes en un worker creado con `new Worker(URL.createObjectURL(blob))`. Sin esa directiva el worker se crea pero su módulo importado queda bloqueado y la excepción tumba el `<Canvas>` entero.
- **Tooltip con objetivo de puntero.** El arco visible tiene radio 0.008 (una línea de un píxel): un tubo de captura más ancho (`ARC_HIT_RADIUS`) es lo que hace que el hover funcione.
- **Barra de estadísticas accesible.** Lleva `role="group"` y una etiqueta `aria-label` traducida; el mapa no usa `aria-hidden`.

---

## API Routes

| Ruta | Método | Descripción | Protección |
|---|---|---|---|
| `/api/ask-ai` | POST | Streaming del copilot con RAG + tools + model pool | Rate limit 10/min, Zod (messages ≤ 50, `memoryContext` ≤ 3000, `historySummary` ≤ 2000, `skipModels` ≤ 5) |
| `/api/ask-ai/compact` | POST | Resumen del tramo plegado del historial (modelo free del pool) | Rate limit 6/min, Zod (messages 1–40, `previousSummary` ≤ 2000) |
| `/api/contact` | POST | Envía el formulario de contacto por email (Resend) | Rate limit 5/min, Zod (`contactSchema`), escape HTML |
| `/api/threat-intel` | GET | Inteligencia de amenazas: DShield + CISA KEV + geolocalización, con estado por fuente y TTLs | Caché de Next (300 s / 3600 s), coalesce de peticiones concurrentes, timeout 8 s por proveedor |
| `/api/siem-feed` | GET | Feed SIEM real agregado (Feodo Tracker + DShield/SANS ISC) con estado por feed y `degraded()` honesto si todo cae | Caché de Next (`siem-feed:v1`, revalidate 30 s), presupuesto 10 s |
| `/api/rum` | POST | Proxy same-origin del RUM de SCAudit (envelope v2, `projectId` fijado) | Rate limit 60/min, body ≤ 32 KB, Zod, timeout 8 s |
| `/api/track/download` | GET | Registra la descarga de un documento de `/recursos/**` y redirige (307) al archivo estático | Rate limit 30/min, `isTrackableFile()` (solo rutas saneables bajo `/recursos/`) |
| `/api/csp-report` | POST / GET | Receptor de reportes de violación de CSP (`report-uri` / `report-to`); solo loguea campos listados, truncados | Rate limit 60/min, body ≤ 8 KB, content-type validado (`application/json` o `application/csp-report`), siempre responde **204** (nunca lanza) |

### Rutas del panel privado

| Ruta | Método | Descripción |
|---|---|---|
| `/estadisticas-privadas` | GET (page) | Panel de métricas de descargas. Sin `DOWNLOAD_STATS_TOKEN` configurada la ruta responde **404**; sin sesión válida también (404 en vez de 401) |
| `/estadisticas-privadas/login` | GET (page) | Página de acceso: form HTML sin JS que postea a `/sesion`. 404 si no hay token configurado |
| `/estadisticas-privadas/sesion` | GET / POST | Verifica el token, emite la cookie HMAC `panel_auth` (30 días) y redirige (303) al panel. Rate limit **5/min** por cliente. El `GET ?k=` existe solo para automatización (bookmarks) y se limpia en el redirect |
| `/estadisticas-privadas/logout` | POST | Borra la cookie de sesión y redirige (303) al login |

---

## Desarrollo Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno (copiar plantilla)
cp .env.example .env.local
#   Editar .env.local con tus API keys (ver tabla abajo)

# 3. Iniciar dev server (http://localhost:3000)
npm run dev
```

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Build de producción |
| `npm start` | Sirve el build (`next start`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest (unit/integration) |
| `npm run test:watch` | Vitest en watch |
| `npm run test:e2e` | Playwright e2e (13 specs · 47 tests) |
| `npm run extract:recursos` | Regenera `src/data/recursos-text.json` desde los documentos de `public/recursos/` |
| `npx lhci autorun` | Lighthouse CI: budgets de perf / a11y / best-practices / SEO (ver `lighthouserc.json`) |
| `cd server && npm test` | Tests del paquete hermano `server/` congelado (API Express experimental; fuera de CI y del deploy) |

### Variables de Entorno

Plantilla en `.env.example`. Las principales:

| Variable | Requerida | Descripción |
|---|---|---|
| `OPENROUTER_API_KEY` | ✅ | API key de OpenRouter (copilot) |
| `RESEND_API_KEY` | ✅ (contacto) | API key de Resend para el formulario |
| `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` | ✅ (contacto) | Destinatario y remitente del email |
| `OPENROUTER_MODEL_POOL` | ❌ | Pool de modelos **free-only** separado por comas (solo ids `:free` o `openrouter/free`; cualquier otro se descarta) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | ❌ | Rate limit distribuido **y** registro durable de descargas (sin ellos: in-memory + NDJSON local) |
| `DOWNLOAD_STATS_TOKEN` | ✅ (panel) | Clave de acceso **y** clave de firma HMAC del panel privado (mín. 16 caracteres; por debajo, el panel responde 404). Rotarla invalida todas las sesiones. Sin ella `/estadisticas-privadas` responde 404 |
| `DOWNLOAD_STATS_FILE` | ❌ | Ruta alterna del log NDJSON local (default `.data/descargas.ndjson`) |
| `CHAT_USAGE_STATS_FILE` | ❌ | Ruta alterna del log NDJSON local de uso del chatbot (default `.data/chat-usage.ndjson`) |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | ❌ | Analytics PostHog |
| `NEXT_PUBLIC_VERCEL_URL` | ❌ | Dominio desplegado (default `juanpalacios.vercel.app`) |
| `NEXT_PUBLIC_E2E_ERROR_ROUTE` | ❌ | Arma `/test-error` solo para el e2e del error boundary (CI) |

**Secret de GitHub necesario para el deploy automático** (Settings → Secrets and variables → Actions):

| Secret | Descripción |
|---|---|
| `VERCEL_TOKEN` | Token de API de Vercel (cuenta → Settings → Tokens, o `vercel tokens add`) |

> El proyecto destino está **fijado en el workflow**: team `strategicconnex`, project `juanpalacios` (ID `prj_KmY2dJJgbui7LhuQyxZPKTU08T1h`). El job `deploy` vincula por nombre/team y **falla el build si el project ID vinculado no es el esperado** (nunca despliega a otro proyecto).
>
> Las env vars de runtime (`OPENROUTER_API_KEY`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`) se configuran **una sola vez en el dashboard de Vercel** (Settings → Environment Variables → Production); `vercel pull` las baja al build. Los secrets de GitHub solo se usan como fallback del build local de CI.

---

## Testing

### Unit / Integración (Vitest — jsdom)

```bash
npm test            # 95 archivos · 877 tests
```

Cobertura por área (los seams son el test surface):

| Área | Tests clave |
|---|---|
| RAG (retriever + tokenizer + sources) | Goldens de ranking, stop-words, no-drift del corpus proyectado |
| Seam de idioma | Detección server/client, resolución de hidratación, no-flash |
| Seam de tema | Detección server/client, cookie, ciclo light/dark/system |
| Rate limit | Ventana in-memory, adaptador Upstash, fallback, contrato ADR-001 |
| Prompt builder / Model pool | Prompts ES/EN, memoryContext, fallback real sobre primer chunk, cola 429 |
| Memoria | `summarizeConversation`, hook conector, persistencia |
| Compactación | Umbral de 15, ventana recortada al turno de usuario, fuentes conservadas, offset obsoleto descartado, endpoint y fallback entre modelos free |
| Health-check del pool | Persistencia en localStorage, TTL 24h, auto-cura |
| Telemetría | Vocabulario `ask_ai_*`, transporte inyectable, `withToolTelemetry` |
| Ruta ask-ai | Payload RAG en system prompt, mode/tools, cap memoryContext, 400/429/503 |
| Ruta contact | Validación Zod, email HTML, rate limit |
| Ruta threat-intel | Agregación de feeds, degradación declarada, TTLs, coalesce |
| Ruta siem-feed + tool querySiem | Agregación Feodo/DShield (envelope `topports` indexado, sin IPs inventadas), degradación por feed y por presupuesto, TTLs, disclaimer de privacidad |
| CSP | `img-src` sin host remoto, sin CDN, `blob:` de troika, fuentes locales, texturas servidas en local |
| Stats / panel | Registro de descargas, cookie HMAC, agregaciones por archivo/día/volumen/país |
| Biblioteca | Páginas de `/recursos` y `/recursos/[volumen]` |
| Mapa de ciberataques | Geometría del arco, rotación, tooltip, guarda estructural del JSX, render del mapa, controles (zoom/giro/pausa) y vista plana |
| Design tokens | Contraste WCAG AA en light/dark/console (17 tests) |
| Presupuesto Lighthouse | `lighthouserc.json` no puede debilitarse sin romper el test |
| Componentes | Hero, Navbar, Stack, Blog, SIEM, SCAudit, Certificaciones, accesibilidad (axe) |

### E2E (Playwright — Chromium)

```bash
npm run test:e2e                    # contra dev server (reusa el puerto 3000)
npm run build && PORT=3100 E2E_PROD_SERVER=1 npm run test:e2e   # contra build prod
```

**13 specs · 47 tests**: `landing`, `nav`, `hero`, `app-shell` (loading/error/not-found), `ask-ai` (panel), `compaction` (plegado del historial en el copilot), `reports` (exportes de informe), `contact` (sección), `contact-api` (contrato de validación de `/api/contact`), `accessibility` (gate axe: falla ante violaciones critical/serious), `theme` (no-flash, persistencia de la cookie y ciclo light/dark/system), `consent` (banner y persistencia granular del consentimiento) y `rum-proxy` (contrato del proxy SCAudit vía `/api/rum`).

### CI/CD (GitHub Actions — `.github/workflows/ci.yml`)

```text
validate  (push main/develop, PR main)
  ├─ npm ci
  ├─ npm run lint
  ├─ npx tsc --noEmit
  ├─ npm run test
  ├─ npm audit --omit=dev --audit-level=moderate   ← gate de PRODUCCIÓN (bloqueante)
  ├─ npm audit --audit-level=critical              ← bloqueante en todo el árbol
  ├─ npm audit --audit-level=moderate              ← advisory: dev-only sin parche
  └─ npm run build   (con NEXT_PUBLIC_VERCEL_URL + secrets)

lighthouse  (needs: validate)
  ├─ npm ci
  ├─ npm run build
  ├─ npm install -g @lhci/cli
  └─ lhci autorun   (budgets perf/a11y/best-practices/SEO sobre /, /recursos, /estadisticas)

e2e  (needs: validate)
  ├─ npm ci
  ├─ npm run build   (con NEXT_PUBLIC_E2E_ERROR_ROUTE=1 + DOWNLOAD_STATS_TOKEN de prueba)
  ├─ npx playwright install --with-deps chromium
  └─ npx playwright test  (E2E_PROD_SERVER=1)

deploy  (needs: validate + e2e — solo push a main)
  ├─ npm ci
  ├─ vercel link --yes --project juanpalacios --scope strategicconnex
  ├─ verificar project ID == prj_KmY2dJJgbui7LhuQyxZPKTU08T1h  (hard-fail)
  ├─ vercel pull --yes --environment=production
  ├─ vercel build --prod         (--prebuilt: build en el runner)
  └─ vercel deploy --prebuilt --prod
```

Cada push a `main` que pase `validate` + `e2e` despliega automáticamente a producción en Vercel (sin doble build gracias a `--prebuilt`). El job `deploy` también se puede disparar manualmente desde Actions (`workflow_dispatch`) sobre `main`.

> ✅ **El gate de seguridad está verde (verificado el 24 de octubre de 2026).** El audit se parte en dos capas: `--omit=dev` (superficie real de producción) bloquea, y en el árbol completo solo bloquea un advisory **crítico**. La deuda dev-only sin parche publicado (`braces@3.0.3`) se emite como `::warning::` y no frena el deploy. Ver [Deuda técnica conocida](#deuda-técnica-conocida).

**Versión Mermaid** (renderiza en GitHub):

```mermaid
flowchart TD
    Trigger["push main/develop · PR main"]
    Validate["validate"]
    LH["lighthouse (needs: validate)"]
    E2E["e2e (needs: validate)"]
    Deploy["deploy (needs: validate + e2e)<br/>solo push a main<br/>strategicconnex/juanpalacios"]
    Lint["npm run lint"]
    TC["npx tsc --noEmit"]
    Test["npm run test"]
    Audit["npm audit --omit=dev --audit-level=moderate<br/>(producción · bloqueante)<br/>+ critical en todo el árbol"]
    Build["npm run build<br/>(NEXT_PUBLIC_VERCEL_URL + secrets)"]
    LHCli["lhci autorun<br/>(budgets perf/a11y/bp/SEO)"]
    EBuild["npm run build<br/>(NEXT_PUBLIC_E2E_ERROR_ROUTE=1)"]
    Install["npx playwright install --with-deps chromium"]
    PW["npx playwright test<br/>(E2E_PROD_SERVER=1)"]
    VLink["vercel link --project juanpalacios<br/>--scope strategicconnex"]
    VCheck["verificar project ID<br/>prj_KmY2dJJgbui7LhuQyxZPKTU08T1h"]
    VPull["vercel pull --environment=production"]
    VBuild["vercel build --prod --prebuilt"]
    VDeploy["vercel deploy --prebuilt --prod"]

    Trigger --> Validate
    Validate --> Lint
    Validate --> TC
    Validate --> Test
    Validate --> Audit
    Validate --> Build
    Validate --> LH
    Validate --> E2E
    LH --> LHCli
    E2E --> EBuild
    E2E --> Install
    Install --> PW
    E2E --> Deploy
    Deploy --> VLink
    VLink --> VCheck
    VCheck --> VPull
    VPull --> VBuild
    VBuild --> VDeploy
```

---

## Producción y Seguridad

- **CSP estricta** en `next.config.ts` (`default-src 'self'`; solo Vercel, SCAudit, PostHog, OpenRouter; `frame-ancestors 'self'`; `base-uri 'self'`; `form-action 'self'`).
- **Headers**: HSTS (preload), X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`. Deliberadamente **sin** `Cross-Origin-Embedder-Policy: require-corp` (rompería la carga cross-origin de PostHog y del RUM de SCAudit; ver `docs/superpowers/specs/2026-12-18-csp-nonce-spike.md`).
- **SSRF protection**: `src/features/ask-ai/lib/tools/safe-fetch.ts` valida URLs y bloquea IPs privadas en las tools.
- **Rate limiting**: seam único (Upstash + fallback in-memory), `getClientId` anti-spoofing (última IP de XFF — ADR-001).
- **Anti-spoofing de IP**: `getClientId()` lee la **última** entrada de `x-forwarded-for` (la que agrega el edge confiable), nunca la primera (controlable por el cliente).
- **Validación**: Zod en todas las APIs y formularios; escape HTML en el email.
- **Accesibilidad**: `prefers-reduced-motion`, tests con axe-core, ARIA labels.
- **Resiliencia**: ErrorBoundary del copilot, model pool con fallback real, 503 cuando todo el pool falla.
- **`npm audit`**: **producción en cero** — `npm audit --omit=dev --audit-level=moderate` sale con código 0 (quedan 7 avisos **low** en la cadena `streamdown`/`katex`, que no bloquean). En el árbol completo persisten **1 high dev-only** (`braces@3.0.3` vía `shadcn → fast-glob → micromatch`; 3.0.3 es la última versión publicada, sin parche upstream) y **7 low de runtime** (la cadena `katex`, un solo advisory replicado, sin fix en el rango). Overrides, rangos y racional en [ADR-001](docs/adr/ADR-001-production-hardening.md).

### Baseline Lighthouse (medido 2026-12-18, build de producción local)

Corrido con `@lhci/cli collect` sobre `next start` (Chromium emparejado, `--headless=new`). Puntuaciones de categoría:

| Ruta | Perf | A11y | Best-practices | SEO |
|---|---|---|---|---|
| `/` | **0.38** | 1.00 | 1.00 | 1.00 |
| `/recursos` | 0.57 | 1.00 | 1.00 | 1.00 |
| `/estadisticas` | 0.64 | 1.00 | 1.00 | 1.00 |

- El **cuello de botella es la home (0.38)**: mapa 3D embebido en el panel SIEM, el universo IT/OT del hero (fallback SVG/DOM + Canvas 2D diferido solo en desktop) y los efectos `motion.*`. El antiguo `ParticleCanvas` (tsparticles), retirado el 2026-12-19, ya no forma parte del bundle. Las rutas estáticas rinden mejor.
- El presupuesto `categories:performance` en `lighthouserc.json` queda en **0.35** = `medido − 0.03` del peor caso (home 0.38). **No se sube** a 0.85 porque la home no llega: eso es trabajo de la fase de performance de la spec, no de esta remediación. El guard `src/lighthouse-budget.test.ts` fija el floor para que no se debilite en silencio.
- Caveat de medición: el equipo local dispara el aviso de Lighthouse *"slower CPU than expected"* → los scores locales pueden ser **pesimistas** vs el job `lighthouse` de CI (ubuntu). CI es la fuente autoritativa del número que gatea el deploy.

---

## Deuda técnica conocida

Estado verificado sobre el código de esta rama (verificado el 24 de octubre de 2026 con `npm audit` sobre el árbol completo). Los puntos marcados **Cerrado** fueron resueltos en el plan de remediación `2026-12-18` (commits locales `b66717c`, `1b1bb6b`, `671ad41`, `e523232`); los demás siguen abiertos y la documentación **no** debe afirmar que sí.

> Inventario literal de `npm audit --json` sobre el árbol completo: **8 avisos (7 low, 1 high, 0 moderate, 0 critical)** — el high es `braces` (dev-only) y los 7 low son la cadena `katex`. En la superficie de producción (`--omit=dev`): **7 low, 0 high, 0 moderate, 0 critical** (actualizado el 24 oct 2026 tras subir los overrides `fast-uri` a 3.1.9 y `undici` a 7.30.1). “Runtime” = llega al bundle de producción; “dev” = solo `devDependencies` (no llega al runtime, pero mantiene el gate de CI en rojo).

### Cerrado — gate P0 del audit (octubre 2026)

El gate volvió a verde **sin relajar la seguridad**: se separó la **exposición real** (lo que llega a producción) de la **deuda de tooling**.

| # | Qué se hizo | Verificación |
|---|---|---|
| 1 | `next` `16.3.6 → 16.4.2` + `eslint-config-next` a juego — cierra SSRF en Image Optimization, cache poisoning SSG/ISR, leak de Draft Mode y disclosure del endpoint MCP | build OK, 17 rutas |
| 2 | `sharp` `0.35.4 → 0.35.5` (CVE-2026-96889, librsvg) | build OK |
| 3 | Overrides realineados **fuera** del rango afectado: `undici 7.29.1`, `ip-address 10.7.4`, `hono 4.13.13`, `@modelcontextprotocol/sdk 1.32.1`, `proxy-addr 2.0.8`, `source-map-js 1.2.2`, `vite 8.3.4`, `postcss-selector-parser 7.1.7` | `npm audit` |
| 4 | `brace-expansion` con overrides **scoped por rango**: `@<2.0.0 → 1.1.21` (minimatch@3) y `@>=4.0.0 → 5.0.12` (minimatch@10) | lint + 539 tests |
| 5 | Gate de CI en dos capas: `--omit=dev --audit-level=moderate` (bloqueante) + `--audit-level=critical` en todo el árbol (bloqueante); el resto se emite como `::warning::` | reproducido localmente |
| 6 | `vitest` `4.1.11 → 4.1.12` (cierra los 2 `moderate` de `@vitest/mocker`: inyección de código vía registro de mocks y bypass de la allowlist de redirección) | `npm audit` + 624 tests |
| 7 | Overrides `fast-uri 3.1.8 → 3.1.9` y `undici 7.29.1 → 7.30.1` (24 oct 2026) — cerraron 4 advisories `moderate` de `fast-uri` (scheme spoofing / host confusion) y el `high` de `undici` (DoS en el parser de EventSource) que habían reaparecido en la superficie de producción | `npm audit --omit=dev --audit-level=moderate` → exit 0 |

**Resultado medido (24 oct 2026):** `npm audit` pasa de **37 avisos (1 critical, 15 high, 13 moderate, 8 low)** a **8 (7 low, 1 high)** — el high es `braces` (dev-only, sin parche) y los 7 low son la cadena `katex`. En la superficie de producción: **0 critical, 0 high, 0 moderate**.

### Deuda abierta

| # | Sev | Ubicación | Problema | Estado |
|---|---|---|---|---|
| 1 | **high** (dev) | `shadcn → fast-glob → micromatch → braces@3.0.3` | Stack exhaustion por patrones anidados | **Sin parche publicado**: 3.0.3 es la última versión de `braces`. Dev-only, se reporta como warning; `npm audit fix` solo lo "resuelve" bajando `eslint-config-next` a `14.2.35`, incompatible con Next 16 |
| 2 | low (runtime) | `katex@0.16.47` vía `streamdown → @streamdown/math` | Prototype pollution, rango `0.11.0–0.18.2` | Sin fix dentro del rango del advisory; no bloquea por ser `low` |
| 3 | P1 | `src/app/api/track/download/route.ts` | La IP **registrada** en el evento usaba el **primer** hop de `x-forwarded-for` (`forwarded?.split(',')[0]`, spoofeable), mientras el rate limit de esa misma función usaba el **último** (`getClientId(req)`) | **Cerrado (2026-12-18, `b66717c`)** — la IP registrada usa ahora `getClientId(req)` (último hop del edge confiable); test anti-spoof añadido |
| 4 | P2 | `next.config.ts` | Warning de Turbopack por `fs.readFile` dinámico: arrastra el proyecto completo al bundle de servidor | Abierto |
| 5 | P2 | `src/features/stats/*` + `useAskAIChat.ts` | 3 warnings de ESLint (2 `no-unused-vars` + 1 `react-hooks/exhaustive-deps`) | **Cerrado (24 oct 2026)** — `npm run lint` da 0 warnings en `src/`; quedan 5 warnings en `server/src` (fila 13) |
| 6 | P2 | `accessibility.test.tsx` (2) + `AskAISuggestionBar.test.tsx` (4) | 6 warnings `act(...)` de React | Abierto |
| 7 | P2 | `vitest.config.ts` | `configLoader: 'native'` no soporta ESM en un `.ts` cargado como CommonJS | Abierto |
| 8 | P2 | `.lighthouseci.json` | LHCI **nunca lo lee** (su lista es `lighthouserc.{js,cjs,json,yml,yaml}` y `.lighthouserc.*`); duplica y contradice `lighthouserc.json` y apunta a `./.next/standalone`, que no existe | Abierto |
| 9 | P3 | `src/features/ask-ai/lib/rag/retriever.ts` | TF sin IDF: el corpus chico favorece documentos cortos | Abierto (limitación conocida) |
| 10 | P2 | `src/features/portfolio/CyberAttackMap3D.tsx` | El bundle de Three.js + `@react-three/drei` se carga en la home por el mapa embebido en el panel SIEM | **Cerrado (2026-12-18)** — el bloque del panel SIEM importa el mapa vía `src/features/portfolio/LazyCyberAttackMap.tsx` (`dynamic()` con `ssr: false`), por lo que el chunk WebGL queda fuera del bundle inicial de la home |
| 11 | P3 | `src/app/api/threat-intel/route.ts` | La caché en memoria del bloque KEV es **por instancia**: en Vercel (serverless) cada instancia tiene la suya, así que el TTL real puede ser menor que el declarado | Abierto — documentado en la propia respuesta (`cacheTtlSeconds`) |
| 12 | P3 | `/estadisticas-privadas` (producción) | Sin sesión respondía **soft-404** (HTTP 200 + contenido 404) porque el `src/app/loading.tsx` de raíz streamea y fija el status antes del `notFound()` de la página | **Cerrado (2026-12-18, `1b1bb6b`)** — `src/proxy.ts` reescribe la ruta exacta sin cookie/`?k=` válida a un path inexistente → **404 real** sin atravesar el boundary de streaming; `notFound()` de la página queda como defensa en profundidad. Criterio verificado con `Invoke-WebRequest` (404 anónimo / 307 con token) |
| 13 | P3 | `server/src/**` | 5 warnings de ESLint (3 `no-unused-vars`, 2 `no-unused-expressions`) en el paquete hermano `server/` | Abierto — recién trackeado (24 oct 2026); no bloquea (`npm run lint` sale 0) |

### Reglas para futuras actualizaciones

```bash
npm audit                                   # inventario completo
npm audit --omit=dev --audit-level=moderate # lo que bloquea el deploy
```

> Un override que fija una versión **dentro** del rango afectado no aporta nada y aparenta estar resuelto. La tabla vigente, con la columna "¿cierra el advisory?", está en [ADR-001](docs/adr/ADR-001-production-hardening.md).

---

## Verificación Pre-Deploy

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=moderate   # gate de CI de producción (debe salir 0)
npm run test:e2e          # opcional, contra build de producción
```

---

## Documentación del Proyecto

| Documento | Contenido | Estado |
|---|---|---|
| `CONTEXT.md` | Glosario de dominio y seams de arquitectura | **Fuente de verdad** de los seams |
| `docs/ask-juan-ai-copilot.md` | Detalle del copilot: prompt, tools, scoring RAG y tests golden | **Vigente** |
| `docs/cyber-attack-map.md` | Detalle del mapa 3D: fuentes de datos, regla de honestidad, geometría del arco, seams | **Vigente** |
| `docs/adr/ADR-001-production-hardening.md` | Decisión de hardening: seguridad, testing, performance | **Vigente** (con nota de audit actualizada) |
| `docs/adr/ADR-002-remove-sentry-distributed-contact-rate-limit.md` | Propuesta de retirar Sentry, distribuir el rate limit de `/api/contact` y borrar `/api/chat` | **Aplicado (2026-12-18)** — Sentry retirado (logs JSON a stdout/stderr), `/api/chat` eliminado; el rate limit de contacto ya era distribuido vía Upstash |
| `srs_document.md` | Especificación de requerimientos del sistema | **Vigente** (arquitectura real) |
| `AGENTS.md` / `CLAUDE.md` | Reglas y contexto para agentes de IA | Vigente |
| `ASK_AI_ENTERPRISE_IMPLEMENTATION_PLAN.md` | Plan operativo original del copilot | **Histórico** — el estado real está en `README.md` / `CONTEXT.md` |
| `SCAUDIT_SECTION_GEMINI_PROMPT.md` | Prompt de diseño de la sección SCAudit | **Histórico** |
| `STRATEGICAUDIT_RUM_IMPLEMENTATION_PLAN.md` | Plan del RUM de StrategicAudit Pro | Referencia de la CSP |
| `design/strata-protocol/` | Filosofía visual y placas generadas (Strata Protocol) | Referencia de diseño |
