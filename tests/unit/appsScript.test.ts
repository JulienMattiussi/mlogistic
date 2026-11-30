import { expect, it, vi } from 'vitest'
import { runScript } from '@/lib/google/appsScript'

function answer(body: unknown) {
  const fetch = vi.fn(() => Promise.resolve(new Response(JSON.stringify(body))))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

it('runs a function of the script and returns its result', async () => {
  const fetch = answer({ done: true, response: { result: 2 } })

  await expect(
    runScript('token', 'script-id', 'removeOverGridImages', ['sheet', 'Décembre']),
  ).resolves.toBe(2)

  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
  expect(url).toBe('https://script.googleapis.com/v1/scripts/script-id:run')
  expect(JSON.parse(init.body as string)).toEqual({
    function: 'removeOverGridImages',
    parameters: ['sheet', 'Décembre'],
  })
})

it('turns the script’s own failure into an error', async () => {
  answer({ done: true, error: { details: [{ errorMessage: 'Onglet introuvable : Décembre' }] } })

  await expect(runScript('token', 'id', 'f', [])).rejects.toThrow('Onglet introuvable : Décembre')
})
