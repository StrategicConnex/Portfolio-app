# Portfolio Premium, Security Hardening & Local SEO — Design Spec

**Fecha:** 2026-12-18

**Estado:** Revisado y corregido contra el repositorio (reemplaza la versión del commit `8a20241`)

**Alcance:** tres fases independientes, ejecutables en orden, sin coste adicional y compatibles con Vercel Hobby.
**Fuente de hallazgos:** `concepts_brief.md` (revisión Goldfish, 2026-12-18) y auditoría directa del checkout `D:\ProyectosWeb\portfolio-app`.

---

## 0. Veredicto ejecutivo

La versión anterior del spec no era ejecutable literalmente: mezclaba trabajo ya aplicado con trabajo pendiente, contradecía la decisión D4 (service-area business) y fijaba criterios que el código no controla (local pack, Core Web Vitals de campo, Lighthouse 90/95 sin medición).

Esta revisión separa **lo aplicado**, **lo pendiente** y **lo que depende del dueño**. Las tres fases se mantienen, pero con criterios medibles y sin promesas que no puedan verificarse desde el repositorio.

| Fase | Estado real al 2026-12-18 | Trabajo que queda |
|---|---|---|
| 1. Estética premium | Parcial: tokens, tema y accesibilidad base existen; el plan `2026-12-18-premium-aesthetics-phase1.md` sigue sin ejecutar | Motion governance, efectos, tipografía/espaciado, cards, Hero, Experiencia, Certificaciones, Contacto/Footer, imágenes y medición Lighthouse |
| 2. Security hardening | Aplicado: CSP con `base-uri`/`form-action`, COOP, X-DNS-Prefetch, HSTS, Zod + rate limit en APIs, panel con 404 real, SRI, Sentry retirado, plus F-01..F-10 del reporte (XSS Streamdown, prompt injection, DNS rebinding, CSP unsafe-eval, caps, rate limiter hardening, daily caps, skipModels allowlist, output clamp, tool-error sanitization) | Cookies `Secure` en idioma/tema/consentimiento, rate limit de `threat-intel`, limpieza de `connect-src`, política/retención del panel, cuota Redis del sondeo SIEM, logging estructurado y observabilidad |
| 3. SEO local Neuquén | On-site casi completo (2026-12-19): schema service-area sin FAQ/Breadcrumb, NAP fail-closed, helper único de hreflang con `x-default`, sitemap limpio, `robots` con panel privado bloqueado y sección de servicios IT/OT en Neuquén con enlaces internos | Checklist off-site del dueño (GBP, Bing Places, directorios, backlinks, GSC) |

**Regla transversal:** ninguna fase puede introducir datos inventados, servicios pagos, Sentry, COEP ni optimización de imágenes on-demand.

---

## 1. Restricciones globales

1. **Coste cero:** Vercel Hobby, sin Supabase, sin base de datos paga, sin PDF de pago, sin WAF ni observabilidad paga. El pool de OpenRouter sigue siendo free-only.
2. **Honestidad D4:** el negocio es **service-area**. No se publican calle, coordenadas, teléfono, horarios, ratings ni reseñas inventadas.
3. **NAP con placeholders solo en configuración no renderizada:** los valores pendientes viven en un módulo de configuración con `status: 'pending'` y un validador que **falla cerrado**. El layout no emite `LocalBusiness` hasta que existan datos reales verificados. Los placeholders nunca llegan al HTML público.
4. **Sin regresiones de seguridad:** no se reintroduce Sentry; no se aplica COEP `require-corp` (rompe PostHog/RUM); no se fuerza CSP nonce en producción sin una etapa Report-Only.
5. **Imágenes pre-generadas:** se mantiene el pipeline con `sharp` y archivos WebP; no se activa el optimizador on-demand de Next/Vercel.
6. **Accesibilidad no negociable:** WCAG 2.2 AA, foco visible, targets de 44 px en controles táctiles, `prefers-reduced-motion` respetado.
7. **Presupuesto de rendimiento real:** la línea base medida es `/` 0.38, `/recursos` 0.57, `/estadisticas` 0.64; el CI exige 0.35. No se promete 0.90 sin volver a medir.

