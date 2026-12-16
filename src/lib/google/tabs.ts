import { googleFetch, SHEETS_API } from './client'

export interface Tab {
  title: string
  /** Google's numeric ID of the tab (the `gid` of its URL). */
  sheetId: number
}

/** The workbook's title. From Sheets, not Drive: most users do not grant Drive. */
export async function readTitle(token: string, spreadsheetId: string): Promise<string> {
  const { properties } = await googleFetch<{ properties: { title: string } }>(
    token,
    `${SHEETS_API}/${spreadsheetId}?fields=properties.title`,
  )
  return properties.title
}

/** The tabs, in the workbook's order. */
export async function listTabs(token: string, spreadsheetId: string): Promise<Tab[]> {
  const { sheets = [] } = await googleFetch<{ sheets?: { properties: Tab }[] }>(
    token,
    `${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
  )
  return sheets.map(({ properties: { title, sheetId } }) => ({ title, sheetId }))
}

/** Several changes to the workbook, applied together or not at all. */
export async function batchUpdate(
  token: string,
  spreadsheetId: string,
  requests: object[],
): Promise<void> {
  await googleFetch(token, `${SHEETS_API}/${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({ requests }),
  })
}

export interface GridRange {
  sheetId: number
  startRowIndex?: number
  endRowIndex?: number
  startColumnIndex?: number
  endColumnIndex?: number
}

/** A conditional format rule of a tab, as the API gives it (only what the app reads). */
export interface ConditionalFormat {
  ranges?: GridRange[]
  booleanRule?: {
    condition?: { type?: string; values?: { userEnteredValue?: string }[] }
    format?: object
  }
}

export async function readConditionalFormats(
  token: string,
  spreadsheetId: string,
  sheetId: number,
): Promise<ConditionalFormat[]> {
  const { sheets = [] } = await googleFetch<{
    sheets?: { properties: { sheetId: number }; conditionalFormats?: ConditionalFormat[] }[]
  }>(token, `${SHEETS_API}/${spreadsheetId}?fields=sheets(properties.sheetId,conditionalFormats)`)
  return sheets.find(({ properties }) => properties.sheetId === sheetId)?.conditionalFormats ?? []
}

/**
 * A tab ID free in the workbook. Chosen by the app (rather than by Google)
 * so that the new tab can be filled in the same batch that creates it.
 */
export function freeSheetId(tabs: Tab[]): number {
  const taken = new Set(tabs.map((tab) => tab.sheetId))
  for (;;) {
    const id = 1 + Math.floor(Math.random() * 2_000_000_000)
    if (!taken.has(id)) return id
  }
}

/** A copy of a tab, with its formats and formulas, at `index` in the workbook. */
export function duplicateTab(
  source: Tab,
  newSheetId: number,
  title: string,
  index: number,
): object {
  return {
    duplicateSheet: {
      sourceSheetId: source.sheetId,
      insertSheetIndex: index,
      newSheetId,
      newSheetName: title,
    },
  }
}
