import { batchUpdate, listTabs } from '@/lib/google/tabs'
import { a1, readRange } from '@/lib/google/values'
import { normalizeText } from '@/lib/text'
import { peopleOf } from '../month'
import { buildMonth, type CreatedMonth } from './buildMonth'
import { planNextMonth, type NextMonthPlan } from './nextMonth'

export async function readNextMonth(token: string, spreadsheetId: string): Promise<NextMonthPlan> {
  return planNextMonth(await listTabs(token, spreadsheetId))
}

/**
 * Plans again from the workbook as it is now (someone may have added the
 * month meanwhile), then builds the tab from the latest one.
 */
export async function createNextMonth(
  token: string,
  spreadsheetId: string,
  year: number,
): Promise<CreatedMonth> {
  const tabs = await listTabs(token, spreadsheetId)
  const plan = planNextMonth(tabs)
  if (plan.kind !== 'create') throw new Error('Plus de mois à créer dans ce classeur.')
  return buildMonth(token, spreadsheetId, tabs, plan, year)
}

/** Takes the created tab away again, whole. */
export async function cancelCreation(
  token: string,
  spreadsheetId: string,
  sheetId: number,
): Promise<void> {
  await batchUpdate(token, spreadsheetId, [{ deleteSheet: { sheetId } }])
}

/**
 * Deletes these people's rows from the new tab only, bottom up so that each
 * deletion leaves the rows still to delete in place. Rows are found again
 * by name just before: the tab is shared.
 */
export async function removePeople(
  token: string,
  spreadsheetId: string,
  tab: { title: string; sheetId: number },
  names: string[],
): Promise<string[]> {
  const people = peopleOf(await readRange(token, spreadsheetId, a1(tab.title, 'A1:A60')))
  const found = names
    .map((name) => people.find((person) => normalizeText(person.name) === normalizeText(name)))
    .filter((person) => person !== undefined)
    .sort((a, b) => b.row - a.row)
  if (found.length === 0) return []
  await batchUpdate(
    token,
    spreadsheetId,
    found.map(({ row }) => ({
      deleteDimension: {
        range: { sheetId: tab.sheetId, dimension: 'ROWS', startIndex: row, endIndex: row + 1 },
      },
    })),
  )
  return found.map(({ name }) => name).reverse()
}
