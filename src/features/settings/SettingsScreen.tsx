import { Capacitor } from '@capacitor/core'
import { useState, type FormEvent, type ReactNode } from 'react'
import { isAdmin, useAuth, type GoogleUser } from '@/features/auth'
import { Button } from '@/components/ui/Button'
import {
  BikeIcon,
  BuildingIcon,
  CalendarIcon,
  GearIcon,
  LogoutIcon,
  SaveIcon,
  UserIcon,
} from '@/components/ui/icons'
import { Screen } from '@/components/ui/Screen'
import { TextField } from '@/components/ui/TextField'
import { useLeaveGuard } from '@/lib/leaveGuard'
import { navigate } from '@/lib/useHashPath'
import { paths } from '@/paths'
import { DiscordSection } from './DiscordSection'
import { DisplaySection } from './DisplaySection'
import { NotificationsSection } from './NotificationsSection'
import { OfficeIpsField } from './OfficeIpsField'
import { SettingsSection } from './SettingsSection'
import { SheetUrlField } from './SheetUrlField'
import { SyncStatusLine } from './SyncStatusLine'
import { PresenceSheetsField } from './PresenceSheetsField'
import { hasErrors, trimmed, validateSettings, type Settings, type TextSetting } from './settings'
import { saveSettings, useSettings } from './useSettings'

/** « Version v1.0 (482613), construite le 01/12/2026 10:09 »: which APK runs on the phone. */
function appVersion(): string {
  const code = __APP_VERSION_CODE__ ? ` (${__APP_VERSION_CODE__})` : ''
  const built = __APP_BUILD_TIME__ ? `, construite le ${__APP_BUILD_TIME__}` : ''
  return `Version ${__APP_VERSION__}${code}${built}`
}

interface Props {
  user: GoogleUser
  /** The bike recap's message as it will read (from the bike feature, which depends on this one). */
  renderRecapPreview: (message: string, name: string) => ReactNode
  /** The usual week's input (from the presence feature, which depends on this one). */
  renderRhythmField: (value: string[], onChange: (value: string[]) => void) => ReactNode
}

/** What the form starts from: this year's presence sheet to fill when there is none. */
function draftOf(saved: Settings): Settings {
  return saved.presenceSheets.length
    ? saved
    : { ...saved, presenceSheets: [{ year: new Date().getFullYear(), url: '' }] }
}

export function SettingsScreen({ user, renderRecapPreview, renderRhythmField }: Props) {
  const saved = useSettings()
  const { signOut } = useAuth()
  const [draft, setDraft] = useState<Settings>(() => draftOf(saved))
  // Drive's copy may arrive once the screen is open: taken while nothing was edited yet.
  const [base, setBase] = useState(saved)
  if (saved !== base) {
    setBase(saved)
    if (JSON.stringify(draft) === JSON.stringify(draftOf(base))) setDraft(draftOf(saved))
  }
  const errors = validateSettings(draft)
  const changed = JSON.stringify(trimmed(draft)) !== JSON.stringify(saved)
  const valid = !hasErrors(errors)
  useLeaveGuard(changed, 'Quitter les réglages sans enregistrer tes changements ?')

  const set = (key: TextSetting) => (value: string) => setDraft({ ...draft, [key]: value })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    saveSettings(trimmed(draft))
    navigate(paths.home)
  }

  return (
    <Screen title="Réglages" icon={<GearIcon className="size-6" />} backTo={paths.home}>
      <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4">
          <SettingsSection title="Présence" icon={<CalendarIcon className="size-5" />}>
            <PresenceSheetsField
              sheets={draft.presenceSheets}
              errors={errors.presenceSheets}
              onChange={(presenceSheets) => setDraft({ ...draft, presenceSheets })}
            />
            <TextField
              label="Mon nom dans le Sheet"
              autoComplete="name"
              placeholder={user.name}
              value={draft.presenceName}
              onChange={set('presenceName')}
              hint="Tel qu’écrit en colonne A. Vide : ton nom Google."
            />
            {renderRhythmField(draft.weekRhythm, (weekRhythm) =>
              setDraft({ ...draft, weekRhythm }),
            )}
          </SettingsSection>
          <SettingsSection title="Vélo" icon={<BikeIcon className="size-5" />}>
            <SheetUrlField
              label="Sheet vélo"
              value={draft.bikeSheetUrl}
              onChange={set('bikeSheetUrl')}
              error={errors.bikeSheetUrl}
            />
          </SettingsSection>
          <DiscordSection
            draft={draft}
            onChange={(patch) => setDraft({ ...draft, ...patch })}
            preview={renderRecapPreview(draft.recapMessage, draft.presenceName.trim() || user.name)}
          />
          {/* Notifications need the Android app: a browser cannot notify while closed. */}
          {Capacitor.isNativePlatform() && (
            <NotificationsSection
              draft={draft}
              admin={isAdmin(user.email)}
              onChange={(patch) => setDraft({ ...draft, ...patch })}
            />
          )}
          <SettingsSection title="Bureau Marmelab" icon={<BuildingIcon className="size-5" />}>
            <OfficeIpsField
              ips={draft.officeIps}
              onChange={(officeIps) => setDraft({ ...draft, officeIps })}
            />
          </SettingsSection>
          <DisplaySection theme={draft.theme} onChange={(theme) => setDraft({ ...draft, theme })} />
          <SettingsSection title="Compte" icon={<UserIcon className="size-5" />}>
            <div className="flex flex-col items-center gap-3">
              <p className="max-w-full truncate text-muted">{user.email}</p>
              <p className="text-sm text-muted">{appVersion()}</p>
              <SyncStatusLine />
              <Button size="sm" onClick={() => void signOut()}>
                <LogoutIcon />
                Se déconnecter
              </Button>
            </div>
          </SettingsSection>
        </div>
        <Button type="submit" variant="primary" disabled={!valid || !changed}>
          <SaveIcon />
          Enregistrer
        </Button>
      </form>
    </Screen>
  )
}
