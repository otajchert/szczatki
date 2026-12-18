function day(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const FORMAT = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', year: 'numeric' })

export function dates(start, end) {
  return end ? FORMAT.formatRange(day(start), day(end)) : FORMAT.format(day(start))
}

export function splitPast(events) {
  return [events.filter((e) => e.status !== 'PAST'), events.filter((e) => e.status === 'PAST')]
}

export const STATUS = { ONGOING: 'trwa', UPCOMING: 'nadchodzące', PAST: 'minione' }
