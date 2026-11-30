import { duplicateTab, type Tab } from '@/lib/google/tabs'
import { normalizeText } from '@/lib/text'
import { FIRST_DAY_ROW, monthDays, nextMonth } from './calculs'

/** The Historique tabs: one per month closed, Calculs' block kept in values. */

/** « Historique 10-2026 » */
export function historyTitle(year: number, month: number): string {
  return `Historique ${String(month + 1).padStart(2, '0')}-${year}`
}

export function findHistory(tabs: Tab[], year: number, month: number): Tab | undefined {
  const wanted = normalizeText(historyTitle(year, month))
  return tabs.find((tab) => normalizeText(tab.title) === wanted)
}

/** The latest month archived: Historique tabs are kept newest first. */
export function latestHistory(tabs: Tab[]): Tab | undefined {
  return tabs.find((tab) => /^historique \d{2}-\d{4}$/.test(normalizeText(tab.title)))
}

/** The block of Calculs copied into an Historique: P4:S44, in values. */
export const ARCHIVED_RANGE = 'P4:S44'

/**
 * Calculs P4:S44 without the days after the month (its 31st row of a
 * 30-day month is the next month's 1st): those rows come out empty.
 */
export function monthBlock(block: unknown[][], year: number, month: number): unknown[][] {
  const lastRow = FIRST_DAY_ROW - 4 + monthDays(year, month).length
  return block.map((row, i) => (i <= lastRow ? row : []))
}

/** Calculs P4:S44 values written over an Historique's A1:D41 (every cell, emptied or set). */
function archiveValues(sheetId: number, block: unknown[][]): object {
  const cell = (value: unknown) =>
    typeof value === 'number'
      ? { userEnteredValue: { numberValue: value } }
      : typeof value === 'string' && value !== ''
        ? { userEnteredValue: { stringValue: value } }
        : {}
  return {
    updateCells: {
      start: { sheetId, rowIndex: 0, columnIndex: 0 },
      rows: Array.from({ length: 41 }, (_, r) => ({
        values: Array.from({ length: 4 }, (_, c) => cell(block[r]?.[c])),
      })),
      fields: 'userEnteredValue',
    },
  }
}

/**
 * Calculs P4:S44's formats over an Historique's A1:D41: its dates read
 * 01/11/2026 as in Calculs, whatever the copied Historique's cells said.
 */
function archiveFormats(calculsSheetId: number, sheetId: number): object {
  return {
    copyPaste: {
      source: {
        sheetId: calculsSheetId,
        startRowIndex: 3,
        endRowIndex: 44,
        startColumnIndex: 15,
        endColumnIndex: 19,
      },
      destination: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 41,
        startColumnIndex: 0,
        endColumnIndex: 4,
      },
      pasteType: 'PASTE_FORMAT',
    },
  }
}

/**
 * The month's Historique, holding the values of Calculs P4:S44 in A1:D41
 * with their formats, as the team does by hand: updated when there, else a
 * new tab right after Calculs, copied from the latest Historique for the rest
 * of its look (column widths, say).
 */
export function archiveRequests(
  calculsSheetId: number,
  existing: Tab | undefined,
  template: Tab | undefined,
  newSheetId: number,
  title: string,
  block: unknown[][],
): object[] {
  const sheetId = existing?.sheetId ?? newSheetId
  return [
    ...(existing
      ? []
      : [
          template
            ? duplicateTab(template, newSheetId, title, 1)
            : { addSheet: { properties: { sheetId: newSheetId, title, index: 1 } } },
        ]),
    archiveFormats(calculsSheetId, sheetId),
    archiveValues(sheetId, block),
  ]
}

/** The month the latest Historique holds, null when there is none. month: 0 for January. */
export function lastArchived(tabs: Tab[]): { year: number; month: number } | null {
  const latest = latestHistory(tabs)
  const [, mm, yyyy] = latest ? /(\d{2})-(\d{4})/.exec(latest.title)! : []
  return mm && yyyy ? { year: Number(yyyy), month: Number(mm) - 1 } : null
}

/** The month after the latest Historique: the one to fill (Calculs' own when none). */
export function monthToFill(
  tabs: Tab[],
  calculs: { year: number; month: number },
): { year: number; month: number } {
  const archived = lastArchived(tabs)
  return archived ? nextMonth(archived) : { year: calculs.year, month: calculs.month }
}
