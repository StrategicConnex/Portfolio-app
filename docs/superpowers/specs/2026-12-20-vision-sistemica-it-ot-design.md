# Visión sistémica — Mapa de Convergencia IT/OT (Modelo Purdue)

**Fecha:** 2026-12-20
**Enfoque:** B — SVG + Framer Motion (equilibrio wow / a11y / mobile)
**Estado:** Diseño aprobado, pendiente de implementación

## 1. Objetivo

Crear una experiencia "wow" para reclutamiento e ingenieros en el portfolio
(`D:\ProyectosWeb\portfolio-app`). Dos entregas:

1. Nueva sección **"Visión sistémica"** con diagrama interactivo IT↔DMZ↔OT:
   nodos con métricas reales, flujo animado y escenario de ataque/resiliencia.
2. Mejora del **PurdueModel2D** existente: métricas en nodos y animación
   de dependencias + botón "Simular incidente".

Restricciones: sin librerías nuevas, performance mobile primero, a11y obligatoria,
coste cero, no inventar datos (valores nuevos deben ser coherentes y confirmados).

## 2. Arquitectura de componentes

### Archivos a crear
- `src/features/portfolio/VisionSistemica.tsx` — nueva sección.
- `src/features/portfolio/visionSistemicaModel.ts` — datos puros (testable).
- `src/features/portfolio/visionSistemicaModel.test.ts` — tests de datos.

### Archivos a modificar
- `src/features/portfolio/PurdueModel2D.tsx` — métricas + animación dependencias.
- `src/features/portfolio/Arquitectura.tsx` — integrar VisionSistemica.
- Traducciones de arquitectura — nuevas keys.
- `src/app/page.tsx` (o layout de secciones) — renderizar `<VisionSistemica />`.

### Patrón seguido
- Modelo de datos puro (como `heroUniverseModel`) para testabilidad.
- SVG + Framer Motion (sin canvas, sin librerías nuevas).
- Reducción de movimiento respetada (`useReducedMotion`).

## 3. Datos y modelo

### Capas (de abajo a arriba)
1. `ot` — Control & Operaciones (Modbus, DNP3, SCADA, Field Devices)
2. `idmz` — DMZ Industrial (proxy, historian, patch mgmt)
3. `infra` — Infraestructura IT/OT (virtualización, firewalls, redes)
4. `security` — Seguridad & Gestión (SIEM/SOC, NIST CSF, GRC)

### Tipo de nodo
```ts
{
  id: string
  layer: 'ot' | 'idmz' | 'infra' | 'security'
  labelKey: string
  descKey: string
  metrics: { value: string; labelKey: string }[]
  connectsTo: string[]
  attackRole: 'entry' | 'pivot' | 'detector' | 'blocker' | 'contained' | 'neutral'
}
```

### Nodos (9 total)

| Capa | Nodo | Métricas | Conecta a | Rol ataque |
|---|---|---|---|---|
| ot | scada | uptime 99.9%, 12 HMI | plc, virtual | pivot |
| ot | plc | 40 PLCs, <5ms latencia | purdue, firewall | entry |
| ot | purdue | Nivel 0-2, 200+ tags | plc | contained |
| idmz | idmz | 0 saltos directos, 6 protocolos | firewall, siem | blocker |
| infra | virtual | +25% eficiencia, 3 hosts ESXi | scada, firewall | pivot |
| infra | firewall | 0 incidentes críticos, 4 zonas | idmz, plc, siem | blocker |
| security | siem | −30% incidentes, 24/7 SOC | firewall, idmz, nist | detector |
| security | nist | 5 funciones CSF, 4 estándares | siem, grc | neutral |
| security | grc | 100% auditorías, SOX/ISO | nist | neutral |

### Escenario de ataque (modo "simular incidente")
1. Entrada: `plc` (Modbus comprometido) → intenta pivotar a `virtual` y `scada`.
2. Detección: `siem` detecta anomalía (correlación de eventos).
3. Bloqueo: `firewall` + `idmz` cortan el salto IT↔OT (0 saltos directos).
4. Contención: `purdue` (Nivel 0-2) queda aislado; blast radius = 1 nodo.
5. Resultado: "Tiempo de contención < 5 min" + "0 sistemas críticos afectados".

