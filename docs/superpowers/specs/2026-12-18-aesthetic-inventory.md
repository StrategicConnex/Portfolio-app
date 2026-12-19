# Inventario estético pre-spec (read-only)

**Fecha:** 2026-12-18 · **Tipo:** inventario por greps, **sin cambio de código**.

**Nota histórica (2026-12-19):** `RadarSweep.tsx` y `ParticleCanvas.tsx` (tsparticles) fueron retirados del hero y reemplazados por `HeroUniverse.tsx`, `HeroUniverseCanvas.tsx` y `heroUniverseModel.ts` (SVG/DOM + Canvas 2D). Los conteos de abajo reflejan el estado del 2026-12-18.
**Para:** planificar la Fase 1 de la spec `2026-12-18-portfolio-premium-security-seo-design.md` (premium aesthetics).
**Regla de honestidad:** todos los números son medidos en este checkout con los comandos de `## Cómo reproducir`. Nada de estimaciones.

## (a) Color: tokens vs hardcodeo

El sitio tiene design tokens con contraste WCAG AA verificado (`src/lib/design-tokens.ts`, 17 tests en `accessibility.test.tsx`). Aun así conviven valores fijos:

| Señal | Cantidad | Nota |
|---|---|---|
| Literales hex `#rgb/#rrggbb` en `.tsx` | **190** | Mezcla de tokens CSS legítimos (`var(--x)`) y colores fijos en estilo inline / 3D. |
| Clases `text/bg/border-slate-*` en `.tsx` | **23** | Tailwind fijo, ignora el tema claro/oscuro por token → riesgo de contraste en `light`. |

**Top archivos por hex hardcodeado** (candidatos a migrar a tokens):

| Archivo | hex |
|---|---|
| `src/features/portfolio/CaseStudyDetail.tsx` | 47 |
| `src/features/portfolio/CyberAttackMap3D.tsx` | 23 |
| `src/features/portfolio/RadarSweep.tsx` | 18 |
| `src/features/portfolio/TrustBadges.tsx` | 12 |
| `src/features/portfolio/AuditHub.tsx` | 11 |
| `src/features/portfolio/MindMap3D.tsx` | 11 |
| `src/features/portfolio/Perfil.tsx` | 9 |
| `src/features/portfolio/SIEMDashboard.tsx` | 7 |
| `src/features/portfolio/Experiencia.tsx` | 7 |
| `src/features/portfolio/Stack.tsx` | 6 |
| `src/features/portfolio/ParticleCanvas.tsx` | 5 |

Observación: los componentes 3D (`CyberAttackMap3D`, `MindMap3D`, `RadarSweep`) y `CaseStudyDetail` concentran la mayor parte. El 3D suele necesitar colores literales para materiales/luces (no siempre convertible a CSS var); la Fase 1 debe **separar** "hex que debe ser token" (UI 2D) de "hex legítimo de escena 3D".

## (b) Motion / Framer Motion

| Señal | Cantidad |
|---|---|
| Tags `<motion.*>` | **88** |
| `whileInView` | 12 |
| `viewport` con `once: true` | 14 |
| `useReducedMotion` | **4** |
| `repeat: Infinity` | 6 |

Riesgos para "premium + accesible":
- **88 elementos animados vs solo 4 usos de `useReducedMotion`** → casi ninguna animación respeta `prefers-reduced-motion`. La Fase 1 debería envolver las animaciones en un hook/guard de reduced-motion compartido.
- `whileInView` (12) vs `once: true` (14): el conteo de `once` no es 1:1 con los `whileInView` (algunos `once` van en otros viewport), así que **no asumir que todos los `whileInView` son `once`** → auditar uno a uno; re-animar en cada scroll se percibe barato y cansa.
- 6 `repeat: Infinity` → animaciones perpetuas (partículas, radar, data-flow). Son las que más impacto tienen en percepción de calidad y en batería; candidatas a `useReducedMotion` y a `whileInView`/pauta de pausa.

## (c) Imágenes y formatos

Inventario de `public/`:

| Extensión | Cantidad |
|---|---|
| `.webp` | **29** (ya pre-generadas — el sitio NO depende de optimización on-demand, acorde al plan de Hobby) |
| `.svg` | 37 (iconos/logos, vectoriales, OK) |
| `.jpg` | 11 |

Los 11 `.jpg` se dividen en dos grupos con trato distinto:

