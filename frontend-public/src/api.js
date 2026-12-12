// public api, no login needed
export async function getJson(path) {
  const res = await fetch('/api/' + path)
  if (res.ok) return res.json()
  const { error } = await res.json().catch(() => ({}))
  throw new Error(error || 'UNKNOWN')
}

// all three sizes, the browser picks by screen (and sizes=)
export function srcSet(img) {
  return `${img.w400} 400w, ${img.w1200} 1200w, ${img.w2000} 2000w`
}

const SUFFIX = { pl: 'Pl', en: 'En' }

// text in the visitor's language, else the other one -> [text, its lang]
export function pick(obj, field, lang) {
  const other = lang === 'pl' ? 'en' : 'pl'
  if (obj[field + SUFFIX[lang]]) return [obj[field + SUFFIX[lang]], lang]
  if (obj[field + SUFFIX[other]]) return [obj[field + SUFFIX[other]], other]
  return ['', lang]
}
