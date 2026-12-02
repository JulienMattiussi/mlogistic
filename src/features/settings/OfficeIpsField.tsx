import { useEffect, useId, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { controlClasses } from '@/components/ui/controlStyles'
import { PlusIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { fetchPublicIp, isIpAddress } from '@/lib/publicIp'

interface Props {
  ips: string[]
  onChange: (ips: string[]) => void
}

type Current = { status: 'loading' } | { status: 'error' } | { status: 'ready'; ip: string }

/** The current public IP, to add from the office's Wi-Fi; any other one (the backup box) typed in. */
export function OfficeIpsField({ ips, onChange }: Props) {
  const [current, setCurrent] = useState<Current>({ status: 'loading' })
  const [typed, setTyped] = useState('')
  const errorId = useId()

  useEffect(() => {
    let live = true
    fetchPublicIp()
      .then((ip) => live && setCurrent({ status: 'ready', ip }))
      .catch(() => live && setCurrent({ status: 'error' }))
    return () => {
      live = false
    }
  }, [])

  const add = (ip: string) => {
    if (!ips.includes(ip)) onChange([...ips, ip])
  }
  const typedIp = typed.trim()
  const typedError =
    typedIp && !isIpAddress(typedIp)
      ? 'Ce n’est pas une adresse IP.'
      : ips.includes(typedIp)
        ? 'Déjà dans la liste.'
        : undefined

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col items-start gap-2 rounded-xl bg-surface p-3">
        {current.status === 'loading' && (
          <p role="status" className="flex items-center gap-2 text-muted">
            <Spinner />
            Recherche de ton IP...
          </p>
        )}
        {current.status === 'error' && <p className="text-muted">IP actuelle introuvable.</p>}
        {current.status === 'ready' && (
          <>
            <p className="max-w-full">
              <span className="block text-sm text-muted">Ton IP actuelle</span>
              <span className="block font-mono wrap-anywhere">{current.ip}</span>
              {ips.includes(current.ip) && (
                <span className="block text-sm text-code-p-ink">Tu es au bureau</span>
              )}
            </p>
            {!ips.includes(current.ip) && (
              <Button size="sm" className="self-center" onClick={() => add(current.ip)}>
                <PlusIcon />
                C’est le bureau
              </Button>
            )}
          </>
        )}
      </div>
      {ips.length > 0 && (
        <ul aria-label="IP enregistrées" className="flex flex-col gap-2">
          {ips.map((ip) => (
            <li key={ip} className="flex items-center justify-between gap-3">
              <span className="min-w-0 font-mono wrap-anywhere">{ip}</span>
              <Button
                size="sm"
                aria-label={`Retirer ${ip}`}
                onClick={() => onChange(ips.filter((other) => other !== ip))}
              >
                Retirer
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-2">
          <input
            aria-label="Ajouter une IP"
            placeholder="Ajouter une IP"
            inputMode="decimal"
            autoComplete="off"
            value={typed}
            aria-invalid={typedError ? true : undefined}
            aria-describedby={typedError ? errorId : undefined}
            onChange={(event) => setTyped(event.target.value)}
            className={`w-full min-w-0 ${controlClasses(Boolean(typedError))}`}
          />
          <Button
            disabled={!typedIp || typedError !== undefined}
            onClick={() => {
              add(typedIp)
              setTyped('')
            }}
          >
            <PlusIcon />
            Ajouter
          </Button>
        </div>
        {typedError && (
          <p id={errorId} className="text-sm text-danger">
            {typedError}
          </p>
        )}
      </div>
    </div>
  )
}
