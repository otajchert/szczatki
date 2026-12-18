import { useState } from 'react'
import { api, message } from '../api.js'

const MAX_BYTES = 25_000_000

let nextKey = 0

export default function Photos({ workId, images, reload, pending, setPending, alts, setAlts, busy }) {
  const [errors, setErrors] = useState([])
  const firstIsMain = images.length === 0

  function choose(e) {
    const files = [...e.target.files]
    e.target.value = ''
    const problems = []
    for (const file of files) {
      if (file.size > MAX_BYTES) {
        problems.push(`${file.name}: ${message(new Error('IMAGE_TOO_LARGE'))}`)
        continue
      }
      const key = ++nextKey
      setPending((list) => [...list, { key, file, preview: null, altPl: '', altEn: '' }])
      // csp blocks blob:
      const reader = new FileReader()
      reader.onload = () =>
        setPending((list) => list.map((p) => (p.key === key ? { ...p, preview: reader.result } : p)))
      reader.readAsDataURL(file)
    }
    setErrors(problems)
  }

  function change(key, field, value) {
    setPending((list) => list.map((p) => (p.key === key ? { ...p, [field]: value } : p)))
  }

  function toFront(key) {
    setPending((list) => [...list.filter((p) => p.key === key), ...list.filter((p) => p.key !== key)])
  }

  function drop(key) {
    setPending((list) => list.filter((p) => p.key !== key))
  }

  function savedAlt(img) {
    return alts[img.id] || { altPl: img.altPl || '', altEn: img.altEn || '' }
  }

  function changeSaved(img, field, value) {
    setAlts((a) => ({ ...a, [img.id]: { ...(a[img.id] || savedAlt(img)), [field]: value } }))
  }

  async function act(fn) {
    setErrors([])
    try {
      await fn()
    } catch (err) {
      setErrors([message(err)])
    }
    reload()
  }

  function setMain(id) {
    act(() => api(`works/${workId}/images/${id}/main`, { method: 'PUT' }))
  }

  function remove(id) {
    if (!window.confirm('Usunąć to zdjęcie?')) return
    act(() => api(`works/${workId}/images/${id}`, { method: 'DELETE' }))
  }

  return (
    <fieldset className="photo-set">
      <legend>Zdjęcia</legend>
      <label>
        Dodaj zdjęcia
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={choose}
          disabled={busy}
          aria-describedby="photo-hint"
        />
      </label>
      <p id="photo-hint" className="hint">
        JPG, PNG lub WebP, maks. 25 MB. Nowe zdjęcia i opisy zapisują się po kliknięciu „Zapisz”. Pierwsze zdjęcie jest
        główne. Opis zdjęcia czytają programy dla osób niewidomych. Pusty = tytuł.
      </p>
      {errors.map((text, i) => (
        <p role="alert" className="error" key={i}>
          {text}
        </p>
      ))}
      {images.length === 0 && pending.length === 0 && <p className="warning">brak zdjęć – niewidoczna na stronie</p>}
      <ul className="photos">
        {images.map((img) => (
          <li key={img.id}>
            <a href={img.w2000} target="_blank" rel="noreferrer">
              <img src={img.w400} alt="" loading="lazy" />
            </a>
            {img.isMain ? (
              <strong>Główne</strong>
            ) : (
              <button type="button" className="link" onClick={() => setMain(img.id)}>
                Ustaw jako główne
              </button>
            )}
            <button type="button" className="link" onClick={() => remove(img.id)}>
              Usuń
            </button>
            <div className="alt">
              <label>
                Opis zdjęcia (PL)
                <input
                  value={savedAlt(img).altPl}
                  onChange={(e) => changeSaved(img, 'altPl', e.target.value)}
                  maxLength={300}
                />
              </label>
              <label>
                Opis zdjęcia (EN)
                <input
                  lang="en"
                  value={savedAlt(img).altEn}
                  onChange={(e) => changeSaved(img, 'altEn', e.target.value)}
                  maxLength={300}
                />
              </label>
            </div>
          </li>
        ))}
        {pending.map((p, i) => (
          <li key={p.key} className="new">
            {p.preview ? <img src={p.preview} alt="" /> : <span className="img-wait" />}
            <span className="hint">Nowe: {p.file.name}</span>
            {firstIsMain && i === 0 && <strong>Główne</strong>}
            {firstIsMain && i > 0 && (
              <button type="button" className="link" onClick={() => toFront(p.key)}>
                Ustaw jako główne
              </button>
            )}
            <button type="button" className="link" onClick={() => drop(p.key)}>
              Usuń
            </button>
            <div className="alt">
              <label>
                Opis zdjęcia (PL)
                <input value={p.altPl} onChange={(e) => change(p.key, 'altPl', e.target.value)} maxLength={300} />
              </label>
              <label>
                Opis zdjęcia (EN)
                <input
                  lang="en"
                  value={p.altEn}
                  onChange={(e) => change(p.key, 'altEn', e.target.value)}
                  maxLength={300}
                />
              </label>
            </div>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}
