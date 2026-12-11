// "a · b", empty parts left out
export function line(...parts) {
  return parts.filter(Boolean).join(' · ')
}

// "2026-03-12" -> local date, no time zone shift
function day(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const LOCALES = { pl: 'pl', en: 'en-GB' }

// 12–24 marca 2026 / 12 – 24 March 2026
export function dates(start, end, lang) {
  const f = new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' })
  return end ? f.formatRange(day(start), day(end)) : f.format(day(start))
}
