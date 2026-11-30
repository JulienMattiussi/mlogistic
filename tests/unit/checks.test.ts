import { describe, expect, it } from 'vitest'
import { planChecks, type CheckInput } from '@/features/presence/admin/checks'
import { colorRequests } from '@/features/presence/admin/colors'
import { peopleBlock } from '@/features/presence/month'
import type { ConditionalFormat } from '@/lib/google/tabs'
import { novemberGrid } from '../support/presenceGrid'

const DECEMBER_1ST = 46357
const CHRISTMAS = DECEMBER_1ST + 24

/** December's first three rows, as the sheet works them out: weekends and Christmas off. */
function decemberHeader(): unknown[][] {
  const dates = ['T', ...Array.from({ length: 31 }, (_, i) => DECEMBER_1ST + i)]
  const flags = [
    'OUVRÉ/FÉRIÉ',
    ...Array.from({ length: 31 }, (_, i) => {
      const day = new Date(Date.UTC(2026, 11, i + 1)).getUTCDay()
      return day === 0 || day === 6 || DECEMBER_1ST + i === CHRISTMAS ? 'F' : 'O'
    }),
  ]
  return [dates, [...dates], flags]
}

const block = (end: number) => ({
  sheetId: 9,
  startRowIndex: 3,
  endRowIndex: end,
  startColumnIndex: 1,
  endColumnIndex: 32,
})

function cleanRules(end: number): ConditionalFormat[] {
  const rule = (type: string, value: string) => ({
    ranges: [block(end)],
    booleanRule: { condition: { type, values: [{ userEnteredValue: value }] } },
  })
  return [
    ...['P', 'T', 'A', 'D'].map((code) => rule('TEXT_EQ', code)),
    rule('CUSTOM_FORMULA', '=LEN(TRIM(B4))>0'),
    { ranges: [{ sheetId: 9 }], booleanRule: { condition: { type: 'DATE_IS' } } },
  ]
}

function input(overrides: Partial<CheckInput> = {}): CheckInput {
  const grid = novemberGrid({ 'Camille Martin': {}, 'Julien Mattiussi': {} })
  return {
    sheetId: 9,
    year: 2026,
    month: 11,
    header: decemberHeader(),
    holidays: [CHRISTMAS],
    block: peopleBlock(grid),
    presentRow: 6,
    presentFormulas: ['=IF(COUNTIFS(B4:B5, "=P")=0,"", COUNTIFS(B4:B5, "=P"))'],
    rules: cleanRules(5),
    ...overrides,
  }
}

const kinds = (requests: object[]) => requests.map((request) => Object.keys(request)[0])

describe('planChecks', () => {
  it('only frames a sound tab, with nothing to report', () => {
    const { requests, report } = planChecks(input())
    expect(report).toEqual({ repaired: [], warnings: [] })
    expect(new Set(kinds(requests))).toEqual(new Set(['updateBorders']))
  })

  it('rewrites the date rows when they are off', () => {
    const header = decemberHeader()
    header[0]![5] = 0
    const { requests, report } = planChecks(input({ header }))
    expect(report.repaired).toEqual(['Ligne des dates réécrite.'])
    const dates = requests.find((r) => 'updateCells' in r) as {
      updateCells: { rows: { values: { userEnteredValue: object }[] }[] }
    }
    expect(dates.updateCells.rows[0]!.values.slice(0, 3)).toEqual([
      { userEnteredValue: { numberValue: DECEMBER_1ST } },
      { userEnteredValue: { formulaValue: '=B1+1' } },
      { userEnteredValue: { formulaValue: '=C1+1' } },
    ])
    expect(dates.updateCells.rows[1]!.values[0]).toEqual({
      userEnteredValue: { formulaValue: '=B1' },
    })
  })

  it('puts the O/F row right, day by day', () => {
    const header = decemberHeader()
    header[2]![25] = 'O'
    header[2]![1] = ''
    const { report } = planChecks(input({ header }))
    expect(report.repaired).toEqual(['Ligne O/F corrigée sur 2 jours.'])
  })

  it('removes the empty rows between people, framing the rows as they end up', () => {
    const grid = novemberGrid({ 'Camille Martin': {}, '': {}, 'Julien Mattiussi': {} })
    const { requests, report } = planChecks(
      input({ block: peopleBlock(grid), presentRow: 7, rules: cleanRules(6) }),
    )
    expect(report.repaired).toEqual(['1 ligne vide retirée entre les personnes.'])
    expect(requests[0]).toEqual({
      deleteDimension: { range: { sheetId: 9, dimension: 'ROWS', startIndex: 4, endIndex: 5 } },
    })
    const framed = requests
      .filter(
        (r): r is { updateBorders: { range: { endRowIndex: number } } } => 'updateBorders' in r,
      )
      .map((r) => r.updateBorders.range.endRowIndex)
    expect(new Set(framed)).toEqual(new Set([5, 7]))
  })

  it('points out totals that miss people, and a missing holidays tab', () => {
    const { report } = planChecks(
      input({ holidays: null, presentFormulas: ['', '=COUNTIFS(C4:C4, "=P")'] }),
    )
    expect(report.warnings).toEqual([
      'Pas d’onglet JOURS-FERIES : seuls les week-ends sont comptés comme fériés.',
      'Les totaux « Présents au bureau » comptent les lignes 4 à 4, mais les personnes vont de la ligne 4 à 5.',
    ])
  })
})

describe('colorRequests', () => {
  it('leaves clean code colors alone', () => {
    expect(colorRequests(9, cleanRules(5), block(5), block(5))).toEqual([])
  })

  it('replaces drifted code rules only, keeping the others', () => {
    const drifted: ConditionalFormat[] = [
      { ranges: [{ sheetId: 9 }], booleanRule: { condition: { type: 'DATE_IS' } } },
      {
        ranges: [block(5), { sheetId: 9, startRowIndex: 0, endRowIndex: 1000 }],
        booleanRule: { condition: { type: 'TEXT_EQ', values: [{ userEnteredValue: '"D"' }] } },
      },
      {
        ranges: [block(5)],
        booleanRule: { condition: { type: 'TEXT_EQ', values: [{ userEnteredValue: 'P' }] } },
      },
    ]
    const requests = colorRequests(9, drifted, block(5), block(4))
    expect(requests.slice(0, 2)).toEqual([
      { deleteConditionalFormatRule: { sheetId: 9, index: 2 } },
      { deleteConditionalFormatRule: { sheetId: 9, index: 1 } },
    ])
    expect(
      requests
        .slice(2)
        .map(
          (r) =>
            (r as { addConditionalFormatRule: { index: number } }).addConditionalFormatRule.index,
        ),
    ).toEqual([0, 1, 2, 3, 4])
    expect(requests[2]).toMatchObject({
      addConditionalFormatRule: {
        rule: {
          ranges: [block(4)],
          booleanRule: { condition: { type: 'TEXT_EQ', values: [{ userEnteredValue: 'P' }] } },
        },
      },
    })
  })
})
