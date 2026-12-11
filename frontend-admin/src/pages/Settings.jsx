import { useEffect, useState } from 'react'
import { api, message, SAVED } from '../api.js'

const MAX_LINKS = 8
const TOO_LONG = 'Tekst jest za długi.'

function toForm(s) {
  return {
    address: s.address || '',
    email: s.email || '',
    socials: s.socials.map((l) => ({ label: l.label || '', url: l.url })),
    privacyNotePl: s.privacyNotePl || '',
    privacyNoteEn: s.privacyNoteEn || '',
  }
}

export default function Settings() {
  const [form, setForm] = useState(null)
  const [fields, setFields] = useState([])
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('settings')
      .then((s) => setForm(toForm(s)))
      .catch((err) => setError(message(err)))
  }, [])

  function set(name) {
    return (e) => setForm((f) => ({ ...f, [name]: e.target.value }))
  }

  function setLink(i, key) {
    return (e) =>
      setForm((f) => ({ ...f, socials: f.socials.map((l, j) => (j === i ? { ...l, [key]: e.target.value } : l)) }))
  }

  function addLink() {
    setForm((f) => ({ ...f, socials: [...f.socials, { label: '', url: '' }] }))
  }

  function removeLink(i) {
    setForm((f) => ({ ...f, socials: f.socials.filter((_, j) => j !== i) }))
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setFields([])
    setError('')
    setSaved(false)
    try {
      setForm(toForm(await api('settings', { method: 'PUT', body: form })))
      setSaved(true)
    } catch (err) {
      if (err.message === 'VALIDATION' && err.fields.length) setFields(err.fields)
      else setError(message(err))
    }
    setBusy(false)
  }

  if (!form) {
    return error ? <p role="alert" className="error">{error}</p> : null
  }

  return (
    <>
      <h1>Ustawienia</h1>
      <p className="hint">Widać je w stopce każdej strony i w części „Kontakt” na stronie O nas.</p>
      <form onSubmit={submit} noValidate>
        <label>
          Adres
          <textarea rows={3} value={form.address} onChange={set('address')} maxLength={500} />
        </label>
        {fields.includes('address') && <p className="error">{TOO_LONG}</p>}

        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} maxLength={200} />
        </label>
        {fields.includes('email') && <p className="error">Niepoprawny adres email.</p>}

        <fieldset className="stack">
          <legend>Linki społecznościowe</legend>
          {form.socials.map((l, i) => (
            <div className="link-row" key={i}>
              <label>
                Nazwa
                <input value={l.label} onChange={setLink(i, 'label')} maxLength={50} />
              </label>
              <label>
                Adres
                <input type="url" value={l.url} onChange={setLink(i, 'url')} maxLength={500} />
              </label>
              <button type="button" className="link" aria-label="Usuń link" title="Usuń link" onClick={() => removeLink(i)}>
                ×
              </button>
            </div>
          ))}
          {form.socials.length < MAX_LINKS ? (
            <button type="button" className="link" onClick={addLink}>
              Dodaj link
            </button>
          ) : (
            <p className="hint">Maksymalnie 8 linków.</p>
          )}
          {fields.includes('socials') && <p className="error">Link musi zaczynać się od http:// lub https://</p>}
        </fieldset>

        <label>
          Informacja o prywatności (PL)
          <textarea
            rows={3}
            value={form.privacyNotePl}
            onChange={set('privacyNotePl')}
            maxLength={1000}
            aria-describedby="privacy-hint"
          />
        </label>
        <label>
          Informacja o prywatności (EN)
          <textarea lang="en" rows={3} value={form.privacyNoteEn} onChange={set('privacyNoteEn')} maxLength={1000} />
        </label>
        <p id="privacy-hint" className="hint">
          Np. „Ta strona nie używa plików cookie i nie zbiera danych o odwiedzających.” / „This site uses no cookies and
          collects no data about visitors.”
        </p>
        {fields.includes('privacyNote') && <p className="error">{TOO_LONG}</p>}

        {error && <p role="alert" className="error">{error}</p>}
        {saved && <p role="status" className="notice">{SAVED}</p>}
        <div className="buttons">
          <button disabled={busy}>Zapisz</button>
        </div>
      </form>
    </>
  )
}
