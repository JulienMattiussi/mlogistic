import { useCallback, useState } from 'react'
import { useAuth } from '@/features/auth'
import { presenceSheetFor, useSettings } from '@/features/settings'
import type { IsoDate } from '@/lib/dates'
import { messageOf, SetupError } from '@/lib/errors'
import { useAsync } from '@/lib/useAsync'
import type { DayValue } from './codes'
import { loadPresenceMonth, savePresenceDays, type LoadedMonth } from './presenceApi'

/** Shared by the screens: home then month (or back) shows at once what was last read. */
const months = new Map<string, LoadedMonth>()

const NONE: ReadonlySet<IsoDate> = new Set()

export function clearPresenceCache(): void {
  months.clear()
}

/** month: 0 for January. */
export function usePresenceMonth(year: number, month: number) {
  const { state: auth, getToken } = useAuth()
  const settings = useSettings()
  const spreadsheetId = presenceSheetFor(settings, year)
  const name = settings.presenceName || (auth.status === 'signedIn' ? auth.user.name : '')
  const { state, reload, refresh, setData } = useAsync(
    [spreadsheetId, name, year, month].join('|'),
    async () => {
      if (!spreadsheetId) {
        throw new SetupError(`Pas de Sheet de présence pour ${year} : ajoute-le dans les réglages.`)
      }
      return loadPresenceMonth(await getToken(), spreadsheetId, name, year, month)
    },
    months,
  )
  /** The days being written. */
  const [saving, setSaving] = useState<ReadonlySet<IsoDate>>(NONE)
  const [saveError, setSaveError] = useState<string | null>(null)

  const reloadAll = useCallback(() => {
    setSaveError(null)
    reload()
  }, [reload])

  /** Written at once (all or none), shown before the sheet answers, put back if it fails. */
  const saveDays = async (dates: IsoDate[], value: DayValue) => {
    if (state.status !== 'ready' || !spreadsheetId) return
    const before = state.data
    const wanted = new Set(dates)
    const days = before.days.filter((candidate) => wanted.has(candidate.date))
    if (days.length === 0) return
    setSaving(wanted)
    setSaveError(null)
    setData({ ...before, days: before.days.map((d) => (wanted.has(d.date) ? { ...d, value } : d)) })
    try {
      await savePresenceDays(await getToken(), spreadsheetId, before, days, value)
    } catch (error) {
      setData(before)
      setSaveError(messageOf(error))
    } finally {
      setSaving(NONE)
    }
  }
  const saveDay = (date: IsoDate, value: DayValue) => saveDays([date], value)

  return { state, reload: reloadAll, refresh, saveDay, saveDays, saving, saveError }
}
