import type { ReactNode } from 'react'
import { Collapse } from '@/components/ui/Collapse'
import { CodeBadge } from './CodeBadge'
import { describeDayValue, type DayValue } from './codes'
import { DayPicker } from './DayPicker'

/** The badges as buttons: the quick-fill one on each row, the empty one by the month. */
export const BADGE_BUTTON =
  'shrink-0 rounded-lg py-2 focus-visible:outline-2 focus-visible:outline-accent active:scale-95 disabled:opacity-40'

interface Props {
  /** For screen readers: « lundi 2 », « Lundi ». */
  name: string
  label: ReactNode
  value: DayValue
  open: boolean
  onToggle: () => void
  onPick: (value: DayValue) => void
  /** A tap on the badge does this instead of opening the row (the month's quick fill). */
  badgeAction?: { label: string; onClick: () => void }
  /** Another write is under way. */
  disabled?: boolean
  /** This day is being written. */
  saving?: boolean
}

/** A day and its badge; a tap opens the full picker under it. */
export function DayPickerRow({
  name,
  label,
  value,
  open,
  onToggle,
  onPick,
  badgeAction,
  disabled = false,
  saving = false,
}: Props) {
  const badge = <CodeBadge value={value} busy={saving} />
  return (
    <>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${name} : ${describeDayValue(value)}`}
          onClick={onToggle}
          className="flex flex-1 items-center justify-between gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-accent"
        >
          {label}
          {!badgeAction && badge}
        </button>
        {badgeAction && (
          <button
            type="button"
            aria-label={badgeAction.label}
            disabled={disabled}
            onClick={badgeAction.onClick}
            className={BADGE_BUTTON}
          >
            {badge}
          </button>
        )}
      </div>
      <Collapse open={open}>
        <div className="pb-4">
          <DayPicker value={value} onChange={onPick} disabled={disabled} busy={saving} />
        </div>
      </Collapse>
    </>
  )
}
