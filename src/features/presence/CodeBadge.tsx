import { Spinner } from '@/components/ui/Spinner'
import { codeColor } from './codeColors'
import { formatDayValue, type DayValue } from './codes'

/** The day's code on the sheet's color, as in its cells; a half day takes both colors, one per half. */
export function CodeBadge({ value, busy = false }: { value: DayValue; busy?: boolean }) {
  const [left, right] =
    value.kind === 'full'
      ? [codeColor(value.code), codeColor(value.code)]
      : value.kind === 'half'
        ? [codeColor(value.morning), codeColor(value.afternoon)]
        : value.kind === 'other'
          ? [codeColor(null), codeColor(null)]
          : [null, null]
  const style =
    left && right
      ? {
          background: `linear-gradient(90deg, ${left} 50%, ${right} 50%)`,
          color: 'var(--on-code)',
        }
      : undefined

  return (
    <span
      style={style}
      className="flex min-w-12 items-center justify-center rounded-lg bg-surface px-2 py-1 font-semibold"
    >
      {busy ? <Spinner /> : formatDayValue(value) || '·'}
    </span>
  )
}
