import type { Page, Route } from '@playwright/test'
import { bikeGrid } from '../../support/bikeGrid'
import { novemberGrid } from '../../support/presenceGrid'

export const PRESENCE_ID = '1FakePresenceSheetForTests00000000000000000'
export const BIKE_ID = '1FakeBikeSheetForTests000000000000000000000'

/** Tabs by title, each a grid of raw values from A1, as the Sheets API returns them. */
type Workbook = Record<string, unknown[][]>

function base64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

/** Enough of an ID token for the web plugin, which only reads its expiry. */
const ID_TOKEN = `${base64url({ alg: 'none' })}.${base64url({ exp: 4_102_444_800, email: 'julien@marmelab.com' })}.x`

function presenceWorkbook(): Workbook {
  return {
    Décembre: novemberGrid({}),
    Novembre: novemberGrid({
      'Camille Martin': { 2: 'T' },
      'Julien Mattiussi': { 2: 'P', 3: 'p/t', 4: 'P', 6: 'A' },
    }),
  }
}

function columnIndex(letters: string): number {
  return [...letters].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1
}

/** `'Novembre'!C5` or `'Novembre'!A1:AF60` as a tab and a rectangle. */
function parseRange(range: string) {
  const [, quoted, start, end] = /^'(.*)'!([A-Z]+\d+)(?::([A-Z]+\d+))?$/.exec(range)!
  const cell = (ref: string) => {
    const [, col, row] = /^([A-Z]+)(\d+)$/.exec(ref)!
    return { col: columnIndex(col!), row: Number(row) - 1 }
  }
  return { tab: quoted!.replace(/''/g, "'"), from: cell(start!), to: cell(end ?? start!) }
}

const SHEETS_EPOCH = Date.UTC(1899, 11, 30)

interface GridRange {
  sheetId: number
  startRowIndex: number
  endRowIndex: number
  startColumnIndex: number
  endColumnIndex: number
}

/** The few batch requests the app sends, played on the in-memory workbook, formulas included. */
function applyBatch(workbook: Workbook, ids: Map<string, number>, requests: object[]): void {
  const titleOf = (sheetId: number) => [...ids].find(([, id]) => id === sheetId)![0]
  for (const request of requests as Record<string, Record<string, unknown>>[]) {
    if (request.duplicateSheet) {
      const { sourceSheetId, newSheetId, newSheetName, insertSheetIndex } =
        request.duplicateSheet as {
          sourceSheetId: number
          newSheetId: number
          newSheetName: string
          insertSheetIndex: number
        }
      if (newSheetName in workbook) {
        throw new Error(`Une feuille nommée "${newSheetName}" existe déjà.`)
      }
      const copy = structuredClone(workbook[titleOf(sourceSheetId)]!)
      const entries = Object.entries(workbook)
      for (const key of Object.keys(workbook)) delete workbook[key]
      entries.splice(insertSheetIndex, 0, [newSheetName, copy])
      Object.assign(workbook, Object.fromEntries(entries))
      ids.set(newSheetName, newSheetId)
    } else if (request.addSheet) {
      const { properties } = request.addSheet as { properties: { sheetId: number; title: string } }
      workbook[properties.title] = Array.from({ length: 50 }, () => [])
      ids.set(properties.title, properties.sheetId)
    } else if (request.updateSheetProperties) {
      const { properties } = request.updateSheetProperties as {
        properties: { sheetId: number; title: string }
      }
      const from = titleOf(properties.sheetId)
      const entries = Object.entries(workbook).map(([title, grid]) =>
        title === from ? ([properties.title, grid] as const) : ([title, grid] as const),
      )
      for (const key of Object.keys(workbook)) delete workbook[key]
      Object.assign(workbook, Object.fromEntries(entries))
      ids.delete(from)
      ids.set(properties.title, properties.sheetId)
    } else if (request.deleteSheet) {
      delete workbook[titleOf((request.deleteSheet as { sheetId: number }).sheetId)]
    } else if (request.deleteDimension) {
      const { range } = request.deleteDimension as {
        range: { sheetId: number; dimension: string; startIndex: number; endIndex: number }
      }
      workbook[titleOf(range.sheetId)]!.splice(range.startIndex, range.endIndex - range.startIndex)
    } else if (request.updateCells) {
      const update = request.updateCells as {
        range?: GridRange
        start?: { sheetId: number; rowIndex: number; columnIndex: number }
        rows?: {
          values: {
            userEnteredValue?: { numberValue?: number; stringValue?: string; formulaValue?: string }
          }[]
        }[]
      }
      if (update.start) {
        // Cells typed in, row by row from `start`.
        const { sheetId, rowIndex, columnIndex } = update.start
        const grid = workbook[titleOf(sheetId)]!
        update.rows!.forEach((row, r) =>
          row.values.forEach(({ userEnteredValue: value }, c) => {
            const cells = (grid[rowIndex + r] ??= [])
            // No value under the field mask: the cell is emptied.
            cells[columnIndex + c] =
              value?.numberValue ?? value?.stringValue ?? value?.formulaValue ?? ''
          }),
        )
        // The 1st of the month in B1: the sheet works the other dates and the O/F row out.
        const first = update.rows![0]!.values[0]!.userEnteredValue?.numberValue
        if (rowIndex === 0 && columnIndex === 1 && first !== undefined) {
          for (let col = 1; col <= 31; col++) {
            const serial = first + col - 1
            grid[0]![col] = serial
            grid[1]![col] = serial
            // Weekends only: the real sheet also reads its JOURS-FERIES tab.
            const weekday = new Date(SHEETS_EPOCH + serial * 86_400_000).getUTCDay()
            grid[2]![col] = weekday === 0 || weekday === 6 ? 'F' : 'O'
          }
        }
      } else if (update.range) {
        const { sheetId, startRowIndex, endRowIndex, startColumnIndex, endColumnIndex } =
          update.range
        const grid = workbook[titleOf(sheetId)]!
        for (let row = startRowIndex; row < endRowIndex; row++) {
          for (let col = startColumnIndex; col < endColumnIndex; col++) grid[row]![col] = ''
        }
      }
    }
  }
}

