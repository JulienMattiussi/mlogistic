import { useEffect } from 'react'
import { useAcceptRequest, useOfficeSightings } from '@/features/office'
import { useSettings } from '@/features/settings'
import { CalendarIcon } from '@/components/ui/icons'
import { LinkButton } from '@/components/ui/LinkButton'
import { LoadMessage } from '@/components/ui/LoadMessage'
import { monthName } from '@/lib/calendar'
import { formatDay, localIsoDate } from '@/lib/dates'
import { tellWatchDays } from '@/lib/officeWatch'
import { paths } from '@/paths'
import { DayPicker } from './DayPicker'
import { formatTally, monthTally } from './monthTally'
import { OfficeBanner } from './OfficeBanner'
import { RhythmBanner } from './RhythmBanner'
import { rhythmOf, rhythmPlan } from './rhythm'
import { acceptedValue, dayForWatch, officeSuggestion } from './officeSuggestion'
import { SaveError } from './SaveError'
import { usePresenceMonth } from './usePresenceMonth'

export function TodayCard() {
  const now = new Date()
  const today = localIsoDate(now)
  const { state, reload, saveDay, saveDays, saving, saveError } = usePresenceMonth(
    now.getFullYear(),
    now.getMonth(),
  )
  const day = state.status === 'ready' ? state.data.days.find((d) => d.date === today) : undefined
  const rhythm = rhythmOf(useSettings().weekRhythm)
  const weekPlan = rhythmPlan(state.status === 'ready' ? state.data.days : [], rhythm, today, {
    thisWeekOnly: true,
  })
  const sightings = useOfficeSightings()
  const suggestion =
    day?.workday && sightings ? officeSuggestion(day.value, sightings, now.getHours()) : null
  const officeHalf = suggestion?.kind === 'half' ? suggestion.half : null

  // The notification's button: what it proposed, written as soon as today is read.
  const [accepted, acceptDone] = useAcceptRequest()
  useEffect(() => {
    if (!accepted || !day) return
    acceptDone()
    const value = acceptedValue(accepted, day.date, day.value)
    if (value) void saveDay(day.date, value)
  }, [accepted, acceptDone, day, saveDay])

  // The background check suggests from the presence: it learns the month here.
  const watched =
    state.status === 'ready'
      ? JSON.stringify(
          state.data.days
            .filter((d) => d.workday)
            .map((d) => ({ date: d.date, ...dayForWatch(d.value) })),
        )
      : null
  useEffect(() => {
    if (watched) void tellWatchDays(JSON.parse(watched)).catch(() => undefined)
  }, [watched])

  return (
    <section aria-label="Aujourd’hui" className="flex flex-col gap-4 rounded-xl bg-surface p-4">
      <h2 className="text-lg font-semibold first-letter:uppercase">
        {formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}
      </h2>
      {state.status === 'loading' ? (
        // The picker's own shape, greyed and pulsing: nothing jumps when the day arrives.
        <div className="animate-pulse motion-reduce:animate-none" aria-hidden="true">
          <DayPicker value={{ kind: 'empty' }} onChange={() => undefined} disabled />
        </div>
      ) : (
        <LoadMessage state={state} onRetry={reload} />
      )}
      {state.status === 'loading' && (
        <p role="status" className="sr-only">
          Lecture du Sheet...
        </p>
      )}
      {day && (
        <OfficeBanner
          suggestion={suggestion}
          onAccept={(value) => void saveDay(day.date, value)}
          disabled={saving.size > 0}
        />
      )}
      <RhythmBanner
        plan={weekPlan}
        onApply={() => void saveDays(weekPlan)}
        disabled={saving.size > 0}
      />
      {state.status === 'ready' &&
        (day?.workday ? (
          <DayPicker
            key={`${day.date}|${officeHalf}`}
            value={day.value}
            preset={
              officeHalf === 'morning'
                ? ['P', null]
                : officeHalf === 'afternoon'
                  ? [null, 'P']
                  : undefined
            }
            onChange={(value) => void saveDay(day.date, value)}
            busy={saving.size > 0}
          />
        ) : (
          <p className="text-muted">Pas de saisie aujourd’hui (week-end ou jour férié).</p>
        ))}
      <SaveError message={saveError} onReload={reload} />
      {state.status === 'ready' && (
        <p className="text-sm text-muted">
          {monthName(now.getMonth())} : {formatTally(monthTally(state.data.days))}
        </p>
      )}
      <LinkButton to={paths.presence}>
        <CalendarIcon />
        Tout le mois
      </LinkButton>
    </section>
  )
}
