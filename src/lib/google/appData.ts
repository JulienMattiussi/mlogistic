import { googleFetch } from './client'

const FILES = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

/**
 * Drive's hidden folder of this app (appDataFolder): the user's own, out of
 * sight in Drive, reachable by this Google Cloud project only (the APK and
 * the web version alike). Needs the drive.appdata scope.
 */
async function findFile(token: string, name: string): Promise<string | null> {
  const query = encodeURIComponent(`name = '${name}'`)
  const { files = [] } = await googleFetch<{ files?: { id: string }[] }>(
    token,
    `${FILES}?spaces=appDataFolder&q=${query}&fields=files(id)`,
  )
  return files[0]?.id ?? null
}

/** A JSON file of the hidden folder, null when there is none yet. */
export async function readAppFile<T>(token: string, name: string): Promise<T | null> {
  const id = await findFile(token, name)
  return id ? googleFetch<T>(token, `${FILES}/${id}?alt=media`) : null
}

/** Writes a JSON file of the hidden folder, created the first time. */
export async function writeAppFile(token: string, name: string, content: unknown): Promise<void> {
  const id =
    (await findFile(token, name)) ??
    (
      await googleFetch<{ id: string }>(token, FILES, {
        method: 'POST',
        body: JSON.stringify({ name, parents: ['appDataFolder'] }),
      })
    ).id
  await googleFetch(token, `${UPLOAD}/${id}?uploadType=media`, {
    method: 'PATCH',
    body: JSON.stringify(content),
  })
}