---

## 2. Fase 1 — Estética premium

### 2.1 Objetivo

Elevar la percepción de calidad sin rehacer la identidad visual: menos efectos técnicos gratuitos, jerarquía tipográfica clara, espaciado consistente, cards cohesionadas y movimiento que no distraiga. El resultado debe verse como un portfolio senior de infraestructura y ciberseguridad, no como una demo de efectos.

### 2.2 Trabajo pendiente

#### A. Gobierno del movimiento

- Añadir un `MotionProvider` en `src/app/layout.tsx` con `MotionConfig reducedMotion="user"`.
- Revisar los `whileInView`: `once: true` y sin animaciones de opacidad que oculten contenido si el observer no dispara.
- Condicionar las animaciones infinitas (pulsos, radar de paneles y universo IT/OT del hero) con `useReducedMotion`; si el usuario reduce movimiento, dejar una versión estática legible.
- No animar `opacity` como único mecanismo de entrada: el contenido debe ser visible sin JS y con movimiento reducido.

**Archivos candidatos:** `src/app/layout.tsx`, `src/features/portfolio/Hero.tsx`, `HeroUniverse.tsx`, `HeroUniverseCanvas.tsx`, `heroUniverseModel.ts`, `CyberAttackMap3D.tsx`, `MindMap3D.tsx`, `AuditHub.tsx`, `TrustBadges.tsx`.

#### B. Efectos técnicos

- `night-vision-card` solo dentro de `.dark`; hoy el `::before` puede filtrarse fuera del tema.
- Quitar scanlines de cards de contenido; conservarlas, si aportan, solo en el Hero o el mapa.
- Eliminar `@keyframes data-flow` si no tiene consumidores.
- Mantener el mapa 3D como pieza diferencial, pero sin cargarlo dos veces ni duplicar `priority`.
- Retirar el override móvil global `section { padding-left/right: 1.25rem !important; }` y reemplazarlo por el ritmo responsivo con tokens/`sm:` para no pisar el espaciado de secciones.

#### C. Tipografía, espaciado y cards

- Escala tipográfica única; mínimo **12 px** para texto legible (no 7–11 px).
- Pesos permitidos y tokens de color; evitar `text-slate-*` y `opacity-*` para texto.
- Ritmo de secciones: `py-20 sm:py-28` y `px-6 lg:px-8` como base, sin reordenar secciones.
- Receta de card única basada en `--surface*`, `--surface-border` y radios existentes; migrar el chat de `slate-*` a tokens.
- No hacer una migración masiva de los 190 hex literals: solo los que afectan contraste, tema o coherencia visual.

#### D. Secciones concretas

- **Hero:** un solo `priority` en la imagen LCP, CTAs con jerarquía primaria/secundaria, universo IT/OT decorativo con leyenda DOM bilingüe y fallback estático, sin saturación.
- **Experiencia:** rol como heading, menos iconos decorativos, bullets legibles y métricas con su descargo.
- **Certificaciones:** grid uniforme, filtros de 44 px, `aria-pressed` y foco visible.
- **Contacto/Footer:** CTA claro, sin promesas de disponibilidad no verificadas, enlaces y textos legales consistentes.
- **Imágenes:** conservar WebP pre-generados, `width`/`height`/`sizes`, `alt` útil; las texturas del globo mantienen el guard `<400 KB` y las 3 texturas; las OG siguen en JPG/PNG. Auditar `next.config.ts` y declarar la estrategia: si se mantiene el pipeline pre-generado, configurar `unoptimized` o un loader estático compatible con las variantes `sharp`; mantener el guard de texturas y agregar un test que fije la configuración elegida.

### 2.3 Criterios de aceptación

- `npm run typecheck`, `npm run lint`, `npm run test` y `npm run build` pasan.
- Axe: 0 violaciones `serious`/`critical` en home ES/EN y rutas principales.
- Contraste AA en texto normal y grande; foco visible en todos los controles.
- `prefers-reduced-motion: reduce`: no hay pulsos infinitos ni entradas que oculten contenido.
- Lighthouse local: ninguna ruta baja de su línea base; `/` mejora al menos **+0.05 absoluto** (objetivo de salida ≥ 0.43). El umbral 0.90 queda fuera de esta fase hasta medir el coste real de las animaciones y el 3D.
- No se añaden dependencias de animación ni servicios pagos.

