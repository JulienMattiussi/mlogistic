import { APPS_SCRIPT_DEPLOYMENT_ID } from '@/config'
import { runScript } from '@/lib/google/appsScript'

/**
 * Removes the images placed over the cells of a new tab (copied from another
 * one): how many, or null when the script is not set up or failed.
 */
export async function removeTabImages(
  token: string,
  spreadsheetId: string,
  tab: string,
): Promise<number | null> {
  if (!APPS_SCRIPT_DEPLOYMENT_ID) return null
  return runScript<number>(token, APPS_SCRIPT_DEPLOYMENT_ID, 'removeOverGridImages', [
    spreadsheetId,
    tab,
  ]).catch(() => null)
}
