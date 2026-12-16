import { expect, test } from '@playwright/test'
import { bikeGrid, frozenBikeGrid } from '../support/bikeGrid'
import { BIKE_ID, openSignedIn, PRESENCE_ID } from './support/fakeGoogle'

test('home: the month’s rides as the bike workbook counts them', async ({ page }) => {
  await openSignedIn(page)
  const bike = page.getByRole('region', { name: 'Vélo' })
  await expect(bike).toContainText('Novembre 2026')
  await expect(bike).toContainText('1 jour · 4,6 km · 1,15 €')
})

test('bike: the presence’s P become rides, written to the sheet on demand', async ({ page }) => {
  const fake = await openSignedIn(page, '/velo')
  const update = page.getByRole('button', { name: 'Mettre à jour le Sheet vélo' })
  await expect(page.getByRole('button', { name: 'lundi 2 : à vélo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(update).toBeDisabled()
  await expect(page.getByText('Le Sheet vélo est à jour.')).toBeVisible()
  // P on the 3rd (P/T) and 4th, not ridden in the sheet.
  await expect(page.getByRole('alert')).toContainText('2 jours ne correspondent pas à la présence')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/bike.png` })

  // Changed in the sheet since the app read it: P on the 9th too.
  fake.workbooks[PRESENCE_ID]!.Novembre![4]![9] = 'P'
  await page.getByRole('button', { name: 'Reprendre la présence' }).tap()
  await expect(page.getByRole('button', { name: 'lundi 9 : à vélo' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  // P on the 2nd and 4th, P/T on the 3rd: half a day at the office is a ride too.
  await expect(page.getByRole('button', { name: 'mardi 3 : à vélo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'mercredi 4 : à vélo' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('4 jours · 18,4 km · 4,60 €')
  await page.getByRole('button', { name: 'vendredi 6 : pas à vélo' }).tap()
  await expect(page.getByRole('status')).toHaveText('5 jours · 23 km · 5,75 €')
  await expect(page.getByText('4 jours à mettre à jour.')).toBeVisible()

  await update.tap()
  const column = () => fake.workbooks[BIKE_ID]!.Calculs!.slice(13, 44).map((row) => row[18])
  await expect.poll(() => column().slice(0, 9)).toEqual(['', 'x', 'x', 'x', '', 'x', '', '', 'x'])
  expect(column()[30]).toBe('')
  await expect(update).toBeDisabled()
  await expect(page.getByText('Le Sheet vélo est à jour.')).toBeVisible()
})

test('bike: rides being chosen survive the sheet read again in the background', async ({
  page,
}) => {
  await openSignedIn(page)
  await page.getByRole('link', { name: 'Mes trajets' }).tap()
  await page.getByRole('button', { name: 'jeudi 5 : pas à vélo' }).tap()
  // Leaving with a ride not written asks first.
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: 'Retour' }).tap()
  await page.getByRole('link', { name: 'Mes trajets' }).tap()

  // Shown from memory, read again behind: nothing changed in the sheet, nothing lost on screen.
  await expect(page.getByRole('button', { name: 'lundi 2 : à vélo' })).toBeVisible()
  await page.getByRole('button', { name: 'jeudi 5 : pas à vélo' }).tap()
  await page.waitForTimeout(300)
  await expect(page.getByRole('button', { name: 'jeudi 5 : à vélo' })).toBeVisible()
  await expect(page.getByText('1 jour à mettre à jour.')).toBeVisible()
})

test('bike: opens on today, centred (as far as the list can scroll)', async ({ page }) => {
  await openSignedIn(page, { path: '/velo', now: new Date(2026, 10, 17, 9) })
  const today = page.getByRole('button', { name: /^mardi 17 :/ })
  await expect(today).toBeInViewport()
  const box = (await today.boundingBox())!
  const middle = page.viewportSize()!.height / 2
  expect(Math.abs(box.y + box.height / 2 - middle)).toBeLessThan(page.viewportSize()!.height / 4)
})

test('bike: a sheet whose count disagrees with its x can be put right', async ({ page }) => {
  const fake = await openSignedIn(page, '/velo')
  // An old version wrote empty strings: COUNTA counted 31 days.
  const calculs = fake.workbooks[BIKE_ID]!.Calculs!
  calculs[3]![18] = 31
  await page.reload()

  await expect(
    page.getByText('Le Sheet vélo compte 31 jours pour 1 cochés : à mettre à jour.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Mettre à jour le Sheet vélo' }).tap()
  await expect
    .poll(() => fake.batches.at(-1))
    .toMatchObject([{ updateCells: { fields: 'userEnteredValue' } }])
})

test('bike: Calculs left on an archived month is moved on to the next one', async ({ page }) => {
  const fake = await openSignedIn(page, {
    path: '/velo',
    workbooks: {
      [BIKE_ID]: { Calculs: bikeGrid(2026, 10, [1]), 'Historique 10-2026': [['done']] },
    },
  })
  await expect(page.getByText('Le Sheet vélo est à mettre à jour.')).toBeVisible()
  await expect(page.getByText('Novembre 2026', { exact: true })).toBeVisible()
  // The presence is November's too, not the lagging month's.
  await page.getByRole('button', { name: 'Reprendre la présence' }).tap()
  await expect(page.getByRole('button', { name: 'lundi 2 : à vélo' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Mettre à jour le Sheet vélo' }).tap()

  await expect.poll(() => fake.workbooks[BIKE_ID]!.Calculs![11]![16]).toBe(11)
  expect(Object.keys(fake.workbooks[BIKE_ID]!)).toEqual(['Calculs', 'Historique 10-2026'])
  expect(fake.workbooks[BIKE_ID]!['Historique 10-2026']).toEqual([['done']])
  await expect(page.getByText('Le Sheet vélo est à jour.')).toBeVisible()
})

test('bike: closing the month before its end archives it and moves on', async ({ page }) => {
  const fake = await openSignedIn(page, '/velo')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Reprendre la présence' }).tap()
  await expect(page.getByRole('button', { name: 'mardi 3 : à vélo' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Clôturer novembre' }).tap()

  await expect(page.getByText('Novembre clôturé : Historique 11-2026 créé.')).toBeVisible()
  // In a browser, no Discord: the recap image downloaded, the message copied.
  const image = await download
  expect(image.suggestedFilename()).toBe('Historique 11-2026.png')
  if (process.env.SHOTS) await image.saveAs(`${process.env.SHOTS}/recap.png`)
  await expect(page.getByText('Image téléchargée et message copié')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Partager novembre sur Discord' })).toBeVisible()
  await expect(page.getByText('Décembre 2026', { exact: true })).toBeVisible()
  const workbook = fake.workbooks[BIKE_ID]!
  expect(Object.keys(workbook)).toEqual(['Calculs', 'Historique 11-2026', 'Historique 10-2026'])
  // Calculs P4:S44 in values at A1: November's 3 rides counted in D1, the 2nd on row 12.
  expect(workbook['Historique 11-2026']![0]![3]).toBe(3)
  expect(workbook['Historique 11-2026']![11]![3]).toBe('x')
  // Calculs on December, emptied.
  expect(workbook.Calculs![11]![16]).toBe(12)
  expect(workbook.Calculs!.slice(13, 44).every((row) => (row[18] ?? '') === '')).toBe(true)
  await expect(page.getByText('Le Sheet vélo est à jour.')).toBeVisible()
})

test('bike: a workbook without its formulas is read, written and closed all the same', async ({
  page,
}) => {
  const fake = await openSignedIn(page, {
    path: '/velo',
    bikeWithoutFormulas: true,
    workbooks: { [BIKE_ID]: { Calculs: frozenBikeGrid(2026, 11, [2], 7) } },
  })
  await expect(page.getByRole('button', { name: 'lundi 2 : à vélo' })).toBeVisible()
  await expect(page.getByText('compte 7 jours pour 1 cochés')).toBeVisible()
  await page.getByRole('button', { name: 'mardi 3 : pas à vélo' }).tap()
  await page.getByRole('button', { name: 'Mettre à jour le Sheet vélo' }).tap()
  await expect(page.getByText('Le Sheet vélo est à jour.')).toBeVisible()
  expect(fake.workbooks[BIKE_ID]!.Calculs![3]![18]).toBe(2)

  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Clôturer novembre' }).tap()
  await expect(page.getByText('Décembre 2026', { exact: true })).toBeVisible()
  const { Calculs, 'Historique 11-2026': closed } = fake.workbooks[BIKE_ID]!
  expect(closed![0]![3]).toBe(2)
  expect([Calculs![3]![18], Calculs![11]![17], Calculs![13]![17]]).toEqual([
    0,
    'décembre',
    'mardi 1',
  ])
})
