import { BikeIcon } from '@/components/ui/icons'
import { LinkButton } from '@/components/ui/LinkButton'
import { LoadMessage } from '@/components/ui/LoadMessage'
import { monthName } from '@/lib/calendar'
import { paths } from '@/paths'
import { totalsFor } from './calculs'
import { formatTotals } from './format'
import { useBikeMonth } from './useBikeMonth'

/**
 * The rides of the month to fill at a glance, counted from the x (not from the
 * sheet's totals, which a stray cell can skew).
 */
export function BikeCard() {
  const { state, reload } = useBikeMonth()
  const calculs = state.status === 'ready' ? state.data : null
  const target = calculs?.target
  const onCalculs = calculs?.year === target?.year && calculs?.month === target?.month

  return (
    <section aria-label="Vélo" className="flex flex-col gap-3 rounded-xl bg-surface p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <BikeIcon />
        Vélo
        {target && (
          <span className="font-normal text-muted">
            · {monthName(target.month)} {target.year}
          </span>
        )}
      </h2>
      <LoadMessage state={state} onRetry={reload} />
      {calculs &&
        (onCalculs ? (
          <p>{formatTotals(totalsFor(calculs.days.filter((day) => day.ridden).length, calculs))}</p>
        ) : (
          <p className="text-muted">
            Calculs est encore sur {monthName(calculs.month).toLowerCase()} : à mettre à jour.
          </p>
        ))}
      <LinkButton to={paths.bike}>
        <BikeIcon />
        Mes trajets
      </LinkButton>
    </section>
  )
}
