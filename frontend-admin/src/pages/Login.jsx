import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { api, message, resetCsrf } from '../api.js'

export default function Login({ user, onLogin }) {
  const location = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // logged in -> back to the page that sent us here
  if (user) return <Navigate to={location.state?.from?.pathname || '/'} replace />

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setBusy(true)
    try {
      const me = await api('auth/login', {
        method: 'POST',
        body: { email: form.get('email'), password: form.get('password') },
      })
      resetCsrf()
      onLogin(me.email)
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }

  return (
    <main className="admin">
      <h1>Logowanie</h1>
      {location.state?.notice && <p role="status" className="notice">{location.state.notice}</p>}
      <form onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Hasło
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <button disabled={busy}>Zaloguj się</button>
      </form>
      <p>
        <Link to="/nie-pamietam-hasla">Nie pamiętam hasła</Link>
      </p>
      <p className="hint">Pierwsze logowanie? Kliknij „Nie pamiętam hasła”, aby ustawić hasło.</p>
    </main>
  )
}
