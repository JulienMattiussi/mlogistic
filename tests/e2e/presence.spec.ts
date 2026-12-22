import { expect, test } from '@playwright/test'
import { openSignedIn, PRESENCE_ID } from './support/fakeGoogle'

const shot = (name: string) => (process.env.SHOTS ? `${process.env.SHOTS}/${name}.png` : undefined)

test('home: today is filled in one tap, without scrolling', async ({ page }) => {
  const fake = await openSignedIn(page)
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByRole('button', { name: 'Présentiel' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const scrolls = await page.evaluate(
    () => document.documentElement.scrollHeight > document.documentElement.clientHeight,
  )
  expect(scrolls).toBe(false)
  // The month so far, as the recap to validate will count it: Friday 6 is an A.
  await expect(today.getByText(/^Novembre : 1 jour de congés · \d+ jours à saisir$/)).toBeVisible()
  await page.screenshot({ path: shot('home') })

  await today.getByRole('button', { name: 'Télétravail' }).tap()
  await expect(today.getByRole('button', { name: 'Télétravail' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect.poll(() => fake.writes.get("'Novembre'!C5")).toBe('T')
})

test('month: weeks set apart, holidays shown, a half day written', async ({ page }) => {
  const fake = await openSignedIn(page, '/presence')
  await expect(page.getByRole('button', { name: 'lundi 2 : Présentiel' })).toBeVisible()
  await expect(page.getByText('Férié')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ouvrir Novembre dans Sheets' })).toHaveAttribute(
    'href',
    /\/edit#gid=\d+$/,
  )
  await page.screenshot({ path: shot('month') })

  await page.getByRole('button', { name: 'mercredi 4 : Présentiel' }).tap()
  await page.getByRole('button', { name: 'Matin / après-midi' }).tap()
  await page.getByRole('button', { name: 'Après-midi : Absent' }).tap()
  await expect(page.getByRole('button', { name: /mercredi 4 : Matin : Présentiel/ })).toBeVisible()
  await expect.poll(() => fake.writes.get("'Novembre'!E5")).toBe('P/A')
  // Both halves set: the row closes by itself.
  await expect(page.getByRole('button', { name: /mercredi 4 : Matin/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await page.screenshot({ path: shot('month-half-day') })
})

test('screens slide in and out, the month slides with its arrows', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'warning' || message.type() === 'error') warnings.push(message.text())
  })
  await openSignedIn(page)
  await page.getByRole('link', { name: 'Tout le mois' }).tap()
  await page.waitForTimeout(120)
  await page.screenshot({ path: shot('slide-forward') })
  await expect(page.getByRole('heading', { name: 'Présence' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'lundi 2 : Présentiel' })).toBeVisible()

  await page.getByRole('button', { name: 'Mois suivant' }).tap()
  await expect(page.getByText('Décembre 2026')).toBeVisible()

  await page.getByRole('link', { name: 'Retour' }).tap()
  await expect(page.getByRole('region', { name: 'Aujourd’hui' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Présence' })).toHaveCount(0)
  expect(warnings.filter((text) => /aria-hidden/i.test(text))).toEqual([])
})

test('a row moved under the user: the write is refused, a reload is offered', async ({ page }) => {
  const fake = await openSignedIn(page)
  await expect(
    page.getByRole('region', { name: 'Aujourd’hui' }).getByRole('button', { name: 'Présentiel' }),
  ).toBeVisible()
  // Someone inserts a row above Julien's in the shared sheet.
  fake.workbooks[PRESENCE_ID]!.Novembre!.splice(3, 0, ['Anne Nouvelle'])
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await today.getByRole('button', { name: 'Télétravail' }).tap()

  await expect(today.getByRole('alert')).toContainText('Les lignes du Sheet ont bougé')
  expect(fake.writes.size).toBe(0)
  await page.screenshot({ path: shot('save-error') })
  await today.getByRole('button', { name: 'Recharger' }).tap()
  await expect(today.getByRole('alert')).toHaveCount(0)
})

test('month: the badge applies the quick code, the empty pastille fills the rest', async ({
  page,
}) => {
  const fake = await openSignedIn(page, '/presence')
  await page.getByRole('button', { name: 'Code rapide : Présentiel' }).tap()
  await page.getByRole('button', { name: 'Télétravail', exact: true }).tap()
  await page.getByRole('button', { name: 'jeudi 5 : mettre Télétravail' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!F5")).toBe('T')
  await expect(page.getByRole('button', { name: 'jeudi 5 : Télétravail' })).toBeVisible()

  page.once('dialog', (dialog) => {
    expect(dialog.message()).toMatch(
      /^Mettre T \(Télétravail\) sur les \d+ jours vides du mois \?$/,
    )
    void dialog.accept()
  })
  await page.getByRole('button', { name: 'Mettre Télétravail sur les jours vides' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!Z5")).toBe('T')
  // Days already set stay as they are.
  expect(fake.writes.get("'Novembre'!C5")).toBeUndefined()
  await expect(
    page.getByRole('button', { name: 'Mettre Télétravail sur les jours vides' }),
  ).toBeHidden()
  await page.screenshot({ path: shot('month-quick') })

  page.once('dialog', (dialog) => {
    expect(dialog.message()).toMatch(/^Effacer les \d+ jours saisis du mois \?$/)
    void dialog.accept()
  })
  await page.getByRole('button', { name: 'Effacer tout le mois' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!C5")).toBe('')
  await expect(page.getByRole('button', { name: 'Effacer tout le mois' })).toBeHidden()
})

test('home: on the office network, today is set to Présentiel in one tap', async ({ page }) => {
  // Thursday 5 November, still empty; ipify answers the office's IP.
  const fake = await openSignedIn(page, {
    now: new Date(2026, 10, 5, 9),
    settings: { officeIps: ['82.64.1.2'] },
  })
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByText('Ton téléphone est sur le réseau du bureau.')).toBeVisible()
  await page.screenshot({ path: shot('home-office') })

  await today.getByRole('button', { name: 'Je suis au bureau' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!F5")).toBe('P')
  await expect(today.getByText('Ton téléphone est sur le réseau du bureau.')).toBeHidden()
})

test('home: at the office from the afternoon on, only the morning is left to pick', async ({
  page,
}) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 10, 5, 14),
    settings: { officeIps: ['82.64.1.2'] },
  })
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByText('Au bureau cet après-midi : choisis ton matin.')).toBeVisible()
  await expect(today.getByRole('button', { name: 'Après-midi : Présentiel' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await today.getByRole('button', { name: 'Matin : Télétravail' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!F5")).toBe('T/P')
})

test('home: set to Télétravail, the office seen this afternoon turns it to Présentiel', async ({
  page,
}) => {
  // Monday 9 November, set to Télétravail beforehand.
  const fake = await openSignedIn(page, {
    now: new Date(2026, 10, 9, 15),
    settings: { officeIps: ['82.64.1.2'] },
  })
  fake.workbooks[PRESENCE_ID]!.Novembre![4]![9] = 'T'
  await page.reload()
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByText('Ton téléphone était au bureau cet après-midi.')).toBeVisible()
  await today.getByRole('button', { name: 'Présentiel cet après-midi' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!J5")).toBe('T/P')
})

test('home: a suggestion ignored stays ignored for the day', async ({ page }) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 10, 9, 15),
    settings: { officeIps: ['82.64.1.2'] },
  })
  fake.workbooks[PRESENCE_ID]!.Novembre![4]![9] = 'T'
  await page.reload()
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await today.getByRole('button', { name: 'Ignorer' }).tap()
  await expect(today.getByText('Ton téléphone était au bureau cet après-midi.')).toBeHidden()

  await page.reload()
  await expect(today.getByRole('button', { name: 'Télétravail' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(today.getByText('Ton téléphone était au bureau cet après-midi.')).toBeHidden()
})

test('home: elsewhere, nothing is suggested', async ({ page }) => {
  await openSignedIn(page, {
    now: new Date(2026, 10, 5, 9),
    settings: { officeIps: ['203.0.113.7'] },
  })
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByRole('button', { name: 'Présentiel' })).toBeVisible()
  await expect(today.getByText('Ton téléphone est sur le réseau du bureau.')).toBeHidden()
})

test('usual week: set in the settings, applied to this week from the home screen', async ({
  page,
}) => {
  const fake = await openSignedIn(page, '/settings')
  await page.getByRole('button', { name: 'Jeudi : Non renseigné' }).tap()
  await page.getByRole('button', { name: 'Télétravail' }).tap()
  await expect(page.getByRole('button', { name: 'Jeudi : Télétravail' })).toBeVisible()
  // A day picked: its row folds up.
  await expect(page.getByRole('button', { name: 'Matin / après-midi' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Lundi : Non renseigné' }).tap()
  await page.getByRole('button', { name: 'Matin / après-midi' }).tap()
  await page.getByRole('button', { name: 'Matin : Présentiel' }).tap()
  await page.getByRole('button', { name: 'Après-midi : Télétravail' }).tap()
  await page.getByText('Ma semaine type').scrollIntoViewIfNeeded()
  await page.screenshot({ path: shot('week-rhythm-settings') })
  await page.getByRole('button', { name: 'Enregistrer' }).tap()

  // Only Thursday 5 is still empty this week.
  const today = page.getByRole('region', { name: 'Aujourd’hui' })
  await expect(today.getByText('jeu. 5')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Réglages' })).toBeHidden()
  await page.screenshot({ path: shot('week-rhythm-home') })
  await today.getByRole('button', { name: 'Appliquer ma semaine type' }).tap()
  await expect.poll(() => fake.writes.get("'Novembre'!F5")).toBe('T')
  await expect(today.getByRole('button', { name: 'Appliquer ma semaine type' })).toBeHidden()
})
