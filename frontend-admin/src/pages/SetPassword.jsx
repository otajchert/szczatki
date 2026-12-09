import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api, message, PASSWORDS_DIFFER } from '../api.js'

// link from the email: /ustaw-haslo#token=...
export default function SetPassword() {
  const location = useLocation()
  const navigate = useNavigate()
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token'))
  const [invalid, setInvalid] = useState(!token)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // token out of the address bar (history, screenshots)
  useEffect(() => {
    if (location.hash) navigate('/ustaw-haslo', { replace: true })
  }, [location.hash, navigate])

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    if (form.get('password') !== form.get('repeat')) {
      setError(PASSWORDS_DIFFER)
      return
    }
    setBusy(true)
    try {
      await api('auth/reset', { method: 'POST', body: { token, password: form.get('password') } })
      navigate('/logowanie', { replace: true, state: { notice: 'Hasło ustawione. Możesz się zalogować.' } })
    } catch (err) {
      if (err.message === 'INVALID_OR_EXPIRED_TOKEN') setInvalid(true)
      else setError(message(err))
      setBusy(false)
    }
  }

  if (invalid) {
    return (
      <main className="admin">
        <h1>Ustaw hasło</h1>
        <p role="alert" className="error">
          Link jest nieważny lub wygasł.
        </p>
        <p>
          <Link to="/nie-pamietam-hasla">Nie pamiętam hasła</Link>
        </p>
      </main>
    )
  }

  return (
    <main className="admin">
      <h1>Ustaw hasło</h1>
      <form onSubmit={submit}>
        <label>
          Nowe hasło
          <input name="password" type="password" autoComplete="new-password" aria-describedby="rule" required />
        </label>
        <label>
          Powtórz hasło
          <input name="repeat" type="password" autoComplete="new-password" required />
        </label>
        <p id="rule" className="hint">
          Od 10 do 64 znaków
        </p>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>Ustaw hasło</button>
      </form>
    </main>
  )
}