/**
 * The bike workbook's dates and totals, as its formulas give them: S4 = COUNTA(S14:S44),
 * S6 = S4 * G4, S8 = S6 * C8. Emptied cells are '' here (blank, not counted).
 */
function recomputeBike(workbook: Workbook): void {
  const grid = workbook.Calculs
  if (!grid) return
  // Q14:Q44 = DATE(S12, Q12, P14...): the dates follow the month in Q12/S12.
  const first = Math.round(
    (Date.UTC(Number(grid[11]![18]), Number(grid[11]![16]) - 1, 1) - SHEETS_EPOCH) / 86_400_000,
  )
  for (let i = 0; i < 31; i++) {
    const row = (grid[13 + i] ??= [])
    row[16] = first + i
    row[17] = first + i
  }
  const days = grid.slice(13, 44).filter((row) => (row[18] ?? '') !== '').length
  const km = Math.round(days * Number(grid[3]![6]) * 100) / 100
  grid[3]![18] = days
  grid[5]![18] = km
  grid[7]![18] = Math.round(km * Number(grid[7]![2]) * 100) / 100
}

export interface FakeGoogle {
  /** The workbooks by spreadsheet ID; change them to play another user. */
  workbooks: Record<string, Workbook>
  /** Values written, by A1 range (also applied to the workbooks). */
  writes: Map<string, string>
  /** Every batchUpdate's requests, in order (frames are only recorded). */
  batches: object[][]
  /** Shares added to Drive files, and files put in the bin. */
  shares: { fileId: string; share: object }[]
  trashed: string[]
  /** Parameters of each Apps Script run (the script removes 2 images each time). */
  scriptRuns: string[][]
  /** The settings file in Drive's hidden folder of the app, null when none. */
  appSettings: object | null
}

interface Options {
  path?: string
  /** Added to (or replacing) the default presence workbook. */
  workbooks?: Record<string, Workbook>
  /** The phone's clock; Monday 2 November 2026 at 9 by default. */
  now?: Date
  /** The presence workbook's Drive side: in a shared drive, and its shares otherwise. */
  drive?: {
    sharedDrive?: boolean
    permissions?: object[]
    sharingHidden?: boolean
    folderHidden?: boolean
  }
  /** The bike workbook lost its formulas: nothing is worked out but by the app. */
  bikeWithoutFormulas?: boolean
  /** Over the default settings (office IPs, say). */
  settings?: object
  /** The settings file already in Drive's hidden folder (another device saved it). */
  appSettings?: object
}

/**
 * Signed in as Julien with the presence sheet set, the Google APIs answered
 * locally from `workbooks` (and ipify: the phone is on 82.64.1.2): no real
 * account nor network in e2e. Today is Monday 2 November 2026.
 */
