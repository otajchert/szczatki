import { expect, test } from '@playwright/test'

const pages = [
  ['/pl', '/en'],
  ['/pl/wydarzenia', '/en/events'],
  ['/pl/galeria', '/en/gallery'],
  ['/pl/o-nas', '/en/about'],
]

test('every page has the right language and a heading', async ({ page }) => {
  for (const [pl, en] of pages) {
    for (const [path, lang] of [[pl, 'pl'], [en, 'en']]) {
      await page.goto(path)
      await expect(page.locator('html'), path).toHaveAttribute('lang', lang)
      await expect(page.locator('h1'), path).toBeVisible()
      await expect(page, path).toHaveTitle(/Szczątki/)
    }
  }
})

test('language switch keeps the page, slug and query', async ({ page }) => {
  const pairs = [...pages, ['/pl/wydarzenia/abc', '/en/events/abc'], ['/pl/galeria/abc', '/en/gallery/abc']]

  for (const [pl, en] of pairs) {
    await page.goto(pl + '?year=2025')
    await page.getByRole('link', { name: 'EN', exact: true }).click()
    await expect(page).toHaveURL(en + '?year=2025')
    await page.getByRole('link', { name: 'PL', exact: true }).click()
    await expect(page).toHaveURL(pl + '?year=2025')
  }
})

test('unknown address shows not found page in its language', async ({ page }) => {
  await page.goto('/pl/nie-ma-takiej-strony')
  await expect(page.getByRole('heading', { name: 'Nie znaleziono strony' })).toBeVisible()
  await expect(page.locator('main a[href="/pl"]')).toBeVisible()

  await page.goto('/en/no-such-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect(page.locator('main a[href="/en"]')).toBeVisible()
})

test('public site leaves no cookies or storage', async ({ page, context }) => {
  for (const [pl, en] of pages) {
    await page.goto(pl)
    await page.goto(en)
  }
  expect(await context.cookies()).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('admin panel only under its own path', async ({ page }) => {
  await page.goto(`/${process.env.ADMIN_PATH}/`)
  // TODO change when the login page is there
  await expect(page.getByText('Panel administracyjny Szczątki')).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')

  // guessed path looks like any missing page
  await page.goto('/zaplecze-admin/')
  await expect(page.getByRole('heading', { name: 'Nie znaleziono strony' })).toBeVisible()
})
