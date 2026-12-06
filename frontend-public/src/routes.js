import { useLocation } from 'react-router'

export const LANGS = ['pl', 'en']

// url section names per language
export const SECTIONS = {
  events: { pl: 'wydarzenia', en: 'events' },
  gallery: { pl: 'galeria', en: 'gallery' },
  about: { pl: 'o-nas', en: 'about' },
}

export function sectionPath(lang, section, slug) {
  const base = `/${lang}/${SECTIONS[section][lang]}`
  return slug ? `${base}/${encodeURIComponent(slug)}` : base
}

// same page in the other language, keeps slug + query
export function switchLangPath({ pathname, search, hash }, to) {
  const parts = pathname.split('/')
  const from = parts[1]
  if (!LANGS.includes(from)) return `/${to}`
  const section = Object.keys(SECTIONS).find((s) => SECTIONS[s][from] === parts[2])
  if (section) parts[2] = SECTIONS[section][to]
  parts[1] = to
  return parts.join('/') + search + hash
}

export function useLang() {
  const first = useLocation().pathname.split('/')[1]
  return LANGS.includes(first) ? first : 'pl'
}
