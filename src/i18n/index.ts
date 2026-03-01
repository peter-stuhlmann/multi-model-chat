import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import de from './locales/de.json';
import en from './locales/en.json';
import fr from './locales/fr.json';
import nl from './locales/nl.json';
import it from './locales/it.json';
import es from './locales/es.json';
import tr from './locales/tr.json';
import zh from './locales/zh.json';
import ru from './locales/ru.json';
import ar from './locales/ar.json';
import he from './locales/he.json';

export const RTL_LANGUAGES = ['ar', 'he'];

export function isRTL(lang: string): boolean {
  return RTL_LANGUAGES.includes(lang);
}

i18n.use(initReactI18next).init({
  resources: {
    de: { translation: de },
    en: { translation: en },
    fr: { translation: fr },
    nl: { translation: nl },
    it: { translation: it },
    es: { translation: es },
    tr: { translation: tr },
    zh: { translation: zh },
    ru: { translation: ru },
    ar: { translation: ar },
    he: { translation: he },
  },
  lng: 'de',
  fallbackLng: 'de',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