### Dependencias
`connectsTo` se usa para resaltar nodos y aristas al click (igual que PurdueModel2D).

### Métricas
Se reutilizan valores reales del portfolio (99.9%, −30%, −10h, +25%).
Valores nuevos (40 PLCs, 200+ tags, 3 hosts, 12 HMI, etc.) son coherentes
y deben confirmarse con el usuario antes de implementar.

## 4. UI/UX de la nueva sección

### Layout general
- SectionHeader + descripción corta + toggle "Modo normal / Simular incidente".
- Diagrama principal: 4 bandas horizontales (OT → IDMZ → Infra → Security).
- Panel inferior: detalle del nodo seleccionado.
- Leyenda de estados.

### Diagrama (SVG + Framer Motion)
- Nodos: círculos con icono + etiqueta, coloreados por capa.
- Aristas: paths SVG con animación de flujo (partículas/dasharray).
- Click en nodo → resalta dependencias.
- Hover → tooltip con métrica clave.
- Modo ataque: secuencia animada con delays (entrada → detección →
  bloqueo → contención), estados visuales por rol.

### Panel de detalle
- Nombre + capa + descripción.
- Métricas (2 valores con label).
- Dependencias (lista clicables).
- En modo ataque: rol del nodo.

### Responsive
- Desktop: diagrama horizontal, panel debajo.
- Mobile: capas apiladas, nodos en grid 2 col, panel debajo.

## 5. Mejoras a PurdueModel2D

- Añadir `metrics` a cada nodo (1 métrica clave).
- Mostrar métrica en la card del nodo (badge pequeño, color de capa).
- Animación de dependencias: aristas con dasharray animado + pulso en
  nodos dependientes al click.
- Botón "Simular incidente" en el panel del nodo seleccionado: resalta
  dependencias afectadas en rojo + mensaje de contención.

No se cambia: estructura de 3 capas, comportamiento de click para expandir,
imágenes de fondo.

## 6. A11y, performance y mobile

### A11y
- Nodos como `<button>` con `aria-label` (nombre + métrica).
- Teclado: Enter/Space selecciona, Escape deselecciona, Tab navega.
- Focus visible (outline 2px, color de capa).
- Toggle con `role="switch"` y `aria-checked`.
- Reducción de movimiento: estados estáticos con texto descriptivo.
- `aria-live="polite"` en panel de detalle.
- Contraste AA (tokens verificados).

### Performance
- SVG estático + Framer Motion (sin librerías nuevas).
- Animación de flujo solo en viewport (`useInView`).
- Modo ataque manual.
- Imágenes de fondo con `loading="lazy"`.
- Datos memoizados (`useMemo`).

### Mobile
- Capas apiladas verticalmente.
- Nodos en grid 2 columnas.
- Panel debajo del diagrama.
- Touch targets >= 44px.
- Tooltip por tap.

### Testing
- `visionSistemicaModel.test.ts` — datos, dependencias, escenario de ataque.
- Ampliar `accessibility.test.tsx` para cubrir nodos y toggle.
- E2E opcional: interacción (click, toggle).

## 7. Traducciones necesarias

Nuevas keys (es/en) para:
- `arch.vision.*` (label, title, highlight, desc, toggle, legend, roles, scenario steps, result)
- Métricas de nodos (reutilizar `profile.metric.*` donde coincidan)
- PurdueModel2D métricas (añadir a nodos existentes)

## 8. Fuera de alcance (YAGNI)

- Canvas 2D / WebGL (enfoque B lo evita).
- Librerías de gráficos (recharts, d3, etc.).
- Datos en tiempo real / backend.
- 3D / isométrico.
- Mini-casos de portfolio (punto 6 del checklist previo, fuera de este spec).

## 9. Siguiente paso

Invocar `writing-plans` para crear el plan de implementación detallado.
No implementar hasta que el usuario apruebe el spec.
