export const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ?? ''

/** Only Marmelab accounts may sign in. */
export const HOSTED_DOMAIN = 'marmelab.com'

export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  // Copying last year's presence file and finding a file by name need Drive.
  'https://www.googleapis.com/auth/drive',
  // The settings kept in Drive's hidden folder of the app: the full Drive scope does not reach it.
  'https://www.googleapis.com/auth/drive.appdata',
]

/**
 * Who may create tabs and files in the presence workbook (comma-separated, in
 * `.env.local`, kept out of git): nobody when unset.
 */
export const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean)

/**
 * The deployment ID (AKfycb...) of mLogistic's Apps Script (apps-script/,
 * deployed as « API executable »): the API runs it by deployment, not by script ID. It
 * removes the images placed over the cells of a new month. Unset: images stay.
 */
export const APPS_SCRIPT_DEPLOYMENT_ID = import.meta.env.VITE_APPS_SCRIPT_DEPLOYMENT_ID ?? ''
