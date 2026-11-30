import { googleFetch, SHEETS_API } from './client'

/** A range in A1 notation, the tab name quoted so that any title works. */
export function a1(tab: string, cells: string): string {
  return `'${tab.replace(/'/g, "''")}'!${cells}`
}

/** 0 -> A, 25 -> Z, 26 -> AA. */
export function columnLetter(index: number): string {
  let letters = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters
  }
  return letters
}

/**
 * Raw values: numbers stay numbers, dates come as serial numbers (days since
 * 1899-12-30). `FORMULA` gives the formulas typed in the cells instead.
 */
export async function readRange(
  token: string,
  spreadsheetId: string,
  range: string,
  render: 'UNFORMATTED_VALUE' | 'FORMULA' = 'UNFORMATTED_VALUE',
): Promise<unknown[][]> {
  const params = new URLSearchParams({
    valueRenderOption: render,
    dateTimeRenderOption: 'SERIAL_NUMBER',
  })
  const { values = [] } = await googleFetch<{ values?: unknown[][] }>(
    token,
    `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(range)}?${params}`,
  )
  return values
}

/** Written as typed text (RAW): "P/T" must not become a date or a formula. */
export async function writeCell(
  token: string,
  spreadsheetId: string,
  range: string,
  value: string,
): Promise<void> {
  await googleFetch(
    token,
    `${SHEETS_API}/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ range, values: [[value]] }) },
  )
}

/** Several cells at once, in one request (RAW, as writeCell): all written or none. */
export async function writeCells(
  token: string,
  spreadsheetId: string,
  cells: { range: string; value: string }[],
): Promise<void> {
  await googleFetch(token, `${SHEETS_API}/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: cells.map(({ range, value }) => ({ range, values: [[value]] })),
    }),
  })
}