---

## 3. Fase 2 — Security hardening

### 3.1 Objetivo

Cerrar los huecos reales que quedan después de la remediación pre-spec, sin convertir el proyecto en una plataforma enterprise que no puede pagarse. La seguridad se demuestra con controles verificables, no con un grade externo aislado.

### 3.2 Ya aplicado (no rehacer)

| Control | Estado |
|---|---|
| Sentry y `/api/chat` legacy | Retirados; errores a logs JSON en stdout/stderr |
| CSP `base-uri`, `form-action`, `frame-ancestors`, `report-uri`/`report-to` | Aplicado en `next.config.ts` |
| COOP `same-origin`, X-DNS-Prefetch `off`, HSTS preload | Aplicado |
| Zod + rate limit en `ask-ai`, `compact`, `contact`, `csp-report`, `rum`, `siem-feed`, `track/download` | Aplicado y testeado |
| Panel `/estadisticas-privadas` | 404 real sin cookie/token; `?k=` válido redirige a sesión |
| SRI en scripts externos | Aplicado donde corresponde |
| `npm audit --omit=dev --audit-level=moderate` | Green en CI; deuda dev-only documentada |
| COEP `require-corp` | Rechazado a propósito: rompe PostHog/RUM |
| CSP nonce | Spike medido; no aplicar aún en producción |
| Cookies funcionales `Secure` en producción | Aplicado: `src/lib/cookie-flags.ts`; cookies de idioma y tema en `proxy.ts`, y `persistLanguage`/`persistTheme`/`writeConsent` sin `httpOnly`; tests en `cookie-flags.test.ts` y `proxy.test.ts` |
| Rate limit de `/api/threat-intel` | Aplicado: 60/min por cliente con 429, `Retry-After` y `Cache-Control: no-store`; test de agotamiento |
| `connect-src` sin `openrouter.ai` | Aplicado en `next.config.ts`; pinneado en `csp.test.ts` |
| Content-Type, body cap (32 KB) y rechazo de CR/LF en `contact` y `ask-ai` (y `compact`) | Aplicado en las tres rutas; Zod sigue siendo la fuente de verdad; tests focales pasan |
| CSP nonce en Report-Only | Aplicado detrás de flag `CSP_NONCE_REPORT_ONLY` (acepta `CSP_NONCE_ENABLED`/`ENABLE_CSP_NONCE`); módulo tipado `src/lib/csp.ts`; `proxy.ts` emite `Content-Security-Policy-Report-Only` con nonce, `strict-dynamic` y `unsafe-eval` solo en dev; layout y RumScript consumen `x-nonce` |
| Política/retención del panel | Aplicado: retención count-based de MAX_EVENTS (10.000) en Redis (LTRIM) y en archivo (recorte a las últimas MAX_EVENTS líneas); IP cruda solo en el log privado (último hop de XFF), nunca en agregaciones públicas, logs del servidor ni URL; token con mínimo 8 (recomendado 16+), aviso si es débil, rotación invalida sesiones; backend durable vía seam `isDurableBackend`; ADR-003 |
| Cuota Redis del sondeo SIEM | Aplicado: `SIEMDashboard` sondea cada 30 s, pausa con `visibilitychange` e `IntersectionObserver`; `/api/siem-feed` aplica rate limit solo en cache-miss (caché de ruta 30 s); respuesta cacheada no ejecuta `checkRateLimit` |

### 3.3 Trabajo pendiente

