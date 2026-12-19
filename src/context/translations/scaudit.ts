import type { TranslationModule } from './index'

/**
 * Copy de la sección "PRODUCTOS SAAS": StrategicAudit Pro (SaaS) y
 * SC-Sentinel (proyecto personal).
 *
 * Fuentes de verdad:
 *   · https://scaudit.vercel.app/disclaimer (actualizado 2026-11-01)
 *     → copiloto SSE, OpenAPI 1.1.0, RUM propio, caché semántica, panel de uso
 *   · https://scaudit.vercel.app/mitre-coverage y /openapi.json (2026-10-21)
 *     → 23 técnicas, 7/14 tácticas, 46 herramientas, 10 endpoints, 60 req/min
 *   · https://sc-sentinel.vercel.app (v0.1.17)
 *     → motor Rust, 9 reglas, 4 protocolos OT, NetFlow/IPFIX, privacidad
 *
 * No prometer SOC 2 / PCI DSS: la hoja de ruta los fecha en 2026-11-28 y
 * 2026-12-14. Cualquier cambio de cifras acá debe re-verificarse en vivo.
 */
const es = {
  'scaudit.label': 'PRODUCTOS SAAS',
  'scaudit.title': 'StrategicAudit',
  'scaudit.highlight': 'Pro',
  'scaudit.description':
    'Plataforma SaaS de inteligencia de infraestructura cibernética: descubrimiento continuo de activos expuestos, escaneo DNS/TLS/OSINT/email y hallazgos mapeados a MITRE ATT&CK. Suma un copiloto IA con streaming SSE, citas verificadas y planes de remediación, alertas SIEM multi-canal, reportes PDF white-label, RUM propio con Core Web Vitals y una API REST v1 (OpenAPI 1.1.0) para CI/CD. Hoy en beta pública, con hoja de ruta fechada y publicada.',
  'scaudit.status.live': 'En vivo · Producción · Beta',
  'scaudit.img.alt':
    'Panel de StrategicAudit Pro con la cobertura MITRE ATT&CK por táctica, el inventario de activos descubiertos y los hallazgos de superficie de ataque.',
  'scaudit.feat.discovery.name': 'Descubrimiento Continuo',
  'scaudit.feat.discovery.desc':
    'DNS brute force, Certificate Transparency y shadow assets, cada 6 h.',
  'scaudit.feat.mitre.name': 'MITRE ATT&CK',
  'scaudit.feat.mitre.desc':
    '23 técnicas sobre 7 de 14 tácticas Enterprise: 46 herramientas.',
  'scaudit.feat.api.name': 'API REST v1',
  'scaudit.feat.api.desc':
    '10 endpoints con Bearer sa_live_*, scopes, rate limit IETF y OpenAPI 1.1.0.',
  'scaudit.feat.siem.name': 'Alertas SIEM',
  'scaudit.feat.siem.desc':
    '7 reglas hacia Slack, PagerDuty, Splunk y email, con heartbeat.',
  'scaudit.feat.ai.name': 'Copiloto IA',
  'scaudit.feat.ai.desc':
    'Streaming SSE con Stop real, citas verificadas, plan de remediación y memoria aislada por proyecto.',
  'scaudit.feat.reports.name': 'Reportes PDF',
  'scaudit.feat.reports.desc':
    'PDF white-label con logo, colores y hallazgos por severidad.',
  'scaudit.feat.defense.name': 'Hardening',
  'scaudit.feat.defense.desc':
    'RLS, CSP con nonce, rate limit fail-closed, egress-guard anti-SSRF y caché semántica por tenant.',
  'scaudit.feat.pwa.name': 'RUM + PWA',
  'scaudit.feat.pwa.desc':
    'Core Web Vitals en campo con atribución del LCP, PWA instalable y push para alertas críticas.',
  'scaudit.metrics.title': 'CAPACIDAD VERIFICADA · NOVIEMBRE 2026',
  'scaudit.metrics.source': 'scaudit.vercel.app',
  'scaudit.cta.badge': 'BETA PÚBLICA · PRODUCCIÓN',
  'scaudit.cta.title': 'Auditá tu superficie de ataque con StrategicAudit Pro',
  'scaudit.cta.desc':
    'Accedé con magic link —sin contraseña—, sumá un dominio y obtené inventario de activos, hallazgos mapeados a MITRE, copiloto IA con citas verificadas y reportes PDF. La hoja de ruta con fechas está publicada en la plataforma.',
  'scaudit.cta.primary': 'Abrir SCAudit',
  'scaudit.cta.secondary': 'Ver hoja de ruta',

  'sentinel.label': 'PROYECTO PERSONAL',
  'sentinel.title': 'SC-Sentinel',
  'sentinel.highlight': 'Strategic Connex',
  'sentinel.description':
    'Monitoreo de red con motor determinista local en Rust. Inspecciona tráfico PCAP y NetFlow/IPFIX en tu red, detecta anomalías con 9 reglas explicables y despacha a la nube solo señales agregadas. Un copiloto de IA contextualiza los hechos verificables. Los paquetes crudos nunca salen de tu red.',
  'sentinel.status.live': 'En vivo · v0.1.17 · Open source',
  'sentinel.gallery.label': 'Capturas del dashboard de SC-Sentinel',
  'sentinel.shot.overview.label': 'Overview',
  'sentinel.shot.overview.alt':
    'Dashboard de SC-Sentinel, vista Overview: salud del agente de captura, colector NetFlow/IPFIX y protocolos OT, con datos de demostración.',
  'sentinel.shot.alerts.label': 'Alertas',
  'sentinel.shot.alerts.alt':
    'Vista de alertas y anomalías de SC-Sentinel: alertas de ejemplo con severidad, estado, regla y evidencia técnica.',
  'sentinel.shot.ot.label': 'Mapa OT',
  'sentinel.shot.ot.alt':
    'Vista OT de SC-Sentinel: mapa de activos industriales observados y protocolos Modbus y S7comm, con datos de demostración.',
  'sentinel.shot.hosts.label': 'Hosts',
  'sentinel.shot.hosts.alt':
    'Vista de hosts monitorizados de SC-Sentinel: lista de hosts, tráfico por ventana y alertas asociadas, con datos de demostración.',
  'sentinel.flow.title': 'ARQUITECTURA ZERO-RAW-PACKET',
  'sentinel.flow.local.title': 'Agente local · Rust',
  'sentinel.flow.local.desc':
    'Captura PCAP + NetFlow/IPFIX, 9 reglas deterministas, anonimización HMAC opcional y spool SQLite offline-first.',
  'sentinel.flow.cloud.title': 'Nube + Dashboard',
  'sentinel.flow.cloud.desc':
    'Recibe solo agregados y hashes. Dashboard de 10 vistas, mapa OT y copiloto IA con RAG de 24 h.',
  'sentinel.flow.note':
    'Datos Clase C (registros, setpoints y payloads) nunca salen de planta.',
  'sentinel.feat.motor.name': 'Motor determinista local',
  'sentinel.feat.motor.desc':
    '9 reglas explícitas para blacklist, escaneo de puertos, DNS anómalo, volumen y salud del enlace. Cada alerta explica el umbral y la evidencia.',
  'sentinel.feat.privacy.name': 'Privacidad Zero-Raw-Packet',
  'sentinel.feat.privacy.desc':
    'Los paquetes crudos y los datos Clase C quedan en el nodo local. A la nube solo viajan agregados y hashes HMAC.',
  'sentinel.feat.anon.name': 'Anonimización HMAC-SHA-256',
  'sentinel.feat.anon.desc':
    'Opcional y derivada en tu equipo. La clave vive local; la nube recibe host marks y conteos, no IPs reales.',
  'sentinel.feat.ai.name': 'Copiloto IA con fallback',
  'sentinel.feat.ai.desc':
    'Gemini 3.6 Flash con failover a OpenRouter y Groq. Explica patrones y sugiere pasos; no crea alertas ni decide.',
  'sentinel.feat.flows.name': 'NetFlow / IPFIX',
  'sentinel.feat.flows.desc':
    'Colector NetFlow v5/v9 e IPFIX que normaliza flujos de routers y switches en ventanas de 30 s.',
  'sentinel.feat.ot.name': 'Protocolos OT pasivos',
  'sentinel.feat.ot.desc':
    'Dissectores para Modbus/TCP, DNP3, IEC 60870-5-104 y Siemens S7comm, sin tocar PLCs ni RTUs.',
  'sentinel.feat.agent.name': 'Agente Windows y Linux',
  'sentinel.feat.agent.desc':
    'Servicio Windows con auto-start y recovery, instalador Linux con systemd y spool SQLite offline-first.',
  'sentinel.feat.dashboard.name': 'Dashboard y exportación',
  'sentinel.feat.dashboard.desc':
    '10 vistas, mapa de red OT, feed de alertas, exportación CSV/XLSX y demo pública sin instalar nada.',
  'sentinel.benefits.title': 'BENEFICIOS',
  'sentinel.benefits.1':
    'Visibilidad completa del tráfico sin entregar paquetes crudos a la nube.',
  'sentinel.benefits.2':
    'Detección determinista y explicable: cada alerta muestra regla, umbral y evidencia auditable.',
  'sentinel.benefits.3':
    'Cero intrusión OT: observación 100% pasiva (SPAN/TAP), sin handshakes ni escaneos a PLCs.',
  'sentinel.benefits.4':
    'Protección de datos Clase C: registros, setpoints y payloads quedan en el nodo local.',
  'sentinel.benefits.5':
    'Detección de cruce IT/OT con la regla ot_it_zone_crossing.',
  'sentinel.benefits.6':
    'Menos fatiga de alertas: la IA agrupa hallazgos relacionados y prioriza el triaje.',
  'sentinel.benefits.7':
    'Resiliencia: spool SQLite local y reintentos si se cae la conexión; el motor sigue operando sin IA.',
  'sentinel.benefits.8':
    'Anonimización opcional con HMAC-SHA-256 y clave local, sin exponer IPs reales.',
  'sentinel.benefits.9':
    'Cobertura IT + OT con NetFlow/IPFIX y 4 protocolos industriales.',
  'sentinel.benefits.10':
    'Operación simple: servicio Windows, instalador Linux, blacklist gestionada, sync por lotes y webhooks de seguridad.',
  'sentinel.metrics.title': 'CAPACIDAD VERIFICADA · v0.1.17',
  'sentinel.metrics.source': 'sc-sentinel.vercel.app',
  'sentinel.cta.badge': 'DEMO PÚBLICA · OPEN SOURCE',
  'sentinel.cta.title': 'Probá SC-Sentinel en la demo en vivo',
  'sentinel.cta.desc':
    'Explorá el dashboard con datos de ejemplo, revisá las novedades de la release o descargá el agente para Windows y Linux. Los paquetes crudos nunca llegan a la nube.',
  'sentinel.cta.primary': 'Abrir demo',
  'sentinel.cta.secondary': 'Ver SC-Sentinel',
} satisfies TranslationModule['es']

