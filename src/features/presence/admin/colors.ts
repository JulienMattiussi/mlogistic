import type { ConditionalFormat, GridRange } from '@/lib/google/tabs'

/** A cell, 0-based. */
export interface Cell {
  row: number
  column: number
}

/** The sheet's own colors for the codes; anything else typed gets the yellow. */
const CODE_COLORS = [
  ['P', '#b7e1cd'],
  ['T', '#f4cccc'],
  ['A', '#a4c2f4'],
  ['D', '#f9cb9c'],
] as const
const OTHER_COLOR = '#ffd966'
/** Relative to the range's top-left cell; no argument separator, so any locale reads it. */
const NOT_EMPTY = '=LEN(TRIM(B4))>0'

function rgb(hex: string) {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255
  return { red: channel(1), green: channel(3), blue: channel(5) }
}

function valueOf(rule: ConditionalFormat): string {
  return (rule.booleanRule?.condition?.values?.[0]?.userEnteredValue ?? '').replace(/"/g, '').trim()
}

/** A rule coloring the codes (by its condition, whatever range it drifted to). */
function isCodeRule(rule: ConditionalFormat): boolean {
  const type = rule.booleanRule?.condition?.type
  const value = valueOf(rule)
  if (type === 'TEXT_EQ' || type === 'NUMBER_EQ') {
    return [...CODE_COLORS.map(([code]) => code), ...OTHER_LEGEND].includes(value.toUpperCase())
  }
  return type === 'CUSTOM_FORMULA' && /LEN\(TRIM\(/i.test(value)
}

/** Bounds of a range, an open side meaning the sheet's edge. */
const bounds = (range: GridRange) => ({
  top: range.startRowIndex ?? 0,
  bottom: range.endRowIndex ?? Infinity,
  left: range.startColumnIndex ?? 0,
  right: range.endColumnIndex ?? Infinity,
})

function covers(range: GridRange, block: GridRange): boolean {
  const outer = bounds(range)
  const inner = bounds(block)
  return (
    outer.top <= inner.top &&
    outer.bottom >= inner.bottom &&
    outer.left <= inner.left &&
    outer.right >= inner.right
  )
}

/** The legend's other entries, yellow like anything that is not P/T/A/D. */
const OTHER_LEGEND = ['S', '*']

/**
 * The legend's cell of each code (« P » next to « présentiel »..., and « S »,
 * « * »): the first cell below the people block holding just that code.
 */
export function findLegend(grid: unknown[][], belowRow: number): Partial<Record<string, Cell>> {
  const legend: Partial<Record<string, Cell>> = {}
  grid.forEach((cells, row) => {
    if (row < belowRow) return
    cells?.forEach((value, column) => {
      const text = typeof value === 'string' ? value.trim() : ''
      const code = [...CODE_COLORS.map(([candidate]) => candidate), ...OTHER_LEGEND].find(
        (candidate) => candidate === text,
      )
      if (code && !legend[code]) legend[code] = { row, column }
    })
  })
  return legend
}

/** The five code rules: P, T, A, D, then the yellow for anything else. */
const PLANNED = [
  ...CODE_COLORS.map(([code, color]) => ({ type: 'TEXT_EQ', value: code, color })),
  { type: 'CUSTOM_FORMULA', value: NOT_EMPTY, color: OTHER_COLOR },
]

/**
 * The five code rules, in order, each covering the whole people block. They
 * may reach further (the whole sheet, say). The legend is not theirs: it gets
 * a plain fill (`legendFill`).
 */
function isClean(rules: ConditionalFormat[], block: GridRange): boolean {
  const codes = rules.filter(isCodeRule)
  return (
    codes.length === PLANNED.length &&
    codes.every(
      (rule, i) =>
        valueOf(rule).toUpperCase() === PLANNED[i]!.value.toUpperCase() &&
        (rule.ranges ?? []).some((range) => covers(range, block)),
    )
  )
}

function rule(ranges: GridRange[], type: string, value: string, color: string) {
  return {
    ranges,
    booleanRule: {
      condition: { type, values: [{ userEnteredValue: value }] },
      format: { backgroundColorStyle: { rgbColor: rgb(color) } },
    },
  }
}

/**
 * Hand edits leave the code colors cut into pieces, or missing. When they are
 * not clean, only the code rules are replaced, by the five on the people
 * block. The other rules (today's date...) stay.
 * before: the people block as the rules know it; after: once empty rows are gone.
 */
export function colorRequests(
  sheetId: number,
  rules: ConditionalFormat[],
  before: GridRange,
  after: GridRange,
): object[] {
  if (isClean(rules, before)) return []
  const drop = rules
    .map((candidate, index) => ({ candidate, index }))
    .filter(({ candidate }) => isCodeRule(candidate))
    .map(({ index }) => index)
    .sort((a, b) => b - a)
    .map((index) => ({ deleteConditionalFormatRule: { sheetId, index } }))
  const add = PLANNED.map(({ type, value, color }) => rule([after], type, value, color)).map(
    (clean, index) => ({ addConditionalFormatRule: { rule: clean, index } }),
  )
  return [...drop, ...add]
}

/**
 * The legend's colors as a plain fill, every time: each code on its color,
 * S and * in yellow. Not conditional: nothing to drift. `removed`: rows taken
 * out of the people block in the same batch, which move the legend up.
 */
export function legendFill(
  sheetId: number,
  legend: Partial<Record<string, Cell>>,
  removed = 0,
): object[] {
  const colors: [string, string][] = [
    ...CODE_COLORS.map(([code, color]): [string, string] => [code, color]),
    ...OTHER_LEGEND.map((code): [string, string] => [code, OTHER_COLOR]),
  ]
  return colors.flatMap(([code, color]) => {
    const cell = legend[code]
    if (!cell) return []
    const row = cell.row - removed
    return [
      {
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: row,
            endRowIndex: row + 1,
            startColumnIndex: cell.column,
            endColumnIndex: cell.column + 1,
          },
          cell: { userEnteredFormat: { backgroundColorStyle: { rgbColor: rgb(color) } } },
          fields: 'userEnteredFormat.backgroundColorStyle',
        },
      },
    ]
  })
}
