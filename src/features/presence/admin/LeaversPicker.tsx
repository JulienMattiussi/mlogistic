import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { Button } from '@/components/ui/Button'
import { UserIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { formatDay } from '@/lib/dates'
import { messageOf } from '@/lib/errors'
import type { CreatedMonth } from './buildMonth'
import { removePeople } from './nextMonthApi'
import { ErrorText } from '@/components/ui/ErrorText'

interface Props {
  spreadsheetId: string
  created: CreatedMonth
}

/** The people who seem to have left, checked by default, to remove from the new tab. */
export function LeaversPicker({ spreadsheetId, created }: Props) {
  const { getToken } = useAuth()
  const [selected, setSelected] = useState(() => new Set(created.leavers.map(({ name }) => name)))
  const [removing, setRemoving] = useState(false)
  const [removed, setRemoved] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const toggle = (name: string) => {
    const next = new Set(selected)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    setSelected(next)
  }

  const remove = async () => {
    const names = [...selected]
    if (!window.confirm(`Retirer ${names.join(', ')} de l’onglet ${created.title} ?`)) return
    setRemoving(true)
    setError(null)
    try {
      setRemoved(await removePeople(await getToken(), spreadsheetId, created, names))
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setRemoving(false)
    }
  }

  if (created.leavers.length === 0) return null
  return (
    <>
      {created.leavers.length > 0 && removed === null && (
        <fieldset className="flex w-full flex-col gap-2 rounded-xl bg-surface p-3 text-left">
          <legend className="sr-only">Départs probables</legend>
          <p className="flex items-center gap-2 font-semibold">
            <UserIcon />
            Départs probables
          </p>
          <p className="text-sm text-muted">
            Leur saisie de {created.from} s’arrête bien avant celle du reste de l’équipe.
          </p>
          {created.leavers.map(({ name, lastDay }) => (
            <label key={name} className="flex items-center gap-3 py-1">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-accent"
                checked={selected.has(name)}
                onChange={() => toggle(name)}
              />
              <span className="min-w-0">
                <span className="block">{name}</span>
                <span className="block text-sm text-muted">
                  {lastDay
                    ? `Dernière saisie : ${formatDay(lastDay, { weekday: 'long', day: 'numeric', month: 'long' })}`
                    : 'Aucune saisie'}
                </span>
              </span>
            </label>
          ))}
          <Button
            size="sm"
            className="self-center"
            disabled={removing || selected.size === 0}
            onClick={() => void remove()}
          >
            {removing && <Spinner />}
            Retirer de {created.title}
          </Button>
          <ErrorText message={error} />
        </fieldset>
      )}
      {removed !== null && (
        <p className="text-sm text-code-p-ink">
          {removed.length > 0
            ? `${removed.join(', ')} ${removed.length > 1 ? 'retirés' : 'retiré'} de ${created.title}.`
            : `Personne à retirer : les lignes ont déjà bougé.`}
        </p>
      )}
    </>
  )
}
