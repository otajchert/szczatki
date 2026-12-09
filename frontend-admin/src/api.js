let csrf = null
let onUnauthorized = () => {}

export function setOnUnauthorized(fn) {
  onUnauthorized = fn
}

// new token after login / logout
export function resetCsrf() {
  csrf = null
}

// body: object -> json, FormData -> multipart (uploads)
export async function api(path, { method = 'GET', body } = {}, retry = true) {
  const headers = {}
  if (method !== 'GET') {
    if (!csrf) {
      const res = await fetch('/api/admin/auth/csrf')
      csrf = (await res.json()).token
    }
    headers['X-CSRF-TOKEN'] = csrf
  }
  const isForm = body instanceof FormData
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  const res = await fetch('/api/admin/' + path, {
    method,
    headers,
    body: body && (isForm ? body : JSON.stringify(body)),
  })
  if (res.ok) return res.status === 204 ? null : res.json()

  const { error, fields } = await res.json().catch(() => ({}))
  if (error === 'CSRF' && retry) {
    // old token, e.g. backend restarted
    csrf = null
    return api(path, { method, body }, false)
  }
  if (error === 'UNAUTHORIZED') onUnauthorized()
  const err = new Error(error || 'UNKNOWN')
  err.fields = fields || []
  throw err
}

const MESSAGES = {
  INVALID_CREDENTIALS: 'Nieprawidłowy email lub hasło.',
  TOO_MANY_ATTEMPTS: 'Zbyt wiele nieudanych prób. Spróbuj ponownie za 15 minut.',
  WEAK_PASSWORD: 'Hasło musi mieć od 10 do 64 znaków i nie może być takie samo jak email.',
  WRONG_PASSWORD: 'Obecne hasło jest nieprawidłowe.',
  INVALID_OR_EXPIRED_TOKEN: 'Link jest nieważny lub wygasł.',
  INVALID_IMAGE: 'Ten plik nie jest obsługiwanym zdjęciem (JPG, PNG lub WebP).',
  IMAGE_TOO_LARGE: 'Zdjęcie jest za duże (maks. 25 MB i 50 megapikseli).',
  AUTHOR_EXISTS: 'Taki autor już istnieje.',
  AUTHOR_IN_USE: 'Nie można usunąć – są przypisane prace.',
  TYPE_IN_USE: 'Nie można usunąć – są przypisane prace.',
}

export function message(err) {
  return MESSAGES[err.message] || 'Coś poszło nie tak. Spróbuj ponownie.'
}

export const PASSWORDS_DIFFER = 'Hasła nie są takie same.'
export const SAVED = 'Zapisano.'
