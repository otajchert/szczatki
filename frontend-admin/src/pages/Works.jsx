import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, message } from '../api.js'
import Missing from '../components/Missing.jsx'
import Toast from '../components/Toast.jsx'
import useFlash from '../useFlash.js'

export default function Works() {
  const [works, setWorks] = useState(null)
  const [error, setError] = useState('')
  // "Zapisano poprawnie." after saving a work
  const [notice, setNotice] = useFlash('notice')

  useEffect(() => {
    api('works')
      .then(setWorks)
      .catch((err) => setError(message(err)))
  }, [])

  return (
    <>
      <h1>Prace</h1>
      {notice && <Toast text={notice} onClose={() => setNotice(null)} />}
      <p>
        <Link to="/prace/nowa" className="button">
          Dodaj pracę
        </Link>
      </p>
      {error && <p role="alert" className="error">{error}</p>}
      {works?.length === 0 && <p>Nie ma jeszcze prac.</p>}
      {works?.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th className="thumb-col">Miniatura</th>
              <th>Tytuł</th>
              <th>Rok</th>
            </tr>
          </thead>
          <tbody>
            {works.map((w) => (
              <tr key={w.id}>
                <td>
                  {w.thumb ? (
                    <img src={w.thumb} alt="" className="thumb" loading="lazy" />
                  ) : (
                    <span className="warning">brak zdjęć – niewidoczna na stronie</span>
                  )}
                </td>
                <td>
                  <Link to={`/prace/${w.id}`}>{w.titlePl || w.titleEn}</Link>
                  <Missing item={w} />
                </td>
                <td>{w.year}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
