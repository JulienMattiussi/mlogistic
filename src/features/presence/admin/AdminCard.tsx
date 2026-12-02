import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth'
import {
  presenceSheetFor,
  setPresenceSheet,
  unsetPresenceSheet,
  useSettings,
} from '@/features/settings'
import { Button } from '@/components/ui/Button'
import { Dot } from '@/components/ui/Dot'
import { PlusIcon } from '@/components/ui/icons'
import { LoadMessage } from '@/components/ui/LoadMessage'
import { Spinner } from '@/components/ui/Spinner'
import { SetupError, messageOf } from '@/lib/errors'
import { fileExists } from '@/lib/google/drive'
import { remind, withdraw } from '@/lib/notifications'
import { useAsync } from '@/lib/useAsync'
import { clearPresenceCache } from '../usePresenceMonth'
import { useRaiseAdminAlert } from './adminAlert'
import type { CreatedMonth } from './buildMonth'
import { CreatedMonthPanel } from './CreatedMonthPanel'
import { MONTH_REMINDER_ID, monthReminder } from './monthReminder'
import { OwnershipTransfer } from './OwnershipTransfer'
import { cancelNewYear, createNewYear, type CreatedYear } from './newYearApi'
import { cancelCreation, createNextMonth, readNextMonth } from './nextMonthApi'
import { ErrorText } from '@/components/ui/ErrorText'
import { sheetUrl } from '@/lib/google/spreadsheetId'

type Outcome =
  | { ok: true; kind: 'month'; created: CreatedMonth }
  | { ok: true; kind: 'year'; created: CreatedYear }
  | { ok: false; message: string }
  | null

