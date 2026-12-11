import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, message } from '../api.js'
import Missing from '../components/Missing.jsx'
import { dates, splitPast, STATUS } from '../dates.js'

export default function Events() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('events')
      .then(setEvents)
      .catch((err) => setError(message(err)))
  }, [])

  const [current, past] = splitPast(events || [])

  function row(e) {
    return (
      <tr key={e.id}>
        <td>{e.thumb ? <img src={e.thumb} alt="" className="thumb" loading="lazy" /> : '–'}</td>
        <td>
          <Link to={`/wydarzenia/${e.id}`}>{e.titlePl || e.titleEn}</Link>
          <Missing item={e} />
        </td>
        <td>{dates(e.startDate, e.endDate)}</td>
        <td>{STATUS[e.status]}</td>
      </tr>
    )
  }

  return (
    <>
      <h1>Wydarzenia</h1>
      <p>
        <Link to="/wydarzenia/nowe" className="button">
          Dodaj wydarzenie
        </Link>
      </p>
      {error && <p role="alert" className="error">{error}</p>}
      {events?.length === 0 && <p>Nie ma jeszcze wydarzeń.</p>}
      {events?.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th className="thumb-col">Plakat</th>
              <th>Tytuł</th>
              <th>Daty</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {current.map(row)}
            {past.length > 0 && (
              <tr className="group">
                <th colSpan={4}>Archiwum</th>
              </tr>
            )}
            {past.map(row)}
          </tbody>
        </table>
      )}
    </>
  )
}
