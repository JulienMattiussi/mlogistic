import type { ReactNode } from 'react'
import { useAuth } from '@/features/auth'
import { UrlField } from '@/components/ui/UrlField'
import { getFile } from '@/lib/google/drive'
import { spreadsheetIdOf } from '@/lib/google/spreadsheetId'
import { useAsync } from '@/lib/useAsync'

/** Titles already read, kept while the app runs: back on the settings, no wait. */
const titles = new Map<string, string>()

interface Props {
  label: string
  value: string
  onChange: (value: string) => void
  /** The URL's own problem (not a Sheet link), shown instead of the title. */
  error?: string
  action?: ReactNode
}

/** A Google Sheet's URL, its title read from Drive underneath: to check it is the right one. */
export function SheetUrlField({ label, value, onChange, error, action }: Props) {
  const { getToken } = useAuth()
  const id = spreadsheetIdOf(value)
  const { state } = useAsync(
    `sheet-title|${id ?? ''}`,
    async () => (id ? (await getFile(await getToken(), id)).name : ''),
    titles,
  )
  const hint =
    !id || state.status === 'loading'
      ? undefined
      : state.status === 'ready'
        ? `Classeur : ${state.data}`
        : 'Classeur introuvable, ou pas partagé avec ton compte.'
  return (
    <UrlField
      label={label}
      placeholder="https://docs.google.com/spreadsheets/d/..."
      value={value}
      onChange={onChange}
      error={error}
      hint={hint}
      action={action}
    />
  )
}
