import { expect, test } from '@playwright/test'
import { novemberGrid } from '../support/presenceGrid'
import { openSignedIn, PRESENCE_ID } from './support/fakeGoogle'

test('admin: creates the next month from the latest one, then fills it', async ({ page }) => {
  const fake = await openSignedIn(page, {
    workbooks: {
      [PRESENCE_ID]: {
        Novembre: novemberGrid({ 'Camille Martin': { 2: 'T' }, 'Julien Mattiussi': { 2: 'P' } }),
        'JOURS-FERIES': [],
      },
    },
  })
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin).toContainText('Dernier mois du Sheet : Novembre')
  if (process.env.SHOTS) {
    await admin.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${process.env.SHOTS}/admin.png` })
  }

  page.once('dialog', (dialog) => void dialog.accept())
  await admin.getByRole('button', { name: 'Créer l’onglet Décembre' }).tap()
  await expect(admin.getByRole('status')).toHaveText('Onglet Décembre créé.')
  await expect(admin.getByRole('link', { name: 'Ouvrir Décembre dans Sheets' })).toHaveAttribute(
    'href',
    new RegExp(`/spreadsheets/d/${PRESENCE_ID}/edit#gid=\\d+$`),
  )
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/admin-created.png` })
  await expect(admin).toContainText('la suite est le classeur 2027')

  const [, frames] = fake.batches
  const framed = (
    frames as { updateBorders?: { range: { startColumnIndex: number }; top?: { style: string } } }[]
  )
    .flatMap(({ updateBorders }) => (updateBorders?.top?.style === 'SOLID' ? [updateBorders] : []))
    .map(({ range }) => range.startColumnIndex)
  // December 2026 starts on a Tuesday: the working weeks start at B (the 1st), H (the 7th),
  // O, V and AC, for the people rows and again for « Présents au bureau ».
  expect(framed).toEqual([1, 7, 14, 21, 28, 1, 7, 14, 21, 28])
  const workbook = fake.workbooks[PRESENCE_ID]!
  expect(Object.keys(workbook)).toEqual(['Décembre', 'Novembre', 'JOURS-FERIES'])
  expect(workbook.Décembre![4]!.slice(1, 4)).toEqual(['', '', ''])
  expect(workbook.Novembre![4]![2]).toBe('P')

  await page.getByRole('link', { name: 'Tout le mois' }).tap()
  await page.getByRole('button', { name: 'Mois suivant' }).tap()
  await expect(page.getByRole('button', { name: 'mardi 1 : Non renseigné' })).toBeVisible()
})

test('admin: refusing the confirmation creates nothing', async ({ page }) => {
  const fake = await openSignedIn(page, {
    workbooks: { [PRESENCE_ID]: { Novembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
  })
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('button', { name: 'Créer l’onglet Décembre' }).tap()
  await expect(page.getByRole('region', { name: 'Administration' })).toContainText(
    'Dernier mois du Sheet : Novembre',
  )
  expect(Object.keys(fake.workbooks[PRESENCE_ID]!)).toEqual(['Novembre'])
})

test('admin: a red dot shows from 5 days before the end of the month', async ({ page }) => {
  await openSignedIn(page, {
    now: new Date(2026, 10, 27, 9),
    workbooks: { [PRESENCE_ID]: { Novembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
  })
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin.getByRole('img', { name: 'Création à faire' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Administration à faire' })).toBeVisible()
  if (process.env.SHOTS) {
    await admin.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${process.env.SHOTS}/admin-dot.png` })
  }
})

