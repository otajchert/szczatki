import { useState } from 'react'
import { api, message } from '../api.js'

// photo description for screen readers, saved on its own
// no <form>: the poster one sits inside the event form, so enter is handled here
export default function AltFields({ image }) {
  const [alt, setAlt] = useState({ altPl: image.altPl || '', altEn: image.altEn || '' })
  // '' | 'saved' | error text
  const [state, setState] = useState('')

  function set(key) {
    return (e) => {
      setAlt({ ...alt, [key]: e.target.value })
      setState('')
    }
  }

  async function save() {
    try {
      const saved = await api(`images/${image.id}`, { method: 'PUT', body: alt })
      setAlt({ altPl: saved.altPl || '', altEn: saved.altEn || '' })
      setState('saved')
    } catch (err) {
      setState(err.message === 'VALIDATION' ? 'Opis jest za długi.' : message(err))
    }
  }

  function enter(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      save()
    }
  }

  return (
    <div className="alt">
      <label>
        Opis zdjęcia (PL)
        <input value={alt.altPl} onChange={set('altPl')} onKeyDown={enter} maxLength={300} />
      </label>
      <label>
        Opis zdjęcia (EN)
        <input lang="en" value={alt.altEn} onChange={set('altEn')} onKeyDown={enter} maxLength={300} />
      </label>
      <button type="button" className="link" onClick={save}>
        Zapisz opis
      </button>
      {state === 'saved' && (
        <span role="status" className="hint">
          Zapisano.
        </span>
      )}
      {state && state !== 'saved' && (
        <span role="alert" className="error">
          {state}
        </span>
      )}
    </div>
  )
}
