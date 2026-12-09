import { useEffect, useState } from 'react'
import { api, message, SAVED } from '../api.js'

// authors get added in the work form
export default function Authors() {
  const [authors, setAuthors] = useState(null)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  function load() {
    api('authors')
      .then(setAuthors)
      .catch((err) => setError(message(err)))
  }

  useEffect(load, [])

  function edit(a) {
    setEditing(a.id)
    setName(a.name)
    setError('')
    setSaved(false)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    try {
      await api(`authors/${editing}`, { method: 'PUT', body: { name } })
      setEditing(null)
      setSaved(true)
      load()
    } catch (err) {
      setError(message(err))
    }
  }

  async function remove(a) {
    if (!window.confirm(`Usunąć autora „${a.name}”?`)) return
    setError('')
    setSaved(false)
    try {
      await api(`authors/${a.id}`, { method: 'DELETE' })
    } catch (err) {
      setError(message(err))
    }
    load()
  }

  return (
    <>
      <h1>Autorzy</h1>
      <p className="hint">Nowych autorów dodajesz w formularzu pracy.</p>
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status" className="notice">{SAVED}</p>}
      {authors?.length === 0 && <p>Nie ma jeszcze autorów.</p>}
      {authors?.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th>Imię i nazwisko</th>
              <th>Prace</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {authors.map((a) =>
              editing === a.id ? (
                <tr key={a.id}>
                  <td colSpan={3}>
                    <form className="inline" onSubmit={save}>
                      <label>
                        Nowa nazwa
                        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
                      </label>
                      <button>Zapisz</button>
                      <button type="button" className="link" onClick={() => setEditing(null)}>
                        Anuluj
                      </button>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.workCount}</td>
                  <td className="actions">
                    <button type="button" className="link" onClick={() => edit(a)}>
                      Zmień nazwę
                    </button>
                    {a.workCount === 0 && (
                      <button type="button" className="link" onClick={() => remove(a)}>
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
