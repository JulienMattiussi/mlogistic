import { DEFAULT_RECAP_MESSAGE } from '@/features/settings'
import { formatClaim, formatDays } from './format'
import { recapTitle } from './recap'

/** An example month, for the preview only. */
const EXAMPLE = { days: 17, km: 78.2, euros: 19.55 }

/** The Discord message as it will read: the user's text, then the summary (example figures). */
export function RecapPreview({ message, name }: { message: string; name: string }) {
  const now = new Date()
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-semibold">Aperçu</p>
      <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
        <p className="whitespace-pre-line">{message.trim() || DEFAULT_RECAP_MESSAGE}</p>
        <div>
          <p className="font-bold">{recapTitle(last.getFullYear(), last.getMonth())}</p>
          <p className="text-sm text-muted">
            {name} ({formatDays(EXAMPLE.days)})
          </p>
          <p className="mt-1 rounded-lg bg-surface-2 px-2 py-1 font-mono text-sm wrap-anywhere">
            {formatClaim(name, EXAMPLE)}
          </p>
        </div>
      </div>
    </div>
  )
}
