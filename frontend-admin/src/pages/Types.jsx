import { useEffect, useState } from 'react'
import { api, message, SAVED } from '../api.js'

const NAME_MISSING = 'Wpisz nazwę w co najmniej jednym języku.'

export default function Types() {
  const [types, setTypes] = useState(null)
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

  useEffect(load, [])

  function open(type) {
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
          <button type="button" onClick={() => open(null)}>
            Dodaj typ
          </button>
        </p>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status" className="notice">{SAVED}</p>}
      {types?.length === 0 && <p>Nie ma jeszcze typów.</p>}
      {types?.length > 0 && (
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
            {types.map((t) =>
              editing === t.id ? (
                <tr key={t.id}>
                  <td colSpan={4}>{form}</td>
                </tr>
              ) : (
                <tr key={t.id}>
                  <td>{t.namePl}</td>
                  <td lang="en">{t.nameEn}</td>
                  <td>{t.workCount}</td>
                  <td className="actions">
                    <button type="button" className="link" onClick={() => open(t)}>
                      Edytuj
                    </button>
                    {t.workCount === 0 && (
                      <button type="button" className="link" onClick={() => remove(t)}>
                        Usuń
                      </button>
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      )}
    </>
  )
}
