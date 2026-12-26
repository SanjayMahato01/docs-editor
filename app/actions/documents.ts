'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { authorizeDocument } from '@/lib/authorize'
import { getDb } from '@/lib/db'
import { importFileToDocument } from '@/lib/import'
import { sanitizeDocumentHtml } from '@/lib/sanitize'
import { getCurrentUser } from '@/lib/session'
import * as store from '@/lib/store'
import { normalizeTitle } from '@/lib/validation'

const MAX_CONTENT_LENGTH = 600_000
const UNTITLED = 'Untitled document'

export type CreateDocumentResult = { ok: true; id: string } | { ok: false; error: string }
export type SaveDocumentResult = { ok: true; savedAt: number } | { ok: false; error: string }
export type RenameDocumentResult = { ok: true; title: string } | { ok: false; error: string }
export type SimpleResult = { ok: true } | { ok: false; error: string }
export type ImportState = { error: string } | null

export async function createDocumentAction(): Promise<CreateDocumentResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: 'Your session has ended. Sign in again to continue.' }

  const db = getDb()
  const document = store.createDocument(db, {
    ownerId: user.id,
    title: UNTITLED,
    contentHtml: '<p></p>',
  })
  revalidatePath('/docs')
  return { ok: true, id: document.id }
}

/** Form action for the import flow: turns an uploaded file into a new document and opens it. */
export async function importDocumentAction(_previous: ImportState, formData: FormData): Promise<ImportState> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Your session has ended. Sign in again to continue.' }

  const file = formData.get('file')
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return { error: 'Choose a .txt, .md, or .docx file to import.' }
  }

  const result = await importFileToDocument({
    name: file.name,
    size: file.size,
    arrayBuffer: () => file.arrayBuffer(),
  })
  if (!result.ok) return { error: result.error }

  const document = store.createDocument(getDb(), {
    ownerId: user.id,
    title: result.title,
    contentHtml: result.html,
  })
  revalidatePath('/docs')
  redirect(`/docs/${document.id}`)
}

export async function saveDocumentAction(documentId: string, contentHtml: string): Promise<SaveDocumentResult> {
  if (typeof contentHtml !== 'string') return { ok: false, error: 'Nothing to save.' }
  if (contentHtml.length > MAX_CONTENT_LENGTH) {
    return { ok: false, error: 'This document is too large to save.' }
  }

  const access = await authorizeDocument(documentId, 'edit')
  if (!access.ok) return access

  store.updateDocumentContent(access.db, documentId, sanitizeDocumentHtml(contentHtml))
  return { ok: true, savedAt: Date.now() }
}

export async function renameDocumentAction(documentId: string, title: string): Promise<RenameDocumentResult> {
  const nextTitle = normalizeTitle(title)
  if (!nextTitle) return { ok: false, error: 'Give your document a title.' }

  const access = await authorizeDocument(documentId, 'rename')
  if (!access.ok) return access

  store.renameDocument(access.db, documentId, nextTitle)
  revalidatePath('/docs')
  revalidatePath(`/docs/${documentId}`)
  return { ok: true, title: nextTitle }
}

export async function deleteDocumentAction(documentId: string): Promise<SimpleResult> {
  const access = await authorizeDocument(documentId, 'delete')
  if (!access.ok) return access

  store.deleteDocument(access.db, documentId)
  revalidatePath('/docs')
  return { ok: true }
}

export async function submitDocumentAction(
  documentId: string,
  contentHtml: string,
): Promise<SaveDocumentResult> {
  const result = await saveDocumentAction(documentId, contentHtml)
  if (!result.ok) return result
  revalidatePath(`/docs/${documentId}`)
  return result
}