# Plan de implementación — Visión sistémica IT/OT (enfoque B)

**Spec:** `docs/superpowers/specs/2026-12-20-vision-sistemica-it-ot-design.md`
**Fecha:** 2026-12-20
**Nota:** El skill `writing-plans` no está disponible; este plan se redacta siguiendo
el formato estándar de planes de implementación (tareas, archivos exactos, pasos, tests).

## Convenciones
- Cada tarea termina con un commit convencional (sin push hasta instrucción).
- Verificaciones por tarea: `tsc --noEmit`, eslint del archivo, vitest del test afectado.
- No modificar `server/`. No inventar datos (valores nuevos se confirman antes).
- Excluir de commits: `concepts_brief.md`, `goldfish_review_report.md`,
  `concepts_brief-it-ot-universe.md`, `security_forensics_report.md`.

---

## Tarea 1: Crear modelo de datos puro `visionSistemicaModel.ts`

**Archivo nuevo:** `src/features/portfolio/visionSistemicaModel.ts`

**Pasos:**
1. Definir tipos: `Layer`, `AttackRole`, `Metric`, `Node`, `AttackStep`.
2. Exportar `VISION_LAYERS` (4 capas con id, titleKey, color).
3. Exportar `VISION_NODES` (9 nodos con id, layer, labelKey, descKey, metrics, connectsTo, attackRole).
4. Exportar `VISION_ATTACK_STEPS` (5 pasos del escenario de ataque).
5. Exportar helpers: `getNodeById`, `getNodesByLayer`, `getDependencies`, `getAttackPath`.
6. Confirmar valores nuevos (40 PLCs, 200+ tags, 3 hosts, 12 HMI, 4 zonas, 5 funciones CSF, 4 estándares, 100% auditorías) con el usuario antes de codificar.

**Verificación:** `npx tsc --noEmit`.

---

## Tarea 2: Tests del modelo `visionSistemicaModel.test.ts`

**Archivo nuevo:** `src/features/portfolio/visionSistemicaModel.test.ts`

**Casos:**
1. 9 nodos en total, 3 por capa OT/infra/security + 1 idmz (o 2+? ajustar a la tabla).
2. Cada nodo tiene al menos 1 métrica.
3. `connectsTo` referencia ids existentes (sin huérfanos).
4. `getDependencies(id)` devuelve los nodos conectados.
5. `getAttackPath()` devuelve los 5 pasos en orden.
6. `getNodesByLayer('ot')` devuelve 3 nodos.
7. No hay ids duplicados.

**Verificación:** `npx vitest run src/features/portfolio/visionSistemicaModel.test.ts`.

---

## Tarea 3: Añadir traducciones (es/en) para VisionSistemica

**Archivo a modificar:** `src/context/translations/architecture.ts` (o el módulo donde viven `arch.*`)

**Keys nuevas (es/en):**
- `arch.vision.label`, `arch.vision.title`, `arch.vision.highlight`
- `arch.vision.desc` (descripción corta)
- `arch.vision.toggle.normal`, `arch.vision.toggle.attack`
- `arch.vision.legend.normal`, `arch.vision.legend.dependency`, `arch.vision.legend.entry`, `arch.vision.legend.detector`, `arch.vision.legend.blocker`, `arch.vision.legend.contained`
- `arch.vision.panel.metrics`, `arch.vision.panel.deps`, `arch.vision.panel.role`
- `arch.vision.scenario.step1..5` (los 5 pasos del ataque)
- `arch.vision.scenario.result` (resultado de contención)
- `arch.vision.node.<id>.label`, `arch.vision.node.<id>.desc` (9 nodos)
- `arch.vision.layer.ot`, `arch.vision.layer.idmz`, `arch.vision.layer.infra`, `arch.vision.layer.security`

**Verificación:** `npx tsc --noEmit` (las keys deben existir en ambos idiomas).

---

## Tarea 4: Crear componente `VisionSistemica.tsx`

**Archivo nuevo:** `src/features/portfolio/VisionSistemica.tsx`

**Pasos:**
1. Importar modelo, traducciones, Framer Motion, Icon, SectionHeader, FadeIn.
2. Estado: `selectedNode`, `attackMode` (boolean).
3. Renderizar SectionHeader + descripción + toggle (role="switch").
4. Diagrama SVG: 4 bandas horizontales, nodos como `<button>`, aristas como `<path>` con animación de flujo (dasharray).
5. Panel de detalle: métricas, dependencias clicables, rol en modo ataque.
6. Leyenda de estados.
7. Modo ataque: secuencia animada con delays (entrada → detección → bloqueo → contención), estados visuales por rol.
8. `useReducedMotion`: sin animación de flujo ni secuencia; estados estáticos con texto.
9. `useInView`: animación de flujo solo en viewport.
10. Responsive: mobile apila capas, grid 2 col, panel debajo.
11. A11y: aria-label en nodos, teclado, focus visible, aria-live en panel.

**Verificación:** `npx tsc --noEmit`, `npx eslint src/features/portfolio/VisionSistemica.tsx`.

---

## Tarea 5: Integrar VisionSistemica en Arquitectura.tsx

**Archivo a modificar:** `src/features/portfolio/Arquitectura.tsx`

**Pasos:**
1. Importar `VisionSistemica`.
2. Renderizar `<VisionSistemica />` debajo de `<PurdueModel2D />` dentro de un FadeIn.
3. Ajustar espaciado (mt-10/mt-12).

**Verificación:** `npm run build`.

---

## Tarea 6: Mejorar PurdueModel2D (métricas + dependencias + modo ataque)

**Archivo a modificar:** `src/features/portfolio/PurdueModel2D.tsx`

**Pasos:**
1. Añadir campo `metrics` a cada nodo (1 métrica clave, reutilizar valores).
2. Mostrar métrica en la card del nodo (badge pequeño, color de capa).
3. Animación de dependencias: aristas con dasharray animado + pulso en nodos dependientes al click.
4. Añadir botón "Simular incidente" en el panel del nodo seleccionado: resalta dependencias en rojo + mensaje de contención.
5. Respetar `useReducedMotion`.

**Verificación:** `npx tsc --noEmit`, `npx eslint src/features/portfolio/PurdueModel2D.tsx`.

---

## Tarea 7: Ampliar tests de accesibilidad

**Archivo a modificar:** `src/features/portfolio/accessibility.test.tsx`

**Casos nuevos:**
1. VisionSistemica: nodos son `<button>` con aria-label.
2. Toggle tiene role="switch" y aria-checked.
3. Panel de detalle tiene aria-live.
4. PurdueModel2D: métricas visibles, sin regresión de headings.

**Verificación:** `npx vitest run src/features/portfolio/accessibility.test.tsx`.

---

## Tarea 8: Verificación completa y commit

**Pasos:**
1. `npx tsc --noEmit` (exit 0).
2. `npx eslint` de los archivos modificados/creados.
3. `npx vitest run` de los tests afectados.
4. `npm run build` (exit 0).
5. Commit convencional con footer Freebuff (sin push hasta instrucción).

---

## Orden de ejecución
1 → 2 → 3 → 4 → 5 → 6 → 7 → 8

## Fuera de alcance (YAGNI)
- Canvas 2D / WebGL.
- Librerías de gráficos.
- Datos en tiempo real / backend.
- 3D / isométrico.
- Mini-casos de portfolio.
- Formulario de contacto / email público.
