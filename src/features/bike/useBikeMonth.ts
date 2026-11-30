import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/features/auth'
import { useSettings } from '@/features/settings'
import { monthName } from '@/lib/calendar'
import type { IsoDate } from '@/lib/dates'
import { messageOf, SetupError } from '@/lib/errors'
import { remind, withdraw } from '@/lib/notifications'
import { spreadsheetIdOf } from '@/lib/google/spreadsheetId'
import { useAsync } from '@/lib/useAsync'
import { closeMonth, loadBikeMonth, saveMonth, type LoadedBikeMonth } from './bikeApi'
import { monthDays, totalsFor } from './calculs'
import { CLOSING_REMINDER_ID, closingReminder } from './closingReminder'

const months = new Map<string, LoadedBikeMonth>()

/** The month to fill in the bike workbook, its saving and its closing. */
export function useBikeMonth() {
  const { getToken } = useAuth()
  const settings = useSettings()
  const spreadsheetId = spreadsheetIdOf(settings.bikeSheetUrl)
  const { state, reload, setData } = useAsync(
    `bike|${spreadsheetId}`,
    async () => {
      if (!spreadsheetId) throw new SetupError('Indique le Sheet vélo dans les réglages.')
      return loadBikeMonth(await getToken(), spreadsheetId)
    },
    months,
  )
  const target = state.status === 'ready' ? state.data.target : null
  const { bikeClosing } = settings.reminders
  // Rescheduled on every read: closing (or the settings) may have changed it.
  useEffect(() => {
    if (!target) return
    const next = bikeClosing.enabled ? closingReminder(target, new Date(), bikeClosing) : null
    void (next ? remind(next) : withdraw(CLOSING_REMINDER_ID)).catch(() => undefined)
  }, [target, bikeClosing])

  const [busy, setBusy] = useState<'save' | 'close' | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  /** What the last save or close did to the Historique tabs. */
  const [notice, setNotice] = useState<string | null>(null)

  const run = useCallback(
    /** True once written. */
    async (kind: 'save' | 'close', ridden: Set<IsoDate>): Promise<boolean> => {
      if (state.status !== 'ready' || !spreadsheetId) return false
      const calculs = state.data
      const { target } = calculs
      setBusy(kind)
      setSaveError(null)
      setNotice(null)
      try {
        const token = await getToken()
        if (kind === 'save') {
          const archived = await saveMonth(token, spreadsheetId, calculs, ridden)
          setNotice(archived && `${archived} créé.`)
          setData({
            ...calculs,
            ...target,
            days: monthDays(target.year, target.month).map((day) => ({
              ...day,
              ridden: ridden.has(day.date),
            })),
            totals: totalsFor(ridden.size, calculs),
          })
        } else {
          const { title, created } = await closeMonth(token, spreadsheetId, calculs, ridden)
          setNotice(
            `${monthName(target.month)} clôturé : ${title} ${created ? 'créé' : 'mis à jour'}.`,
          )
        }
        reload()
        return true
      } catch (error) {
        setSaveError(messageOf(error))
        return false
      } finally {
        setBusy(null)
      }
    },
    [state, spreadsheetId, getToken, setData, reload],
  )

  return {
    state,
    reload,
    save: (ridden: Set<IsoDate>) => run('save', ridden),
    close: (ridden: Set<IsoDate>) => run('close', ridden),
    busy,
    saveError,
    notice,
  }
}
