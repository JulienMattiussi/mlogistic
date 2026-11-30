import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { ExternalIcon } from '@/components/ui/icons'
import { monthName } from '@/lib/calendar'
import type { ShownMonth } from './useShownMonth'
import { IconLink } from '@/components/ui/IconLink'

interface Props {
  shown: ShownMonth
  onGo: (by: number) => void
  /** The month's tab in Google Sheets, once known. */
  url?: string
  /** After the month's name (a quick action on the month). */
  children?: ReactNode
}

/** ‹ Novembre 2026 ⧉ › */
export function MonthNav({ shown, onGo, url, children }: Props) {
  const name = monthName(shown.month)
  return (
    <div className="flex items-center justify-between gap-2 pb-3">
      <Button aria-label="Mois précédent" className="px-4!" onClick={() => onGo(-1)}>
        ‹
      </Button>
      <div className="flex items-center gap-1 font-semibold">
        {name} {shown.year}
        {children}
        {url && (
          <IconLink href={url} external label={`Ouvrir ${name} dans Sheets`}>
            <ExternalIcon className="size-5" />
          </IconLink>
        )}
      </div>
      <Button aria-label="Mois suivant" className="px-4!" onClick={() => onGo(1)}>
        ›
      </Button>
    </div>
  )
}
