import { Button } from '@/components/ui/Button'
import { PlusIcon } from '@/components/ui/icons'
import { UrlField } from '@/components/ui/UrlField'
import type { PresenceSheet } from './settings'

interface Props {
  sheets: PresenceSheet[]
  errors: Record<number, string>
  onChange: (sheets: PresenceSheet[]) => void
}

/** One workbook per year; a new year comes after the last one. */
export function PresenceSheetsField({ sheets, errors, onChange }: Props) {
  const next = sheets.length
    ? Math.max(...sheets.map((sheet) => sheet.year)) + 1
    : new Date().getFullYear()

  const setUrl = (year: number, url: string) =>
    onChange(sheets.map((sheet) => (sheet.year === year ? { year, url } : sheet)))

  return (
    <div className="flex flex-col gap-3">
      {sheets.map(({ year, url }) => (
        <UrlField
          key={year}
          label={`Planning pointage bureau ${year}`}
          placeholder="https://docs.google.com/spreadsheets/d/..."
          value={url}
          onChange={(value) => setUrl(year, value)}
          error={errors[year]}
          action={
            sheets.length > 1 && (
              <Button
                size="sm"
                aria-label={`Retirer ${year}`}
                onClick={() => onChange(sheets.filter((sheet) => sheet.year !== year))}
              >
                Retirer
              </Button>
            )
          }
        />
      ))}
      <Button
        size="sm"
        className="self-center"
        onClick={() => onChange([...sheets, { year: next, url: '' }])}
      >
        <PlusIcon />
        Ajouter {next}
      </Button>
    </div>
  )
}
