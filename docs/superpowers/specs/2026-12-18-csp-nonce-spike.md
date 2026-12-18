# Spike: CSP con nonce (investigación — sin cambio de código)

**Fecha:** 2026-12-18 · **Estado:** investigación previa a la fase de seguridad de la spec `2026-12-18-portfolio-premium-security-seo-design.md`.
**Objetivo:** decidir si podemos retirar `'unsafe-inline'` y `'unsafe-eval'` de `script-src` usando un nonce por petición, y documentar el flujo exacto, el coste y el plan de rollout.

> Regla del repo (`AGENTS.md`): antes de tocar APIs de Next 16 hay que leer `node_modules/next/dist/docs/`. Este spike **no** escribe código; deja marcado qué doc de Next hay que confirmar al implementar (ver §6).

## 1. Medición del HTML real (build de producción, `next start`)

Servido `/` (home, SSR dinámico) y analizado el HTML de respuesta:

| Métrica | Valor | Cómo se midió |
|---|---|---|
| `<script>` totales | 37 | `Invoke-WebRequest` a `http://localhost:3102/` |
| con `src=` (externos) | 18 | regex `<script[^>]*\bsrc=` |
| **inline (sin `src`)** | **19** | regex `<script(?![^>]*\bsrc=)` |
| payload RSC (`__next_f`) | 3 refs | regex `__next_f` |
| bloques `application/ld+json` | 2 | regex `application/ld\+json` |
| script de tema (`classList.add/remove`) | 4 refs | regex `classList\.(add\|remove)` |
| atributo `nonce=` presente hoy | **0** | regex `nonce=` |

Conclusión: hoy la CSP depende de `'unsafe-inline'` para permitir esos 19 scripts inline. Ninguno lleva nonce.

## 2. Clasificación de los inline: nonce vs hash vs externo vs exento

| Fuente | Dónde | ¿Ejecutable? | Tratamiento propuesto |
|---|---|---|---|
| **Tema no-flash** | `src/app/layout.tsx:215` (`THEME_INIT_SCRIPT` de `src/lib/theme.ts:147`) | Sí | **Nonce** (vive en el root layout, corre antes del primer paint; un hash fijo también serviría porque el texto es idéntico en cada página, pero el nonce unifica el mecanismo con el resto). |
| **Payload RSC** (`self.__next_f.push(...)`) | Inyectado por Next 16 en cada documento App Router | Sí | **Nonce gestionado por Next**: Next añade automáticamente el nonce a sus propios scripts inline cuando la cabecera CSP lo provee. Confirmar en la doc de Next (§6). |
| **JSON-LD** (`type="application/ld+json"`) | `layout.tsx:219-221` (root) y `recursos/[volumen]/page.tsx:84` | **No** (bloque de datos, no se ejecuta) | **Exento de nonce**: CSP `script-src` no aplica a `application/ld+json` porque el navegador no lo ejecuta. **Verificar en navegador real durante la implementación** (no asumir): si alguna versión de Lighthouse/axe lo marcara, cambiar a hash o a `<link rel="preload">`… pero la expectativa es que no requiera nonce. |
| **RUM de SCAudit** | `src/components/observability/RumScript.tsx:45` (`next/script` con `src` + SRI) | Externo | Lo cubre `script-src https://scaudit.vercel.app` (host allowlist), no nonce. `next/script` puede emitir un bootstrap inline: confirmar que hereda el nonce de Next. |
| **PostHog** | carga vía `posthog-js` (módulo) + `script-src https://*.posthog.com` | Externo | Host allowlist, no nonce. |
| **`@react-three/drei`/troika worker** | worker de módulo creado con `URL.createObjectURL(blob)` | worker | Lo cubre `blob:` en `worker-src`/`script-src` (ya fijado por `src/lib/csp.test.ts`). El nonce no aplica a workers blob; **no tocar** esa directiva. |

## 3. Flujo de nonce propuesto en `src/proxy.ts`

Next 16 usa `proxy.ts` (antes `middleware.ts`). Propuesta:

1. En `proxy()`, para peticiones de **documento** (`request.headers.get('accept')` incluye `text/html`, no es una API route ni un asset):
   ```
   const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
   requestHeaders.set('x-nonce', nonce)   // lo consume el layout / Next
   ```
2. Construir la CSP con `script-src 'nonce-<nonce>' 'strict-dynamic' …` y ponerla en la **respuesta** del documento (no en assets ni en `/api/*`, que ya tienen su propio contrato).
3. El root layout lee `headers().get('x-nonce')` y se lo pasa al `<Html>`/al script de tema. Next propaga el nonce a sus scripts RSC automáticamente cuando detecta el `nonce` en la cabecera (confirmar API exacta en §6).
4. `'strict-dynamic'` permite que un script con nonce cargue sub-recursos sin enumerar hosts; reduce la necesidad de mantener la allowlist de hosts de `script-src`, pero **no** relaja `connect-src`.

