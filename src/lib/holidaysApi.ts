import { frenchHolidays, type Holiday } from './calendar'

/** The official holidays (Etalab, the data behind service-public.gouv.fr), keyed by their names there. */
const OFFICIAL_NAMES: Record<string, string> = {
  'Jour de l’an': '1er janvier',
  'Lundi de Pâques': 'Lundi de Pâques',
  'Fête du travail': '1er mai',
  'Victoire 1945': '8 mai',
  Ascension: 'Ascension',
  'Fête nationale': '14 juillet',
  Assomption: 'Assomption',
  Toussaint: 'Toussaint',
  'Armistice 1918': '11 novembre',
  Noël: 'Jour de Noël',
}

/**
 * The year's holidays from the official calendar, in the team's order and
 * wording (Whit Monday still worked); computed here when it cannot be read.
 */
export async function officialHolidays(
  year: number,
): Promise<{ holidays: Holiday[]; official: boolean }> {
  const computed = frenchHolidays(year)
  try {
    const response = await fetch(
      `https://calendrier.api.gouv.fr/jours-feries/metropole/${year}.json`,
    )
    if (!response.ok) throw new Error(`calendrier.api.gouv.fr ${response.status}`)
    const byName = new Map(
      Object.entries((await response.json()) as Record<string, string>).map(([iso, name]) => [
        name,
        iso,
      ]),
    )
    const holidays = computed.map((holiday) => {
      if (!holiday.date) return holiday
      const iso = byName.get(OFFICIAL_NAMES[holiday.label]!)
      if (!iso) throw new Error(`${holiday.label} absent du calendrier officiel`)
      const [, month, day] = iso.split('-').map(Number)
      return { ...holiday, date: { month: month! - 1, day: day! } }
    })
    return { holidays, official: true }
  } catch {
    return { holidays: computed, official: false }
  }
}
