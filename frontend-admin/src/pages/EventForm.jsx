import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api, message, SAVED } from '../api.js'
import MarkdownHelp from '../components/MarkdownHelp.jsx'

const EMPTY = {
  titlePl: '',
  titleEn: '',
  descriptionPl: '',
  descriptionEn: '',
  startDate: '',
  endDate: '',
  timeInfo: '',
  venueName: '',
  venueAddress: '',
  externalUrl: '',
}

const LANGS = [
  ['Pl', 'Polski'],
  ['En', 'English'],
]

const MAX_BYTES = 25_000_000

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

// api -> form state, null -> ''
function toForm(e) {
  const form = {}
  for (const key of Object.keys(EMPTY)) form[key] = e[key] ?? ''
  return form
}

function toAlt(poster) {
  return { altPl: poster?.altPl || '', altEn: poster?.altEn || '' }
}

export default function EventFormPage() {
  const { id } = useParams()
  return <EventForm key={id || 'new'} id={id} />
}

function EventForm({ id }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [event, setEvent] = useState(id ? null : EMPTY)
  const [slug, setSlug] = useState(null)
  const [poster, setPoster] = useState(null)
  const [works, setWorks] = useState([])
  const [lang, setLang] = useState('Pl')
  const [fields, setFields] = useState([])
  const [error, setError] = useState('')
  const [posterError, setPosterError] = useState(location.state?.posterError || '')
  const [saved, setSaved] = useState(Boolean(location.state?.saved))
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const fileInput = useRef(null)
  const [alt, setAlt] = useState(toAlt(null))

  useEffect(() => {
    if (!id) return
    api(`events/${id}`)
      .then((e) => {
        setEvent(toForm(e))
        setSlug(e.slug)
        setPoster(e.poster)
        setAlt(toAlt(e.poster))
        setWorks(e.works)
      })
      .catch((err) => setError(err.message === 'NOT_FOUND' ? 'Nie ma takiego wydarzenia.' : message(err)))
  }, [id])

  function set(name) {
    return (e) => setEvent((ev) => ({ ...ev, [name]: e.target.value }))
  }

  const [hour, minute] = /^\d{2}:\d{2}$/.test(event?.timeInfo) ? event.timeInfo.split(':') : ['', '']
  function setTime(h, m) {
    setEvent((ev) => ({ ...ev, timeInfo: h ? `${h}:${m || '00'}` : '' }))
  }

  function missing(l) {
    const other = l === 'Pl' ? 'En' : 'Pl'
    const empty = (key) => !event[key + l].trim() && event[key + other].trim()
    return empty('title') || empty('description')
  }

  function choose(e) {
    const chosen = e.target.files[0]
    setPosterError('')
    if (!chosen) return
    if (chosen.size > MAX_BYTES) {
      setPosterError(`${chosen.name}: ${message(new Error('IMAGE_TOO_LARGE'))}`)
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

  async function removePoster() {
    if (file) {
      clearFile()
      setAlt(toAlt(poster))
      return
    }
    if (!window.confirm('Usunąć plakat?')) return
    setPosterError('')
    try {
      await api(`events/${id}/poster`, { method: 'DELETE' })
      setPoster(null)
      setAlt(toAlt(null))
    } catch (err) {
      setPosterError(message(err))
    }
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setFields([])
    setError('')
    setPosterError('')
    setSaved(false)
    let res
    try {
      res = await api(id ? `events/${id}` : 'events', { method: id ? 'PUT' : 'POST', body: event })
    } catch (err) {
      if (err.message === 'VALIDATION' && err.fields.length) setFields(err.fields)
      else setError(message(err))
      setBusy(false)
      return
    }

    let uploadError = ''
    let current = poster
    if (file) {
      try {
        const body = new FormData()
        body.append('file', file)
        current = await api(`events/${res.id}/poster`, { method: 'POST', body })
        clearFile()
      } catch (err) {
        uploadError = `${file.name}: ${message(err)}`
        current = null
      }
    }
    if (current && (alt.altPl !== (current.altPl || '') || alt.altEn !== (current.altEn || ''))) {
      try {
        current = await api(`images/${current.id}`, { method: 'PUT', body: alt })
      } catch (err) {
        uploadError = `Opis plakatu nie został zapisany: ${message(err)}`
      }
    }
    if (current) {
      setPoster(current)
      setAlt(toAlt(current))
    }

    if (!id) {
      navigate(`/wydarzenia/${res.id}`, { replace: true, state: { saved: true, posterError: uploadError } })
      return
    }
    setEvent(toForm(res))
    setPosterError(uploadError)
    setSaved(true)
    setBusy(false)
  }

  async function remove() {
    if (!window.confirm('Usunąć to wydarzenie? Prace zostaną, zniknie tylko ich powiązanie.')) return
    try {
      await api(`events/${id}`, { method: 'DELETE' })
      navigate('/wydarzenia')
    } catch (err) {
      setError(message(err))
    }
  }

  if (!event) {
    return error ? <p role="alert" className="error">{error}</p> : null
  }

  const shown = preview || poster?.w400

  return (
    <>
      <h1>{id ? event.titlePl || event.titleEn || 'Wydarzenie' : 'Nowe wydarzenie'}</h1>
      {slug && (
        <p>
          <a href={`/pl/wydarzenia/${slug}`} target="_blank" rel="noreferrer">
            Zobacz na stronie
          </a>
        </p>
      )}
      <form onSubmit={submit} noValidate className="wide">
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
              Tytuł
              <input value={event['title' + lang]} onChange={set('title' + lang)} maxLength={200} />
            </label>
            {fields.includes('title') && <p className="error">Wpisz tytuł w co najmniej jednym języku</p>}
            <label>
              Opis
              <textarea
                rows={10}
                value={event['description' + lang]}
                onChange={set('description' + lang)}
                maxLength={20000}
                aria-describedby="md-hint"
              />
            </label>
          </div>
          <MarkdownHelp />
        </div>

        <label>
          Data rozpoczęcia
          <input type="date" value={event.startDate} onChange={set('startDate')} />
        </label>
        {fields.includes('startDate') && <p className="error">Podaj datę rozpoczęcia</p>}

        <label>
          Data zakończenia (opcjonalnie)
          <input type="date" value={event.endDate} onChange={set('endDate')} min={event.startDate || undefined} />
        </label>
        {fields.includes('endDate') && (
          <p className="error">Data zakończenia nie może być wcześniejsza niż data rozpoczęcia</p>
        )}

        <fieldset>
          <legend>Godzina (opcjonalnie)</legend>
          <div className="time">
            <select aria-label="Godzina" value={hour} onChange={(e) => setTime(e.target.value, minute)}>
              <option value="">–</option>
              {HOURS.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
            :
            <select aria-label="Minuty" value={minute} onChange={(e) => setTime(hour, e.target.value)} disabled={!hour}>
              {!hour && <option value="">–</option>}
              {MINUTES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
        </fieldset>

        <label>
          Miejsce
          <input value={event.venueName} onChange={set('venueName')} maxLength={200} />
        </label>
        <label>
          Adres
          <input value={event.venueAddress} onChange={set('venueAddress')} maxLength={300} />
        </label>
        <label>
          Link (np. wydarzenie na Facebooku)
          <input type="url" value={event.externalUrl} onChange={set('externalUrl')} maxLength={500} />
        </label>
        {fields.includes('externalUrl') && <p className="error">Link musi zaczynać się od http:// lub https://</p>}

        <fieldset className="stack">
          <legend>Plakat (opcjonalnie)</legend>
          {shown && <img src={shown} alt="" className="poster-preview" />}
          {file && <p className="hint">{file.name} – zostanie dodany po kliknięciu „Zapisz”.</p>}
          <label>
            {shown ? 'Zmień plakat' : 'Dodaj plakat'}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={choose}
              aria-describedby="poster-hint"
            />
          </label>
          <p id="poster-hint" className="hint">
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
            <button type="button" className="link" onClick={removePoster}>
              Usuń plakat
            </button>
          )}
          {posterError && (
            <p role="alert" className="error">
              {posterError}
            </p>
          )}
        </fieldset>

        <fieldset className="stack">
          <legend>Prace</legend>
          {works.length === 0 ? (
            <p className="hint">Brak powiązanych prac. Połącz je w formularzu pracy.</p>
          ) : (
            <ul>
              {works.map((w) => (
                <li key={w.id}>
                  <Link to={`/prace/${w.id}`}>{w.titlePl || w.titleEn}</Link>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        {error && <p role="alert" className="error">{error}</p>}
        {saved && <p role="status" className="notice">{SAVED}</p>}
        <div className="buttons">
          <button disabled={busy}>{busy && file ? 'Zapisywanie…' : 'Zapisz'}</button>
          <Link to="/wydarzenia">Anuluj</Link>
          {id && (
            <button type="button" className="danger" onClick={remove}>
              Usuń
            </button>
          )}
        </div>
      </form>
    </>
  )
}
