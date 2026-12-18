export async function getJson(path) {
  const res = await fetch('/api/' + path)
  if (res.ok) return res.json()
  const { error } = await res.json().catch(() => ({}))
  throw new Error(error || 'UNKNOWN')
}

export function srcSet(img) {
  const files = [
    [img.w400, 400],
    [img.w1200, 1200],
    [img.w2000, 2000],
  ].map(([url, w]) => [url, Math.min(w, img.width)])
  return files
    .filter(([, w], i) => i === 0 || w > files[i - 1][1])
    .map(([url, w]) => `${url} ${w}w`)
    .join(', ')
}

const SUFFIX = { pl: 'Pl', en: 'En' }

export function pick(obj, field, lang) {
  const other = lang === 'pl' ? 'en' : 'pl'
  if (obj[field + SUFFIX[lang]]) return [obj[field + SUFFIX[lang]], lang]
  if (obj[field + SUFFIX[other]]) return [obj[field + SUFFIX[other]], other]
  return ['', lang]
}