/** Shown to the workbook's admins only: the next tab (or year's workbook) and its creation. */
export function AdminCard() {
  const { state: auth, getToken } = useAuth()
  const settings = useSettings()
  const year = new Date().getFullYear()
  const spreadsheetId = presenceSheetFor(settings, year)
  const nextYearId = presenceSheetFor(settings, year + 1)
  // Not keyed by nextYearId: creating that workbook reloads anyway, without a loading flash.
  const { state, reload } = useAsync(`admin|${spreadsheetId}`, async () => {
    if (!spreadsheetId) {
      throw new SetupError(`Pas de Sheet de présence pour ${year} : ajoute-le dans les réglages.`)
    }
    const token = await getToken()
    const plan = await readNextMonth(token, spreadsheetId)
    // The settings may name a next year's workbook since deleted from Drive.
    const nextYear =
      plan.kind !== 'newYear' || !nextYearId
        ? 'none'
        : (await fileExists(token, nextYearId))
          ? 'ready'
          : 'missing'
    return { plan, nextYear } as const
  })
  const plan = state.status === 'ready' ? state.data.plan : null
  const nextYearReady = state.status === 'ready' && state.data.nextYear === 'ready'
  const nextYearMissing = state.status === 'ready' && state.data.nextYear === 'missing'

  const { nextMonth: reminder } = settings.reminders
  const late = (plan && monthReminder(plan, new Date(), nextYearReady, reminder)?.late) ?? false
  useRaiseAdminAlert(late)

  useEffect(() => {
    if (!plan) return
    const next = reminder.enabled ? monthReminder(plan, new Date(), nextYearReady, reminder) : null
    void (next ? remind(next) : withdraw(MONTH_REMINDER_ID)).catch(() => undefined)
  }, [plan, nextYearReady, reminder])

  const [creating, setCreating] = useState(false)
  const [outcome, setOutcome] = useState<Outcome>(null)
  const [handedOver, setHandedOver] = useState(false)

  const run = async (question: string, create: () => Promise<Outcome>) => {
    if (!window.confirm(question)) return
    setCreating(true)
    setOutcome(null)
    try {
      setHandedOver(false)
      setOutcome(await create())
      clearPresenceCache()
      reload()
    } catch (error) {
      setOutcome({ ok: false, message: messageOf(error) })
    } finally {
      setCreating(false)
    }
  }

  const createMonth = (title: string) =>
    run(
      `Créer l’onglet ${title} dans le Sheet de présence ${year}, pour toute l’équipe ?`,
      async () => ({
        ok: true,
        kind: 'month',
        created: await createNextMonth(await getToken(), spreadsheetId!, year),
      }),
    )

  const createYear = () =>
    run(`Créer le classeur ${year + 1} à partir de celui de ${year} ?`, async () => {
      const me = auth.status === 'signedIn' ? auth.user.email : ''
      const created = await createNewYear(await getToken(), spreadsheetId!, year, me)
      setPresenceSheet(year + 1, sheetUrl(created.spreadsheetId))
      return { ok: true, kind: 'year', created }
    })

  const closed = () => {
    clearPresenceCache()
    setOutcome(null)
    reload()
  }

  return (
    <section
      aria-label="Administration"
      className="flex flex-col gap-3 rounded-xl border border-border p-4"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-muted uppercase">
        Administration
        {late && <Dot label="Création à faire" />}
      </h2>
      <LoadMessage state={state} onRetry={reload} />
      {plan?.kind === 'create' && (
        <>
          <p>
            Dernier mois du Sheet : <strong>{plan.source.title}</strong>.
          </p>
          <Button
            className="self-center"
            disabled={creating}
            onClick={() => void createMonth(plan.title)}
          >
            {creating ? <Spinner /> : <PlusIcon />}
            Créer l’onglet {plan.title}
            {late && <Dot />}
          </Button>
        </>
      )}
      {plan?.kind === 'newYear' &&
        (nextYearReady ? (
          <p className="text-muted">Le classeur {year + 1} est prêt.</p>
        ) : (
          <>
            <p>
              Décembre est le dernier mois : la suite est le classeur <strong>{year + 1}</strong>.
            </p>
            {nextYearMissing && (
              <p className="text-sm text-code-d-ink">
                Le classeur {year + 1} des réglages n’existe plus (supprimé ?) : le nouveau le
                remplacera.
              </p>
            )}
            <Button className="self-center" disabled={creating} onClick={() => void createYear()}>
              {creating ? <Spinner /> : <PlusIcon />}
              Créer le classeur {year + 1}
              {late && <Dot />}
            </Button>
          </>
        ))}
      {plan?.kind === 'empty' && (
        <p className="text-muted">Aucun onglet de mois dans ce classeur.</p>
      )}
      <ErrorText message={outcome?.ok === false ? outcome.message : null} />
      {outcome?.ok && outcome.kind === 'month' && (
        <CreatedMonthPanel
          spreadsheetId={spreadsheetId!}
          created={outcome.created}
          headline={`Onglet ${outcome.created.title} créé.`}
          cancelQuestion={`Supprimer l’onglet ${outcome.created.title} qui vient d’être créé ?`}
          cancel={async () =>
            cancelCreation(await getToken(), spreadsheetId!, outcome.created.sheetId)
          }
          onCancelled={closed}
          onDone={() => setOutcome(null)}
        />
      )}
      {outcome?.ok && outcome.kind === 'year' && (
        <CreatedMonthPanel
          spreadsheetId={outcome.created.spreadsheetId}
          created={outcome.created}
          headline={`Classeur ${year + 1} créé, avec son onglet ${outcome.created.title}.`}
          notes={outcome.created.notes}
          cancelQuestion={`Mettre le classeur ${year + 1} qui vient d’être créé à la corbeille ?`}
          cancel={
            handedOver
              ? undefined
              : async () => {
                  await cancelNewYear(await getToken(), outcome.created.spreadsheetId)
                  unsetPresenceSheet(year + 1)
                }
          }
          onCancelled={closed}
          onDone={() => setOutcome(null)}
        >
          {outcome.created.previousOwner && (
            <OwnershipTransfer
              spreadsheetId={outcome.created.spreadsheetId}
              year={year + 1}
              owner={outcome.created.previousOwner}
              onTransferred={() => setHandedOver(true)}
            />
          )}
        </CreatedMonthPanel>
      )}
    </section>
  )
}
