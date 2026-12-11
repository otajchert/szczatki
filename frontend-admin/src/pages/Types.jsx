import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, message, SAVED } from '../api.js'
import { NAME_MISSING } from '../components/NewType.jsx'
import { dates, splitPast } from '../dates.js'

export default function Types() {
  const [types, setTypes] = useState(null)
  const [works, setWorks] = useState(null)
  const [events, setEvents] = useState([])
  // '' = all works, else only works of that event
  const [eventId, setEventId] = useState('')
  // types with their works listed below
  const [open, setOpen] = useState([])
  // null = nothing open, 'new' = add form, id = editing that type
  const [editing, setEditing] = useState(null)
  const [names, setNames] = useState({ namePl: '', nameEn: '' })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  function load() {
    api('types')
      .then(setTypes)
      .catch((err) => setError(message(err)))
  }

  useEffect(() => {
    load()
    api('works')
      .then(setWorks)
      .catch((err) => setError(message(err)))
    api('events')
      .then(setEvents)
      .catch((err) => setError(message(err)))
  }, [])

  function worksOf(type) {
    return works.filter((w) => w.typeId === type.id && (!eventId || w.eventIds.includes(eventId)))
  }

  function toggle(id) {
    setOpen((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
  }

  function edit(type) {
    setEditing(type ? type.id : 'new')
    setNames({ namePl: type?.namePl || '', nameEn: type?.nameEn || '' })
    setError('')
    setSaved(false)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    try {
      if (editing === 'new') await api('types', { method: 'POST', body: names })
      else await api(`types/${editing}`, { method: 'PUT', body: names })
      setEditing(null)
      setSaved(true)
      load()
    } catch (err) {
      setError(err.message === 'VALIDATION' ? NAME_MISSING : message(err))
    }
  }

  async function remove(t) {
    if (!window.confirm(`Usunąć typ „${t.namePl || t.nameEn}”?`)) return
    setError('')
    setSaved(false)
    try {
      await api(`types/${t.id}`, { method: 'DELETE' })
    } catch (err) {
      setError(message(err))
    }
    load()
  }

  const [current, past] = splitPast(events)

  function eventOption(ev) {
    return (
      <option key={ev.id} value={ev.id}>
        {ev.titlePl || ev.titleEn} ({dates(ev.startDate, ev.endDate)})
      </option>
    )
  }

  const form = (
    <form className="inline" onSubmit={save}>
      <label>
        Nazwa PL
        <input value={names.namePl} onChange={(e) => setNames({ ...names, namePl: e.target.value })} maxLength={200} />
      </label>
      <label>
        Nazwa EN
        <input
          lang="en"
          value={names.nameEn}
          onChange={(e) => setNames({ ...names, nameEn: e.target.value })}
          maxLength={200}
        />
      </label>
      <button>{editing === 'new' ? 'Dodaj' : 'Zapisz'}</button>
      <button type="button" className="link" onClick={() => setEditing(null)}>
        Anuluj
      </button>
    </form>
  )

  return (
    <>
      <h1>Typy prac</h1>
      {editing === 'new' ? (
        form
      ) : (
        <p>
          <button type="button" onClick={() => edit(null)}>
            Dodaj typ
          </button>
        </p>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status" className="notice">{SAVED}</p>}
      {types?.length === 0 && <p>Nie ma jeszcze typów.</p>}
      {types?.length > 0 && works && (
        <>
          {events.length > 0 && (
            <label className="filter">
              Wydarzenie
              <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                <option value="">wszystkie prace</option>
                {current.map(eventOption)}
                {past.length > 0 && <optgroup label="Archiwum">{past.map(eventOption)}</optgroup>}
              </select>
            </label>
          )}
          <table className="list">
            <thead>
              <tr>
                <th>Nazwa PL</th>
                <th>Nazwa EN</th>
                <th>Prace</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {types.map((t) => {
                const list = worksOf(t)
                const isOpen = open.includes(t.id)
                return (
                  <Fragment key={t.id}>
                    {editing === t.id ? (
                      <tr>
                        <td colSpan={4}>{form}</td>
                      </tr>
                    ) : (
                      <tr>
                        <td>
                          <button type="button" className="link" aria-expanded={isOpen} onClick={() => toggle(t.id)}>
                            {isOpen ? '▾' : '▸'} {t.namePl || t.nameEn}
                          </button>
                        </td>
                        <td lang="en">{t.nameEn}</td>
                        <td>{list.length}</td>
                        <td className="actions">
                          <button type="button" className="link" onClick={() => edit(t)}>
                            Edytuj
                          </button>
                          {t.workCount === 0 && (
                            <button type="button" className="link" onClick={() => remove(t)}>
                              Usuń
                            </button>
                          )}
                        </td>
                      </tr>
                    )}
                    {isOpen && (
                      <tr className="sub">
                        <td colSpan={4}>
                          {list.length === 0 && <span className="hint">Brak prac.</span>}
                          {list.length > 0 && (
                            <ul>
                              {list.map((w) => (
                                <li key={w.id}>
                                  <Link to={`/prace/${w.id}`}>{w.titlePl || w.titleEn}</Link> {w.year}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