export async function openSignedIn(
  page: Page,
  options: Options | string = {},
): Promise<FakeGoogle> {
  const {
    path = '/',
    workbooks = {},
    now = new Date(2026, 10, 2, 9),
    drive = {},
    bikeWithoutFormulas = false,
    settings = {},
    appSettings = null,
  } = typeof options === 'string' ? { path: options } : options
  const fake: FakeGoogle = {
    workbooks: {
      [PRESENCE_ID]: presenceWorkbook(),
      // Julien rode on the 2nd only so far; his presence says P on the 2nd and 4th.
      [BIKE_ID]: { Calculs: bikeGrid(2026, 11, [2]), 'Historique 10-2026': [] },
      ...workbooks,
    },
    writes: new Map(),
    batches: [],
    shares: [],
    trashed: [],
    scriptRuns: [],
    appSettings,
  }
  await page.clock.setFixedTime(now)
  await page.addInitScript(
    ({ idToken, sheetId, bikeId, settings }) => {
      localStorage.setItem(
        'mlogistic.user',
        JSON.stringify({
          email: 'julien@marmelab.com',
          name: 'Julien Mattiussi',
          givenName: 'Julien',
          imageUrl: null,
        }),
      )
      localStorage.setItem(
        'capgo_social_login_google_state',
        JSON.stringify({ accessToken: 'fake-token', idToken }),
      )
      localStorage.setItem(
        'mlogistic.settings',
        JSON.stringify({
          presenceSheets: [
            { year: 2026, url: `https://docs.google.com/spreadsheets/d/${sheetId}/edit` },
          ],
          bikeSheetUrl: `https://docs.google.com/spreadsheets/d/${bikeId}/edit`,
          presenceName: '',
          ...settings,
        }),
      )
    },
    { idToken: ID_TOKEN, sheetId: PRESENCE_ID, bikeId: BIKE_ID, settings },
  )
  await page.route('https://www.googleapis.com/oauth2/v3/tokeninfo**', (route) =>
    route.fulfill({ json: { expires_in: '3600' } }),
  )
  await page.route('https://api.ipify.org/**', (route) =>
    route.fulfill({ json: { ip: '82.64.1.2' } }),
  )
  const names = new Map([
    [PRESENCE_ID, 'Planning Pointage Bureau 2026'],
    [BIKE_ID, 'Estimation indemnite velo'],
  ])
  // Drive's hidden folder of the app: one file, the settings.
  const APP_FILE = 'app-settings'
  const drivePath = (path: string) => (url: URL) =>
    url.hostname === 'www.googleapis.com' && url.pathname === path
  await page.route(drivePath('/drive/v3/files'), (route: Route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ json: { id: APP_FILE } })
      : route.fulfill({ json: { files: fake.appSettings ? [{ id: APP_FILE }] : [] } }),
  )
  await page.route(drivePath(`/upload/drive/v3/files/${APP_FILE}`), (route: Route) => {
    fake.appSettings = route.request().postDataJSON() as object
    return route.fulfill({ json: {} })
  })
  await page.route('https://www.googleapis.com/drive/v3/files/**', (route: Route) => {
    const request = route.request()
    const [id, action] = new URL(request.url()).pathname.replace('/drive/v3/files/', '').split('/')
    if (id === APP_FILE) return route.fulfill({ json: fake.appSettings })
    if (action === 'copy') {
      const copyId = `copy-of-${id}`
      fake.workbooks[copyId] = structuredClone(fake.workbooks[id!]!)
      names.set(copyId, (request.postDataJSON() as { name: string }).name)
      return route.fulfill({ json: { id: copyId } })
    }
    if (action === 'permissions' && request.method() === 'POST') {
      const transfer = new URL(request.url()).searchParams.get('transferOwnership') === 'true'
      const share = request.postDataJSON() as object
      fake.shares.push({
        fileId: id!,
        share: transfer ? { ...share, transferOwnership: true } : share,
      })
      return route.fulfill({ json: {} })
    }
    if (action === 'permissions') {
      if (drive.sharingHidden)
        return route.fulfill({ status: 403, json: { error: { message: 'Forbidden' } } })
      return route.fulfill({ json: { permissions: drive.permissions ?? [] } })
    }
    if (request.method() === 'PATCH') {
      fake.trashed.push(id!)
      delete fake.workbooks[id!]
      return route.fulfill({ json: {} })
    }
    if (!fake.workbooks[id!]) {
      return route.fulfill({ status: 404, json: { error: { message: 'File not found' } } })
    }
    return route.fulfill({
      json: {
        id,
        name: names.get(id!) ?? 'Classeur',
        ...(!drive.folderHidden && { parents: ['folder'] }),
        ...(drive.sharedDrive && { driveId: 'shared-drive' }),
      },
    })
  })
  await page.route('https://script.googleapis.com/**', (route) => {
    const { parameters } = route.request().postDataJSON() as { parameters: string[] }
    fake.scriptRuns.push(parameters)
    return route.fulfill({ json: { done: true, response: { result: 2 } } })
  })
  await page.route('https://calendrier.api.gouv.fr/**', (route) =>
    route.fulfill({
      json: {
        '2027-01-01': '1er janvier',
        '2027-03-29': 'Lundi de Pâques',
        '2027-05-01': '1er mai',
        '2027-05-06': 'Ascension',
        '2027-05-08': '8 mai',
        '2027-05-17': 'Lundi de Pentecôte',
        '2027-07-14': '14 juillet',
        '2027-08-15': 'Assomption',
        '2027-11-01': 'Toussaint',
        '2027-11-11': '11 novembre',
        '2027-12-25': 'Jour de Noël',
      },
    }),
  )
  const tabIds = new Map<string, Map<string, number>>()
  const idsOf = (id: string, workbook: Workbook) => {
    const ids = tabIds.get(id) ?? new Map<string, number>()
    tabIds.set(id, ids)
    Object.keys(workbook).forEach((title, index) => {
      if (!ids.has(title)) ids.set(title, 1000 + index)
    })
    return ids
  }
  await page.route('https://sheets.googleapis.com/**', (route: Route) => {
    const request = route.request()
    const url = new URL(request.url())
    const [, rawId, , encodedRange] = url.pathname.replace('/v4/spreadsheets/', '/').split('/')
    const id = rawId?.replace(/:batchUpdate$/, '')
    const workbook = fake.workbooks[id!]
    if (!workbook) return route.fulfill({ status: 404, json: { error: { message: 'Not found' } } })
    const ids = idsOf(id!, workbook)
    if (url.pathname.endsWith('/values:batchUpdate')) {
      const { data } = request.postDataJSON() as {
        data: { range: string; values: (string | number)[][] }[]
      }
      for (const { range, values } of data) {
        const { tab, from } = parseRange(range)
        fake.writes.set(range, String(values[0]![0]))
        const row = ((workbook[tab] ??= [])[from.row] ??= [])
        row[from.col] = values[0]![0]
      }
      return route.fulfill({ json: {} })
    }
    if (url.pathname.endsWith(':batchUpdate')) {
      const { requests } = request.postDataJSON() as { requests: object[] }
      fake.batches.push(requests)
      // All or nothing, as Google does: played on copies, kept only if it all goes through.
      const draft = structuredClone(workbook)
      const draftIds = new Map(ids)
      try {
        applyBatch(draft, draftIds, requests)
      } catch (error) {
        const message = `Invalid requests: ${(error as Error).message}`
        return route.fulfill({ status: 400, json: { error: { message } } })
      }
      if (!bikeWithoutFormulas) recomputeBike(draft)
      for (const key of Object.keys(workbook)) delete workbook[key]
      Object.assign(workbook, draft)
      ids.clear()
      draftIds.forEach((value, key) => ids.set(key, value))
      return route.fulfill({ json: {} })
    }
    if (url.searchParams.get('fields')?.includes('conditionalFormats')) {
      // No color rules: the app finds them drifted and adds a clean set (recorded in batches).
      return route.fulfill({
        json: { sheets: [...ids.values()].map((sheetId) => ({ properties: { sheetId } })) },
      })
    }
    if (url.searchParams.get('fields') === 'properties.title') {
      return route.fulfill({ json: { properties: { title: names.get(id!) ?? 'Classeur' } } })
    }
    if (url.searchParams.has('fields')) {
      return route.fulfill({
        json: {
          sheets: Object.keys(workbook).map((title) => ({
            properties: { title, sheetId: ids.get(title) },
          })),
        },
      })
    }
    const range = decodeURIComponent(encodedRange ?? '')
    const { tab, from, to } = parseRange(range)
    const grid = workbook[tab] ?? []
    if (request.method() === 'PUT') {
      const { values } = request.postDataJSON() as { values: (string | number)[][] }
      fake.writes.set(range, String(values[0]![0]))
      values.forEach((cells, r) => {
        const row = (grid[from.row + r] ??= [])
        cells.forEach((value, c) => (row[from.col + c] = value))
      })
      return route.fulfill({ json: {} })
    }
    const values = grid.slice(from.row, to.row + 1).map((row) => row.slice(from.col, to.col + 1))
    if (
      tab === 'Calculs' &&
      !bikeWithoutFormulas &&
      url.searchParams.get('valueRenderOption') === 'FORMULA'
    ) {
      // Read from A1: the cells recomputeBike works out.
      for (const row of [3, 5, 7]) values[row]![18] = '=...'
      values[11]![17] = '=...'
      for (const row of values.slice(13, 44)) row[16] = row[17] = '=...'
    }
    return route.fulfill({ json: { values } })
  })
  await page.goto(`/#${path}`)
  return fake
}
