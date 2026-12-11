import { useState } from 'react'
import { api, message } from '../api.js'

export const NAME_MISSING = 'Wpisz nazwę w co najmniej jednym języku.'

// add a type without leaving the work form
// no <form>: it sits inside the work form, so enter is handled here
export default function NewType({ onAdded }) {
  const [open, setOpen] = useState(false)
  const [names, setNames] = useState({ namePl: '', nameEn: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function add() {
    setError('')
    setBusy(true)
    try {
      const type = await api('types', { method: 'POST', body: names })
      setOpen(false)
      setNames({ namePl: '', nameEn: '' })
      onAdded(type)
    } catch (err) {
      setError(err.message === 'VALIDATION' ? NAME_MISSING : message(err))
    }
    setBusy(false)
  }

  // enter = add the type, not save the work
  function enter(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      add()
    }
  }

  function close() {
    setOpen(false)
    setError('')
  }

  if (!open) {
    return (
      <p>
        <button type="button" className="link" onClick={() => setOpen(true)}>
          Dodaj nowy typ
        </button>
      </p>
    )
  }

  return (
    <fieldset>
      <legend>Nowy typ</legend>
      <div className="new-type">
        <label>
          Nazwa PL
          <input
            value={names.namePl}
            onChange={(e) => setNames({ ...names, namePl: e.target.value })}
            onKeyDown={enter}
            maxLength={200}
          />
        </label>
        <label>
          Nazwa EN
          <input
            lang="en"
            value={names.nameEn}
            onChange={(e) => setNames({ ...names, nameEn: e.target.value })}
            onKeyDown={enter}
            maxLength={200}
          />
        </label>
        <button type="button" onClick={add} disabled={busy}>
          Dodaj
        </button>
        <button type="button" className="link" onClick={close}>
          Anuluj
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </fieldset>
  )
}
