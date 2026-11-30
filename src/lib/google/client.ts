export const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets'

export class GoogleApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const MESSAGES: Record<number, string> = {
  401: 'Session Google refusée : reconnecte-toi.',
  403: 'Accès refusé à ce Sheet : est-il partagé avec ton compte ?',
  404: 'Sheet introuvable : vérifie son URL dans les réglages.',
}

/** A Google API call with the user's token; failures as GoogleApiError, explained in French. */
export async function googleFetch<T>(
  token: string,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string }
    } | null
    const message =
      MESSAGES[response.status] ?? body?.error?.message ?? `Erreur Google ${response.status}`
    throw new GoogleApiError(response.status, message)
  }
  return (await response.json()) as T
}
