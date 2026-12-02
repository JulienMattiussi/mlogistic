import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { buttonClasses } from '@/components/ui/buttonStyles'
import { ExternalIcon, SaveIcon, UndoIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { messageOf } from '@/lib/errors'
import { tabUrl } from '@/lib/google/spreadsheetId'
import { CheckList } from './CheckList'
import { LeaversPicker } from './LeaversPicker'
import type { CreatedMonth } from './buildMonth'
import { ErrorText } from '@/components/ui/ErrorText'

interface Props {
  /** The workbook the tab was created in. */
  spreadsheetId: string
  created: CreatedMonth
  headline: string
  /** About the workbook itself (a new year's sharing and holidays). */
  notes?: string[]
  cancelQuestion: string
  /** Undoes the creation (deletes the tab, or the new workbook); none once it cannot be. */
  cancel?: () => Promise<void>
  /** Further actions on what was created (handing the workbook over). */
  children?: ReactNode
  onCancelled: () => void
  /** Checked and kept: the panel can go. */
  onDone: () => void
}

/**
 * What follows a creation: what was fixed or wants a look, the people who
 * seem to have left, the tab to check in Sheets, and a way back.
 */
export function CreatedMonthPanel({
  spreadsheetId,
  created,
  headline,
  notes = [],
  cancelQuestion,
  cancel: undo,
  children,
  onCancelled,
  onDone,
}: Props) {
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cancel = async () => {
    if (!undo || !window.confirm(cancelQuestion)) return
    setCancelling(true)
    setError(null)
    try {
      await undo()
      onCancelled()
    } catch (failure) {
      setError(messageOf(failure))
      setCancelling(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p role="status" className="text-sm text-code-p-ink">
        {headline}
      </p>
      {notes.length > 0 && (
        <ul aria-label="Classeur" className="flex w-full flex-col gap-1 text-left text-sm">
          {notes.map((note) => (
            <li
              key={note}
              className={
                note.startsWith('À vérifier')
                  ? 'text-code-d-ink'
                  : note.startsWith('Réparé')
                    ? 'text-code-p-ink'
                    : 'text-muted'
              }
            >
              {note}
            </li>
          ))}
        </ul>
      )}
      <CheckList report={created.checks} />
      {children}
      <LeaversPicker spreadsheetId={spreadsheetId} created={created} />
      {created.imagesRemoved === null && (
        <p className="text-sm text-muted">
          S’il y avait des images posées sur les cellules du mois précédent, elles ont été recopiées
          : retire-les dans Sheets.
        </p>
      )}
      <a
        href={tabUrl(spreadsheetId, created.sheetId)}
        target="_blank"
        rel="noreferrer"
        className={buttonClasses('secondary', '', 'sm')}
      >
        <ExternalIcon />
        Ouvrir {created.title} dans Sheets
      </a>
      <div className="flex flex-wrap justify-center gap-2">
        {undo && (
          <Button size="sm" disabled={cancelling} onClick={() => void cancel()}>
            {cancelling ? <Spinner /> : <UndoIcon />}
            Annuler la création
          </Button>
        )}
        <Button size="sm" variant="primary" disabled={cancelling} onClick={onDone}>
          <SaveIcon />
          C’est bon
        </Button>
      </div>
      <ErrorText message={error} />
    </div>
  )
}