1. **Política del panel:** ~~documentar y testear retención de eventos, no loggear IP cruda más de lo necesario, y definir rotación/fortaleza mínima de `DOWNLOAD_STATS_TOKEN`.~~ **Aplicado** (ver tabla "Ya aplicado" y ADR-003). Queda el testeo continuo de retención en el backend de archivo.
2. **Eventos de seguridad estructurados:** ~~unificar `security_event` (JSON) con los eventos `security_rate_limited`, `panel_login_failed`, `csp_violation`, `csp_report_dropped` y `storage_unavailable`, sin PII y con retención acotada. Corregir `Report-To` con URL absoluta o usar solo `report-uri`. El panel debe mostrar un estado explícito cuando Redis falle.~~ **Aplicado** (ver `src/lib/security-events.ts`, csp-report/rate-limit/panel-auth/download-stats, next.config.ts report-uri only, ADR-003).
3. **Auditoría de dependencias:** ~~mantener el gate de CI; no “arreglar” advisories dev-only con overrides que rompan el árbol. Documentar los que no tienen fix upstream.~~ **Aplicado**: gate en dos capas en `.github/workflows/ci.yml` (producción bloqueante, árbol completo bloquea solo `critical`); deuda dev-only documentada en `srs_document.md` (katex low vía streamdown, sin fix upstream).
4. **Cuota Redis por sondeo SIEM:** ~~llevar `SIEMDashboard` a 30 s, pausar el sondeo con `document.hidden` y cuando el panel salga de viewport, y mover el rate limit a cache-miss si es viable; test de intervalo/pausa y de que una respuesta cacheada no ejecuta `checkRateLimit`.~~ **Aplicado**: `POLL_INTERVAL_MS = 30_000`, pausa por `visibilitychange` e `IntersectionObserver` en `SIEMDashboard`, rate limit solo en cache-miss en `/api/siem-feed` (caché de ruta 30 s), tests de intervalo/pausa y de respuesta cacheada.

### 3.4 Criterios de aceptación

- `npm audit --omit=dev --audit-level=moderate` sigue en 0.
- Todas las APIs públicas tienen validación de entrada (Zod o validador explícito equivalente en rutas sin body), rate limit y respuesta 429 testeada.
- Cookies de producción con `Secure`, `HttpOnly` cuando corresponda y `SameSite` explícito.
- CSP sin `openrouter.ai` en `connect-src`; `base-uri`/`form-action` pinneados por test.
- Report-Only desplegado, verificado en navegador con tráfico real y revisado antes de cualquier enforcement; rollback documentado.
- Reportes CSP y fallos de almacenamiento dejan eventos contables; el panel distingue Redis caído de cero descargas.
- El dashboard no sondea cada 10 s en segundo plano; no multiplica comandos Upstash por pestaña con caché caliente.
- Cero secretos, tokens o PII en logs y en el repositorio.
- `securityheaders.com`/Observatory se reportan como **observación externa**, no como bloqueo de release.

### 3.5 Fuera de alcance

- COEP `require-corp`.
- Sentry o cualquier SaaS de errores.
- WAF, SIEM pago, autenticación empresarial o base de datos gestionada.
- Nonce CSP forzado en producción sin etapa Report-Only.

---

## 4. Fase 3 — SEO local (Neuquén)

### 4.1 Objetivo

Posicionar el portfolio como proveedor de servicios de infraestructura, ciberseguridad IT/OT y automatización en Neuquén y la cuenca neuquina, sin inventar una dirección física ni prometer resultados de Google que dependen del dueño.

### 4.2 Modelo de negocio: service-area

El sitio se presenta como **service-area business**. El schema público puede incluir:

- `ProfessionalService` con `name`, `url`, `description`, `areaServed` (Neuquén, Vaca Muerta, Patagonia), `serviceType` y `sameAs` verificables.
- `Person` con `jobTitle`, `knowsAbout`, `sameAs` (LinkedIn, GitHub, etc.).
- `WebSite` con `inLanguage` y `potentialAction` si aplica.
- `Service` para las ofertas reales, con `areaServed` y sin precios inventados.
- `FAQPage` **solo si** hay una FAQ visible en la página.
- `BreadcrumbList` **solo si** hay breadcrumbs visibles y navegables.

No se emiten `streetAddress`, `geo`, `openingHours`, `telephone`, `aggregateRating` ni `review` mientras no existan datos reales.

### 4.3 Estrategia de NAP con placeholders

Para no bloquear la fase:

