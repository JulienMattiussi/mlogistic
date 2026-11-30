const SPREADSHEET_URL = /\/spreadsheets\/d\/([\w-]+)/
const BARE_ID = /^[\w-]{25,}$/

/** The spreadsheet ID inside a Google Sheets URL (or the ID itself), null when there is none. */
export function spreadsheetIdOf(input: string): string | null {
  const text = input.trim()
  return SPREADSHEET_URL.exec(text)?.[1] ?? (BARE_ID.test(text) ? text : null)
}

/** A workbook in Google Sheets; on the phone, the Sheets app opens it. */
export function sheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
}

/** A tab in Google Sheets, likewise. */
export function tabUrl(spreadsheetId: string, sheetId: number): string {
  return `${sheetUrl(spreadsheetId)}#gid=${sheetId}`
}
