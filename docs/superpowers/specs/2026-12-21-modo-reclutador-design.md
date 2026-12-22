# Modo reclutador — página `/reclutador`

**Fecha:** 2026-12-21
**Enfoque:** A — ruta nueva que reutiliza los datos existentes de la home
**Estado:** Diseño aprobado, plan de implementación escrito

## 1. Objetivo

Dar a un reclutador un resumen del perfil en unos 30 segundos. La página
`/reclutador` es bilingüe (ES/EN), cabe en una pantalla y en una hoja A4
impresa, y ofrece tres acciones reales: LinkedIn, CV en PDF y Credly.

Restricciones: costo cero, Vercel Hobby, sin cambios en `server/`, sin datos
inventados (email, teléfono, formulario), sin dependencias nuevas.

## 2. Arquitectura

### Archivos a crear
- `src/app/reclutador/page.tsx` — componente de servidor. Sigue el patrón de
  `src/app/recursos/page.tsx`: `export const generateMetadata = () =>
  buildPageMetadata('reclutador')` y `getServerT()` para el idioma.
- `src/features/reclutador/ReclutadorView.tsx` — vista de la página. Recibe
  `dict` y `language` como props; no tiene estado ni hooks.
- `src/features/reclutador/PrintButton.tsx` — componente cliente mínimo que
  llama a `window.print()`. Es el único componente cliente propio de la
  ruta. El layout global ya monta componentes cliente (`Navbar`, `Footer`,
  `AskAICopilotShell`, `ConsentBanner`) en todas las rutas.
- `src/context/translations/reclutador.ts` — solo etiquetas propias
  (nombres de bloques, texto del botón, textos de acciones y texto para
  lectores de pantalla). Se registra en `src/context/translations/index.ts`.
- `src/features/reclutador/ReclutadorView.test.tsx` — pruebas de render.
- `e2e/reclutador.spec.ts` — prueba E2E de impresión.

### Archivos a modificar
- `src/lib/seo.ts` — agregar `'reclutador'` a `PageKey` y a `PAGES`:
  `path: '/reclutador'`, `title` y `description` en ES y EN.
- `src/app/sitemap.ts` — entrada `/reclutador`, `priority: 0.7`,
  `changeFrequency: 'monthly'`.
- `scripts/generate-og.mjs` — agregar `reclutador` a `CARDS` con el copy
  alineado con `seo.ts` (valores exactos en el plan). Luego ejecutar
  `npm run og:generate` para crear `public/og/reclutador-es.jpg` y
  `public/og/reclutador-en.jpg`.
- `src/features/portfolio/Footer.tsx` — enlace `Link` a `/reclutador`.
- `src/features/portfolio/Navbar.tsx` — entrada nueva en el menú de
  escritorio y en el menú móvil. Es una ruta, no un ancla `#`:
  - `hrefFor('/reclutador')` devuelve la ruta tal cual.
  - El indicador de sección activa (`IntersectionObserver`) ignora la
    entrada de ruta y se marca activa cuando `pathname === '/reclutador'`.
  - El drawer móvil se cierra al hacer clic en la entrada de `/reclutador`.
- `src/app/globals.css` — reglas `@media print` para la página y para el
  chrome global.
- `src/context/translations/nav.ts` — clave `nav.recruiter` (ES/EN).
- `src/features/portfolio/Navbar.test.tsx` y
  `src/features/portfolio/Footer.test.tsx` — pruebas de enlace, estado
  activo y cierre del drawer.
- `e2e/accessibility.spec.ts` — sumar `{ path: '/reclutador', langs: LANGS }`
  a `EXTRA_ROUTES`.

### Chrome global en la impresión
El layout monta `Navbar` (barra fija, overlay y panel del drawer móvil),
`AskAICopilotShell`, `Footer`, `ConsentBanner` y `SkipToContent` en todas
las rutas. Para ocultarlos al imprimir se agrega el atributo `data-print-hide`
a la raíz de cada uno (cambio mínimo, sin lógica). `globals.css` define:

```css
@media print {
  [data-print-hide] { display: none !important; }
}
```

La página usa una clase propia (`reclutador-page`) para forzar fondo blanco y
texto negro en impresión, aunque el tema activo sea oscuro.

## 3. Contenido de la página

### 3.1 Cabecera
- Nombre: `hero.title.first` + `hero.title.last`.
- Rol: `hero.role`.
- Tagline: `hero.tagline`.
- Ubicación: «Neuquén, Argentina» (texto fijo, igual en ES y EN).
- Botón «Imprimir / Guardar PDF» (`PrintButton`), oculto al imprimir.

### 3.2 Experiencia
Origen: `JOBS` de `src/data/experiencia.ts`. Por cada trabajo:
- Empresa (campo `company`).
- Rol (`roleKey`) y período (`periodKey`).
- Dos logros: `achievements[0]` y `achievements[1]` (el texto se traduce con
  `dict[textKey]`).
- Hasta cinco etiquetas de `tags`; las claves `exp.tag.*` se traducen con
  `dict`.

