import { expect, test } from '@playwright/test'

const adminPath = process.env.ADMIN_PATH

test('health is up', async ({ request }) => {
  const res = await request.get('/api/health')
  expect(res.status()).toBe(200)
  expect(await res.json()).toEqual({ status: 'UP' })
})

test('unknown api path gives json 404', async ({ request }) => {
  const res = await request.get('/api/does-not-exist')
  expect(res.status()).toBe(404)
  expect(await res.json()).toEqual({ error: 'NOT_FOUND' })
})

test('admin api needs login', async ({ request }) => {
  const res = await request.get('/api/admin/anything')
  expect(res.status()).toBe(401)
  expect(await res.json()).toEqual({ error: 'UNAUTHORIZED' })
})

test('security headers on public and admin responses', async ({ request }) => {
  const admin = [`/${adminPath}/`, '/api/admin/anything']

  for (const path of ['/pl', '/api/health', ...admin]) {
    const h = (await request.get(path)).headers()
    expect(h['x-content-type-options'], path).toBe('nosniff')
    expect(h['x-frame-options'], path).toBe('DENY')
    expect(h['content-security-policy'], path).toContain("default-src 'self'")
    expect(h['server'], path).toBe('nginx')

    if (admin.includes(path)) {
      expect(h['referrer-policy'], path).toBe('no-referrer')
      expect(h['x-robots-tag'], path).toBe('noindex, nofollow')
      expect(h['cache-control'], path).toBe('no-store')
    } else {
      expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin')
    }
  }
})

test('public site has no trace of the admin panel', async ({ request }) => {
  const html = await (await request.get('/pl')).text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  expect(assets.length).toBeGreaterThan(0)

  for (const file of ['/pl', ...assets]) {
    const text = await (await request.get(file)).text()
    for (const bad of [adminPath, '/api/admin', 'Panel administracyjny', 'Zaloguj', 'ustaw-haslo', 'nie-pamietam-hasla']) {
      expect(text, file).not.toContain(bad)
    }
  }
})
