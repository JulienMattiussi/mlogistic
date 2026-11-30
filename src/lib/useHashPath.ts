import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function currentPath(): string {
  return window.location.hash.replace(/^#/, '') || '/'
}

/**
 * Hash-based navigation: works from any web host and from the Capacitor
 * WebView without server rewrites, and the WebView history gives the Android
 * back button its expected behaviour.
 */
export function useHashPath(): string {
  return useSyncExternalStore(subscribe, currentPath)
}

export function href(path: string): string {
  return `#${path}`
}

export function navigate(path: string): void {
  window.location.hash = path
}