const en: TranslationModule['en'] = {
  'scaudit.label': 'SAAS PRODUCTS',
  'scaudit.title': 'StrategicAudit',
  'scaudit.highlight': 'Pro',
  'scaudit.description':
    'SaaS cyber infrastructure intelligence platform: continuous discovery of exposed assets, DNS/TLS/OSINT/email scanning, and findings mapped to MITRE ATT&CK. Adds an AI copilot with SSE streaming, verified citations and remediation plans, multi-channel SIEM alerts, white-label PDF reports, native RUM with Core Web Vitals, and a REST API v1 (OpenAPI 1.1.0) for CI/CD. Currently in public beta, with a dated roadmap published in the platform.',
  'scaudit.status.live': 'Live · Production · Beta',
  'scaudit.img.alt':
    'StrategicAudit Pro dashboard with MITRE ATT&CK coverage by tactic, the discovered asset inventory, and attack-surface findings.',
  'scaudit.feat.discovery.name': 'Continuous Discovery',
  'scaudit.feat.discovery.desc':
    'DNS brute force, Certificate Transparency and shadow assets, every 6 h.',
  'scaudit.feat.mitre.name': 'MITRE ATT&CK',
  'scaudit.feat.mitre.desc':
    '23 techniques across 7 of 14 Enterprise tactics: 46 tools.',
  'scaudit.feat.api.name': 'REST API v1',
  'scaudit.feat.api.desc':
    '10 endpoints with Bearer sa_live_* keys, scopes, IETF limits and OpenAPI 1.1.0.',
  'scaudit.feat.siem.name': 'SIEM Alerts',
  'scaudit.feat.siem.desc':
    '7 rules routed to Slack, PagerDuty, Splunk and email, with heartbeat.',
  'scaudit.feat.ai.name': 'AI Copilot',
  'scaudit.feat.ai.desc':
    'SSE streaming with real Stop, verified citations, remediation plan and per-project isolated memory.',
  'scaudit.feat.reports.name': 'PDF Reports',
  'scaudit.feat.reports.desc':
    'White-label PDF with logo, colors and findings by severity.',
  'scaudit.feat.defense.name': 'Hardening',
  'scaudit.feat.defense.desc':
    'RLS, CSP nonce, fail-closed rate limiting, SSRF egress guard and tenant-scoped semantic cache.',
  'scaudit.feat.pwa.name': 'RUM + PWA',
  'scaudit.feat.pwa.desc':
    'Field Core Web Vitals with LCP attribution, installable PWA and push for critical alerts.',
  'scaudit.metrics.title': 'VERIFIED CAPABILITY · NOVEMBER 2026',
  'scaudit.metrics.source': 'scaudit.vercel.app',
  'scaudit.cta.badge': 'PUBLIC BETA · PRODUCTION',
  'scaudit.cta.title': 'Audit your attack surface with StrategicAudit Pro',
  'scaudit.cta.desc':
    'Sign in with a magic link —no password—, add a domain, and get an asset inventory, MITRE-mapped findings, an AI copilot with verified citations and PDF reports. The dated roadmap is published in the platform.',
  'scaudit.cta.primary': 'Open SCAudit',
  'scaudit.cta.secondary': 'View roadmap',

  'sentinel.label': 'PERSONAL PROJECT',
  'sentinel.title': 'SC-Sentinel',
  'sentinel.highlight': 'Strategic Connex',
  'sentinel.description':
    'Network monitoring with a local deterministic engine in Rust. It inspects PCAP and NetFlow/IPFIX traffic on your network, detects anomalies with 9 explainable rules, and sends only aggregated signals to the cloud. An AI copilot contextualizes verifiable facts. Raw packets never leave your network.',
  'sentinel.status.live': 'Live · v0.1.17 · Open source',
  'sentinel.gallery.label': 'SC-Sentinel dashboard screenshots',
  'sentinel.shot.overview.label': 'Overview',
  'sentinel.shot.overview.alt':
    'SC-Sentinel dashboard, Overview view: capture agent health, NetFlow/IPFIX collector and OT protocols, with demo data.',
  'sentinel.shot.alerts.label': 'Alerts',
  'sentinel.shot.alerts.alt':
    'SC-Sentinel alerts and anomalies view: sample alerts with severity, status, rule and technical evidence.',
  'sentinel.shot.ot.label': 'OT map',
  'sentinel.shot.ot.alt':
    'SC-Sentinel OT view: map of observed industrial assets and Modbus and S7comm protocols, with demo data.',
  'sentinel.shot.hosts.label': 'Hosts',
  'sentinel.shot.hosts.alt':
    'SC-Sentinel monitored hosts view: host list, per-window traffic and related alerts, with demo data.',
  'sentinel.flow.title': 'ZERO-RAW-PACKET ARCHITECTURE',
  'sentinel.flow.local.title': 'Local agent · Rust',
  'sentinel.flow.local.desc':
    'PCAP capture + NetFlow/IPFIX, 9 deterministic rules, optional HMAC anonymization and offline-first SQLite spool.',
  'sentinel.flow.cloud.title': 'Cloud + Dashboard',
  'sentinel.flow.cloud.desc':
    'Receives only aggregates and hashes. 10-view dashboard, OT map and AI copilot with 24 h RAG.',
  'sentinel.flow.note':
    'Class C data (registers, setpoints and payloads) never leaves the plant.',
  'sentinel.feat.motor.name': 'Local deterministic engine',
  'sentinel.feat.motor.desc':
    '9 explicit rules for blacklist, port scan, DNS anomalies, volume and link health. Each alert explains the threshold and evidence.',
  'sentinel.feat.privacy.name': 'Zero-Raw-Packet privacy',
  'sentinel.feat.privacy.desc':
    'Raw packets and Class C data stay on the local node. Only aggregates and HMAC hashes travel to the cloud.',
  'sentinel.feat.anon.name': 'HMAC-SHA-256 anonymization',
  'sentinel.feat.anon.desc':
    'Optional and derived on your machine. The key stays local; the cloud receives host marks and counts, not real IPs.',
  'sentinel.feat.ai.name': 'AI copilot with fallback',
  'sentinel.feat.ai.desc':
    'Gemini 3.6 Flash with failover to OpenRouter and Groq. Explains patterns and suggests steps; it does not create alerts or decide.',
  'sentinel.feat.flows.name': 'NetFlow / IPFIX',
  'sentinel.feat.flows.desc':
    'NetFlow v5/v9 and IPFIX collector that normalizes router and switch flows into 30 s windows.',
  'sentinel.feat.ot.name': 'Passive OT protocols',
  'sentinel.feat.ot.desc':
    'Dissectors for Modbus/TCP, DNP3, IEC 60870-5-104 and Siemens S7comm, without touching PLCs or RTUs.',
  'sentinel.feat.agent.name': 'Windows and Linux agent',
  'sentinel.feat.agent.desc':
    'Windows service with auto-start and recovery, Linux installer with systemd and offline-first SQLite spool.',
  'sentinel.feat.dashboard.name': 'Dashboard and export',
  'sentinel.feat.dashboard.desc':
    '10 views, OT network map, alert feed, CSV/XLSX export and a public demo with no install.',
  'sentinel.benefits.title': 'BENEFITS',
  'sentinel.benefits.1':
    'Full traffic visibility without handing raw packets to the cloud.',
  'sentinel.benefits.2':
    'Deterministic, explainable detection: each alert shows the rule, threshold and auditable evidence.',
  'sentinel.benefits.3':
    'Zero OT intrusion: 100% passive observation (SPAN/TAP), with no handshakes or scans against PLCs.',
  'sentinel.benefits.4':
    'Class C data protection: registers, setpoints and payloads stay on the local node.',
  'sentinel.benefits.5':
    'IT/OT crossing detection with the ot_it_zone_crossing rule.',
  'sentinel.benefits.6':
    'Less alert fatigue: AI groups related findings and prioritizes triage.',
  'sentinel.benefits.7':
    'Resilience: local SQLite spool and retries when the link drops; the engine keeps running without AI.',
  'sentinel.benefits.8':
    'Optional HMAC-SHA-256 anonymization with a local key, without exposing real IPs.',
  'sentinel.benefits.9':
    'IT + OT coverage with NetFlow/IPFIX and 4 industrial protocols.',
  'sentinel.benefits.10':
    'Simple operation: Windows service, Linux installer, managed blacklist, batch sync and security webhooks.',
  'sentinel.metrics.title': 'VERIFIED CAPABILITY · v0.1.17',
  'sentinel.metrics.source': 'sc-sentinel.vercel.app',
  'sentinel.cta.badge': 'PUBLIC DEMO · OPEN SOURCE',
  'sentinel.cta.title': 'Try SC-Sentinel in the live demo',
  'sentinel.cta.desc':
    'Explore the dashboard with sample data, check the release notes or download the agent for Windows and Linux. Raw packets never reach the cloud.',
  'sentinel.cta.primary': 'Open demo',
  'sentinel.cta.secondary': 'View SC-Sentinel',
}

export const scaudit = { es, en }
