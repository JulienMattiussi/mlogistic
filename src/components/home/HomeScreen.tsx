import { isAdmin, type GoogleUser } from '@/features/auth'
import { BikeCard } from '@/features/bike'
import { AdminCard, TodayCard, useAdminAlert } from '@/features/presence'
import { isConfigured, useSettings } from '@/features/settings'
import { Dot } from '@/components/ui/Dot'
import { LinkButton } from '@/components/ui/LinkButton'
import { Screen } from '@/components/ui/Screen'
import { GearIcon } from '@/components/ui/icons'
import { href } from '@/lib/useHashPath'
import { paths } from '@/paths'
import { IconLink } from '@/components/ui/IconLink'

export function HomeScreen({ user }: { user: GoogleUser }) {
  const settings = useSettings()
  const adminAlert = useAdminAlert() && isAdmin(user.email)
  return (
    <Screen
      title={
        <span className="flex items-center gap-2">
          <span className="relative">
            <img src="./favicon.svg" alt="" className="size-8" />
            {adminAlert && (
              <Dot
                label="Administration à faire"
                className="absolute -top-1 -right-1 ring-2 ring-bg"
              />
            )}
          </span>
          mLogistic
        </span>
      }
      actions={
        <IconLink href={href(paths.settings)} label="Réglages">
          <GearIcon className="size-6" />
        </IconLink>
      }
    >
      <div className="-mx-4 flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
        <p className="text-muted">Bonjour {user.givenName || user.name}</p>
        {settings.presenceSheets.length > 0 && (
          <div className="mt-3">
            <TodayCard />
          </div>
        )}
        {settings.bikeSheetUrl && (
          <div className="mt-4">
            <BikeCard />
          </div>
        )}
        {isAdmin(user.email) && settings.presenceSheets.length > 0 && (
          <div className="mt-4">
            <AdminCard />
          </div>
        )}
        {!isConfigured(settings) && (
          <section className="mt-4 flex flex-col gap-3 rounded-xl border border-border p-4">
            <p>Indique d’abord tes Sheets de présence et de vélo.</p>
            <LinkButton to={paths.settings} variant="primary">
              Compléter les réglages
            </LinkButton>
          </section>
        )}
      </div>
    </Screen>
  )
}
