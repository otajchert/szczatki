import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import pl from './locales/pl.json'

// language only from the url, no detector / storage
i18n.use(initReactI18next).init({
  resources: { pl: { translation: pl }, en: { translation: en } },
  lng: /^\/en(\/|$)/.test(window.location.pathname) ? 'en' : 'pl',
  fallbackLng: 'pl',
  initAsync: false,
  interpolation: { escapeValue: false },
})

export default i18n
