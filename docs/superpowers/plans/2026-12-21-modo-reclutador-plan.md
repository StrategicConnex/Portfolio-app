# Plan de implementación — Modo reclutador (`/reclutador`)

**Spec:** `docs/superpowers/specs/2026-12-21-modo-reclutador-design.md`
**Fecha:** 2026-12-21
**Nota:** El skill `writing-plans` no está instalado. Este plan sigue el formato de
los planes anteriores del repo (tareas, archivos exactos, pasos, tests).
**Sin commit:** No se hace commit hasta que el usuario lo pida.

## Convenciones
- Verificación por tarea: `npm run typecheck` y el test afectado.
- Verificación final: `npm run typecheck`, `npm run lint`, `npm test`,
  `npm run build`, `npm run og:generate`.
- No modificar `server/`. No agregar datos nuevos ni dependencias.
- Excluir de commits: `concepts_brief.md`, `goldfish_review_report.md`,
  `concepts_brief-it-ot-universe.md`, `security_forensics_report.md`.

---

## Tarea 1: Registro SEO y sitemap

**Archivos a modificar:**
- `src/lib/seo.ts`
- `src/app/sitemap.ts`
- `src/lib/seo.test.ts`
- `src/app/sitemap.test.ts`

**Pasos:**
1. En `src/lib/seo.ts`, agregar `'reclutador'` a `PageKey`.
2. Agregar la entrada `reclutador` a `PAGES`:
   - `path: '/reclutador'`
   - `es.title`: «Modo reclutador · CV y perfil IT/OT · Juan Palacios»
   - `es.description`: resumen del perfil en una pantalla: experiencia,
     certificaciones, stack y contacto (LinkedIn, CV PDF, Credly).
   - `en.title`: «Recruiter mode · IT/OT profile and CV · Juan Palacios»
   - `en.description`: equivalente en inglés.
   - Texto sin datos nuevos; misma voz que `recursos` y `home`.
3. En `src/app/sitemap.ts`, agregar
   `{ path: '/reclutador', changeFrequency: 'monthly' as const, priority: 0.7 }`
   a `pages`.
4. En `src/lib/seo.test.ts`, dentro de `scopes the canonical to the page path`,
   agregar (sin reutilizar `rec`, que ya existe para `recursos`):
   - `const recruiter = await buildPageMetadata('reclutador')`
   - `expect(recruiter.alternates?.canonical).toBe(`${SITE.url}/reclutador`)`
   - `expect(recruiter.alternates?.languages).toEqual(languageAlternates('/reclutador'))`
5. En `src/app/sitemap.test.ts`:
   - Subir el mínimo de URLs de `4 + VOLUMES.length` a `5 + VOLUMES.length`.
   - Agregar `expect(urls).toContain(`${SITE.url}/reclutador`)`.
   - Cambiar el nombre del test a «includes home, recursos, estadisticas, map,
     reclutador and every volume».

**Verificación:** `npm run typecheck` y
`npx vitest run src/lib/seo.test.ts src/app/sitemap.test.ts`.

---

## Tarea 2: Traducciones

**Archivo a crear:** `src/context/translations/reclutador.ts`
**Archivos a modificar:** `src/context/translations/index.ts`,
`src/context/translations/nav.ts`

**Pasos:**
1. Crear el módulo con `es` y `en` (mismo patrón que `recursos.ts`). Claves:
   - `reclutador.print`: «Imprimir / Guardar PDF» / «Print / Save PDF».
   - `reclutador.section.experience`: «Experiencia» / «Experience».
   - `reclutador.section.certs`: «Certificaciones» / «Certifications».
   - `reclutador.section.stack`: «Stack» / «Stack».
   - `reclutador.section.actions`: «Acciones» / «Actions».
   - `reclutador.action.linkedin`: «Perfil de LinkedIn» / «LinkedIn profile».
   - `reclutador.action.cv`: «Descargar CV (PDF)» / «Download CV (PDF)».
   - `reclutador.action.credly`: «Credenciales en Credly» / «Credly badges».
   - `reclutador.action.linkedin.sub`, `reclutador.action.cv.sub`,
     `reclutador.action.credly.sub`: texto visible de cada tarjeta.
   - `reclutador.print_hint`: texto para lectores de pantalla del botón
     («Abre el diálogo de impresión del navegador» /
     «Opens the browser print dialog»).
   - `reclutador.actions.external`: sufijo accesible para enlaces externos
     («(abre en una pestaña nueva)» / «(opens in a new tab)»).
