export const CODES = [
  { code: 'P', label: 'Présentiel' },
  { code: 'T', label: 'Télétravail' },
  { code: 'A', label: 'Absent' },
  { code: 'D', label: 'Déplacement' },
  { code: 'S', label: 'Séminaire' },
] as const

export type Code = (typeof CODES)[number]['code']

/** What a person's cell says for a day. `other`: anything else typed by hand, shown as is. */
export type DayValue =
  | { kind: 'empty' }
  | { kind: 'full'; code: Code }
  | { kind: 'half'; morning: Code; afternoon: Code }
  | { kind: 'other'; raw: string }

const EMPTY: DayValue = { kind: 'empty' }

function asCode(text: string): Code | null {
  return CODES.find(({ code }) => code === text)?.code ?? null
}

function labelOf(code: Code): string {
  return CODES.find((entry) => entry.code === code)!.label
}

/** Case does not matter in the sheet (its formulas ignore it): `p/t` is `P/T`. */
export function parseDayValue(cell: unknown): DayValue {
  const raw = cell === undefined || cell === null ? '' : String(cell).trim()
  if (!raw) return EMPTY
  const parts = raw
    .toUpperCase()
    .split('/')
    .map((part) => part.trim())
  const [first, second] = parts.map(asCode)
  if (parts.length === 1 && first) return { kind: 'full', code: first }
  if (parts.length === 2 && first && second) return halfDay(first, second)
  return { kind: 'other', raw }
}

export function halfDay(morning: Code, afternoon: Code): DayValue {
  return morning === afternoon
    ? { kind: 'full', code: morning }
    : { kind: 'half', morning, afternoon }
}

export function formatDayValue(value: DayValue): string {
  switch (value.kind) {
    case 'empty':
      return ''
    case 'full':
      return value.code
    case 'half':
      return `${value.morning}/${value.afternoon}`
    case 'other':
      return value.raw
  }
}

export function describeDayValue(value: DayValue): string {
  switch (value.kind) {
    case 'empty':
      return 'Non renseigné'
    case 'full':
      return labelOf(value.code)
    case 'half':
      return `Matin : ${labelOf(value.morning)}, après-midi : ${labelOf(value.afternoon)}`
    case 'other':
      return value.raw
  }
}
