import { expect, test } from '@playwright/test'

const adminPath = process.env.ADMIN_PATH
const auth = '/api/admin/auth'

// only reads or requests that get refused, nothing changes on the server

test('admin api refuses everything without login', async ({ request }) => {
  const calls = [
    ['GET', `${auth}/me`],
    ['POST', `${auth}/logout`],
    ['POST', `${auth}/change-password`],
    ['GET', '/api/admin/users'],
    ['PUT', '/api/admin/bla-bla'],
    ['DELETE', '/api/admin/users/1'],
  ]

  for (const [method, path] of calls) {
    const res = await request.fetch(path, { method })
    expect(res.status(), `${method} ${path}`).toBe(401)
    expect(await res.json(), `${method} ${path}`).toEqual({ error: 'UNAUTHORIZED' })
  }
})

test('session cookie stays on the admin api and does not log in', async ({ request }) => {
  const res = await request.get(`${auth}/csrf`)
  expect(res.status()).toBe(200)
  expect((await res.json()).token).toBeTruthy()

  const { cookies } = await request.storageState()
  expect(cookies.find((c) => c.name === 'SZ_SESSION')).toMatchObject({
    httpOnly: true,
    sameSite: 'Strict',
    path: '/api/admin',
    secure: process.env.COOKIE_SECURE === 'true',
  })

  expect((await request.get(`${auth}/me`)).status()).toBe(401)
})

test('posts without the right csrf token are refused', async ({ request }) => {
  for (const path of ['login', 'forgot', 'reset']) {
    const res = await request.post(`${auth}/${path}`, { data: {} })
    expect(res.status(), path).toBe(403)
    expect(await res.json(), path).toEqual({ error: 'CSRF' })
  }

  await request.get(`${auth}/csrf`)
  const res = await request.post(`${auth}/login`, { data: {}, headers: { 'X-CSRF-TOKEN': 'please-work' } })
  expect(res.status()).toBe(403)
  expect(await res.json()).toEqual({ error: 'CSRF' })
})

test('bad link and bad input get json errors', async ({ request }) => {
  const { token } = await (await request.get(`${auth}/csrf`)).json()
  const headers = { 'X-CSRF-TOKEN': token }

  // link is checked before the password
  let res = await request.post(`${auth}/reset`, { headers, data: { token: 'bla-bla-bla', password: 'short' } })
  expect(res.status()).toBe(400)
  expect(await res.json()).toEqual({ error: 'INVALID_OR_EXPIRED_TOKEN' })

  res = await request.post(`${auth}/forgot`, { headers, data: { email: 'not an email' } })
  expect(res.status()).toBe(400)
  expect(await res.json()).toEqual({ error: 'VALIDATION' })

  res = await request.post(`${auth}/reset`, {
    headers: { ...headers, 'Content-Type': 'application/json' },
    data: '{"token": ',
  })
  expect(res.status()).toBe(400)
  expect(await res.json()).toEqual({ error: 'VALIDATION' })
})

test('admin pages in polish, link token leaves the address bar', async ({ page }) => {
  // not logged in -> login page
  await page.goto(`/${adminPath}/zmien-haslo`)
  await expect(page).toHaveURL(new RegExp(`/${adminPath}/logowanie`))
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Hasło', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Zaloguj się' })).toBeVisible()
  await expect(page.getByText('Pierwsze logowanie? Kliknij „Nie pamiętam hasła”, aby ustawić hasło.')).toBeVisible()

  await page.getByRole('link', { name: 'Nie pamiętam hasła' }).click()
  await expect(page).toHaveURL(new RegExp(`/${adminPath}/nie-pamietam-hasla`))
  await expect(page.getByRole('button', { name: 'Wyślij link' })).toBeVisible()

  // made-up link
  await page.goto(`/${adminPath}/ustaw-haslo#token=bla-bla-bla`)
  await expect(page.getByText('Od 10 do 64 znaków')).toBeVisible()
  await expect(page).not.toHaveURL(/token/)

  await page.getByLabel('Nowe hasło', { exact: true }).fill('please work 123')
  await page.getByLabel('Powtórz hasło', { exact: true }).fill('please work 123')
  await page.getByRole('button', { name: 'Ustaw hasło' }).click()
  await expect(page.getByText('Link jest nieważny lub wygasł.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nie pamiętam hasła' })).toBeVisible()
})
