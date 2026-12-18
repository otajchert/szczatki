import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, message } from '../api.js'
import AuthorsInput from '../components/AuthorsInput.jsx'
import MarkdownHelp from '../components/MarkdownHelp.jsx'
import NewType from '../components/NewType.jsx'
import Photos from '../components/Photos.jsx'
import Popup from '../components/Popup.jsx'
import { dates, splitPast } from '../dates.js'
import useFlash from '../useFlash.js'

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

const FIELD_TEXT = {
  title: 'Wpisz tytuł w co najmniej jednym języku.',
  description: 'Opis jest za długi.',
  technique: 'Technika jest za długa.',
  dimensions: 'Wymiary są za długie.',
  year: `Podaj rok (1900–${NEXT_YEAR}).`,
  type: 'Wybierz typ.',
  authors: 'Dodaj co najmniej jednego autora.',
  events: 'Lista wydarzeń się zmieniła. Odśwież stronę.',
}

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

export default function WorkFormPage() {
  const { id } = useParams()
  return <WorkForm key={id || 'new'} id={id} />
}

function WorkForm({ id }) {
  const navigate = useNavigate()
  const [work, setWork] = useState(id ? null : EMPTY)
  const [slug, setSlug] = useState(null)
  const [images, setImages] = useState([])
  const [pending, setPending] = useState([])
  const [alts, setAlts] = useState({})
  const [types, setTypes] = useState(null)
  const [names, setNames] = useState([])
  const [events, setEvents] = useState([])
  const [lang, setLang] = useState('Pl')
  const [fields, setFields] = useState([])
  const [error, setError] = useState('')
  const [problems, setProblems] = useFlash('problems')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')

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
    const body = {
      ...work,
      year: work.year === '' ? null : Number(work.year),
      typeId: work.typeId === '' ? null : Number(work.typeId),
    }
    let res
    try {
      res = await api(id ? `works/${id}` : 'works', { method: id ? 'PUT' : 'POST', body })
    } catch (err) {
      const bad = err.message === 'VALIDATION' ? err.fields : []
      setFields(bad)
      setProblems({
        title: 'Nie zapisano',
        lines: bad.length ? bad.map((f) => FIELD_TEXT[f] || 'Sprawdź formularz.') : [message(err)],
      })
      setBusy(false)
      return
    }

    // work is saved, now the new photos (a few seconds each)
    const failed = []
    for (let i = 0; i < pending.length; i++) {
      const p = pending[i]
      setProgress(`Wysyłanie zdjęć: ${i + 1} z ${pending.length}…`)
      let image
      try {
        const data = new FormData()
        data.append('file', p.file)
        image = await api(`works/${res.id}/images`, { method: 'POST', body: data })
      } catch (err) {
        failed.push(`${p.file.name}: ${message(err)}`)
        continue
      }
      if (p.altPl.trim() || p.altEn.trim()) {
        try {
          await api(`images/${image.id}`, { method: 'PUT', body: { altPl: p.altPl, altEn: p.altEn } })
        } catch (err) {
          failed.push(`${p.file.name}: zdjęcie dodane, ale bez opisu (${message(err)})`)
        }
      }
    }

    // changed descriptions of the photos already there
    for (const img of images) {
      const alt = alts[img.id]
      if (!alt || (alt.altPl === (img.altPl || '') && alt.altEn === (img.altEn || ''))) continue
      try {
        await api(`images/${img.id}`, { method: 'PUT', body: alt })
      } catch (err) {
        failed.push(`Opis zdjęcia nie został zapisany: ${message(err)}`)
      }
    }

    if (failed.length === 0) {
      navigate('/prace', { state: { notice: 'Zapisano poprawnie.' } })
      return
    }
    const photoProblems = { title: 'Praca zapisana, ale nie wszystko z jej zdjęciami się udało', lines: failed }
    if (!id) {
      // the work exists now: go on on its page, so "Zapisz" doesn't add it twice
      navigate(`/prace/${res.id}`, { replace: true, state: { problems: photoProblems } })
      return
    }
    setWork(toForm(res))
    setPending([])
    setAlts({})
    reloadImages()
    setProgress('')
    setBusy(false)
    setProblems(photoProblems)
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

        <Photos
          workId={id}
          images={images}
          reload={reloadImages}
          pending={pending}
          setPending={setPending}
          alts={alts}
          setAlts={setAlts}
          busy={busy}
        />

        {error && <p role="alert" className="error">{error}</p>}
        <div className="buttons">
          <button disabled={busy}>{busy ? progress || 'Zapisywanie…' : 'Zapisz'}</button>
          <Link to="/prace">Anuluj</Link>
          {id && (
            <button type="button" className="danger" onClick={remove}>
              Usuń
            </button>
          )}
        </div>
      </form>

      {problems && <Popup title={problems.title} lines={problems.lines} onClose={() => setProblems(null)} />}
    </>
  )
}