2. En `src/context/translations/nav.ts`, agregar:
   - ES: `'nav.recruiter': 'Reclutador'`
   - EN: `'nav.recruiter': 'Recruiter'`
3. En `src/context/translations/index.ts`, importar `reclutador` y agregarlo a
   `modules`.

**Verificación:** `npm run typecheck`.

---

## Tarea 3: Componente de impresión y vista

**Archivos a crear:**
- `src/features/reclutador/PrintButton.tsx`
- `src/features/reclutador/ReclutadorView.tsx`

**Pasos:**
1. `PrintButton.tsx`:
   - `'use client'`.
   - Props: `label: string`, `hint: string`.
   - Render: `<button type="button" data-print-hide>` con
     `aria-describedby` apuntando a un `<span className="sr-only">` con `hint`
     y `onClick={() => window.print()}`.
   - Foco visible (`focus-visible:ring-2`) y estilos con tokens (`var(--blue)`,
     `var(--primary-foreground)` o similar del repo).
2. `ReclutadorView.tsx`:
   - Componente de servidor sin hooks ni estado.
   - Props: `dict: Record<string, string>`, `language: 'es' | 'en'`.
   - Helper `label(key, fallback)`: devuelve `dict[key] || fallback || undefined`;
     si no hay texto, omite la fila (nunca muestra la clave cruda).
   - Envolver todo en
     `<main id="main-content" className="reclutador-page ...">`.
   - **Cabecera** (`<header id="reclutador-header" className="reclutador-block">`):
     `<h1>` con `hero.title.first` + `hero.title.last`; rol (`hero.role`),
     tagline (`hero.tagline`), ubicación fija «Neuquén, Argentina» y
     `<PrintButton />`.
   - **Experiencia**:
     `<section id="reclutador-exp" aria-labelledby="reclutador-exp-title" className="reclutador-block">`
     con `<h2 id="reclutador-exp-title">`. Recorrer `JOBS` de
     `src/data/experiencia.ts`:
     - Empresa (`job.company`), rol (`dict[job.roleKey]`) y período
       (`dict[job.periodKey]`).
     - Dos logros: `job.achievements[0]` y `job.achievements[1]`, texto
       `dict[textKey]`.
     - Hasta cinco `job.tags`; traducir las claves que empiezan con `exp.tag.`
       con `dict` y dejar el resto tal cual.
   - **Certificaciones**:
     `<section id="reclutador-certs" aria-labelledby="reclutador-certs-title" className="reclutador-block">`
     con `<h2>` y las 5 claves `certs.analyst`, `certs.pm`, `certs.ccna`,
     `certs.cisco_cyber`, `certs.english`. Sin marcos normativos.
   - **Stack**:
     `<section id="reclutador-stack" aria-labelledby="reclutador-stack-title" className="reclutador-block">`
     con `<h2>` y la constante `STACK_SUMMARY` (sin importar `Stack.tsx`):
     ```ts
     const STACK_SUMMARY = [
       { titleKey: 'stack.title.security', tags: ['stack.tag.siem', 'stack.tag.firewalls', 'stack.tag.iam', 'stack.tag.iec', 'stack.tag.purdue'] },
       { titleKey: 'stack.title.network', tags: ['stack.tag.networks', 'stack.tag.mpls', 'stack.tag.mikrotik', 'stack.tag.vsat', 'stack.tag.vpn'] },
       { titleKey: 'stack.title.cloud', tags: ['stack.tag.azure', 'stack.tag.vmware', 'stack.tag.windows', 'stack.tag.ad', 'stack.tag.linux'] },
       { titleKey: 'stack.title.ot', tags: ['stack.tag.scada', 'stack.tag.modbus', 'stack.tag.opc', 'stack.tag.dnp3', 'stack.tag.edge'] },
       { titleKey: 'stack.title.dev', tags: ['stack.tag.nextjs', 'stack.tag.react', 'stack.tag.tailwind', 'stack.tag.ts', 'stack.tag.vercel'] },
       { titleKey: 'stack.title.ai', tags: ['stack.tag.python', 'stack.tag.powerbi', 'stack.tag.powershell', 'stack.tag.kpi', 'stack.tag.data_analysis'] },
     ]
     ```
     Por grupo, mostrar `dict[titleKey]` y las 5 etiquetas traducidas con
     `dict`.
   - **Acciones**:
     `<section id="reclutador-actions" aria-labelledby="reclutador-actions-title" className="reclutador-block">`
     con `<h2>` y tres tarjetas con los mismos datos de `Contacto.tsx`:
     - LinkedIn `https://linkedin.com/in/juanfpalacios` (`target="_blank"`,
       `rel="noopener noreferrer"`).
     - CV `/CV-JuanFelipePalacios.pdf` (`download`).
     - Credly `https://www.credly.com/users/juan-palacios.88e7ba6c/badges/credly`
       (`target="_blank"`, `rel="noopener noreferrer"`).
     - Agregar `reclutador.actions.external` como texto `sr-only` en los
       enlaces externos.
   - Cada sección con clase `reclutador-block` y `break-inside: avoid` desde
     CSS.
   - Sin Framer Motion, sin `FadeIn`, sin imágenes.

