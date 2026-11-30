import { GoogleApiError } from './google/client'

/** A failure the user fixes in the settings (a missing or wrong sheet, a name not found). */
export class SetupError extends Error {}

/** Whether the way out is the settings (rather than trying again). */
export function isSetupError(error: unknown): boolean {
  return (
    error instanceof SetupError ||
    (error instanceof GoogleApiError && (error.status === 403 || error.status === 404))
  )
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
