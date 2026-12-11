import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api, message, SAVED } from '../api.js'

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

// api -> form state, null -> ''
function toForm(e) {
  const form = {}
  for (const key of Object.keys(EMPTY)) form[key] = e[key] ?? ''
  return form
}

// new form when going from /wydarzenia/nowe to /wydarzenia/{id}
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
  const [saved, setSaved] = useState(Boolean(location.state?.saved))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    api(`events/${id}`)
      .then((e) => {
        setEvent(toForm(e))
        setSlug(e.slug)
        setPoster(e.poster)
        setWorks(e.works)
      })
      .catch((err) => setError(err.message === 'NOT_FOUND' ? 'Nie ma takiego wydarzenia.' : message(err)))
  }, [id])

  function set(name) {
    return (e) => setEvent((ev) => ({ ...ev, [name]: e.target.value }))
  }

  // tab gets ⚠ when its title or description is empty but the other language has it
  function missing(l) {
    const other = l === 'Pl' ? 'En' : 'Pl'
    const empty = (key) => !event[key + l].trim() && event[key + other].trim()
    return empty('title') || empty('description')
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setFields([])
    setError('')
    setSaved(false)
    try {
      const res = await api(id ? `events/${id}` : 'events', { method: id ? 'PUT' : 'POST', body: event })
      if (!id) {
        // poster can be added from here on
        navigate(`/wydarzenia/${res.id}`, { replace: true, state: { saved: true } })
        return
      }
      setEvent(toForm(res))
      setSaved(true)
    } catch (err) {
      if (err.message === 'VALIDATION' && err.fields.length) setFields(err.fields)
      else setError(message(err))
    }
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
      <form onSubmit={submit} noValidate>
        <div className="tabs">
          {LANGS.map(([l, label]) => (
            <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {label}
              {missing(l) && <span title="brak tłumaczenia"> ⚠</span>}
            </button>
          ))}
        </div>
        <div className="tab" lang={lang.toLowerCase()}>
          <label>
            Tytuł
            <input value={event['title' + lang]} onChange={set('title' + lang)} maxLength={200} />
          </label>
          {fields.includes('title') && <p className="error">Wpisz tytuł w co najmniej jednym języku</p>}
          <label>
            Opis
            <textarea
              rows={8}
              value={event['description' + lang]}
              onChange={set('description' + lang)}
              maxLength={20000}
              aria-describedby="md-hint"
            />
          </label>
          <p id="md-hint" className="hint">
            Formatowanie: **pogrubienie**, *kursywa*, [tekst linku](https://…), pusta linia = nowy akapit
          </p>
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

        <label>
          Godzina (np. 18:00)
          <input value={event.timeInfo} onChange={set('timeInfo')} maxLength={100} />
        </label>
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

        {error && <p role="alert" className="error">{error}</p>}
        {saved && <p role="status" className="notice">{SAVED}</p>}
        <div className="buttons">
          <button disabled={busy}>Zapisz</button>
          <Link to="/wydarzenia">Anuluj</Link>
          {id && (
            <button type="button" className="danger" onClick={remove}>
              Usuń
            </button>
          )}
        </div>
      </form>

      {id && <Poster eventId={id} poster={poster} setPoster={setPoster} />}

      {id && (
        <section>
          <h2>Prace</h2>
          {works.length === 0 ? (
            <p>Brak powiązanych prac. Połącz je w formularzu pracy.</p>
          ) : (
            <ul>
              {works.map((w) => (
                <li key={w.id}>
                  <Link to={`/prace/${w.id}`}>{w.titlePl || w.titleEn}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  )
}

function Poster({ eventId, poster, setPoster }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      if (file.size > MAX_BYTES) throw new Error('IMAGE_TOO_LARGE')
      const body = new FormData()
      body.append('file', file)
      setPoster(await api(`events/${eventId}/poster`, { method: 'POST', body }))
    } catch (err) {
      setError(`${file.name}: ${message(err)}`)
    }
    setBusy(false)
  }

  async function remove() {
    if (!window.confirm('Usunąć plakat?')) return
    setError('')
    try {
      await api(`events/${eventId}/poster`, { method: 'DELETE' })
      setPoster(null)
    } catch (err) {
      setError(message(err))
    }
  }

  return (
    <section>
      <h2>Plakat</h2>
      {poster && (
        <ul className="photos">
          <li>
            <a href={poster.w2000} target="_blank" rel="noreferrer">
              <img src={poster.w400} alt="" />
            </a>
            <button type="button" className="link" onClick={remove}>
              Usuń plakat
            </button>
          </li>
        </ul>
      )}
      <label>
        {poster ? 'Zmień plakat' : 'Dodaj plakat'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={upload}
          disabled={busy}
          aria-describedby="poster-hint"
        />
      </label>
      <p id="poster-hint" className="hint">
        JPG, PNG lub WebP, maks. 25 MB.
      </p>
      {busy && <p role="status">Wysyłanie…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  )
}
