import { createContext, useContext } from 'react'
import type { GoogleUser } from './googleAuth'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut'; error?: string }
  | { status: 'signedIn'; user: GoogleUser }

export interface Auth {
  state: AuthState
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  /** A token for the Google APIs; signs out (with a message) when the session is over. */
  getToken: () => Promise<string>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