**Verificación:** `npm run typecheck` y
`npx eslint src/features/reclutador/`.

---

## Tarea 4: Página de ruta

**Archivo a crear:** `src/app/reclutador/page.tsx`

**Pasos:**
1. Seguir el patrón de `src/app/recursos/page.tsx`:
   - `export const generateMetadata = () => buildPageMetadata('reclutador')`.
   - `const { language, dict } = await getServerT()`.
   - Renderizar `<ReclutadorView dict={dict} language={language} />`.

**Verificación:** `npm run typecheck`.

---

## Tarea 5: Pruebas de render

**Archivo a crear:** `src/features/reclutador/ReclutadorView.test.tsx`

**Pasos:**
1. Usar `translations` reales de `src/context/translations` para ES y EN.
2. Usar selectores estables: `getAllByRole('heading', { level: 1 })`,
   `#reclutador-exp`, `#reclutador-certs`, `#reclutador-stack`,
   `#reclutador-actions`, y enlaces por `href`.
3. Casos:
   - Renderiza un solo `<h1>`.
   - Muestra los 3 trabajos (`YPY Oilfield Services`,
     `Oilfield Production Services SRL`, `Exterran Argentina SRL`).
   - Muestra las 5 certificaciones con el texto traducido en ES y EN.
   - Muestra los 6 grupos de stack (`stack.title.*` traducidos).
   - Muestra las 3 acciones con sus `href` exactos; el CV tiene `download`.
   - El texto del botón cambia con el idioma (`Imprimir / Guardar PDF` en ES,
     `Print / Save PDF` en EN).
   - Con un `dict` vacío no se muestran claves crudas: el texto visible no
     coincide con `/reclutador\.|exp\.|certs\.|stack\./`, y las secciones con
     `id` siguen presentes.

**Verificación:** `npx vitest run src/features/reclutador/ReclutadorView.test.tsx`.

---

## Tarea 6: Navegación (menú y footer)

**Archivos a modificar:** `src/features/portfolio/Navbar.tsx`,
`src/features/portfolio/Footer.tsx`, `src/features/portfolio/Navbar.test.tsx`,
`src/features/portfolio/Footer.test.tsx`

**Pasos:**
1. En `Navbar.tsx`:
   - Agregar una entrada de ruta separada de `linkKeys` (que solo contiene
     anclas `#`): `{ href: '/reclutador', key: 'nav.recruiter', label: 'Reclutador' }`.
   - `hrefFor`: si `href.startsWith('/')`, devolver `href` tal cual. Si no,
     mantener la lógica actual (`onHome ? href : '/' + href`).
   - Menú de escritorio: agregar la entrada usando `hrefFor`.
   - Menú móvil: agregar la entrada con la misma etiqueta y `hrefFor`.
   - Cierre del menú móvil: en la entrada móvil de `/reclutador`, agregar
     `onClick={() => setMenuOpen(false)}` (igual que las entradas de ancla)
     para que el drawer se cierre al hacer clic. Sin este paso, el menú queda
     abierto al navegar a la ruta.
   - Estado activo: la entrada de ruta está activa cuando
     `pathname === '/reclutador'`. El `IntersectionObserver` solo observa los
     ids de `linkKeys` (sin cambios en esa lógica).