test('admin: no dot before then', async ({ page }) => {
  await openSignedIn(page, {
    workbooks: { [PRESENCE_ID]: { Novembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
  })
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin).toContainText('Dernier mois du Sheet : Novembre')
  await expect(admin.getByRole('img', { name: 'Création à faire' })).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Administration à faire' })).toHaveCount(0)
})

test('admin: proposes to remove who left last month, from the new tab only', async ({ page }) => {
  const days = [2, 3, 4, 5, 6, 9, 10, 12, 13, 16, 17, 18, 19, 20, 23, 24, 25]
  const upTo = (last: number) =>
    Object.fromEntries(days.filter((day) => day <= last).map((day) => [day, 'P']))
  const fake = await openSignedIn(page, {
    now: new Date(2026, 10, 25, 9),
    workbooks: {
      [PRESENCE_ID]: {
        Novembre: novemberGrid({
          'Camille Martin': upTo(25),
          'Lucas Bernard': upTo(6),
          'Julien Mattiussi': upTo(25),
        }),
      },
    },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  const admin = page.getByRole('region', { name: 'Administration' })
  await admin.getByRole('button', { name: 'Créer l’onglet Décembre' }).tap()

  const lucas = admin.getByRole('checkbox', { name: /Lucas Bernard/ })
  await expect(lucas).toBeChecked()
  await expect(admin).toContainText('Dernière saisie : vendredi 6 novembre')
  await expect(admin.getByRole('checkbox')).toHaveCount(1)
  if (process.env.SHOTS) {
    await lucas.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${process.env.SHOTS}/admin-leavers.png` })
  }

  await admin.getByRole('button', { name: 'Retirer de Décembre' }).tap()
  await expect(admin).toContainText('Lucas Bernard retiré de Décembre.')
  await admin.getByRole('button', { name: 'C’est bon' }).tap()
  await expect(admin.getByRole('status')).toHaveCount(0)
  await expect(admin).toContainText('la suite est le classeur 2027')
  const names = (tab: string) => fake.workbooks[PRESENCE_ID]![tab]!.slice(3, 6).map((row) => row[0])
  expect(names('Décembre')).toEqual(['Camille Martin', 'Julien Mattiussi', undefined])
  expect(names('Novembre')).toEqual(['Camille Martin', 'Lucas Bernard', 'Julien Mattiussi'])
})

test('admin: reports the checks, and the creation can be cancelled', async ({ page }) => {
  const fake = await openSignedIn(page, {
    workbooks: {
      [PRESENCE_ID]: {
        Novembre: novemberGrid({ 'Camille Martin': {}, '': {}, 'Julien Mattiussi': { 2: 'P' } }),
      },
    },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  const admin = page.getByRole('region', { name: 'Administration' })
  await admin.getByRole('button', { name: 'Créer l’onglet Décembre' }).tap()

  const checks = admin.getByRole('list', { name: 'Vérifications' })
  await expect(checks).toContainText('Réparé : 1 ligne vide retirée entre les personnes.')
  await expect(checks).toContainText('Réparé : Couleurs des codes remises au propre.')
  await expect(checks).toContainText('Réparé : 2 images retirées des cellules.')
  await expect(admin).not.toContainText('retire-les dans Sheets')
  expect(fake.scriptRuns).toEqual([[PRESENCE_ID, 'Décembre']])
  await expect(checks).toContainText('À vérifier : Pas d’onglet JOURS-FERIES')
  expect(fake.workbooks[PRESENCE_ID]!.Décembre!.slice(3, 5).map((row) => row[0])).toEqual([
    'Camille Martin',
    'Julien Mattiussi',
  ])
  if (process.env.SHOTS) {
    await checks.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${process.env.SHOTS}/admin-checks.png` })
  }

  await admin.getByRole('button', { name: 'Annuler la création' }).tap()
  await expect(admin).toContainText('Dernier mois du Sheet : Novembre')
  expect(Object.keys(fake.workbooks[PRESENCE_ID]!)).toEqual(['Novembre'])
})

test('admin: in late December, creates the next year’s workbook from December', async ({
  page,
}) => {
  const december = novemberGrid({
    'Camille Martin': { 2: 'T' },
    'Lucas Bernard': {},
    'Julien Mattiussi': { 2: 'P' },
  })
  const fake = await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: {
      [PRESENCE_ID]: {
        Décembre: december,
        Novembre: novemberGrid({ 'Julien Mattiussi': {} }),
        // Last year's January is still there when the new one is made.
        Janvier: novemberGrid({ 'Julien Mattiussi': {} }),
        'JOURS-FERIES': [[46023, 'Jour de l’an']],
      },
    },
    drive: {
      permissions: [
        { type: 'user', role: 'owner', emailAddress: 'alex@marmelab.com', displayName: 'Alex D' },
        { type: 'user', role: 'writer', emailAddress: 'julien@marmelab.com' },
        { type: 'user', role: 'writer', emailAddress: 'camille@marmelab.com' },
        { type: 'domain', role: 'reader', domain: 'marmelab.com' },
      ],
    },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin.getByRole('img', { name: 'Création à faire' })).toBeVisible()
  await admin.getByRole('button', { name: 'Créer le classeur 2027' }).tap()

  await expect(admin.getByRole('status')).toHaveText('Classeur 2027 créé, avec son onglet Janvier.')
  await expect(admin).toContainText('3 partages recopiés depuis le classeur précédent.')
  await expect(admin).toContainText('Réparé : 2 images retirées de JOURS-FERIES.')
  expect(fake.scriptRuns).toEqual([
    [`copy-of-${PRESENCE_ID}`, 'Janvier'],
    [`copy-of-${PRESENCE_ID}`, 'JOURS-FERIES'],
  ])
  await expect(admin.getByRole('checkbox', { name: /Lucas Bernard/ })).toBeChecked()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/admin-year.png` })

  const copy = fake.workbooks[`copy-of-${PRESENCE_ID}`]!
  expect(Object.keys(copy)).toEqual(['Janvier', 'JOURS-FERIES'])
  expect(copy['JOURS-FERIES']![1]).toEqual([46475, 'Lundi de Pâques'])
  expect(copy['JOURS-FERIES']![5]).toEqual(['plus férié', 'Pentecôte'])
  const holidayCells = fake.batches
    .flat()
    .map(
      (request) =>
        (
          request as {
            updateCells?: {
              start?: { columnIndex: number }
              rows?: { values: { userEnteredFormat?: object }[] }[]
            }
          }
        ).updateCells,
    )
    .find((update) => update?.start?.columnIndex === 0)
  // Shown as dates (01/01/2027), not as serials.
  expect(holidayCells!.rows![0]!.values[0]!.userEnteredFormat).toEqual({
    numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' },
  })
  expect(copy.Janvier![0]![1]).toBe(46388)
  expect(fake.shares.map(({ share }) => share)).toEqual([
    { type: 'user', role: 'writer', emailAddress: 'alex@marmelab.com' },
    { type: 'user', role: 'writer', emailAddress: 'camille@marmelab.com' },
    { type: 'domain', role: 'reader', domain: 'marmelab.com' },
  ])
  const settings = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('mlogistic.settings')!).presenceSheets)
  expect(await settings()).toContainEqual({
    year: 2027,
    url: `https://docs.google.com/spreadsheets/d/copy-of-${PRESENCE_ID}/edit`,
  })

  await admin.getByRole('button', { name: 'Annuler la création' }).tap()
  await expect(admin.getByRole('button', { name: 'Créer le classeur 2027' })).toBeVisible()
  expect(fake.trashed).toEqual([`copy-of-${PRESENCE_ID}`])
  expect(await settings()).toHaveLength(1)
})