## 4. Consecuencia: las páginas bajo el proxy pasan a dinámicas

- Un nonce por petición **invalida el caché de HTML**: cada documento se renderiza en el servidor (no puede servirse estático/ISR con un nonce fijo).
- **Estado actual:** `/` ya es dinámica (SSR con chrome global + `estadisticas-privadas` usa `force-dynamic`). `/recursos` y `/estadisticas` hoy se pre-generan (build reportó "Generating static pages (19/19)"). Con nonce pasarían a dinámicas → más *function invocations* en Vercel.
- **Coste estimado (Hobby):** tráfico bajo (portfolio personal). Aun así, confirmar el cupo de Hobby antes de aplicar. Mitigación: mantener `unstable_cache` / `cachedData` + `revalidate` en las rutas de datos (`/api/threat-intel`, `/api/siem-feed`), que no emiten HTML y no necesitan nonce, para que el coste del render no arrastre re-fetch de feeds.
- **Alternativa que evita lo dinámico:** usar **hash** (`sha256-…`) para los inline **estáticos** (script de tema, JSON-LD) y dejar RSC fuera. Pero el payload RSC cambia por request → no es hasheable de forma estable → por eso el nonce es la vía realista si se quiere quitar `'unsafe-inline'` del todo.

## 5. Rollout / rollback

1. **Report-Only primero:** emitir `Content-Security-Policy-Report-Only` con el nonce (sin `unsafe-inline`) en paralelo a la CSP vigente. Los navegadores reportan a `/api/csp-report` (ya endurecido en T8: RL 60/min, cap 8 KB, siempre 204).
2. **Revisar reportes** unos días: si no hay violaciones de scripts legítimos (RSC, tema, next/script), promover a `Content-Security-Policy` aplicable.
3. **Dev** conserva `'unsafe-eval'` (HMR de Next lo necesita); el nonce se aplica igual pero la allowlist de dev mantiene `ws://` / turbopack.
4. **Rollback:** la CSP es una sola cadena en `next.config.ts`; revertir = quitar el nonce y restaurar `'unsafe-inline' 'unsafe-eval'`. `src/lib/csp.test.ts` fija las directivas que no deben perderse, así que un rollback no puede dejar la política más floja por accidente.

## 6. Qué hay que confirmar en la doc de Next antes de implementar

- API exacta de Next 16 para inyectar el nonce del payload RSC (`experimental.csp` / lectura de la cabecera en `proxy.ts` → `<Html nonce>`). Leer `node_modules/next/dist/docs/` (App Router · CSP/nonce) — **no** asumir el comportamiento de `middleware.ts` de versiones anteriores.
- Que `next/script` (RumScript) herede el nonce.
- Que `application/ld+json` queda fuera de `script-src` en los navegadores objetivo (probar en el navegador de Lighthouse CI).

## 7. Recomendación

**No aplicar nonce en esta fase.** Dejar `'unsafe-inline' 'unsafe-eval'` por ahora y ejecutar el nonce como tarea propia de la fase de seguridad de la spec, con este orden:

1. Mantener los headers baratos ya añadidos en T13 (`base-uri 'self'`, `form-action 'self'`, COOP `same-origin`, `X-DNS-Prefetch-Control off`) — cero riesgo de rotura.
2. Publicar la CSP en **Report-Only** con nonce durante una iteración completa (medir violaciones reales en `/api/csp-report`).
3. Promover a aplicable solo si (a) los reportes salen limpios y (b) el cupo de function invocations de Hobby lo permite tras volver dinámicas `/recursos` y `/estadisticas`.
4. Directiva objetivo final de `script-src`: `'nonce-<per-request>' 'strict-dynamic' https://*.vercel-scripts.com https://scaudit.vercel.app https://*.posthog.com blob:` (el `blob:` se conserva por el worker de troika; lo fija `src/lib/csp.test.ts`).

## 8. No verificado / no hecho

- **No** se implementó ningún cambio de código CSP/nonce (este doc es solo investigación). Los headers de §7.1 sí se añadieron en T13 y están cubiertos por `src/lib/csp.test.ts`.
- La clasificación de `application/ld+json` como exenta de nonce es la expectativa estándar, **no** la probé en un navegador con nonce activo: queda como verificación en la implementación.
- El conteo de inline scripts es de `/`; otras rutas (`/recursos`, `/estadisticas`) tienen su propio conjunto y habría que medirlas igual al implementar.
