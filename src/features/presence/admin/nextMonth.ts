import { monthName } from '@/lib/calendar'
import { serialOf } from '@/lib/dates'
import { duplicateTab, type Tab } from '@/lib/google/tabs'
import { findMonthTab } from '../month'

/** Tab names as the team writes them: `Aout`, without its accent. */
export function presenceTabName(month: number): string {
  return month === 7 ? 'Aout' : monthName(month)
}

const FIRST_DAY_COLUMN = 1

/** A month tab to make from another one. month: 0 for January. */
export interface MonthCopy {
  source: Tab
  month: number
  title: string
}

export type NextMonthPlan =
  | ({ kind: 'create' } & MonthCopy)
  /** December is there: next comes the new year's workbook. */
  | { kind: 'newYear' }
  | { kind: 'empty' }

/** The month after the latest one in the workbook, copied from it. */
export function planNextMonth(tabs: Tab[]): NextMonthPlan {
  const titles = tabs.map(({ title }) => title)
  let latest: { month: number; tab: Tab } | null = null
  for (let month = 0; month < 12; month++) {
    const title = findMonthTab(titles, month)
    const tab = tabs.find((candidate) => candidate.title === title)
    if (tab) latest = { month, tab }
  }
  if (!latest) return { kind: 'empty' }
  if (latest.month === 11) return { kind: 'newYear' }
  const month = latest.month + 1
  return { kind: 'create', source: latest.tab, month, title: presenceTabName(month) }
}

/**
 * One batch, applied whole or not at all: the copy goes first (newest tab
 * first, as the team keeps them), its first day becomes the 1st of the month
 * (the other dates follow by formula), everyone's days are emptied and the
 * columns past the month's end hidden. The
 * date is written as a value, not as `=date(...)`: the API reads formulas in
 * the workbook's locale, with `;` between arguments in French.
 */
export function nextMonthRequests(
  plan: MonthCopy,
  year: number,
  newSheetId: number,
  /** Row after the last person (0-based): rows 4 to it are emptied. */
  peopleEnd: number,
): object[] {
  return [
    duplicateTab(plan.source, newSheetId, plan.title, 0),
    {
      updateCells: {
        start: { sheetId: newSheetId, rowIndex: 0, columnIndex: 1 },
        rows: [
          {
            values: [{ userEnteredValue: { numberValue: serialOf(year, plan.month, 1) } }],
          },
        ],
        fields: 'userEnteredValue',
      },
    },
    {
      updateCells: {
        range: {
          sheetId: newSheetId,
          startRowIndex: 3,
          endRowIndex: peopleEnd,
          startColumnIndex: 1,
          endColumnIndex: 32,
        },
        fields: 'userEnteredValue',
      },
    },
    ...dayColumnRequests(newSheetId, year, plan.month),
  ]
}

/** Columns B to AF: those past the end of the month are hidden, as the team does by hand. */
function dayColumnRequests(sheetId: number, year: number, month: number): object[] {
  const days = new Date(year, month + 1, 0).getDate()
  const columns = (start: number, end: number, hidden: boolean) => ({
    updateDimensionProperties: {
      range: { sheetId, dimension: 'COLUMNS', startIndex: start, endIndex: end },
      properties: { hiddenByUser: hidden },
      fields: 'hiddenByUser',
    },
  })
  const firstAfter = FIRST_DAY_COLUMN + days
  return [
    columns(FIRST_DAY_COLUMN, firstAfter, false),
    ...(days < 31 ? [columns(firstAfter, FIRST_DAY_COLUMN + 31, true)] : []),
  ]
}

const THIN = { style: 'SOLID', colorStyle: { rgbColor: { red: 0, green: 0, blue: 0 } } }
const NO_LINE = { style: 'NONE' }
/** Dates, dates again, O/F: the people start under them. */
const HEADER_ROWS = 3

/** Runs of consecutive columns sharing a kind: [first, last + 1, isWorkday]. */
function runs(workdays: boolean[]): [number, number, boolean][] {
  const found: [number, number, boolean][] = []
  workdays.forEach((workday, i) => {
    const last = found[found.length - 1]
    if (last && last[2] === workday) last[1] = i + 1
    else found.push([i, i + 1, workday])
  })
  return found
}

/**
 * The copy keeps the previous month's frames, drawn around its working days:
 * framed cells on working days (`O`), none on weekends and holidays (`F`).
 * workdays: one per day column, from B. rows: [first, last + 1], 0-based.
 * Days off are cleared first, then working days drawn over the shared edges;
 * the outer edges of the day columns are left alone (names and totals).
 */
export function frameRequests(
  sheetId: number,
  workdays: boolean[],
  rows: [number, number][],
): object[] {
  const range = (rowRange: [number, number], from: number, to: number) => ({
    sheetId,
    startRowIndex: rowRange[0],
    endRowIndex: rowRange[1],
    startColumnIndex: FIRST_DAY_COLUMN + from,
    endColumnIndex: FIRST_DAY_COLUMN + to,
  })
  const all = runs(workdays)
  const offs = all.filter(([, , workday]) => !workday)
  const ons = all.filter(([, , workday]) => workday)
  return rows.flatMap((rowRange) => [
    ...offs.map(([from, to]) => ({
      updateBorders: {
        range: range(rowRange, from, to),
        // Right under the header, the top edge is the line under its O/F row: it stays.
        ...(rowRange[0] !== HEADER_ROWS && { top: NO_LINE }),
        bottom: NO_LINE,
        innerHorizontal: NO_LINE,
        innerVertical: NO_LINE,
        ...(from > 0 && { left: NO_LINE }),
        ...(to < workdays.length && { right: NO_LINE }),
      },
    })),
    ...ons.map(([from, to]) => ({
      updateBorders: {
        range: range(rowRange, from, to),
        top: THIN,
        bottom: THIN,
        left: THIN,
        right: THIN,
        innerHorizontal: THIN,
        innerVertical: THIN,
      },
    })),
  ])
}
