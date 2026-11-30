import { Capacitor } from '@capacitor/core'
import { SocialLogin } from '@capgo/capacitor-social-login'
import { GOOGLE_SCOPES, GOOGLE_WEB_CLIENT_ID, HOSTED_DOMAIN } from '@/config'
import { readJson, removeKey, writeJson } from '@/lib/storage'

export interface GoogleUser {
  email: string
  name: string
  givenName: string
  imageUrl: string | null
}

const USER_KEY = 'mlogistic.user'

export class SignInError extends Error {}

let initialized: Promise<void> | null = null

function ready(): Promise<void> {
  initialized ??= SocialLogin.initialize({
    google: { webClientId: GOOGLE_WEB_CLIENT_ID, hostedDomain: HOSTED_DOMAIN, mode: 'online' },
  })
  return initialized
}

export function isMarmelabEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${HOSTED_DOMAIN}`)
}

export async function signIn(): Promise<GoogleUser> {
  if (!GOOGLE_WEB_CLIENT_ID) {
    throw new SignInError('Client Google non configuré (VITE_GOOGLE_WEB_CLIENT_ID dans .env).')
  }
  await ready()
  const { result } = await SocialLogin.login({
    provider: 'google',
    options: { scopes: GOOGLE_SCOPES },
  })
  if (result.responseType !== 'online' || !result.profile.email) {
    throw new SignInError('Google n’a pas renvoyé de profil.')
  }
  const { email, name, givenName, imageUrl } = result.profile
  if (!isMarmelabEmail(email)) {
    await signOut()
    throw new SignInError(`Seuls les comptes @${HOSTED_DOMAIN} sont acceptés.`)
  }
  const user: GoogleUser = { email, name: name ?? email, givenName: givenName ?? '', imageUrl }
  writeJson(USER_KEY, user)
  return user
}

export class SessionExpiredError extends Error {}

/**
 * Google tokens last an hour, and the plugin signs out on an expired one: on
 * Android, renew them silently first. The web plugin cannot (it rejects), so
 * there an expired session means signing in again.
 */
async function renewOnNative(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await SocialLogin.refresh({ provider: 'google', options: { scopes: GOOGLE_SCOPES } }).catch(
      () => undefined,
    )
  }
}

/** The user signed in on a previous launch, if Google still holds the session. */
export async function restoreSession(): Promise<GoogleUser | null> {
  const user = readJson<GoogleUser>(USER_KEY)
  if (!user || !GOOGLE_WEB_CLIENT_ID) return null
  await ready()
  await renewOnNative()
  const { isLoggedIn } = await SocialLogin.isLoggedIn({ provider: 'google' })
  if (isLoggedIn) return user
  removeKey(USER_KEY)
  return null
}

export async function signOut(): Promise<void> {
  removeKey(USER_KEY)
  await ready()
  // Already signed out on Google's side is fine: the local session is gone.
  await SocialLogin.logout({ provider: 'google' }).catch(() => undefined)
}

/** A valid token for the Google APIs; SessionExpiredError when signing in again is needed. */
export async function getAccessToken(): Promise<string> {
  await ready()
  await renewOnNative()
  const { accessToken } = await SocialLogin.getAuthorizationCode({ provider: 'google' }).catch(
    () => ({ accessToken: undefined }),
  )
  if (!accessToken) throw new SessionExpiredError('Session Google expirée : reconnecte-toi.')
  return accessToken
}
