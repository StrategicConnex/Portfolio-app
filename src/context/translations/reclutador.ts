import type { TranslationModule } from './index'

const es = {
  'reclutador.print': 'Imprimir / Guardar PDF',
  'reclutador.print_hint': 'Abre el diálogo de impresión del navegador',
  'reclutador.section.experience': 'Experiencia',
  'reclutador.section.certs': 'Certificaciones',
  'reclutador.section.stack': 'Stack',
  'reclutador.section.actions': 'Acciones',
  'reclutador.action.linkedin': 'Perfil de LinkedIn',
  'reclutador.action.linkedin.sub': 'linkedin.com/in/juanfpalacios',
  'reclutador.action.cv': 'Descargar CV (PDF)',
  'reclutador.action.cv.sub': 'CV-JuanFelipePalacios.pdf',
  'reclutador.action.credly': 'Credenciales en Credly',
  'reclutador.action.credly.sub': 'credly.com/users/juan-palacios',
  'reclutador.actions.external': '(abre en una pestaña nueva)',
} satisfies TranslationModule['es']

const en: TranslationModule['en'] = {
  'reclutador.print': 'Print / Save PDF',
  'reclutador.print_hint': 'Opens the browser print dialog',
  'reclutador.section.experience': 'Experience',
  'reclutador.section.certs': 'Certifications',
  'reclutador.section.stack': 'Stack',
  'reclutador.section.actions': 'Actions',
  'reclutador.action.linkedin': 'LinkedIn profile',
  'reclutador.action.linkedin.sub': 'linkedin.com/in/juanfpalacios',
  'reclutador.action.cv': 'Download CV (PDF)',
  'reclutador.action.cv.sub': 'CV-JuanFelipePalacios.pdf',
  'reclutador.action.credly': 'Credly badges',
  'reclutador.action.credly.sub': 'credly.com/users/juan-palacios',
  'reclutador.actions.external': '(opens in a new tab)',
}

export const reclutador = { es, en }
