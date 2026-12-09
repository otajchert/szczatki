import { useState } from 'react'
import { api, message, PASSWORDS_DIFFER } from '../api.js'

export default function ChangePassword() {
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setError('')
    setDone(false)
    if (form.get('newPassword') !== form.get('repeat')) {
      setError(PASSWORDS_DIFFER)
      return
    }
    setBusy(true)
    try {
      await api('auth/change-password', {
        method: 'POST',
        body: { currentPassword: form.get('currentPassword'), newPassword: form.get('newPassword') },
      })
      formEl.reset()
      setDone(true)
    } catch (err) {
      setError(message(err))
    }
    setBusy(false)
  }

  return (
    <>
      <h1>Zmień hasło</h1>
      <form onSubmit={submit}>
        <label>
          Obecne hasło
          <input name="currentPassword" type="password" autoComplete="current-password" required />
        </label>
        <label>
          Nowe hasło
          <input name="newPassword" type="password" autoComplete="new-password" aria-describedby="rule" required />
        </label>
        <label>
          Powtórz hasło
          <input name="repeat" type="password" autoComplete="new-password" required />
        </label>
        <p id="rule" className="hint">
          Od 10 do 64 znaków
        </p>
        {error && <p role="alert" className="error">{error}</p>}
        {done && <p role="status" className="notice">Hasło zmienione.</p>}
        <button disabled={busy}>Zmień hasło</button>
      </form>
    </>
  )
}