2. En `Footer.tsx`:
   - Agregar `<Link href="/reclutador">{t('nav.recruiter')}</Link>` dentro del
     `<nav>` del footer, con las mismas clases que los otros enlaces.
3. Tests en `Navbar.test.tsx`:
   - En el mock de `mockT`, agregar `'nav.recruiter': 'Reclutador'`.
   - Agregar un caso que compruebe el `href` `/reclutador` con
     `mockPathname.mockReturnValue('/')` y luego con `'/recursos'` (en ambas
     rutas el `href` debe ser `/reclutador`, sin prefijo extra). Usar
     `screen.getByRole('link', { name: 'Reclutador' })`.
   - Agregar un caso de estado activo: `mockPathname.mockReturnValue('/reclutador')`
     y comprobar que el enlace `Reclutador` tiene la clase activa
     (`text-[var(--blue)]`) y que el `IntersectionObserver` no observa
     `reclutador`.
   - Agregar un caso de menú móvil: abrir el drawer con `Abrir menú`, buscar
     el enlace `Reclutador` dentro del drawer con `getAllByRole('link', { name:
     'Reclutador' })` (hay dos: escritorio y móvil; usar el último o filtrar
     por el contenedor del drawer), hacer `fireEvent.click` y comprobar que
     el drawer se cerró (`queryByText('ESPAÑOL')` es `null`).
   - Mantener en verde los casos existentes (el test de `nav` cuenta
     `document.querySelectorAll('nav')` y no cambia; el drawer cerrado solo
     renderiza la entrada de escritorio).
4. Tests en `Footer.test.tsx`:
   - Agregar `'nav.recruiter': 'Reclutador'` al mock `mockT`.
   - Agregar un caso que compruebe el enlace `Reclutador` con `href`
     `/reclutador`.

**Verificación:** `npx vitest run src/features/portfolio/Navbar.test.tsx src/features/portfolio/Footer.test.tsx`.

---

## Tarea 7: Ocultar el chrome global al imprimir

**Archivos a modificar:**
- `src/features/portfolio/Navbar.tsx` (raíz de `<motion.nav>`, overlay y panel
  del drawer móvil)
- `src/features/portfolio/Footer.tsx` (raíz de `<footer>`)
- `src/features/ask-ai/components/ask-ai/AskAICopilotShell.tsx` (contenedor
  externo o el componente `AskAILauncher`)
- `src/components/consent/ConsentBanner.tsx` (raíz de `<div>`)
- `src/components/ui/SkipToContent.tsx` (raíz de `<a>`)

**Pasos:**
1. Agregar `data-print-hide` a la raíz de cada componente:
   - `<motion.nav data-print-hide ...>` en `Navbar.tsx`.
   - En `Navbar.tsx`, agregar también `data-print-hide` al overlay del drawer
     (`<motion.div ... className="fixed inset-0 ...">`) y al panel del drawer
     (`<motion.div ... className="fixed top-0 right-0 ...">`), para que un
     drawer abierto no aparezca al imprimir.
   - `<footer data-print-hide ...>` en `Footer.tsx`.
   - `<a data-print-hide ...>` en `SkipToContent.tsx`.
   - `<div data-print-hide ...>` en `ConsentBanner.tsx`.
   - Envolver el retorno de `AskAICopilotShell` en
     `<div data-print-hide>` (mantiene `AskAIErrorBoundary` y providers).
2. No cambiar estilos ni lógica de estos componentes.

**Verificación:** `npm run typecheck` y
`npx vitest run src/features/portfolio/Navbar.test.tsx src/features/portfolio/Footer.test.tsx`.

---

## Tarea 8: Estilos de impresión y página

**Archivo a modificar:** `src/app/globals.css`

