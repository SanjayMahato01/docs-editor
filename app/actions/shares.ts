'use server'

import { revalidatePath } from 'next/cache'
import { isShareRole, type ShareRole } from '@/lib/access'
import { authorizeDocument } from '@/lib/authorize'
import * as store from '@/lib/store'
import { isValidEmail, normalizeEmail } from '@/lib/validation'

export type ShareResult = { ok: true; message: string } | { ok: false; error: string }

const INVALID_ROLE = 'Choose whether this person can edit or only view.'

export async function shareDocumentAction(
  documentId: string,
  emailInput: string,
  roleInput: string,
): Promise<ShareResult> {
  if (!isShareRole(roleInput)) return { ok: false, error: INVALID_ROLE }

  const email = normalizeEmail(emailInput)
  if (!isValidEmail(email)) return { ok: false, error: 'Enter the email address of a Quire account.' }

  const access = await authorizeDocument(documentId, 'manageShares')
  if (!access.ok) return access

  const target = store.findUserByEmail(access.db, email)
  if (!target) return { ok: false, error: 'No Quire account uses that email yet.' }
  if (target.id === access.user.id) {
    return { ok: false, error: 'You already own this document.' }
  }

  const { created } = store.upsertShare(access.db, {
    documentId,
    userId: target.id,
    role: roleInput,
    sharedBy: access.user.id,
  })
  revalidatePath('/docs')
  revalidatePath(`/docs/${documentId}`)
  return {
    ok: true,
    message: created
      ? `Shared with ${target.name}. It now shows up on their desk.`
      : `${target.name} already had access — their role was updated.`,
  }
}

export async function updateShareRoleAction(
  documentId: string,
  userId: string,
  roleInput: string,
): Promise<ShareResult> {
  if (!isShareRole(roleInput)) return { ok: false, error: INVALID_ROLE }

  const access = await authorizeDocument(documentId, 'manageShares')
  if (!access.ok) return access

  const existing = store.findShare(access.db, documentId, userId)
  if (!existing) return { ok: false, error: 'That person no longer has access.' }

  const role: ShareRole = roleInput
  store.upsertShare(access.db, { documentId, userId, role, sharedBy: access.user.id })
  revalidatePath(`/docs/${documentId}`)
  return { ok: true, message: role === 'editor' ? 'They can edit now.' : 'They can view now.' }
}

export async function revokeShareAction(documentId: string, userId: string): Promise<ShareResult> {
  const access = await authorizeDocument(documentId, 'manageShares')
  if (!access.ok) return access

  store.deleteShare(access.db, documentId, userId)
  revalidatePath('/docs')
  revalidatePath(`/docs/${documentId}`)
  return { ok: true, message: 'Access removed.' }
}
