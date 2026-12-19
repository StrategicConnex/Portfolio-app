/**
 * Eventos de seguridad estructurados (Fase 2).
 *
 * Un solo punto de entrada — `emitSecurityEvent()` — enruta los eventos a un
 * transport inyectable (tests) o al transport por defecto: una línea JSON
 * estructurada en stderr/stdout que el pipeline de logs del host (Vercel)
 * drena. Sin SaaS de errores: el pipeline de logs del host es el sink
 * (ADR-002). Cero dependencias nuevas.
 *
 * Códigos estables (sin PII cruda ni tokens):
 *   - `security_rate_limited`  denegación de rate limit.
 *   - `panel_login_failed`     fallo de autenticación del panel.
 *   - `csp_violation`          reporte CSP válido recibido.
 *   - `csp_report_dropped`     reporte CSP descartado (rate limit, content-type,
 *                              tamaño, JSON malformado, sin objeto `csp-report`).
 *   - `storage_unavailable`    backend de almacenamiento (Redis) no responde.
 *
 * La emisión vive en los límites de orquestación (route handlers), nunca en
 * los seams puros: rate-limit, download-stats y panel-auth siguen siendo
 * puros salvo la llamada explícita al emisor.
 */
export type SecurityEventCode =
  | 'security_rate_limited'
  | 'panel_login_failed'
  | 'csp_violation'
  | 'csp_report_dropped'
  | 'storage_unavailable'

export interface SecurityEventProps {
  [key: string]: unknown
}

export interface SecurityEventTransport {
  emit(code: SecurityEventCode, props: SecurityEventProps): void
}

let transport: SecurityEventTransport | null = null

/** Inyecta un transport para tests (o `null` para restaurar el default). */
export function setSecurityEventTransport(next: SecurityEventTransport | null): void {
  transport = next
}

// Aliases para tolerar variantes de nombre.
export const setSecurityEventsTransport = setSecurityEventTransport
export const setSecurityEventsTransportForTests = setSecurityEventTransport

function defaultEmit(code: SecurityEventCode, props: SecurityEventProps): void {
  // Línea JSON estructurada en stdout — sink nativo serverless. El host
  // (Vercel) la drena al pipeline de logs del proyecto.
  console.warn(JSON.stringify({ event: 'security_event', code, ts: Date.now(), ...props }))
}

/** Emite un evento de seguridad a través del transport activo. */
export function emitSecurityEvent(code: SecurityEventCode, props: SecurityEventProps = {}): void {
  if (transport) {
    try {
      transport.emit(code, props)
      return
    } catch {
      // Un transport roto en tests no debe romper la request — cae al default.
    }
  }
  defaultEmit(code, props)
}

// Aliases para tolerar variantes de nombre.
export const logSecurityEvent = emitSecurityEvent
export const emitSecurityEvents = emitSecurityEvent
export const securityEvent = emitSecurityEvent