1. Crear `src/lib/local-business.ts` (o equivalente) con un objeto de configuración:
   ```ts
   type NapStatus = 'pending' | 'verified';
   interface LocalBusinessProfile {
     status: NapStatus;
     name: string;
     locality: string;
     region: string;
     country: string;
     streetAddress: string | null;
     postalCode: string | null;
     telephone: string | null;
     geo: { latitude: number; longitude: number } | null;
     openingHours: string[] | null;
   }
   ```
2. Mientras `status === 'pending'`, todos los campos sensibles (`streetAddress`, `postalCode`, `telephone`, `geo`, `openingHours`) deben ser `null`; no se aceptan strings vacíos ni valores provisorios.
3. `buildLocalBusinessJsonLd(profile)` devuelve `null` si `status !== 'verified'`, si falta o está vacío un campo obligatorio, si `geo`/`openingHours` están incompletos o si cualquier string contiene un token de placeholder (`OWNER-PENDING`, `example`, `dummy`, `pendiente`, sin distinguir mayúsculas). **Falla cerrado** y rechaza también placeholders camuflados en `name`/`locality`/`region`/`country`.
4. `src/app/layout.tsx` no importa el builder hasta que exista un perfil verificado; el HTML público no contiene placeholders.
5. Tests:
   - `pending` con campos sensibles en `null` → `null`; el objeto serializado (`JSON.stringify` y el JSON-LD) no contiene `streetAddress`, `GeoCoordinates`, `latitude`, `longitude`, `openingHours`, `telephone`, `aggregateRating` ni `review`; el HTML no contiene `LocalBusiness`.
   - `verified` con datos completos → schema válido.
   - `verified` con un campo faltante, `geo` parcial o un token de placeholder → `null`, nunca un schema parcial.
   - `src/lib/seo.test.ts` amplía el guard D4 para detectar claves JSON entrecomilladas (`"latitude"`, `"longitude"`, etc.) y verificar la salida del builder.

Cuando el dueño entregue los datos, se cambia `status` a `'verified'`, se añaden los campos y se actualiza el guard para permitir solo el bloque validado. Hasta entonces, la fase on-site avanza sin NAP.

### 4.4 Trabajo on-site

- **Metadata:** título y descripción localizados con Neuquén/Vaca Muerta, canonical estable, `hreflang` `es-AR`/`en`/`x-default`, OG/Twitter 1200×630.
- **Canonical/hreflang:** un único helper en `src/lib/seo.ts` alimenta layout, metadata por página, volúmenes y sitemap; incluir `es-AR`, `en` y `x-default`; el dueño confirma canonical de español (URL desnuda recomendada o `?lang=es`).
- **Contenido local:** una sección real sobre servicios en Neuquén (IT/OT, IEC 62443, SIEM, redes industriales, automatización), sin cifras ni clientes inventados; enlaces internos a recursos, estadísticas y mapa.
- **Schema:** `ProfessionalService`, `Person`, `WebSite`, `Service`; FAQ/Breadcrumb solo si son visibles.
- **Datos estructurados existentes:** retirar `FAQPage` mientras no exista FAQ visible (o publicar una FAQ bilingüe real) y corregir o retirar `BreadcrumbList` global mientras `/#servicios` no exista como jerarquía navegable.
- **Sitemap/robots:** incluir home, recursos y volúmenes, estadísticas y mapa; excluir rutas privadas y `noindex`; quitar fragmentos `#...`, no usar `lastModified: new Date()` dinámico por request, reutilizar `localizedUrl()`, agregar `alternates.languages` en volúmenes y evaluar `Disallow: /estadisticas-privadas`.
- **Perfiles y copy:** ~~unificar el enlace de GitHub del footer con `sameAs` (StrategicConnex, owner-confirmado), quitar la línea técnica del footer, consolidar metadata de home en una sola fuente (`generateMetadata` en layout)~~ aplicado; no se agregan email/teléfono/formulario sin autorización del dueño; OG se regenera con `npm run og:generate` si cambia copy.
- **Imágenes:** `alt` descriptivo y localizado; no repetir “imagen de” innecesariamente.
- **Accesibilidad/SEO técnico:** headings jerárquicos, un H1 por página, enlaces descriptivos, sin texto en imágenes.

