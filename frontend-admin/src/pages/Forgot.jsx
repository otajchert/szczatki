import { useState } from 'react'
import { Link } from 'react-router'
import { api, message } from '../api.js'

export default function Forgot() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setBusy(true)
    try {
      await api('auth/forgot', { method: 'POST', body: { email: form.get('email') } })
      setSent(true)
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }

  return (
    <main className="admin">
      <h1>Nie pamiętam hasła</h1>
      {sent ? (
        <p role="status" className="notice">
          Jeśli ten adres jest na liście administratorów, wysłaliśmy na niego link do ustawienia hasła. Link działa
          przez 60 minut.
        </p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>Wyślij link</button>
        </form>
      )}
      <p>
        <Link to="/logowanie">Wróć do logowania</Link>
      </p>
    </main>
  )
}
