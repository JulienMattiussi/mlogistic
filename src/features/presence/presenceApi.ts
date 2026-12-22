import { monthName } from '@/lib/calendar'
import { tabUrl } from '@/lib/google/spreadsheetId'
import { listTabs } from '@/lib/google/tabs'
import { a1, readRange, writeCell, writeCells } from '@/lib/google/values'
import { normalizeText } from '@/lib/text'
import { formatDayValue, type DayValue } from './codes'
import { findMonthTab, readPresenceMonth, type PresenceDay, type PresenceMonth } from './month'

/** A day and what to write in it. */
export interface DayWrite {
  day: PresenceDay
  value: DayValue
}

/** A month as read, with the link to its tab in Google Sheets. */
export type LoadedMonth = PresenceMonth & { url: string }

/** Enough rows for the team, its totals and legend below. */
const TAB_RANGE = 'A1:AF60'

export async function loadPresenceMonth(
  token: string,
  spreadsheetId: string,
  name: string,
  year: number,
  month: number,
): Promise<LoadedMonth> {
  const tabs = await listTabs(token, spreadsheetId)
  const title = findMonthTab(
    tabs.map((tab) => tab.title),
    month,
  )
  const tab = tabs.find((candidate) => candidate.title === title)
  if (!tab) {
    throw new Error(`Pas encore d’onglet ${monthName(month)} dans le Sheet de présence.`)
  }
  const grid = await readRange(token, spreadsheetId, a1(tab.title, TAB_RANGE))
  return {
    ...readPresenceMonth(tab.title, grid, name, year, month),
    url: tabUrl(spreadsheetId, tab.sheetId),
  }
}

/**
 * The sheet is shared: someone may have added a row since it was read. The
 * name is checked again so that a write never lands on someone else's line.
 */
export async function savePresenceDays(
  token: string,
  spreadsheetId: string,
  month: PresenceMonth,
  writes: DayWrite[],
): Promise<void> {
  const [[name] = []] = await readRange(token, spreadsheetId, a1(month.tab, month.personCell))
  if (typeof name !== 'string' || normalizeText(name) !== normalizeText(month.person)) {
    throw new Error('Les lignes du Sheet ont bougé : recharge avant de saisir.')
  }
  const cells = writes.map(({ day, value }) => ({
    range: a1(month.tab, day.cell),
    value: formatDayValue(value),
  }))
  if (cells.length === 1) {
    await writeCell(token, spreadsheetId, cells[0]!.range, cells[0]!.value)
  } else {
    await writeCells(token, spreadsheetId, cells)
  }
}
