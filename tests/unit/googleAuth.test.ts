import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Capacitor } from '@capacitor/core'
import { SocialLogin } from '@capgo/capacitor-social-login'
import {
  getAccessToken,
  isMarmelabEmail,
  restoreSession,
  SessionExpiredError,
  signIn,
} from '@/features/auth/googleAuth'

const tokenCache = vi.hoisted(() => ({ clear: vi.fn(() => Promise.resolve()) }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: vi.fn(() => false) },
  registerPlugin: () => tokenCache,
}))

vi.mock('@/config', () => ({
  GOOGLE_WEB_CLIENT_ID: 'client-id',
  HOSTED_DOMAIN: 'marmelab.com',
  GOOGLE_SCOPES: ['scope'],
}))

vi.mock('@capgo/capacitor-social-login', () => ({
  SocialLogin: {
    initialize: vi.fn(() => Promise.resolve()),
    login: vi.fn(),
    logout: vi.fn(() => Promise.resolve()),
    isLoggedIn: vi.fn(),
    refresh: vi.fn(() => Promise.resolve()),
    getAuthorizationCode: vi.fn(),
  },
}))

function googleAnswers(email: string) {
  vi.mocked(SocialLogin.login).mockResolvedValue({
    provider: 'google',
    result: {
      responseType: 'online',
      accessToken: null,
      idToken: null,
      profile: {
        email,
        name: 'Julien M',
        givenName: 'Julien',
        familyName: 'M',
        id: '1',
        imageUrl: null,
      },
    },
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false)
})

describe('isMarmelabEmail', () => {
  it('accepts only the Marmelab domain, whatever the case', () => {
    expect(isMarmelabEmail('julien@Marmelab.com')).toBe(true)
    expect(isMarmelabEmail('julien@gmail.com')).toBe(false)
    expect(isMarmelabEmail('julien@notmarmelab.com')).toBe(false)
  })
})

describe('signIn', () => {
  it('asks Google for the configured scopes and keeps the user for the next launch', async () => {
    googleAnswers('julien@marmelab.com')
    vi.mocked(SocialLogin.isLoggedIn).mockResolvedValue({ isLoggedIn: true })

    const user = await signIn()

    expect(SocialLogin.login).toHaveBeenCalledWith({
      provider: 'google',
      options: { scopes: ['scope'] },
    })
    expect(user).toEqual({
      email: 'julien@marmelab.com',
      name: 'Julien M',
      givenName: 'Julien',
      imageUrl: null,
    })
    await expect(restoreSession()).resolves.toEqual(user)
  })

  it('refuses another domain and signs it out', async () => {
    googleAnswers('julien@gmail.com')
    localStorage.setItem('capgo_social_login_google_state', '{}')

    await expect(signIn()).rejects.toThrow('Seuls les comptes @marmelab.com')
    // On the web, the session is forgotten, not revoked: that would kill the Android app's.
    expect(SocialLogin.logout).not.toHaveBeenCalled()
    expect(localStorage.getItem('capgo_social_login_google_state')).toBeNull()
    await expect(restoreSession()).resolves.toBeNull()
  })

  it('on Android, drops a revoked token served from the cache, then signs in again', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true)
    googleAnswers('julien@marmelab.com')
    const answer = await SocialLogin.login({ provider: 'google', options: {} })
    vi.mocked(SocialLogin.login).mockClear()
    vi.mocked(SocialLogin.login).mockResolvedValue({
      ...answer,
      result: { ...answer.result, accessToken: { token: 'revoked' } },
    } as typeof answer)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}', { status: 400 }))),
    )

    await signIn()

    expect(tokenCache.clear).toHaveBeenCalledWith({ token: 'revoked' })
    expect(SocialLogin.login).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
  })
})

describe('restoreSession', () => {
  it('forgets the user when Google no longer holds the session', async () => {
    googleAnswers('julien@marmelab.com')
    await signIn()
    vi.mocked(SocialLogin.isLoggedIn).mockResolvedValue({ isLoggedIn: false })

    await expect(restoreSession()).resolves.toBeNull()
    await expect(restoreSession()).resolves.toBeNull()
    expect(SocialLogin.isLoggedIn).toHaveBeenCalledTimes(1)
  })
})

describe('session renewal', () => {
  it('on Android, renews the hour-long tokens before checking the session', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true)
    googleAnswers('julien@marmelab.com')
    await signIn()
    vi.mocked(SocialLogin.isLoggedIn).mockResolvedValue({ isLoggedIn: true })

    await expect(restoreSession()).resolves.not.toBeNull()

    expect(SocialLogin.refresh).toHaveBeenCalledWith({
      provider: 'google',
      options: { scopes: ['scope'] },
    })
    expect(vi.mocked(SocialLogin.refresh).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(SocialLogin.isLoggedIn).mock.invocationCallOrder[0]!,
    )
  })

  it('in a browser, does not try (the web plugin cannot renew)', async () => {
    vi.mocked(SocialLogin.getAuthorizationCode).mockResolvedValue({ accessToken: 'token' })

    await expect(getAccessToken()).resolves.toBe('token')
    expect(SocialLogin.refresh).not.toHaveBeenCalled()
  })

  it('says the session is over when Google gives no token', async () => {
    vi.mocked(SocialLogin.getAuthorizationCode).mockRejectedValue(
      new Error('No Google authorization code available'),
    )

    await expect(getAccessToken()).rejects.toBeInstanceOf(SessionExpiredError)
  })
})
