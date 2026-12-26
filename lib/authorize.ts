import { can, type Capability } from './access'
import { getDb, type DB } from './db'
import { getCurrentUser } from './session'
import * as store from './store'

export type AuthorizedAccess =
  | { ok: true; user: store.PublicUser; db: DB; document: store.DocumentRecord; role: 'owner' | 'editor' | 'viewer'; ownerName: string }
  | { ok: false; error: string }

const DENIED: Record<Capability, string> = {
  read: 'You do not have access to this document.',
  edit: 'You have view-only access to this document.',
  rename: 'Only the owner can rename this document.',
  delete: 'Only the owner can delete this document.',
  manageShares: 'Only the owner can manage sharing for this document.',
}

/**
 * Single server-side gate used by every document mutation: verifies the session, loads the
 * document, resolves the caller's role and checks the requested capability.
 */
export async function authorizeDocument(
  documentId: string,
  capability: Capability,
): Promise<AuthorizedAccess> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'Your session has ended. Sign in again to continue.' }

  const db = getDb()
  const access = store.getDocumentForUser(db, documentId, user.id)
  if (!access) return { ok: false, error: 'That document no longer exists.' }
  if (!access.role || !can(access.role, capability)) {
    return { ok: false, error: access.role ? DENIED[capability] : 'You do not have access to this document.' }
  }

  return { ok: true, user, db, document: access.document, role: access.role, ownerName: access.ownerName }
}
