import { GoogleApiError, googleFetch } from './client'

const DRIVE_API = 'https://www.googleapis.com/drive/v3/files'
/** Files in shared drives are only found with it. */
const ALL_DRIVES = 'supportsAllDrives=true'

export interface DriveFile {
  id: string
  name: string
  parents?: string[]
  /** Set when the file lives in a shared drive. */
  driveId?: string
  /** In the bin. */
  trashed?: boolean
}

export interface Permission {
  type: 'user' | 'group' | 'domain' | 'anyone'
  role: string
  emailAddress?: string
  /** Read only: the person's name. */
  displayName?: string
  domain?: string
  allowFileDiscovery?: boolean
}

export async function getFile(token: string, fileId: string): Promise<DriveFile> {
  return googleFetch<DriveFile>(
    token,
    `${DRIVE_API}/${fileId}?fields=id,name,parents,driveId,trashed&${ALL_DRIVES}`,
  )
}

/** A copy next to the original (same folder, same shared drive if any); in My Drive without parents. */
export async function copyFile(token: string, file: DriveFile, name: string): Promise<string> {
  const { id } = await googleFetch<{ id: string }>(
    token,
    `${DRIVE_API}/${file.id}/copy?${ALL_DRIVES}`,
    { method: 'POST', body: JSON.stringify({ name, parents: file.parents }) },
  )
  return id
}

export async function trashFile(token: string, fileId: string): Promise<void> {
  await googleFetch(token, `${DRIVE_API}/${fileId}?${ALL_DRIVES}`, {
    method: 'PATCH',
    body: JSON.stringify({ trashed: true }),
  })
}

export async function listPermissions(token: string, fileId: string): Promise<Permission[]> {
  const { permissions = [] } = await googleFetch<{ permissions?: Permission[] }>(
    token,
    `${DRIVE_API}/${fileId}/permissions?fields=permissions(type,role,emailAddress,displayName,domain,allowFileDiscovery)&${ALL_DRIVES}`,
  )
  return permissions
}

/** Shares the file without the e-mail Google would otherwise send to people. */
export async function addPermission(
  token: string,
  fileId: string,
  permission: Permission,
): Promise<void> {
  const quiet =
    permission.type === 'user' || permission.type === 'group' ? '&sendNotificationEmail=false' : ''
  await googleFetch(token, `${DRIVE_API}/${fileId}/permissions?${ALL_DRIVES}${quiet}`, {
    method: 'POST',
    body: JSON.stringify(permission),
  })
}

/**
 * Hands the file over to a colleague (the user stays an editor). Within one
 * Workspace organization it is immediate; Google asks no acceptance there.
 */
export async function transferOwnership(
  token: string,
  fileId: string,
  emailAddress: string,
): Promise<void> {
  await googleFetch(
    token,
    `${DRIVE_API}/${fileId}/permissions?transferOwnership=true&${ALL_DRIVES}`,
    {
      method: 'POST',
      body: JSON.stringify({ type: 'user', role: 'owner', emailAddress }),
    },
  )
}

/** Whether the file is still there for the user (neither deleted nor in the bin). */
export async function fileExists(token: string, fileId: string): Promise<boolean> {
  try {
    return !(await getFile(token, fileId)).trashed
  } catch (error) {
    if (error instanceof GoogleApiError && error.status === 404) return false
    throw error
  }
}
