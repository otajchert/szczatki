import { useEffect, useRef, useState } from 'react'
import { api, message, SAVED } from '../api.js'
import MarkdownHelp from '../components/MarkdownHelp.jsx'

const MAX_BYTES = 25_000_000

const LANGS = [
  ['Pl', 'Polski'],
  ['En', 'English'],
]

function toForm(p) {
  return { contentPl: p.contentPl || '', contentEn: p.contentEn || '' }
}

function toAlt(photo) {
  return { altPl: photo?.altPl || '', altEn: photo?.altEn || '' }
}

export default function AboutUs() {
  const [text, setText] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [alt, setAlt] = useState(toAlt(null))
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const fileInput = useRef(null)
  const [lang, setLang] = useState('Pl')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('pages/about')
      .then((p) => {
        setText(toForm(p))
        setPhoto(p.photo)
        setAlt(toAlt(p.photo))
      })
      .catch((err) => setError(message(err)))
  }, [])

  function missing(l) {
    const other = l === 'Pl' ? 'En' : 'Pl'
    return !text['content' + l].trim() && text['content' + other].trim()
  }

  function choose(e) {
    const chosen = e.target.files[0]
    setError('')
    setSaved(false)
    if (!chosen) return
    if (chosen.size > MAX_BYTES) {
      setError(`${chosen.name}: ${message(new Error('IMAGE_TOO_LARGE'))}`)
      clearFile()
      return
    }
    setFile(chosen)
    setAlt(toAlt(null))
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result)
    reader.readAsDataURL(chosen)
  }

  function clearFile() {
    setFile(null)
    setPreview(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  async function removePhoto() {
    if (file) {
      clearFile()
      setAlt(toAlt(photo))
      return
    }
    if (!window.confirm('Usunąć zdjęcie?')) return
    setError('')
    try {
      await api('pages/about/photo', { method: 'DELETE' })
      setPhoto(null)
      setAlt(toAlt(null))
    } catch (err) {
      setError(message(err))
    }
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      setText(toForm(await api('pages/about', { method: 'PUT', body: text })))
      let current = photo
      if (file) {
        const body = new FormData()
        body.append('file', file)
        current = await api('pages/about/photo', { method: 'POST', body })
        clearFile()
      }
      if (current && (current.altPl || '') + '|' + (current.altEn || '') !== alt.altPl + '|' + alt.altEn) {
        current = await api(`images/${current.id}`, { method: 'PUT', body: alt })
      }
      setPhoto(current)
      setAlt(toAlt(current))
      setSaved(true)
    } catch (err) {
      setError(err.message === 'VALIDATION' ? 'Tekst albo opis zdjęcia jest za długi.' : message(err))
    }
    setBusy(false)
  }

  if (!text) {
    return error ? (
      <p role="alert" className="error">
        {error}
      </p>
    ) : null
  }

  const shown = preview || photo?.w400

  return (
    <>
      <h1>O nas</h1>
      <p>
        <a href="/pl/o-nas" target="_blank" rel="noreferrer">
          Zobacz na stronie
        </a>
      </p>
      <form onSubmit={save} className="wide">
        <div className="tabs">
          {LANGS.map(([l, label]) => (
            <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {label}
              {missing(l) && <span title="brak tłumaczenia"> ⚠</span>}
            </button>
          ))}
        </div>
        <div className="tab">
          <div className="tab-fields" lang={lang.toLowerCase()}>
            <label>
              Tekst
              <textarea
                rows={16}
                value={text['content' + lang]}
                onChange={(e) => setText({ ...text, ['content' + lang]: e.target.value })}
                maxLength={20000}
                aria-describedby="md-hint"
              />
            </label>
          </div>
          <MarkdownHelp />
        </div>

        <fieldset className="stack">
          <legend>Zdjęcie kolektywu</legend>
          {shown && <img src={shown} alt="" className="poster-preview" />}
          {file && <p className="hint">{file.name} – zostanie dodane po kliknięciu „Zapisz”.</p>}
          <label>
            {shown ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={choose}
              disabled={busy}
              aria-describedby="photo-hint"
            />
          </label>
          <p id="photo-hint" className="hint">
            JPG, PNG lub WebP, maks. 25 MB. Opis zdjęcia czytają programy dla osób niewidomych. Pusty = tytuł.
          </p>
          {shown && (
            <div className="alt">
              <label>
                Opis zdjęcia (PL)
                <input value={alt.altPl} onChange={(e) => setAlt({ ...alt, altPl: e.target.value })} maxLength={300} />
              </label>
              <label>
                Opis zdjęcia (EN)
                <input
                  lang="en"
                  value={alt.altEn}
                  onChange={(e) => setAlt({ ...alt, altEn: e.target.value })}
                  maxLength={300}
                />
              </label>
            </div>
          )}
          {shown && (
            <button type="button" className="link" onClick={removePhoto}>
              Usuń zdjęcie
            </button>
          )}
        </fieldset>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="notice">
            {SAVED}
          </p>
        )}
        <div className="buttons">
          <button disabled={busy}>{busy ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
      </form>
    </>
  )
}
