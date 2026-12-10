// public api, no login needed
export async function getJson(path) {
  const res = await fetch('/api/' + path)
  if (res.ok) return res.json()
  const { error } = await res.json().catch(() => ({}))
  throw new Error(error || 'UNKNOWN')
}

const SUFFIX = { pl: 'Pl', en: 'En' }

// text in the visitor's language, else the other one -> [text, its lang]
export function pick(obj, field, lang) {
  const other = lang === 'pl' ? 'en' : 'pl'
  if (obj[field + SUFFIX[lang]]) return [obj[field + SUFFIX[lang]], lang]
  if (obj[field + SUFFIX[other]]) return [obj[field + SUFFIX[other]], other]
  return ['', lang]
}
