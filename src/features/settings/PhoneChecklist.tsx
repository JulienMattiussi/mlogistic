import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { askNotificationPermission } from '@/lib/notifications'
import {
  onAppResumed,
  openAppSettings,
  openBatteryExemption,
  openNotificationSettings,
  phoneStatus,
  type PhoneStatus,
} from '@/lib/phoneSettings'

interface Item {
  label: string
  ok: boolean
  state: string
  fix?: { label: string; run: () => Promise<unknown> }
}

function itemsOf(status: PhoneStatus): Item[] {
  return [
    {
      label: 'Notifications',
      ok: status.notifications,
      state: status.notifications ? 'Autorisées.' : 'Bloquées : rien ne peut s’afficher.',
      fix: {
        label: 'Autoriser',
        run: async () => {
          if (!(await askNotificationPermission())) await openNotificationSettings()
        },
      },
    },
    {
      label: 'Batterie',
      ok: status.batteryExempt,
      state: status.batteryExempt
        ? 'Sans restriction.'
        : 'Optimisée : Android peut retarder ou bloquer la vérification.',
      fix: { label: 'Lever la restriction', run: openBatteryExemption },
    },
    ...(status.backgroundRestricted
      ? [
          {
            label: 'Arrière-plan',
            ok: false,
            state: 'Restreint : la vérification ne tourne pas.',
            fix: { label: 'Ouvrir les réglages', run: openAppSettings },
          },
        ]
      : []),
  ]
}

/**
 * What the phone allows the background office check, each problem with the
 * button to its screen; read again when the app comes back to the front.
 */
export function PhoneChecklist() {
  const [status, setStatus] = useState<PhoneStatus | null>(null)

  useEffect(() => {
    let live = true
    const load = () =>
      void phoneStatus()
        .then((next) => live && setStatus(next))
        .catch(() => undefined)
    load()
    const stop = onAppResumed(load)
    return () => {
      live = false
      stop()
    }
  }, [])

  if (!status) return null
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-surface p-3">
      <p className="text-sm font-semibold">Ce téléphone</p>
      <ul className="flex flex-col gap-2">
        {itemsOf(status).map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-sm">
              <span className={`font-semibold ${item.ok ? 'text-code-p-ink' : 'text-danger'}`}>
                {item.ok ? '✓' : '✗'} {item.label}
              </span>{' '}
              <span className="text-muted">{item.state}</span>
            </p>
            {!item.ok && item.fix && (
              <Button size="sm" onClick={() => void item.fix!.run()}>
                {item.fix.label}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-col items-start gap-2 text-sm text-muted">
        <p>
          Attention : certains fabricants (Xiaomi, Samsung, Oppo...) ajoutent leur propre
          économiseur de batterie, que l’app ne peut pas lire. Si les notifications n’arrivent pas,
          mets la batterie de l’appli sans restriction dans ses infos.
        </p>
        <Button size="sm" onClick={() => void openAppSettings()}>
          Ouvrir les infos de l’appli
        </Button>
      </div>
    </div>
  )
}
