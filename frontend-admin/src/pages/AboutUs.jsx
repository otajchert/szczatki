import { useEffect, useState } from 'react'
import { api, message, SAVED } from '../api.js'
import AltFields from '../components/AltFields.jsx'
import MarkdownHelp from '../components/MarkdownHelp.jsx'

const MAX_BYTES = 25_000_000

const LANGS = [
  ['Pl', 'Polski'],
  ['En', 'English'],
]

function toForm(p) {
  return { contentPl: p.contentPl || '', contentEn: p.contentEn || '' }
}

export default function AboutUs() {
  const [text, setText] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [lang, setLang] = useState('Pl')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    api('pages/about')
      .then((p) => {
        setText(toForm(p))
        setPhoto(p.photo)
      })
      .catch((err) => setError(message(err)))
  }, [])

  // tab gets ⚠ when it's empty but the other language has text
  function missing(l) {
    const other = l === 'Pl' ? 'En' : 'Pl'
    return !text['content' + l].trim() && text['content' + other].trim()
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      setText(toForm(await api('pages/about', { method: 'PUT', body: text })))
      setSaved(true)
    } catch (err) {
      setError(err.message === 'VALIDATION' ? 'Tekst jest za długi.' : message(err))
    }
    setBusy(false)
  }

  // saved right away, replaces the old one
  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setPhotoError('')
    setUploading(true)
    try {
      // don't send 100 MB just to hear it's too big
      if (file.size > MAX_BYTES) throw new Error('IMAGE_TOO_LARGE')
      const body = new FormData()
      body.append('file', file)
      setPhoto(await api('pages/about/photo', { method: 'POST', body }))
    } catch (err) {
      setPhotoError(`${file.name}: ${message(err)}`)
    }
    setUploading(false)
  }

  async function removePhoto() {
    if (!window.confirm('Usunąć zdjęcie?')) return
    setPhotoError('')
    try {
      await api('pages/about/photo', { method: 'DELETE' })
      setPhoto(null)
    } catch (err) {
      setPhotoError(message(err))
    }
  }

  if (!text) {
    return error ? <p role="alert" className="error">{error}</p> : null
  }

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
        {error && <p role="alert" className="error">{error}</p>}
        {saved && <p role="status" className="notice">{SAVED}</p>}
        <div className="buttons">
          <button disabled={busy}>Zapisz</button>
        </div>
      </form>

      <h2>Zdjęcie kolektywu</h2>
      <div className="stack">
        {photo && <img src={photo.w400} alt="" className="poster-preview" />}
        <label>
          {photo ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={upload}
            disabled={uploading}
            aria-describedby="photo-hint"
          />
        </label>
        <p id="photo-hint" className="hint">
          JPG, PNG lub WebP, maks. 25 MB. Zapisuje się od razu. Opis zdjęcia czytają programy dla osób niewidomych. Pusty = tytuł.
        </p>
        {photo && !uploading && <AltFields key={photo.id} image={photo} />}
        {uploading && <p role="status">Wysyłanie…</p>}
        {photo && !uploading && (
          <button type="button" className="link" onClick={removePhoto}>
            Usuń zdjęcie
          </button>
        )}
        {photoError && (
          <p role="alert" className="error">
            {photoError}
          </p>
        )}
      </div>
    </>
  )
}
