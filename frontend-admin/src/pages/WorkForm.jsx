import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api, message, SAVED } from '../api.js'
import AuthorsInput from '../components/AuthorsInput.jsx'
import MarkdownHelp from '../components/MarkdownHelp.jsx'
import NewType from '../components/NewType.jsx'
import Photos from '../components/Photos.jsx'
import { dates, splitPast } from '../dates.js'

const EMPTY = {
  titlePl: '',
  titleEn: '',
  descriptionPl: '',
  descriptionEn: '',
  techniquePl: '',
  techniqueEn: '',
  year: '',
  typeId: '',
  authors: [],
  dimensions: '',
  eventIds: [],
}

const NEXT_YEAR = new Date().getFullYear() + 1

const LANGS = [
  ['Pl', 'Polski'],
  ['En', 'English'],
]

// api -> form state, null -> ''
function toForm(w) {
  const form = {}
  for (const key of Object.keys(EMPTY)) form[key] = w[key] ?? ''
  form.year = String(w.year)
  form.typeId = String(w.typeId)
  form.authors = w.authors
  form.eventIds = w.eventIds
  return form
}

// new form when going from /prace/nowa to /prace/{id}
export default function WorkFormPage() {
  const { id } = useParams()
  return <WorkForm key={id || 'new'} id={id} />
}

function WorkForm({ id }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [work, setWork] = useState(id ? null : EMPTY)
  const [slug, setSlug] = useState(null)
  const [images, setImages] = useState([])
  const [types, setTypes] = useState(null)
  const [names, setNames] = useState([])
  const [events, setEvents] = useState([])
  const [lang, setLang] = useState('Pl')
  const [fields, setFields] = useState([])
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(Boolean(location.state?.saved))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('types')
      .then(setTypes)
      .catch((err) => setError(message(err)))
    api('authors')
      .then((list) => setNames(list.map((a) => a.name)))
      .catch(() => {})
    api('events')
      .then(setEvents)
      .catch((err) => setError(message(err)))
    if (id) {
      api(`works/${id}`)
        .then((w) => {
          setWork(toForm(w))
          setSlug(w.slug)
          setImages(w.images)
        })
        .catch((err) => setError(err.message === 'NOT_FOUND' ? 'Nie ma takiej pracy.' : message(err)))
    }
  }, [id])

  function reloadImages() {
    api(`works/${id}`)
      .then((w) => setImages(w.images))
      .catch((err) => setError(message(err)))
  }

  function set(name) {
    return (e) => setWork((w) => ({ ...w, [name]: e.target.value }))
  }

  // new type from the form: reload the list (keeps its order), pick it
  function addedType(type) {
    setWork((w) => ({ ...w, typeId: String(type.id) }))
    api('types')
      .then(setTypes)
      .catch((err) => setError(message(err)))
  }

  function toggleEvent(eventId) {
    setWork((w) => ({
      ...w,
      eventIds: w.eventIds.includes(eventId) ? w.eventIds.filter((x) => x !== eventId) : [...w.eventIds, eventId],
    }))
  }

  // tab gets ⚠ when its title or description is empty but the other language has it
  function missing(l) {
    const other = l === 'Pl' ? 'En' : 'Pl'
    const empty = (key) => !work[key + l].trim() && work[key + other].trim()
    return empty('title') || empty('description')
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setFields([])
    setError('')
    setSaved(false)
    const body = {
      ...work,
      year: work.year === '' ? null : Number(work.year),
      typeId: work.typeId === '' ? null : Number(work.typeId),
    }
    try {
      const res = await api(id ? `works/${id}` : 'works', { method: id ? 'PUT' : 'POST', body })
      if (!id) {
        // photos can be added from here on
        navigate(`/prace/${res.id}`, { replace: true, state: { saved: true } })
        return
      }
      setWork(toForm(res))
      setSaved(true)
    } catch (err) {
      if (err.message === 'VALIDATION' && err.fields.length) setFields(err.fields)
      else setError(message(err))
    }
    setBusy(false)
  }

  async function remove() {
    if (!window.confirm('Usunąć tę pracę? Jej zdjęcia też zostaną usunięte.')) return
    try {
      await api(`works/${id}`, { method: 'DELETE' })
      navigate('/prace')
    } catch (err) {
      setError(message(err))
    }
  }

  const [current, past] = splitPast(events)

  function eventCheck(ev) {
    return (
      <label key={ev.id}>
        <input type="checkbox" checked={work.eventIds.includes(ev.id)} onChange={() => toggleEvent(ev.id)} />
        {ev.titlePl || ev.titleEn} <span className="hint">{dates(ev.startDate, ev.endDate)}</span>
      </label>
    )
  }

  if (!work) {
    return error ? <p role="alert" className="error">{error}</p> : null
  }

  return (
    <>
      <h1>{id ? work.titlePl || work.titleEn || 'Praca' : 'Nowa praca'}</h1>
      {slug && images.length > 0 && (
        <p>
          <a href={`/pl/galeria/${slug}`} target="_blank" rel="noreferrer">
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
              <input value={work['title' + lang]} onChange={set('title' + lang)} maxLength={200} />
            </label>
            {fields.includes('title') && <p className="error">Wpisz tytuł w co najmniej jednym języku</p>}
            <label>
              Opis
              <textarea
                rows={10}
                value={work['description' + lang]}
                onChange={set('description' + lang)}
                maxLength={20000}
                aria-describedby="md-hint"
              />
            </label>
            <label>
              Technika
              <input value={work['technique' + lang]} onChange={set('technique' + lang)} maxLength={200} />
            </label>
          </div>
          <MarkdownHelp />
        </div>

        <label>
          Rok
          <input type="number" inputMode="numeric" value={work.year} onChange={set('year')} min={1900} max={NEXT_YEAR} />
        </label>
        {fields.includes('year') && <p className="error">Podaj rok (1900–{NEXT_YEAR})</p>}

        <label>
          Typ
          <select value={work.typeId} onChange={set('typeId')}>
            <option value="">– wybierz –</option>
            {types?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.namePl || t.nameEn}
              </option>
            ))}
          </select>
        </label>
        {fields.includes('type') && <p className="error">Wybierz typ</p>}
        <NewType onAdded={addedType} />

        <AuthorsInput value={work.authors} onChange={(authors) => setWork((w) => ({ ...w, authors }))} names={names} />
        {fields.includes('authors') && <p className="error">Dodaj co najmniej jednego autora</p>}

        <label>
          Wymiary
          <input value={work.dimensions} onChange={set('dimensions')} maxLength={100} />
        </label>

        <fieldset className="checks">
          <legend>Wydarzenia</legend>
          {events.length === 0 && <p className="hint">Nie ma jeszcze wydarzeń.</p>}
          {current.map(eventCheck)}
          {past.length > 0 && <p className="hint group">Archiwum</p>}
          {past.map(eventCheck)}
        </fieldset>
        {fields.includes('events') && <p className="error">Lista wydarzeń się zmieniła. Odśwież stronę.</p>}

        {error && <p role="alert" className="error">{error}</p>}
        {saved && <p role="status" className="notice">{SAVED}</p>}
        <div className="buttons">
          <button disabled={busy}>Zapisz</button>
          <Link to="/prace">Anuluj</Link>
          {id && (
            <button type="button" className="danger" onClick={remove}>
              Usuń
            </button>
          )}
        </div>
      </form>

      {id && <Photos workId={id} images={images} setImages={setImages} reload={reloadImages} />}
    </>
  )
}