### 4.5 Trabajo off-site (dueño)

El agente no puede crear ni verificar estas acciones:

- Google Business Profile (service-area, sin dirección pública si no corresponde).
- Bing Places.
- Directorios locales y de ciberseguridad/industria.
- Backlinks editoriales y menciones.
- Google Search Console: verificar propiedad, enviar sitemap y revisar consultas.
- Consistencia NAP en todos los perfiles.

Se entrega como checklist con estado `pendiente` y no se marca como hecho hasta que el dueño aporte evidencia.

### 4.6 Criterios de aceptación

- Rich Results Test válido para los schemas emitidos; cero errores de campos prohibidos.
- HTML público sin `LocalBusiness` mientras `status: 'pending'`.
- Sin `FAQPage`/`BreadcrumbList` de contenido no visible ni anclas inexistentes.
- Canonical y `hreflang` correctos en ES/EN; sitemap 200 y sin URLs privadas.
- Lighthouse SEO ≥ 0.90 (umbral actual de CI); 0.95 es aspiracional y no bloquea.
- GSC y local pack se reportan como resultados externos, no como criterio de código.
- Core Web Vitals de campo se miden después de 28 días; no se prometen “verdes” antes de tener datos.

---

## 5. Orden de ejecución y dependencias

1. **Reparar documentación y medición:** actualizar el plan de estética con conteos reales, marcar lo ya aplicado y congelar la línea base de Lighthouse.
2. **Fase 1:** movimiento → efectos → tipografía/espaciado → cards → secciones → imágenes → verificación.
3. **Fase 2:** cookies/rate limit/content-type → cuota Redis del sondeo SIEM (30 s + pausa por visibilidad) → CSP Report-Only → logging/observabilidad → auditoría final.
4. **Fase 3:** schema service-area + metadata/contenido on-site → sitemap/hreflang → checklist off-site.

Cada fase termina con typecheck, lint, tests, build y una verificación específica. No se abre la siguiente fase con la anterior en rojo.

---

## 6. Riesgos y decisiones

| Riesgo | Decisión |
|---|---|
| El 3D y el universo animado impiden llegar a 0.90 | No se promete 0.90; se mide y se optimiza por fases. Si el coste es alto, se degrada el 3D y el universo a fallback estático en móvil/reduced-motion. |
| El nonce CSP vuelve dinámicas páginas estáticas | Report-Only primero; se acepta el coste solo con medición de invocaciones. |
| Los placeholders NAP se filtran al HTML | Configuración no renderizada + validador fail-closed + tests + guard D4. |
| El dueño no entrega NAP/GBP | La fase on-site no se bloquea; el off-site queda como checklist pendiente. |
| El polling del SIEM consume Redis | 30 s + pausa con `visibilitychange`/`IntersectionObserver`; limitar solo en cache miss; no bloquear la UI. |
| Advisories dev-only sin fix | Se documentan; no se fuerzan overrides que rompan el árbol. |
| Cambios masivos de estilos | Migración incremental por tokens; no reescribir 190 hex de una vez. |

---

## 7. Entradas que dependen del dueño

1. NAP real (si decide publicarlo) y estado `verified`.
2. Google Business Profile y Bing Places.
3. Email/teléfono público y política de contacto.
4. Perfil canónico de GitHub/LinkedIn para `sameAs`.
5. FAQ visible y breadcrumbs reales (o decisión de retirar esos schemas).
6. Ventana y presupuesto para CSP Report-Only.
7. Estrategia de optimización de imágenes (mantener pre-generadas o aceptar coste).
8. Política de retención/IP del panel de estadísticas.
9. Confirmación de que el umbral 0.35 se mantiene hasta nueva medición.
10. Política canonical de español (URL desnuda recomendada o `?lang=es`) y decisión de H1 (mantener nombre y reforzar rol/Neuquén en subtítulo o cambiar copy).

---

## 8. Fuera de alcance

