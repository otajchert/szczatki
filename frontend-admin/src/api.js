let csrf = null
let onUnauthorized = () => {}

export function setOnUnauthorized(fn) {
  onUnauthorized = fn
}

// new token after login / logout
export function resetCsrf() {
  csrf = null
}

export async function api(path, { method = 'GET', body } = {}, retry = true) {
  const headers = {}
  if (method !== 'GET') {
    if (!csrf) {
      const res = await fetch('/api/admin/auth/csrf')
      csrf = (await res.json()).token
    }
    headers['X-CSRF-TOKEN'] = csrf
  }
  if (body) headers['Content-Type'] = 'application/json'

  const res = await fetch('/api/admin/' + path, {
    method,
    headers,
    body: body && JSON.stringify(body),
  })
  if (res.ok) return res.status === 204 ? null : res.json()

  const { error } = await res.json().catch(() => ({}))
  if (error === 'CSRF' && retry) {
    // old token, e.g. backend restarted
    csrf = null
    return api(path, { method, body }, false)
  }
  if (error === 'UNAUTHORIZED') onUnauthorized()
  throw new Error(error || 'UNKNOWN')
}

const MESSAGES = {
  INVALID_CREDENTIALS: 'Nieprawidłowy email lub hasło.',
  TOO_MANY_ATTEMPTS: 'Zbyt wiele nieudanych prób. Spróbuj ponownie za 15 minut.',
  WEAK_PASSWORD: 'Hasło musi mieć od 10 do 64 znaków i nie może być takie samo jak email.',
  WRONG_PASSWORD: 'Obecne hasło jest nieprawidłowe.',
  INVALID_OR_EXPIRED_TOKEN: 'Link jest nieważny lub wygasł.',
}

export function message(err) {
  return MESSAGES[err.message] || 'Coś poszło nie tak. Spróbuj ponownie.'
}

export const PASSWORDS_DIFFER = 'Hasła nie są takie same.'
