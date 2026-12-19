import type { TranslationModule } from './index'

const es = {
  'local.label': 'Neuquén · Vaca Muerta',
  'local.title': 'Servicios IT/OT en',
  'local.highlight': 'Neuquén',
  'local.intro':
    'Trabajo con plantas industriales, operadoras y empresas de servicios en Neuquén y la cuenca de Vaca Muerta. Cada servicio se basa en estándares públicos y en más de 20 años de experiencia en Oil & Gas.',
  'local.service.audit.title': 'Auditoría de Seguridad OT/IT',
  'local.service.audit.desc':
    'Revisión de la postura de seguridad de la planta: inventario de activos, brechas frente a IEC 62443 y NIST CSF, y prioridades claras de remediación.',
  'local.service.siem.title': 'Implementación SIEM',
  'local.service.siem.desc':
    'Diseño e implementación de monitoreo con Security Onion para detectar eventos en redes IT y OT, con reglas y alertas alineadas a la operación.',
  'local.service.purdue.title': 'Diseño de Arquitectura Purdue',
  'local.service.purdue.desc':
    'Segmentación por zonas y conduits entre niveles IT y OT, firewalls industriales y control de accesos remotos.',
  'local.service.consulting.title': 'Consultoría IEC 62443 / NIST',
  'local.service.consulting.desc':
    'Acompañamiento en políticas, matriz de riesgos, gestión de cambios y respuesta a incidentes para infraestructura crítica.',
  'local.links.title': 'Explora el material',
  'local.links.resources': 'Biblioteca IT/OT con guías y plantillas',
  'local.links.security': 'Volumen IV · Ciberseguridad Industrial',
  'local.links.ot': 'Volumen II · Tecnología de Operaciones (OT)',
  'local.links.integration': 'Volumen III · Integración IT/OT',
  'local.links.stats': 'Estadísticas de descargas de la biblioteca',
  'local.links.map': 'Mapa global de ciberataques en tiempo real',
  'local.links.contact': 'Conversemos sobre tu planta',
  'local.note':
    'Atención remota desde Neuquén y en sitio en la cuenca neuquina. Sin calle ni teléfono publicados a propósito: el primer contacto es por el formulario o LinkedIn.',
} satisfies TranslationModule['es']

const en: TranslationModule['en'] = {
  'local.label': 'Neuquén · Vaca Muerta',
  'local.title': 'IT/OT services in',
  'local.highlight': 'Neuquén',
  'local.intro':
    'I work with industrial plants, operators and service companies in Neuquén and the Vaca Muerta basin. Every service is based on public standards and more than 20 years of Oil & Gas experience.',
  'local.service.audit.title': 'OT/IT Security Audit',
  'local.service.audit.desc':
    'Review of the plant security posture: asset inventory, gaps against IEC 62443 and NIST CSF, and clear remediation priorities.',
  'local.service.siem.title': 'SIEM Implementation',
  'local.service.siem.desc':
    'Design and implementation of monitoring with Security Onion to detect events on IT and OT networks, with rules and alerts aligned to operations.',
  'local.service.purdue.title': 'Purdue Architecture Design',
  'local.service.purdue.desc':
    'Zone and conduit segmentation between IT and OT levels, industrial firewalls and remote access control.',
  'local.service.consulting.title': 'IEC 62443 / NIST Consulting',
  'local.service.consulting.desc':
    'Support for policies, risk matrix, change management and incident response for critical infrastructure.',
  'local.links.title': 'Explore the material',
  'local.links.resources': 'IT/OT library with guides and templates',
  'local.links.security': 'Volume IV · Industrial Cybersecurity',
  'local.links.ot': 'Volume II · Operational Technology (OT)',
  'local.links.integration': 'Volume III · IT/OT Integration',
  'local.links.stats': 'Library download statistics',
  'local.links.map': 'Global real-time cyber attack map',
  'local.links.contact': 'Let us talk about your plant',
  'local.note':
    'Remote work from Neuquén and on-site work in the Neuquén basin. No street or phone is published on purpose: first contact is through the form or LinkedIn.',
}

export const local = { es, en }