- Rediseño completo de la identidad visual.
- Backend, base de datos o autenticación de usuarios.
- Migración de dominio.
- Publicidad paga, link building pagado o servicios de SEO contratados.
- Garantizar posiciones en Google Maps, local pack o Search Console.
- COEP, Sentry, WAF o cualquier servicio pago.

---

## 9. Definición de terminado

Una fase se considera terminada cuando:

- El código y los tests están en `main`.
- CI verde (`validate`, `lighthouse`, `e2e`, `deploy`).
- Los criterios de aceptación de la fase se verificaron con evidencia (comando, captura o reporte).
- La documentación refleja el estado real y no promete lo que no se midió.
- No se introdujeron datos inventados, secretos ni dependencias pagas.

---

## 10. Registro de cambios

- **2026-12-18:** reescritura contra el estado real del repo. Se separan fases aplicadas/pendientes, se corrige D4, se elimina Sentry/COEP del alcance, se reemplazan los objetivos Lighthouse 90/95 por la línea base medida y se define la estrategia de placeholders NAP no renderizados con validación fail-closed.
- **2026-12-19:** aplicación de hallazgos Goldfish (auto accept): contrato NAP fail-closed con `null` y rechazo de placeholders, tarea y criterio para cuota Redis del sondeo SIEM, limpieza explícita de `FAQPage`/`BreadcrumbList`, cookies funcionales `Secure`, helper canonical/sitemap, guardrails del nonce CSP, eventos de seguridad y `Report-To`, correcciones de perfiles/copy/H1 y precisión del criterio Zod.
- **2026-12-19 (Fase 0):** realineación con el estado real del repo tras aplicar F-01..F-10 y añadir contadores de visitas/usos del chatbot en el footer. Línea base de tests actualizada a 98 archivos / 887 tests (2026-12-19). Plan Fase 1 corregido: conteos de activos (33 WebP, 8 OG JPG, 3 texturas), líneas reales de `SCAudit` (248/515) y `whileInView` (9 sitios en código de app).
- **2026-12-19 (Fase 3, contenido local):** sección `ServiciosNeuquen` (`src/features/portfolio/ServiciosNeuquen.tsx`, id `servicios-neuquen`) con 4 servicios IT/OT (auditoría, SIEM, arquitectura Purdue, consultoría IEC 62443/NIST), textos ES/EN en `src/context/translations/local.ts`, y enlaces internos a `/recursos`, `/recursos/vol2`, `/recursos/vol3`, `/recursos/vol4`, `/estadisticas`, `/cyber-attack-map` y `#contacto`. Sin cifras, clientes ni datos de contacto inventados. Queda el checklist off-site del dueño.
- **2026-12-19 (Hero IT/OT):** reemplazo de `ParticleCanvas` (tsparticles) y `RadarSweep` por un universo IT/OT en el hero: fallback SSR determinista SVG/DOM con leyenda bilingüe accesible (`HeroUniverse.tsx`), modelo puro de catálogo/layout/políticas DMZ/elegibilidad (`heroUniverseModel.ts`) y mejora opcional Canvas 2D (`HeroUniverseCanvas.tsx`) cargada en diferido solo en desktop con puntero fino, sin movimiento reducido y con soporte 2D; dependencias `@tsparticles/*` eliminadas. Flujos DMZ ilustrativos (permitido/inspeccionado/bloqueado), sin datos reales ni servicios pagos.
- **2026-12-19 (Fase 3, on-site):** `src/lib/local-business.ts` con perfil NAP `pending` fail-closed (no se importa en el layout); JSON-LD raíz extraído a `src/lib/structured-data.ts` con `Person`, `ProfessionalService` (`areaServed`: Neuquén, Vaca Muerta, Patagonia, Argentina) y 4 `Service` con `areaServed`; retirados `FAQPage` y `BreadcrumbList`; helper `languageAlternates()` con `es-AR`/`en`/`x-default` usado por layout, metadata por página, volúmenes y sitemap; sitemap sin fragmentos `#` ni `lastModified` dinámico; `robots` bloquea `/estadisticas-privadas`. Verificado en HTML de producción: sin `LocalBusiness` ni claves prohibidas, sitemap 200 con 9 URLs y `x-default`. Queda contenido local y checklist off-site del dueño.
