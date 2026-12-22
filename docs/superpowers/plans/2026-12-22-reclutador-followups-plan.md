# Plan: mejoras de Modo reclutador y botón flotante de Tanos AI

Fecha: 2026-12-22. Estado: plan, sin implementar.

## Objetivo

Mejorar la página `/reclutador` y el botón flotante de Tanos AI con cambios de alto valor, sin costo adicional, sin dependencias nuevas y sin tocar `server/`.

## Orden por valor

1. JSON-LD `Person` / `ProfilePage` en `/reclutador`.
2. Métricas cuantificadas en la página de reclutador.
3. Prueba social (recomendaciones o citas breves).
4. Analítica sin cookies para imprimir, descargar CV y clics.
5. Mejora del PDF imprimible (saltos de página, ocultar navegación, mostrar URLs).
6. Etiqueta visible del botón flotante al pasar el mouse o al enfocar.
7. Opción para ocultar o mover el botón flotante.
8. Carga diferida del panel de chat.
9. Accesibilidad del botón flotante (atajo de teclado, `aria-expanded`, trampa de foco).
10. Código QR en la versión impresa.

## Fase 1: SEO y conversión básica

### Tarea 1.1: JSON-LD en `/reclutador`

- Archivos: `src/app/reclutador/page.tsx`, `src/lib/seo.ts` si hace falta.
- Cambio: agregar un bloque `application/ld+json` con `Person` y `ProfilePage`.
- Datos: nombre, cargo, ubicación, enlaces a LinkedIn, CV y Credly. Usar solo datos ya presentes.
- Verificación: validar con la herramienta de datos estructurados de Google y `npm run typecheck`.

### Tarea 1.2: Métricas cuantificadas

- Archivos: `src/features/reclutador/ReclutadorView.tsx`, `src/context/translations/reclutador.ts`.
- Cambio: agregar una fila corta con 3 a 4 métricas reales (por ejemplo años de experiencia, sitios atendidos, certificaciones).
- Restricción: usar solo métricas verificables; no inventar números.
- Verificación: revisión visual en móvil y escritorio; tests de `ReclutadorView`.

## Fase 2: confianza y medición

### Tarea 2.1: Prueba social

- Archivos: `src/features/reclutador/ReclutadorView.tsx`, traducciones.
- Cambio: agregar 1 a 2 citas breves o enlaces a recomendaciones de LinkedIn.
- Restricción: usar solo texto real y autorizado.
- Verificación: revisión visual y contraste.

### Tarea 2.2: Analítica sin cookies

- Archivos: componente nuevo o función en `src/features/reclutador/`.
- Cambio: enviar eventos a un endpoint propio o a la analítica ya usada, solo tras consentimiento si aplica.
- Eventos: imprimir, descargar CV, abrir LinkedIn, abrir Credly.
- Verificación: comprobar en red y no enviar datos personales.

## Fase 3: impresión y documentos

### Tarea 3.1: Mejorar PDF imprimible

- Archivos: `src/app/globals.css` (reglas `@media print`), `ReclutadorView.tsx`.
- Cambio: saltos de página, ocultar menú y footer, mostrar URLs al lado de los enlaces.
- Verificación: imprimir a PDF en Chrome y revisar A4.

### Tarea 3.2: Código QR en la versión impresa

- Archivos: `ReclutadorView.tsx`, posible imagen estática en `public/`.
- Cambio: mostrar un QR pequeño solo en impresión que enlace a `/reclutador`.
- Verificación: escanear el QR desde el PDF impreso.

## Fase 4: botón flotante

### Tarea 4.1: Etiqueta visible del botón

- Archivos: `src/features/ask-ai/components/ask-ai/AskAILauncher.tsx`.
- Cambio: mostrar texto corto al pasar el mouse o al enfocar el botón.
- Verificación: teclado y lector de pantalla.

### Tarea 4.2: Opción para ocultar o mover el botón

- Archivos: `AskAILauncher.tsx`, store de Ask AI si existe.
- Cambio: guardar preferencia en `localStorage` y ofrecer un control pequeño.
- Verificación: recargar la página y comprobar que se respeta la preferencia.

### Tarea 4.3: Carga diferida del panel de chat

- Archivos: `src/features/ask-ai/components/ask-ai/AskAICopilotShell.tsx`.
- Cambio: cargar el panel solo cuando se abre por primera vez.
- Verificación: medir el tamaño del bundle y el tiempo de carga inicial.

### Tarea 4.4: Accesibilidad del botón

- Archivos: `AskAILauncher.tsx`, panel de chat.
- Cambio: atajo de teclado, `aria-expanded`, trampa de foco y cierre con Escape.
- Verificación: pruebas con teclado y axe.

## Fase 5: verificación final

- Ejecutar `npm run typecheck`.
- Ejecutar `npm run lint`.
- Ejecutar tests afectados.
- Ejecutar Lighthouse en `/reclutador`.
- Revisar en móvil y en impresión.

## Notas

- No inventar datos.
- No agregar dependencias nuevas.
- No tocar `server/`.
- Hacer commits pequeños por fase.