**Pasos:**
1. Agregar al final del archivo:
   - `.reclutador-page` con fondo y color propios del tema (`var(--bg)`,
     `var(--text)`).
   - `@media print`:
     - `[data-print-hide] { display: none !important; }`
     - `.reclutador-page { background: #FFFFFF !important; color: #000000 !important; padding-top: 0 !important; max-width: 210mm; font-size: 11pt; }`
     - `.reclutador-block { break-inside: avoid; }`
     - Enlaces con texto negro y sin subrayado azul en impresión, si hace falta
       para contraste.
2. Verificar que el tema oscuro no interfiera: las reglas `@media print` usan
   `!important` en color y fondo.

**Verificación:** `npm run build` (exit 0).

---

## Tarea 9: Tarjetas Open Graph

**Archivo a modificar:** `scripts/generate-og.mjs`

**Pasos:**
1. Agregar `reclutador` a `CARDS` con copy alineado con el `title` y la
   `description` de `seo.ts` (Tarea 1):
   - ES: eyebrow «MODO RECLUTADOR», title «Modo reclutador», subtitle
     «CV y perfil IT/OT en una pantalla», meta
     «Experiencia · Certificaciones · Stack · LinkedIn · CV · Credly».
   - EN: eyebrow «RECRUITER MODE», title «Recruiter mode», subtitle
     «IT/OT profile and CV on one screen», meta
     «Experience · Certifications · Stack · LinkedIn · CV · Credly».
2. Ejecutar `npm run og:generate`.
3. Confirmar que existen `public/og/reclutador-es.jpg` y
   `public/og/reclutador-en.jpg` con 1200×630.
4. Si el script cambió otros JPG existentes, restaurarlos con
   `git checkout -- public/og/<archivo>.jpg` y no incluirlos en el cambio.

**Verificación:** `ls public/og` y metadatos de los dos JPG nuevos.

---

## Tarea 10: Accesibilidad E2E e impresión

**Archivos:**
- Modificar `e2e/accessibility.spec.ts`
- Crear `e2e/reclutador.spec.ts`

**Pasos:**
1. En `e2e/accessibility.spec.ts`, agregar
   `{ path: '/reclutador', langs: LANGS }` a `EXTRA_ROUTES`.
2. Crear `e2e/reclutador.spec.ts` con una prueba de impresión:
   - `await page.goto('/reclutador')`.
   - `await page.emulateMedia({ media: 'print' })`.
   - Comprobar que todos los elementos con `[data-print-hide]` están ocultos:
     `const hidden = page.locator('[data-print-hide]'); expect(await hidden.count()).toBeGreaterThan(0);`
     y para cada uno `expect(hidden.nth(i)).toBeHidden()`. Esto cubre la barra
     de navegación, el footer, el botón de imprimir y el drawer móvil, sin
     depender de un selector `nav` ambiguo.
   - Comprobar que `page.locator('footer')` está oculto.
   - Comprobar que el `<h1>` y las secciones `#reclutador-exp`,
     `#reclutador-certs`, `#reclutador-stack`, `#reclutador-actions` siguen
     visibles.
   - Opcional: abrir el menú móvil antes de `emulateMedia` con un viewport
     chico y comprobar que el panel del drawer también queda oculto.

**Verificación:**
- `npx playwright test e2e/reclutador.spec.ts`
- `npx playwright test e2e/accessibility.spec.ts -g reclutador`
(si el entorno local lo permite; si no, dejar las pruebas y reportarlo).

---

## Tarea 11: Verificación completa

**Pasos:**
1. `npm run typecheck` (exit 0).
2. `npm run lint` (exit 0).
3. `npm test` (exit 0).
4. `npm run build` (exit 0).
5. Verificación manual en `/reclutador`:
   - En escritorio (1440×900), la página cabe en una pantalla.
   - En vista de impresión A4, quedan solo los bloques de contenido en fondo
     claro.
   - El menú móvil enlaza a `/reclutador` y el drawer se cierra al hacer clic.
6. Revisar con `git status` que no haya archivos nuevos fuera del alcance.
7. No hacer commit ni push hasta que el usuario lo pida.

## Orden de ejecución
1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11

## Fuera de alcance (YAGNI)
- Formulario de contacto, email público o teléfono.
- PDF nuevo o cambios al script de generación de PDF.
- Cambios en `server/` o dependencias nuevas.
- Cambios a la home salvo los enlaces del menú y del footer.
- Analytics o medición de conversión.
