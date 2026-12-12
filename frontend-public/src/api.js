// public api, no login needed
export async function getJson(path) {
  const res = await fetch('/api/' + path)
  if (res.ok) return res.json()
  const { error } = await res.json().catch(() => ({}))
  throw new Error(error || 'UNKNOWN')
}

// all three sizes, the browser picks by screen (and sizes=)
// with their real widths: a photo smaller than 2000 px isn't enlarged, so its "2000" file is
// as wide as the original; claiming 2000 made the browser show a reused file too small
export function srcSet(img) {
  const files = [
    [img.w400, 400],
    [img.w1200, 1200],
    [img.w2000, 2000],
  ].map(([url, w]) => [url, Math.min(w, img.width)])
  // the same width twice: the smaller file is enough
  return files
    .filter(([, w], i) => i === 0 || w > files[i - 1][1])
    .map(([url, w]) => `${url} ${w}w`)
    .join(', ')
}

const SUFFIX = { pl: 'Pl', en: 'En' }

// text in the visitor's language, else the other one -> [text, its lang]
export function pick(obj, field, lang) {
  const other = lang === 'pl' ? 'en' : 'pl'
  if (obj[field + SUFFIX[lang]]) return [obj[field + SUFFIX[lang]], lang]
  if (obj[field + SUFFIX[other]]) return [obj[field + SUFFIX[other]], other]
  return ['', lang]
}
