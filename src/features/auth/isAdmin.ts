import { ADMIN_EMAILS } from '@/config'

/** May create tabs and files in the shared presence workbook. */
export function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.includes(email.toLowerCase())
}
