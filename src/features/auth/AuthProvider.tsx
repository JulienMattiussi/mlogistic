import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type Auth, type AuthState } from './authContext'
import { onUnauthorized } from '@/lib/google/client'
import * as google from './googleAuth'

function messageOf(error: unknown): string {
  if (error instanceof google.SignInError) return error.message
  const detail = error instanceof Error ? error.message : String(error)
  return `Connexion impossible : ${detail}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let live = true
    google
      .restoreSession()
      .catch(() => null)
      .then((user) => {
        if (live) setState(user ? { status: 'signedIn', user } : { status: 'signedOut' })
      })
    return () => {
      live = false
    }
  }, [])

  // A token Google no longer accepts: back to the sign-in screen, with its button.
  useEffect(
    () =>
      onUnauthorized((message) => {
        void google.signOut().catch(() => undefined)
        setState({ status: 'signedOut', error: message })
      }),
    [],
  )

  const auth = useMemo<Auth>(
    () => ({
      state,
      signIn: async () => {
        try {
          const user = await google.signIn()
          setState({ status: 'signedIn', user })
        } catch (error) {
          setState({ status: 'signedOut', error: messageOf(error) })
        }
      },
      signOut: async () => {
        await google.signOut()
        setState({ status: 'signedOut' })
      },
      getToken: async () => {
        try {
          return await google.getAccessToken()
        } catch (error) {
          if (error instanceof google.SessionExpiredError) {
            setState({ status: 'signedOut', error: error.message })
          }
          throw error
        }
      },
    }),
    [state],
  )

  return <AuthContext value={auth}>{children}</AuthContext>
}
