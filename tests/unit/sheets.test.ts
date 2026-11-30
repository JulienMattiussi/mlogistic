import { describe, expect, it, vi } from 'vitest'
import { GoogleApiError } from '@/lib/google/client'
import { a1, columnLetter, readRange, writeCell } from '@/lib/google/values'

function answer(status: number, body: unknown) {
  const fetch = vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('columnLetter', () => {
  it('counts like the sheet does', () => {
    expect([0, 1, 25, 26, 31, 701, 702].map(columnLetter)).toEqual([
      'A',
      'B',
      'Z',
      'AA',
      'AF',
      'ZZ',
      'AAA',
    ])
  })
})

describe('a1', () => {
  it('quotes the tab name, apostrophes included', () => {
    expect(a1('Novembre', 'C5')).toBe("'Novembre'!C5")
    expect(a1("L'été", 'A1')).toBe("'L''été'!A1")
  })
})

describe('readRange', () => {
  it('asks for raw values with the token and returns the rows', async () => {
    const fetch = answer(200, { values: [['Julien', 46327]] })

    await expect(readRange('token', 'sheet-id', "'Novembre'!A1:B1")).resolves.toEqual([
      ['Julien', 46327],
    ])
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('/sheet-id/values/')
    expect(url).toContain('valueRenderOption=UNFORMATTED_VALUE')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer token' })
  })

  it('returns no rows for an empty range', async () => {
    answer(200, {})
    await expect(readRange('token', 'id', 'A1')).resolves.toEqual([])
  })

  it('explains the usual failures in French', async () => {
    answer(403, { error: { message: 'The caller does not have permission' } })
    await expect(readRange('token', 'id', 'A1')).rejects.toEqual(
      new GoogleApiError(403, 'Accès refusé à ce Sheet : est-il partagé avec ton compte ?'),
    )
  })
})

describe('writeCell', () => {
  it('writes the text as typed (RAW), never as a date or formula', async () => {
    const fetch = answer(200, {})

    await writeCell('token', 'id', "'Novembre'!C5", 'P/T')

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('valueInputOption=RAW')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ range: "'Novembre'!C5", values: [['P/T']] })
  })
})
