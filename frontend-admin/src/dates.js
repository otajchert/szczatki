// "2026-03-12" -> local date, no time zone shift
function day(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const FORMAT = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', year: 'numeric' })

// 12–24 marca 2026
export function dates(start, end) {
  return end ? FORMAT.formatRange(day(start), day(end)) : FORMAT.format(day(start))
}

// events come sorted from the backend: current first, then past
export function splitPast(events) {
  return [events.filter((e) => e.status !== 'PAST'), events.filter((e) => e.status === 'PAST')]
}

export const STATUS = { ONGOING: 'trwa', UPCOMING: 'nadchodzące', PAST: 'minione' }
