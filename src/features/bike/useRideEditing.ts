import { useMemo, useState } from 'react'
import { usePresenceMonth } from '@/features/presence'
import type { IsoDate } from '@/lib/dates'
import { messageOf } from '@/lib/errors'
import { useLeaveGuard } from '@/lib/leaveGuard'
import type { LoadedBikeMonth } from './bikeApi'
import { monthDays } from './calculs'
import { mismatches, suggestionOf, type Suggestion } from './suggest'

/**
 * The rides being edited for the month to fill, against what the sheet holds
 * and the presence of the same month. Calculs still on an earlier month shows
 * the month to fill as not started.
 */
export function useRideEditing(month: LoadedBikeMonth) {
  const { target } = month
  const onCalculs = month.year === target.year && month.month === target.month
  const presence = usePresenceMonth(target.year, target.month)
  const baseDays = useMemo(
    () => (onCalculs ? month.days : monthDays(target.year, target.month)),
    [month, onCalculs, target.year, target.month],
  )
  const saved = useMemo(
    () => new Set(baseDays.filter((day) => day.ridden).map((day) => day.date)),
    [baseDays],
  )
  const [ridden, setRidden] = useState(saved)
  const differs = (a: Set<IsoDate>, b: Set<IsoDate>) =>
    a.size !== b.size || [...a].some((date) => !b.has(date))
  // The sheet's own count (COUNTA) disagrees with its x: cells hold something
  // else (empty strings written by an old version, say). Writing puts it right.
  const outOfStep = onCalculs && month.totals.days !== saved.size
  const changed = differs(ridden, saved) || outOfStep || !onCalculs
  const pending = baseDays.filter((day) => ridden.has(day.date) !== saved.has(day.date)).length

  // The sheet read again (in the background, or after a write): the screen
  // follows it, unless the user has rides of their own not written yet.
  const [shownSaved, setShownSaved] = useState(saved)
  if (shownSaved !== saved) {
    setShownSaved(saved)
    if (!differs(ridden, shownSaved)) setRidden(saved)
  }
  useLeaveGuard(changed, 'Quitter sans mettre à jour le Sheet vélo ?')

  const presenceDays = new Map(
    presence.state.status === 'ready' ? presence.state.data.days.map((day) => [day.date, day]) : [],
  )
  const suggestions = new Map<IsoDate, Suggestion>(
    [...presenceDays].map(([date, day]) => [date, suggestionOf(day.value)]),
  )

  const toggle = (date: IsoDate) => {
    const next = new Set(ridden)
    if (next.has(date)) next.delete(date)
    else next.add(date)
    setRidden(next)
  }

  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)

  /**
   * Reads the presence again first (it may have changed in the sheet since),
   * then: every P becomes a ride, every other day none; S days stay as they are.
   */
  const fromPresence = async () => {
    setReading(true)
    setReadError(null)
    try {
      const fresh = new Map(
        (await presence.refresh()).days.map((day) => [day.date, suggestionOf(day.value)]),
      )
      setRidden(
        new Set(
          baseDays
            .map((day) => day.date)
            .filter((date) => {
              const suggestion = fresh.get(date)
              return suggestion === 'ride' || (suggestion === 'decide' && ridden.has(date))
            }),
        ),
      )
    } catch (error) {
      setReadError(`Présence illisible : ${messageOf(error)}`)
    } finally {
      setReading(false)
    }
  }

  const wrong = mismatches(
    baseDays.map((day) => day.date),
    ridden,
    suggestions,
  ).filter((date) => presenceDays.has(date))

  const days = baseDays.map((day) => ({
    ...day,
    workday: presenceDays.get(day.date)?.workday ?? true,
  }))

  return {
    target,
    onCalculs,
    days,
    ridden,
    saved,
    changed,
    pending,
    outOfStep,
    toggle,
    fromPresence,
    reading,
    readError,
    presenceDays,
    suggestions,
    wrong,
  }
}
