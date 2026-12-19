import type { TranslationModule } from './index'

const es = {
  'footer.cookie_prefs': 'Cookies',
  'footer.nav_label': 'Enlaces del pie',
  'footer.visits': 'Visitas',
  'footer.chat_uses': 'Usos del chat',
} satisfies TranslationModule['es']

const en: TranslationModule['en'] = {
  'footer.cookie_prefs': 'Cookie settings',
  'footer.nav_label': 'Footer links',
  'footer.visits': 'Visits',
  'footer.chat_uses': 'Chat uses',
}

export const footer = { es, en }
