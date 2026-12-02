import { CheckboxField } from '@/components/ui/CheckboxField'
import { BellIcon } from '@/components/ui/icons'
import { PhoneChecklist } from './PhoneChecklist'
import { ReminderField } from './ReminderField'
import type { Settings } from './settings'
import { SettingsSection } from './SettingsSection'

interface Props {
  draft: Settings
  /** The next month's tab reminder is the admins'. */
  admin: boolean
  onChange: (patch: Partial<Settings>) => void
}

/** Each notification on or off: office arrival, bike closing, next month's tab. */
export function NotificationsSection({ draft, admin, onChange }: Props) {
  return (
    <SettingsSection title="Notifications" icon={<BellIcon className="size-5" />}>
      <CheckboxField
        label="Arrivée au bureau (chaque jour)"
        hint="Les jours de semaine, de 8 h à 19 h, le téléphone vérifie s’il est sur le réseau du bureau et propose de saisir ta présence (journée ou demi-journée)."
        checked={draft.officeDetection}
        onChange={(officeDetection) => onChange({ officeDetection })}
      />
      {draft.officeDetection && <PhoneChecklist />}

      <ReminderField
        label="Clôture vélo"
        hint="Tant que le mois vélo n’est pas clôturé."
        value={draft.reminders.bikeClosing}
        onChange={(bikeClosing) => onChange({ reminders: { ...draft.reminders, bikeClosing } })}
      />
      {admin && (
        <ReminderField
          label="Onglet du mois suivant"
          hint="Tant que le Sheet de présence n’a pas l’onglet du mois prochain."
          value={draft.reminders.nextMonth}
          onChange={(nextMonth) => onChange({ reminders: { ...draft.reminders, nextMonth } })}
        />
      )}
    </SettingsSection>
  )
}
