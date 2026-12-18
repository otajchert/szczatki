export function line(...parts) {
  return parts.filter(Boolean).join(' · ')
}

function day(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const LOCALES = { pl: 'pl', en: 'en-GB' }

export function dates(start, end, lang) {
  const f = new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric' })
  return end ? f.formatRange(day(start), day(end)) : f.format(day(start))
}
