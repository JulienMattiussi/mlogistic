import { Button } from '@/components/ui/Button'
import { RepeatIcon } from '@/components/ui/icons'
import { formatDay, type IsoDate } from '@/lib/dates'
import { CodeBadge } from './CodeBadge'
import type { DayValue } from './codes'

interface Props {
  plan: ReadonlyMap<IsoDate, DayValue>
  onApply: () => void
  disabled: boolean
}

/** This week's empty days, as the usual week would fill them: written only on a tap. */
export function RhythmBanner({ plan, onApply, disabled }: Props) {
  if (plan.size === 0) return null
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-border p-3 text-center">
      <p>Ta semaine type pour les jours encore vides :</p>
      <ul className="flex flex-wrap justify-center gap-3">
        {[...plan].map(([date, value]) => (
          <li key={date} className="flex items-center gap-1.5 text-sm">
            {formatDay(date, { weekday: 'short', day: 'numeric' })}
            <CodeBadge value={value} />
          </li>
        ))}
      </ul>
      <Button size="sm" variant="primary" disabled={disabled} onClick={onApply}>
        <RepeatIcon />
        Appliquer ma semaine type
      </Button>
    </div>
  )
}
