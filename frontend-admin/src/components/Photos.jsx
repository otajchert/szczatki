import { useState } from 'react'
import { api, message } from '../api.js'
import AltFields from './AltFields.jsx'

const MAX_BYTES = 25_000_000

export default function Photos({ workId, images, setImages, reload }) {
  const [progress, setProgress] = useState('')
  const [errors, setErrors] = useState([])

  // one request per file, a few seconds each
  async function upload(e) {
    const files = [...e.target.files]
    e.target.value = ''
    const problems = []
    for (let i = 0; i < files.length; i++) {
      setProgress(`Wysyłanie ${i + 1} z ${files.length}…`)
      const file = files[i]
      try {
        // don't send 100 MB just to hear it's too big
        if (file.size > MAX_BYTES) throw new Error('IMAGE_TOO_LARGE')
        const body = new FormData()
        body.append('file', file)
        const image = await api(`works/${workId}/images`, { method: 'POST', body })
        setImages((list) => [...list, image])
      } catch (err) {
        problems.push(`${file.name}: ${message(err)}`)
      }
    }
    setProgress('')
    setErrors(problems)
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
    <section>
      <h2>Zdjęcia</h2>
      <label>
        Dodaj zdjęcia
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={upload}
          disabled={Boolean(progress)}
          aria-describedby="photo-hint"
        />
      </label>
      <p id="photo-hint" className="hint">
        JPG, PNG lub WebP, maks. 25 MB. Pierwsze zdjęcie jest główne. Opis zdjęcia czytają programy dla osób niewidomych. Pusty = tytuł.
      </p>
      {progress && <p role="status">{progress}</p>}
      {errors.map((text, i) => (
        <p role="alert" className="error" key={i}>
          {text}
        </p>
      ))}
      {images.length === 0 && !progress && <p className="warning">brak zdjęć – niewidoczna na stronie</p>}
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
            <AltFields image={img} />
          </li>
        ))}
      </ul>
    </section>
  )
}
