export type RouteName = 'home' | 'settings' | 'presence' | 'bike'

/** Unknown paths fall back to the home screen rather than an error page. */
export function parseRoute(path: string): RouteName {
  const [first] = path.split('/').filter(Boolean)
  if (first === 'settings') return 'settings'
  if (first === 'presence') return 'presence'
  if (first === 'velo') return 'bike'
  return 'home'
}

/** How deep a screen sits: home, then the others. Going deeper slides forward. */
export function routeDepth(route: string): number {
  return route === 'home' ? 0 : 1
}
