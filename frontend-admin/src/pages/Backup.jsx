import { useEffect, useRef, useState } from 'react'
import { api, message } from '../api.js'

const FILE = '/api/admin/backup/file'

// attachment: the browser saves it, the page stays
function download() {
  window.location.assign(FILE)
}

function size(bytes) {
  const gb = bytes >= 1e9
  const n = (bytes / (gb ? 1e9 : 1e6)).toLocaleString('pl-PL', { maximumFractionDigits: 1 })
  return `${n} ${gb ? 'GB' : 'MB'}`
}

function when(instant) {
  return new Date(instant).toLocaleString('pl-PL', { dateStyle: 'long', timeStyle: 'short' })
}

export default function Backup() {
  // { state: NONE | RUNNING | READY | FAILED, fileName, size, createdAt }
  const [copy, setCopy] = useState(null)
  const [error, setError] = useState('')
  // download by itself when the copy this person asked for is ready
  const asked = useRef(false)

  // first look, then every 3 s while it's being made
  useEffect(() => {
    if (copy && copy.state !== 'RUNNING') return
    const timer = setTimeout(
      () =>
        api('backup')
          .then((c) => {
            setCopy(c)
            if (c.state === 'READY' && asked.current) {
              asked.current = false
              download()
            }
          })
          .catch((err) => setError(message(err))),
      copy ? 3000 : 0,
    )
    return () => clearTimeout(timer)
  }, [copy])

  async function start() {
    setError('')
    asked.current = true
    try {
      setCopy(await api('backup', { method: 'POST' }))
    } catch (err) {
      asked.current = false
      setError(message(err))
    }
  }

  const running = copy?.state === 'RUNNING'

  return (
    <>
      <h1>Kopia zapasowa</h1>
      <p>
        Pobiera na ten komputer kopię wszystkich tekstów i zdjęć ze strony. Zrób ją po dodaniu nowych materiałów.
      </p>
      <p className="hint">
        Plik jest zaszyfrowany: nie da się go otworzyć. Służy tylko do odtworzenia strony, gdyby serwer przepadł. Jeśli potrzebujesz przywrócić stronę do stanu z zapisanej kopii odezwij się do mnie: Olga Tajchert (otajchert@gmail.com)
      </p>
      <p>
        <button type="button" onClick={start} disabled={!copy || running}>
          Pobierz kopię zapasową
        </button>
      </p>
      {running && <p role="status">Przygotowywanie kopii… To może potrwać kilka minut. Pobieranie zacznie się samo.</p>}
      {copy?.state === 'READY' && (
        <p role="status">
          Ostatnia kopia: {when(copy.createdAt)}, {size(copy.size)}.{' '}
          <a href={FILE} download>
            Pobierz ten plik jeszcze raz
          </a>
        </p>
      )}
      {copy?.state === 'FAILED' && (
        <p role="alert" className="error">
          Nie udało się przygotować kopii. Spróbuj ponownie. Jeśli to się powtarza, daj znać osobie, która opiekuje się
          serwerem.
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </>
  )
}
