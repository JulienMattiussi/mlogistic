import { batchUpdate, freeSheetId, readConditionalFormats, type Tab } from '@/lib/google/tabs'
import { findLegend } from './colors'
import { a1, readRange } from '@/lib/google/values'
import { normalizeText } from '@/lib/text'
import { peopleBlock, presentRowOf } from '../month'
import { planChecks, type CheckReport } from './checks'
import { removeTabImages } from '@/lib/tabImages'
import { findLeavers, type Leaver } from './leavers'
import { nextMonthRequests, type MonthCopy } from './nextMonth'

export interface CreatedMonth {
  title: string
  sheetId: number
  /** The tab it was copied from. */
  from: string
  /** Copied along, but they seem to have left during that month. */
  leavers: Leaver[]
  checks: CheckReport
  /** Images placed over the cells, removed from the new tab; null: left there (no script). */
  imagesRemoved: number | null
}

interface Options {
  /** Added to the creation batch (the other tabs to drop, for a new year's workbook). */
  alsoRequests?: object[]
  /** Run between the creation and the checks (the new year's holidays, read by the checks). */
  beforeChecks?: () => Promise<void>
}

/**
 * Creates the tab from `plan.source` in one batch, then looks it over and
 * fixes what can be, in a second one: if that one fails, the tab stays and
 * the report says so.
 */
export async function buildMonth(
  token: string,
  spreadsheetId: string,
  tabs: Tab[],
  plan: MonthCopy,
  year: number,
  { alsoRequests = [], beforeChecks }: Options = {},
): Promise<CreatedMonth> {
  // Down to the legend under the people (its code cells keep their colors).
  const source = await readRange(token, spreadsheetId, a1(plan.source.title, 'A1:AF100'))
  const block = peopleBlock(source)
  const sheetId = freeSheetId(tabs)
  // A tab of that name may still be there, dropped in the same batch (last
  // year's January): the new one takes a temporary name, renamed at the end.
  const taken = tabs.some((tab) => tab.title === plan.title)
  const creation = taken ? { ...plan, title: `${plan.title} ${sheetId}` } : plan
  await batchUpdate(token, spreadsheetId, [
    ...nextMonthRequests(creation, year, sheetId, block.end),
    ...alsoRequests,
    ...(taken
      ? [
          {
            updateSheetProperties: {
              properties: { sheetId, title: plan.title },
              fields: 'title',
            },
          },
        ]
      : []),
  ])
  const created = {
    title: plan.title,
    sheetId,
    from: plan.source.title,
    leavers: findLeavers(source),
  }
  try {
    await beforeChecks?.()
    const presentRow = presentRowOf(source)
    const holidaysTab = tabs.find(({ title }) => normalizeText(title) === 'jours-feries')
    const [header, holidays, rules, presentFormulas] = await Promise.all([
      // The O/F row is a formula: read once the sheet has worked it out for the new month.
      readRange(token, spreadsheetId, a1(plan.title, 'A1:AF3')),
      holidaysTab
        ? readRange(token, spreadsheetId, a1(holidaysTab.title, 'A1:A40')).then((rows) =>
            rows.map(([date]) => date).filter((date): date is number => typeof date === 'number'),
          )
        : Promise.resolve(null),
      readConditionalFormats(token, spreadsheetId, sheetId),
      presentRow === null
        ? Promise.resolve([[]])
        : readRange(
            token,
            spreadsheetId,
            a1(plan.title, `B${presentRow + 1}:AF${presentRow + 1}`),
            'FORMULA',
          ),
    ])
    const { requests, report } = planChecks({
      sheetId,
      year,
      month: plan.month,
      header,
      holidays,
      block,
      presentRow,
      presentFormulas: presentFormulas[0] ?? [],
      rules,
      legend: findLegend(source, block.end),
    })
    await batchUpdate(token, spreadsheetId, requests)
    const imagesRemoved = await removeTabImages(token, spreadsheetId, plan.title)
    if (imagesRemoved) {
      report.repaired.push(
        `${imagesRemoved} ${imagesRemoved > 1 ? 'images retirées' : 'image retirée'} des cellules.`,
      )
    }
    return { ...created, checks: report, imagesRemoved }
  } catch {
    return {
      ...created,
      imagesRemoved: null,
      checks: {
        repaired: [],
        warnings: ['Vérifications et réparations impossibles : regarde l’onglet dans Sheets.'],
      },
    }
  }
}
