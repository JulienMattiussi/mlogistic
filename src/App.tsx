import { LoginScreen, useAuth, type GoogleUser } from '@/features/auth'
import { BikeScreen, RecapPreview } from '@/features/bike'
import { useOfficeWatchSync } from '@/features/office'
import { MonthScreen, RhythmField } from '@/features/presence'
import { SettingsScreen, useSettingsSync, useThemeSync } from '@/features/settings'
import { HomeScreen } from '@/components/home/HomeScreen'
import { Screen } from '@/components/ui/Screen'
import { ScreenTransition } from '@/components/ui/ScreenTransition'
import { useHashPath } from '@/lib/useHashPath'
import { parseRoute, routeDepth } from '@/routes'

/** route: a route name (not a path: the bike screen's is /velo). */
function screenFor(route: string, user: GoogleUser) {
  if (route === 'settings') {
    return (
      <SettingsScreen
        user={user}
        renderRecapPreview={(message, name) => <RecapPreview message={message} name={name} />}
        renderRhythmField={(value, onChange) => <RhythmField value={value} onChange={onChange} />}
      />
    )
  }
  if (route === 'presence') return <MonthScreen />
  if (route === 'bike') return <BikeScreen />
  return <HomeScreen user={user} />
}

export function App() {
  const { state } = useAuth()
  const path = useHashPath()
  useOfficeWatchSync()
  useThemeSync()
  useSettingsSync()
  if (state.status === 'loading') {
    return (
      <Screen title="mLogistic">
        <p className="m-auto text-muted">Chargement...</p>
      </Screen>
    )
  }
  if (state.status === 'signedOut') return <LoginScreen error={state.error} />
  return (
    <ScreenTransition
      path={parseRoute(path)}
      depth={routeDepth}
      render={(screen) => screenFor(screen, state.user)}
    />
  )
}