### 3.3 Certificaciones
Las cinco credenciales personales de la sección Certificaciones:
`certs.analyst`, `certs.pm`, `certs.ccna`, `certs.cisco_cyber`,
`certs.english`. No se listan marcos normativos (IEC 62443, NIST, ISO) como
credenciales personales; el texto de la sección Certificaciones ya aclara que
son marcos.

### 3.4 Stack
Seis grupos con el título existente `stack.title.*` y cinco etiquetas fijas
de `stack.tag.*`, traducidos con `dict`. Los grupos y las etiquetas se
definen en una constante `STACK_SUMMARY` dentro de `ReclutadorView.tsx`
(no se importa `Stack.tsx`, que es componente cliente):

| Título | Etiquetas (claves `stack.tag.*`) |
| --- | --- |
| `stack.title.security` | `siem`, `firewalls`, `iam`, `iec`, `purdue` |
| `stack.title.network` | `networks`, `mpls`, `mikrotik`, `vsat`, `vpn` |
| `stack.title.cloud` | `azure`, `vmware`, `windows`, `ad`, `linux` |
| `stack.title.ot` | `scada`, `modbus`, `opc`, `dnp3`, `edge` |
| `stack.title.dev` | `nextjs`, `react`, `tailwind`, `ts`, `vercel` |
| `stack.title.ai` | `python`, `powerbi`, `powershell`, `kpi`, `data_analysis` |

### 3.5 Acciones
Tres tarjetas con las URLs reales de `Contacto.tsx`:
- LinkedIn: `https://linkedin.com/in/juanfpalacios`
- CV: `/CV-JuanFelipePalacios.pdf` (descarga)
- Credly: `https://www.credly.com/users/juan-palacios.88e7ba6c/badges/credly`

Todas con `rel="noopener noreferrer"`, y `download` en el CV.

### 3.6 Datos faltantes
Si una clave de traducción falta, se muestra el texto de respaldo o se omite
la fila. No se muestran claves crudas.

## 4. Impresión y accesibilidad

- `@media print`: oculta `[data-print-hide]` (chrome global, overlay y panel
  del drawer, botón de imprimir) y la decoración. Fondo blanco, texto negro,
  tamaño A4.
- `break-inside: avoid` en cada bloque (cabecera, trabajos, certificaciones,
  stack, acciones).
- Contraste AA en tema claro y oscuro. Sin animaciones en la ruta: sin
  Framer Motion, sin FadeIn.
- El botón es un `<button type="button">` con foco visible y nombre claro.
- Un solo `<h1>` (el nombre) y un `<h2>` por bloque.
- La página no carga imágenes decorativas; no hay canvas ni 3D.

## 5. Errores y estado

La ruta es estática: sin API, sin base de datos y sin estado salvo el botón.
No hay manejo de errores de red. Las URLs externas abren en pestaña nueva.

## 6. Pruebas

- `src/features/reclutador/ReclutadorView.test.tsx`: render en ES y EN;
  presencia de los 3 trabajos, las 5 certificaciones, los 6 grupos de stack y
  las 3 acciones con sus URLs; el texto del botón cambia con el idioma.
- `src/lib/seo.test.ts`: agregar `reclutador` al test de canonical por página
  con una variable propia (`recruiter`, sin repetir `rec`).
- `src/app/sitemap.test.ts`: agregar la URL `/reclutador`.
- `src/features/portfolio/Navbar.test.tsx`: `href` `/reclutador` en `/` y en
  `/recursos`, estado activo en `/reclutador` y cierre del drawer móvil.
- `src/features/portfolio/Footer.test.tsx`: enlace a `/reclutador`.
- `e2e/accessibility.spec.ts`: auditar `/reclutador` en ES y EN con axe.
- `e2e/reclutador.spec.ts`: prueba de impresión con
  `page.emulateMedia({ media: 'print' })`. Verifica que todos los elementos
  con `[data-print-hide]` están ocultos (nav, footer, drawer y botón) y que
  el `<h1>` y las secciones siguen visibles.
- Comandos: `npm run typecheck`, `npm run lint`, tests, build y
  `npm run og:generate`.

## 7. Criterios de aceptación

- `/reclutador` existe en ES y EN con canonical y hreflang correctos.
- El menú (escritorio y móvil) y el footer enlazan a `/reclutador`.
- La página muestra solo datos existentes del repo; ningún dato nuevo.
- Al imprimir quedan solo la cabecera, experiencia, certificaciones, stack y
  acciones, en fondo claro; el drawer móvil abierto no aparece.
- Axe sin violaciones críticas ni serias en `/reclutador` (ES y EN).
- Las dos tarjetas OG nuevas existen con 1200×630.
- Las guardas existentes siguen verdes: contraste, SEO, CSP y sitemap.
- Si `npm run og:generate` cambia otros JPG ya existentes, se restauran y no
  se incluyen en el cambio.

## 8. Fuera de alcance

- Formulario de contacto, email público, teléfono.
- PDF nuevo o cambio al script de generación de PDF.
- Cambios en `server/`, dependencias nuevas o servicios pagos.
- Cambios a la home salvo los enlaces del menú y del footer.
- Medición de conversión o analytics nuevos.
