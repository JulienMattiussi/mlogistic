import { googleFetch } from './client'

/**
 * Runs a function of an Apps Script deployed as « API executable », by its
 * deployment ID (AKfycb...). The token must carry the scopes the script
 * declares (appsscript.json).
 */
export async function runScript<T>(
  token: string,
  deploymentId: string,
  name: string,
  parameters: unknown[],
): Promise<T> {
  const { response, error } = await googleFetch<{
    response?: { result: T }
    error?: { details?: { errorMessage?: string }[] }
  }>(token, `https://script.googleapis.com/v1/scripts/${deploymentId}:run`, {
    method: 'POST',
    body: JSON.stringify({ function: name, parameters }),
  })
  if (error || !response) {
    throw new Error(error?.details?.[0]?.errorMessage ?? 'Le script Apps Script a échoué.')
  }
  return response.result
}
