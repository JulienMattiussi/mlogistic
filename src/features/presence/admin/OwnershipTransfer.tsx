import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { Button } from '@/components/ui/Button'
import { ShareIcon, UserIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { messageOf } from '@/lib/errors'
import { shareToDiscord } from '@/lib/discord'
import { transferOwnership } from '@/lib/google/drive'
import { sheetUrl } from '@/lib/google/spreadsheetId'
import { ErrorText } from '@/components/ui/ErrorText'

interface Props {
  spreadsheetId: string
  /** The new workbook's year. */
  year: number
  owner: { email: string; name: string }
  onTransferred: () => void
}

/**
 * Gives the new workbook back to whoever owned last year's (the user stays an
 * editor), then opens Discord to tell them, the user picking the conversation.
 */
export function OwnershipTransfer({ spreadsheetId, year, owner, onTransferred }: Props) {
  const { getToken } = useAuth()
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  const tell = () =>
    shareToDiscord({
      text: `Le planning du bureau ${year} a été créé : ${sheetUrl(spreadsheetId)}`,
    }).catch((failure: unknown) => setError(`Discord : ${messageOf(failure)}`))

  const transfer = async () => {
    if (
      !window.confirm(`Transférer la propriété du classeur à ${owner.name} ? Tu resteras éditeur.`)
    ) {
      return
    }
    setState('busy')
    setError(null)
    try {
      await transferOwnership(await getToken(), spreadsheetId, owner.email)
      setState('done')
      onTransferred()
      void tell()
    } catch (failure) {
      setError(messageOf(failure))
      setState('idle')
    }
  }

  if (state === 'done') {
    return (
      <>
        <p className="text-sm text-code-p-ink">Propriété transférée à {owner.name}.</p>
        <Button size="sm" onClick={() => void tell()}>
          <ShareIcon />
          Prévenir {owner.name} sur Discord
        </Button>
        <ErrorText message={error} />
      </>
    )
  }
  return (
    <>
      <Button size="sm" disabled={state === 'busy'} onClick={() => void transfer()}>
        {state === 'busy' ? <Spinner /> : <UserIcon />}
        Transférer la propriété à {owner.name}
      </Button>
      <ErrorText message={error} />
    </>
  )
}
