import type { ConditionalFormat, GridRange } from '@/lib/google/tabs'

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
    return CODE_COLORS.some(([code]) => code === value.toUpperCase())
  }
  return type === 'CUSTOM_FORMULA' && /LEN\(TRIM\(/i.test(value)
}

const sameRange = (a: GridRange | undefined, b: GridRange) =>
  a?.startRowIndex === b.startRowIndex &&
  a?.endRowIndex === b.endRowIndex &&
  a?.startColumnIndex === b.startColumnIndex &&
  a?.endColumnIndex === b.endColumnIndex

/** The five code rules, in order, each on the whole people block only. */
function isClean(rules: ConditionalFormat[], block: GridRange): boolean {
  const codes = rules.filter(isCodeRule)
  const expected = [...CODE_COLORS.map(([code]) => code), NOT_EMPTY.toUpperCase()]
  return (
    codes.length === expected.length &&
    codes.every(
      (rule, i) =>
        rule.ranges?.length === 1 &&
        sameRange(rule.ranges[0], block) &&
        valueOf(rule).toUpperCase() === expected[i],
    )
  )
}

function rule(range: GridRange, type: string, value: string, color: string) {
  return {
    ranges: [range],
    booleanRule: {
      condition: { type, values: [{ userEnteredValue: value }] },
      format: { backgroundColorStyle: { rgbColor: rgb(color) } },
    },
  }
}

/**
 * Hand edits leave the code colors cut into pieces over odd ranges (or the
 * whole sheet). When they are not clean, only the code rules are replaced by
 * a clean set on the people block; the others (today's date...) stay.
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
  const add = [
    ...CODE_COLORS.map(([code, color]) => rule(after, 'TEXT_EQ', code, color)),
    rule(after, 'CUSTOM_FORMULA', NOT_EMPTY, OTHER_COLOR),
  ].map((clean, index) => ({ addConditionalFormatRule: { rule: clean, index } }))
  return [...drop, ...add]
}
