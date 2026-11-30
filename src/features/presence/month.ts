import { isoFromSerial, type IsoDate } from '@/lib/dates'
import { monthName } from '@/lib/calendar'
import { SetupError } from '@/lib/errors'
import { columnLetter } from '@/lib/google/values'
import { normalizeText } from '@/lib/text'
import { parseDayValue, type DayValue } from './codes'

/** Tab names as written in the sheet: `Aout` has no accent there, hence the comparison without accents. */
export function findMonthTab(tabs: string[], month: number): string | null {
  const wanted = normalizeText(monthName(month))
  return tabs.find((tab) => normalizeText(tab) === wanted) ?? null
}

/** Rows and columns of a monthly tab (see docs/sheets.md). */
const DATE_ROW = 0
const WORKDAY_ROW = 2
export const FIRST_PERSON_ROW = 3
const FIRST_DAY_COLUMN = 1
const LAST_DAY_COLUMN = 31

export interface PresenceDay {
  date: IsoDate
  workday: boolean
  /** The person's cell for that day, in A1 notation without the tab (e.g. `C14`). */
  cell: string
  value: DayValue
}

export interface PresenceMonth {
  tab: string
  /** The name as found in column A. */
  person: string
  /** Where that name sits (e.g. `A14`), checked again before each write. */
  personCell: string
  days: PresenceDay[]
}

export interface Person {
  name: string
  /** 0-based row in the tab. */
  row: number
}

export interface PeopleBlock {
  people: Person[]
  /** Row after the last person (0-based). */
  end: number
  /** Empty rows between people (0-based), left by hand. */
  blankRows: number[]
}

/**
 * The people, from row 4 down to « Présents au bureau » (or, without it, to
 * two empty rows in a row), empty rows in between skipped: one left by hand
 * must not hide the people under it.
 */
export function peopleBlock(grid: unknown[][]): PeopleBlock {
  const present = presentRowOf(grid)
  const people: Person[] = []
  let empties = 0
  for (let row = FIRST_PERSON_ROW; row < (present ?? grid.length); row++) {
    const name = grid[row]?.[0]
    if (typeof name === 'string' && name.trim()) {
      people.push({ name: name.trim(), row })
      empties = 0
    } else if (present === null && ++empties >= 2) {
      break
    }
  }
  const end = (people[people.length - 1]?.row ?? FIRST_PERSON_ROW - 1) + 1
  const named = new Set(people.map(({ row }) => row))
  const blankRows: number[] = []
  for (let row = FIRST_PERSON_ROW; row < end; row++) if (!named.has(row)) blankRows.push(row)
  return { people, end, blankRows }
}

export function peopleOf(grid: unknown[][]): Person[] {
  return peopleBlock(grid).people
}

/** Each person's last filled day of the tab's month (from B1's month), null when none. */
export function lastEntries(grid: unknown[][]): { name: string; last: IsoDate | null }[] {
  const dates = grid[DATE_ROW] ?? []
  const first = dates[FIRST_DAY_COLUMN]
  if (typeof first !== 'number') return []
  const month = isoFromSerial(first).slice(0, 7)
  return peopleOf(grid).map(({ name, row: rowIndex }) => {
    const row = grid[rowIndex] ?? []
    let last: IsoDate | null = null
    for (let column = FIRST_DAY_COLUMN; column <= LAST_DAY_COLUMN; column++) {
      const serial = dates[column]
      if (typeof serial !== 'number' || !String(row[column] ?? '').trim()) continue
      const date = isoFromSerial(serial)
      if (date.startsWith(month)) last = date
    }
    return { name, last }
  })
}

/** The « Présents au bureau » row under the people (0-based), null if absent. */
export function presentRowOf(grid: unknown[][]): number | null {
  const index = grid.findIndex(
    (row, at) =>
      at >= FIRST_PERSON_ROW &&
      typeof row[0] === 'string' &&
      normalizeText(row[0]).startsWith('presents au bureau'),
  )
  return index < 0 ? null : index
}

/** grid: the tab read from A1, raw values. */
export function readPresenceMonth(
  tab: string,
  grid: unknown[][],
  name: string,
  year: number,
  month: number,
): PresenceMonth {
  const person = peopleOf(grid).find((p) => normalizeText(p.name) === normalizeText(name))
  if (!person) {
    throw new SetupError(
      `« ${name} » n’est pas dans l’onglet ${tab} : vérifie ton nom dans les réglages.`,
    )
  }
  const { row } = person
  const dates = grid[DATE_ROW] ?? []
  const workdays = grid[WORKDAY_ROW] ?? []
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const days: PresenceDay[] = []
  for (let column = FIRST_DAY_COLUMN; column <= LAST_DAY_COLUMN; column++) {
    const serial = dates[column]
    if (typeof serial !== 'number') continue
    const date = isoFromSerial(serial)
    if (!date.startsWith(prefix)) continue
    days.push({
      date,
      workday: String(workdays[column] ?? '').toUpperCase() === 'O',
      cell: `${columnLetter(column)}${row + 1}`,
      value: parseDayValue(grid[row]?.[column]),
    })
  }
  if (days.length === 0) {
    throw new SetupError(
      `L’onglet ${tab} n’est pas celui de ${monthName(month).toLowerCase()} ${year} : vérifie le Sheet de présence dans les réglages.`,
    )
  }
  return { tab, person: person.name, personCell: `A${row + 1}`, days }
}