1. **OG / social cards** (`public/og/*.jpg`, 8 archivos, 45–56 KB): `home`, `recursos`, `estadisticas`, `cyber-attack-map` en ES/EN. **Deben seguir siendo JPG/PNG** (los scrapers de redes no leen WebP en `og:image`). No tocar el formato; se pueden recomprimir sin perder compatibilidad.
2. **Texturas del globo 3D** (`public/textures/*.jpg`, 3 archivos):
   - `earth-blue-marble.jpg` — **226 KB** (la imagen raster más pesiva del repo)
   - `earth-topology.jpg` — 84 KB
   - `earth-water.jpg` — 50 KB
   - Fijadas por `src/lib/csp.test.ts` (`< 400 KB` y `≥ 3` archivos). Candidatas a recodificación/reescala si la Fase 1 busca bajar bytes del mapa 3D, **respetando** ese test.

Uso en código:

| Señal | Cantidad |
|---|---|
| `import ... from 'next/image'` | 7 archivos |
| `<Image>` (next/image) | 10 |
| `<img>` nativo | 4 |

Acción Fase 1: auditar los 4 `<img>` nativos (¿deberían ser `next/image` con los webp ya existentes?) y confirmar que los `<Image>` apuntan a los `.webp` pre-generados, no a los `.jpg` originales.

## (d) Entry points de efectos visuales

Componentes donde viven los efectos "de consola de seguridad" (scanlines, night-vision, data-flow, radar, partículas, glitch). Son los nudos por donde pasa la repaginación estética premium:

| Componente | Efecto(s) | Líneas de referencia |
|---|---|---|
| `src/features/portfolio/Hero.tsx` | partículas / scanline / glow | 11, 12, 29, 33, 43, 68, 71, 72 |
| `src/features/portfolio/CyberAttackMap3D.tsx` | arcos data-flow, barrido, glow | 164, 188, 303, 306, 337, 340, 346, 364, 822 |
| `src/features/portfolio/RadarSweep.tsx` | barrido radar (18 hex) | archivo completo |
| `src/features/portfolio/ParticleCanvas.tsx` | campo de partículas (tsparticles) | archivo completo |
| `src/features/portfolio/MindMap3D.tsx` | nodos/enlaces 3D | 10 |
| `src/features/portfolio/AuditHub.tsx` | scanline / progreso | 162 |
| `src/features/portfolio/Blog.tsx` | hover/glow tarjetas | 20 |
| `src/features/portfolio/TrustBadges.tsx` | glow badges | — |

Estos son los mismos archivos con más hex y más `repeat: Infinity`: la Fase 1 puede atacar color + motion + efectos en el mismo conjunto de componentes.

## Síntesis para planificar la Fase 1

- **Mayor deuda de tokens:** `CaseStudyDetail`, `CyberAttackMap3D`, `RadarSweep`, `TrustBadges`, `AuditHub`, `MindMap3D`.
- **Mayor gap de accesibilidad de motion:** 88 animaciones vs 4 `useReducedMotion` → crear un guard compartido de reduced-motion.
- **Imágenes:** el pipeline webp ya existe; foco en los 4 `<img>` nativos, en no romper los OG (mantener JPG) y en la textura de 226 KB si se busca perf del mapa.
- **Efectos:** 8 componentes concentran todo; son la superficie real de la repaginación.

## Cómo reproducir (medición)

```powershell
# (a) color
(Get-ChildItem -Recurse src -Include *.tsx -File | Select-String -Pattern '#[0-9a-fA-F]{3,6}\b' -AllMatches | ForEach-Object { $_.Matches } | Measure-Object).Count
(Get-ChildItem -Recurse src -Include *.tsx -File | Select-String -Pattern '(text|bg|border)-slate-\d+' -AllMatches | ForEach-Object { $_.Matches } | Measure-Object).Count
# (b) motion
(Get-ChildItem -Recurse src -Include *.tsx -File | Select-String -Pattern '<motion\.' -AllMatches | ForEach-Object { $_.Matches } | Measure-Object).Count
(Get-ChildItem -Recurse src -Include *.tsx -File | Select-String -Pattern 'useReducedMotion' | Measure-Object).Count
# (c) imágenes
Get-ChildItem -Recurse public -Include *.jpg,*.jpeg,*.png,*.webp,*.avif,*.svg,*.gif -File | Group-Object Extension
```

## No verificado / no hecho

- Los conteos son de **declaraciones en fuente**, no de nodos renderizados: `useReducedMotion` puede aplicarse a varias animaciones desde un solo guard, y un `whileInView` puede cubrir varios hijos. La Fase 1 debe auditar componente por componente.
- **No** se midió el peso real del bundle de JS/CSS ni las imágenes servidas on-the-fly (eso es Lighthouse, T12).
- **No** se cambió ningún archivo de estilos ni componente (inventario puro).
