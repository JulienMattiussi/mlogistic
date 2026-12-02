import { CodeBadge } from '@/features/presence'
import { DayLabel } from '@/components/calendar/DayLabel'
import { WeekList } from '@/components/calendar/WeekList'
import { Button } from '@/components/ui/Button'
import {
  ArchiveIcon,
  BikeIcon,
  ExternalIcon,
  ReloadIcon,
  SaveIcon,
  ShareIcon,
} from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { monthName } from '@/lib/calendar'
import { formatDay, localIsoDate, type IsoDate } from '@/lib/dates'
import type { LoadedBikeMonth } from './bikeApi'
import { totalsFor } from './calculs'
import { historyTitle } from './history'
import { formatTotals } from './format'
import type { useRecapShare } from './useRecapShare'
import { useRideEditing } from './useRideEditing'
import { ErrorText } from '@/components/ui/ErrorText'
import { IconLink } from '@/components/ui/IconLink'

interface Props {
  /** The Calculs tab as it is: maybe still on an earlier month than the one to fill. */
  month: LoadedBikeMonth
  save: (ridden: Set<IsoDate>) => Promise<unknown>
  /** Closes the month, then shares its recap. */
  close: (ridden: Set<IsoDate>) => Promise<void>
  recap: ReturnType<typeof useRecapShare>
  busy: 'save' | 'close' | null
  saveError: string | null
  /** What the last save or close did to the Historique tabs. */
  notice: string | null
}

/**
 * The rides of the month to fill (the one after the latest Historique), the
 * presence alongside; written to the sheet on demand, or the month closed.
 * With Calculs still on an earlier month, the save archives that one and
 * switches Calculs over.
 */
export function BikeMonthEditor({ month, save, close, recap, busy, saveError, notice }: Props) {
  const saving = busy !== null
  const {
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
  } = useRideEditing(month)

  return (
    <>
      <div className="flex flex-col items-center gap-2 pb-3 text-center">
        <p className="flex items-center gap-1 font-semibold">
          {monthName(target.month)} {target.year}
          <IconLink href={month.url} external label="Ouvrir le Sheet vélo">
            <ExternalIcon className="size-5" />
          </IconLink>
        </p>
        <p role="status" className="text-muted">
          {formatTotals(totalsFor(ridden.size, month))}
        </p>
        {/* One row: short labels, the full action in each accessible name. */}
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            size="sm"
            aria-label="Reprendre la présence"
            disabled={reading}
            onClick={() => void fromPresence()}
          >
            {reading ? <Spinner /> : <ReloadIcon />}
            Présence
          </Button>
          <Button
            size="sm"
            variant="primary"
            aria-label="Mettre à jour le Sheet vélo"
            disabled={!changed || saving}
            onClick={() => void save(ridden)}
          >
            {busy === 'save' ? <Spinner /> : <SaveIcon />}
            Mettre à jour
          </Button>
          <Button
            size="sm"
            aria-label={`Clôturer ${monthName(target.month).toLowerCase()}`}
            disabled={saving}
            onClick={() => {
              const name = monthName(target.month).toLowerCase()
              const next = monthName((target.month + 1) % 12).toLowerCase()
              const question = `Clôturer ${name} ? ${historyTitle(target.year, target.month)} sera créé (ou mis à jour), puis la saisie passera à ${next} et le récap s’ouvrira dans Discord.`
              if (window.confirm(question)) void close(ridden)
            }}
          >
            {busy === 'close' ? <Spinner /> : <ArchiveIcon />}
            Clôturer
          </Button>
        </div>
        <p className="text-sm text-muted">
          {pending > 0
            ? `${pending} ${pending > 1 ? 'jours' : 'jour'} à mettre à jour.`
            : !onCalculs
              ? 'Le Sheet vélo est à mettre à jour.'
              : outOfStep
                ? `Le Sheet vélo compte ${month.totals.days} jours pour ${saved.size} cochés : à mettre à jour.`
                : 'Le Sheet vélo est à jour.'}
        </p>
        {notice && (
          <p role="status" className="text-sm text-code-p-ink">
            {notice}
          </p>
        )}
        <ErrorText message={readError} />
        <ErrorText message={saveError} />
        {month.archived && (
          <Button
            size="sm"
            disabled={saving || recap.sharing}
            onClick={() => void recap.share(month.archived!)}
          >
            {recap.sharing ? <Spinner /> : <ShareIcon />}
            Partager {monthName(month.archived.month).toLowerCase()} sur Discord
          </Button>
        )}
        {recap.shareNotice && <p className="text-sm text-muted">{recap.shareNotice}</p>}
        <ErrorText message={recap.shareError} />
      </div>
      {/* Under the buttons: showing up or going, it does not move them. */}
      {wrong.length > 0 && (
        <div role="alert" className="mb-3 rounded-xl border border-code-d-ink/60 p-3 text-sm">
          <p className="font-semibold text-code-d-ink">
            {wrong.length} {wrong.length > 1 ? 'jours ne correspondent' : 'jour ne correspond'} pas
            à la présence
          </p>
        </div>
      )}
      <WeekList
        days={days}
        shown={target}
        slide={null}
        renderDay={(day) => {
          const on = ridden.has(day.date)
          const suggestion = suggestions.get(day.date) ?? 'none'
          const odd = wrong.includes(day.date)
          const value = presenceDays.get(day.date)?.value
          return (
            <button
              type="button"
              aria-pressed={on}
              aria-label={`${formatDay(day.date, { weekday: 'long', day: 'numeric' })} : ${on ? 'à vélo' : 'pas à vélo'}`}
              onClick={() => toggle(day.date)}
              className="flex w-full items-center justify-between gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-accent"
            >
              <DayLabel date={day.date} today={day.date === localIsoDate()} />
              <span className="flex items-center gap-2">
                {suggestion === 'decide' && (
                  <span className="text-sm text-code-s-ink">à décider</span>
                )}
                {odd && <span className="text-sm text-code-d-ink">≠ présence</span>}
                {value && <CodeBadge value={value} />}
                <span
                  className={`flex size-10 items-center justify-center rounded-full border ${
                    on ? 'border-accent bg-accent text-on-accent' : 'border-border text-muted'
                  }`}
                >
                  <BikeIcon className="size-5" />
                </span>
              </span>
            </button>
          )
        }}
      />
    </>
  )
}
