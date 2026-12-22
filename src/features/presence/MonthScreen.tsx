import { useState } from 'react'
import { MonthNav } from '@/components/calendar/MonthNav'
import { useShownMonth } from '@/components/calendar/useShownMonth'
import { WeekList } from '@/components/calendar/WeekList'
import { Button } from '@/components/ui/Button'
import { useSettings } from '@/features/settings'
import { CalendarIcon, EraseIcon, RepeatIcon } from '@/components/ui/icons'
import { LoadMessage } from '@/components/ui/LoadMessage'
import { Screen } from '@/components/ui/Screen'
import { localIsoDate, type IsoDate } from '@/lib/dates'
import { paths } from '@/paths'
import { useBrush } from './brush'
import { BrushPicker } from './BrushPicker'
import { CodeBadge } from './CodeBadge'
import { CODES, type DayValue } from './codes'
import type { PresenceDay } from './month'
import { BADGE_BUTTON } from './DayPickerRow'
import { MonthDayRow } from './MonthDayRow'
import { rhythmOf, rhythmPlan } from './rhythm'
import { SaveError } from './SaveError'
import { usePresenceMonth } from './usePresenceMonth'

/**
 * The month, a day per row (`MonthDayRow`), the quick-fill code top right.
 * The empty pastille by the month's name fills every working day left empty;
 * the buttons under the list apply the usual week (empty days from today
 * on) or empty them all.
 */
export function MonthScreen() {
  const { shown, slide, go } = useShownMonth()
  const [open, setOpen] = useState<IsoDate | null>(null)
  const [brush, setBrush] = useBrush()
  const { state, reload, saveDay, saveDays, saving, saveError } = usePresenceMonth(
    shown.year,
    shown.month,
  )
  const today = localIsoDate()
  const busy = saving.size > 0
  const brushValue: DayValue = { kind: 'full', code: brush }
  const brushName = CODES.find((entry) => entry.code === brush)!.label
  const days = state.status === 'ready' ? state.data.days.filter((day) => day.workday) : []
  const empty = days.filter((day) => day.value.kind === 'empty')
  const filled = days.filter((day) => day.value.kind !== 'empty')
  const rhythm = rhythmOf(useSettings().weekRhythm)
  const plan = rhythmPlan(state.status === 'ready' ? state.data.days : [], rhythm, today)

  /** Several days at once in a shared sheet: asked first. */
  const setAll = (targets: PresenceDay[], value: DayValue, question: string) => {
    if (window.confirm(question)) void saveDays(new Map(targets.map((day) => [day.date, value])))
  }
  const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`

  return (
    <Screen
      title="Présence"
      icon={<CalendarIcon className="size-6" />}
      backTo={paths.home}
      actions={<BrushPicker value={brush} onChange={setBrush} />}
    >
      <MonthNav
        shown={shown}
        onGo={(by) => {
          go(by)
          setOpen(null)
        }}
        url={state.status === 'ready' ? state.data.url : undefined}
      >
        {empty.length > 0 && (
          <button
            type="button"
            aria-label={`Mettre ${brushName} sur les jours vides`}
            disabled={busy}
            onClick={() =>
              setAll(
                empty,
                brushValue,
                `Mettre ${brush} (${brushName}) sur les ${plural(empty.length, 'jour vide', 'jours vides')} du mois ?`,
              )
            }
            className={`${BADGE_BUTTON} px-1`}
          >
            <CodeBadge value={{ kind: 'empty' }} />
          </button>
        )}
      </MonthNav>
      <LoadMessage state={state} onRetry={reload} />
      <SaveError message={saveError} onReload={reload} />
      {state.status === 'ready' && (
        <WeekList
          days={state.data.days}
          shown={shown}
          slide={slide}
          footer={
            (plan.size > 0 || filled.length > 0) && (
              <div className="flex shrink-0 flex-wrap justify-center gap-2">
                {plan.size > 0 && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      const question = `Appliquer ta semaine type aux ${plural(plan.size, 'jour vide', 'jours vides')} à partir d’aujourd’hui ?`
                      if (window.confirm(question)) void saveDays(plan)
                    }}
                  >
                    <RepeatIcon />
                    Appliquer ma semaine type
                  </Button>
                )}
                {filled.length > 0 && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      setAll(
                        filled,
                        { kind: 'empty' },
                        `Effacer les ${plural(filled.length, 'jour saisi', 'jours saisis')} du mois ?`,
                      )
                    }
                  >
                    <EraseIcon />
                    Effacer tout le mois
                  </Button>
                )}
              </div>
            )
          }
          renderDay={(day) => (
            <MonthDayRow
              day={day}
              today={day.date === today}
              open={open === day.date}
              onToggle={() => setOpen(open === day.date ? null : day.date)}
              brushName={brushName}
              onBrush={() => void saveDay(day.date, brushValue)}
              onPick={(value) => {
                if (value.kind === 'full') setBrush(value.code)
                // A whole day, or both halves: done with this row.
                if (value.kind === 'full' || value.kind === 'half') setOpen(null)
                void saveDay(day.date, value)
              }}
              disabled={busy}
              saving={saving.has(day.date)}
            />
          )}
        />
      )}
    </Screen>
  )
}
