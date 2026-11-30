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

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn(() => false) } }))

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

    await expect(signIn()).rejects.toThrow('Seuls les comptes @marmelab.com')
    expect(SocialLogin.logout).toHaveBeenCalled()
    await expect(restoreSession()).resolves.toBeNull()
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
