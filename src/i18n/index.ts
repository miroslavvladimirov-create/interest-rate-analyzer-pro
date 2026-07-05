import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import bgTranslation from './locales/bg.json';
import enTranslation from './locales/en.json';

const resources = {
  bg: { translation: bgTranslation },
  en: { translation: enTranslation },
};

// Check if user has a language preference saved
const savedLanguage = localStorage.getItem('app_language') || 'bg';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLanguage,
    fallbackLng: 'bg',
    interpolation: {
      escapeValue: false, // React already safes from xss
    },
  });

export default i18n;