test('admin: in a shared drive, the copy needs no sharing', async ({ page }) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: { [PRESENCE_ID]: { Décembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
    drive: {
      sharedDrive: true,
      permissions: [{ type: 'user', role: 'writer', emailAddress: 'x@marmelab.com' }],
    },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Créer le classeur 2027' }).tap()
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin).toContainText('Dans un Drive partagé : l’équipe y a accès')
  await expect(admin).toContainText('À vérifier : pas d’onglet JOURS-FERIES à mettre à jour.')
  expect(fake.shares).toEqual([])
})

test('admin: a workbook shared with the user, its sharing and folder out of reach', async ({
  page,
}) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: { [PRESENCE_ID]: { Décembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
    drive: { sharingHidden: true, folderHidden: true },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Créer le classeur 2027' }).tap()
  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin.getByRole('status')).toHaveText('Classeur 2027 créé, avec son onglet Janvier.')
  await expect(admin).toContainText('À vérifier : partages du classeur 2026 illisibles')
  await expect(admin).toContainText('la copie est dans ton Drive')
  expect(Object.keys(fake.workbooks)).toContain(`copy-of-${PRESENCE_ID}`)
})

test('admin: hands the new workbook over to last year’s owner, then it cannot be undone', async ({
  page,
}) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: { [PRESENCE_ID]: { Décembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
    drive: {
      permissions: [
        { type: 'user', role: 'owner', emailAddress: 'alex@marmelab.com', displayName: 'Alex D' },
      ],
    },
  })
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Créer le classeur 2027' }).tap()
  const admin = page.getByRole('region', { name: 'Administration' })
  await admin.getByRole('button', { name: 'Transférer la propriété à Alex D' }).tap()

  await expect(admin).toContainText('Propriété transférée à Alex D.')
  await expect(admin.getByRole('button', { name: 'Annuler la création' })).toHaveCount(0)
  expect(fake.shares.at(-1)).toEqual({
    fileId: `copy-of-${PRESENCE_ID}`,
    share: {
      type: 'user',
      role: 'owner',
      emailAddress: 'alex@marmelab.com',
      transferOwnership: true,
    },
  })
})

test('admin: a failure after the copy leaves no workbook behind', async ({ page }) => {
  const fake = await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: { [PRESENCE_ID]: { Décembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
  })
  await page.route(/:batchUpdate$/, (route) =>
    route.fulfill({ status: 400, json: { error: { message: 'Invalid requests[0]' } } }),
  )
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Créer le classeur 2027' }).tap()

  await expect(
    page.getByRole('region', { name: 'Administration' }).getByRole('alert'),
  ).toContainText('Invalid requests[0]')
  expect(fake.trashed).toEqual([`copy-of-${PRESENCE_ID}`])
})

test('admin: a next year’s workbook deleted from Drive is offered again', async ({ page }) => {
  await openSignedIn(page, {
    now: new Date(2026, 11, 27, 9),
    workbooks: { [PRESENCE_ID]: { Décembre: novemberGrid({ 'Julien Mattiussi': {} }) } },
  })
  // After the fake's own setup script, which writes the settings on every load.
  await page.addInitScript(() => {
    const settings = JSON.parse(localStorage.getItem('mlogistic.settings')!)
    settings.presenceSheets.push({
      year: 2027,
      url: 'https://docs.google.com/spreadsheets/d/deleted-workbook-2027-xxxxxx/edit',
    })
    localStorage.setItem('mlogistic.settings', JSON.stringify(settings))
  })
  await page.reload()

  const admin = page.getByRole('region', { name: 'Administration' })
  await expect(admin).toContainText('Le classeur 2027 des réglages n’existe plus')
  await expect(admin.getByRole('button', { name: 'Créer le classeur 2027' })).toBeVisible()
  await expect(admin.getByRole('img', { name: 'Création à faire' })).toBeVisible()
})
