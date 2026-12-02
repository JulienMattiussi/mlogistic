import { expect, test } from '@playwright/test'
import { openSignedIn } from './support/fakeGoogle'

test('settings: the current IP becomes an office one', async ({ page }) => {
  await openSignedIn(page, '/settings')
  await page.getByRole('button', { name: 'C’est le bureau' }).scrollIntoViewIfNeeded()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/settings-ip.png` })
  await page.getByRole('button', { name: 'C’est le bureau' }).tap()
  await expect(page.getByText('Tu es au bureau')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enregistrer' })).toBeEnabled()
  await page.getByRole('button', { name: 'Se déconnecter' }).scrollIntoViewIfNeeded()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/settings.png` })
})

test('settings: one presence workbook per year', async ({ page }) => {
  await openSignedIn(page, '/settings')
  await expect(page.getByLabel('Planning pointage bureau 2026')).toHaveValue(/spreadsheets/)
  // Each sheet's title under its link, to check it is the right one.
  await expect(page.getByLabel('Planning pointage bureau 2026')).toHaveAccessibleDescription(
    'Classeur : Planning Pointage Bureau 2026',
  )
  await expect(page.getByLabel('Sheet vélo')).toHaveAccessibleDescription(
    'Classeur : Estimation indemnite velo',
  )
  await page.getByRole('button', { name: 'Ajouter 2027' }).tap()
  await expect(page.getByLabel('Planning pointage bureau 2027')).toBeVisible()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/settings-years.png` })
})

test('settings: a sheet URL unfolds while edited', async ({ page }) => {
  await openSignedIn(page, '/settings')
  const field = page.getByLabel('Planning pointage bureau 2026')
  const atRest = (await field.boundingBox())!.height
  await field.focus()
  await expect.poll(async () => (await field.boundingBox())!.height).toBeGreaterThan(atRest * 1.5)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/settings-url.png` })
  await field.blur()
  await expect.poll(async () => (await field.boundingBox())!.height).toBe(atRest)
})

test('settings: nothing overflows on a small phone, buttons level with their field', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await openSignedIn(page, '/settings')
  await page.getByRole('button', { name: 'Ajouter 2027' }).tap()
  const top = async (name: string, role: 'button' | 'textbox') =>
    (await page.getByRole(role, { name, exact: true }).boundingBox())!.y
  // « Retirer » sits on its field's label line, above the field.
  const remove = (await page.getByRole('button', { name: 'Retirer 2026' }).boundingBox())!
  expect(remove.y + remove.height).toBeLessThanOrEqual(
    await top('Planning pointage bureau 2026', 'textbox'),
  )
  const overflows = await page.evaluate(() =>
    [...document.querySelectorAll('main *')].some(
      (el) => el.getBoundingClientRect().right > window.innerWidth + 0.5,
    ),
  )
  expect(overflows).toBe(false)
  // Only the settings' list scrolls, never the whole page past its end.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= document.documentElement.clientHeight,
    ),
  ).toBe(true)
  await page.getByRole('button', { name: 'Se déconnecter' }).scrollIntoViewIfNeeded()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/settings-320.png` })
})

test('settings: kept in Drive, a newer copy from another device taken', async ({ page }) => {
  const fake = await openSignedIn(page, {
    path: '/settings',
    appSettings: { savedAt: Date.UTC(2026, 10, 1), settings: { presenceName: 'Julien (Drive)' } },
  })
  await expect(page.getByLabel('Mon nom dans le Sheet')).toHaveValue('Julien (Drive)')
  await expect(page.getByText('Réglages sauvegardés dans ton Google Drive.')).toBeVisible()

  await page.getByLabel('Mon nom dans le Sheet').fill('Julien M.')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await expect
    .poll(
      () => (fake.appSettings as { settings?: { presenceName?: string } })?.settings?.presenceName,
    )
    .toBe('Julien M.')
})
