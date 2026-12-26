import { randomUUID } from 'node:crypto'
import { resolveDocumentRole, type DocumentRole, type ShareRole } from './access'
import type { DB } from './db'
import { excerptFromHtml } from './sanitize'

export type UserRecord = {
  id: string
  name: string
  email: string
  passwordHash: string
  createdAt: number
}

export type PublicUser = Pick<UserRecord, 'id' | 'name' | 'email'>

export type DocumentRecord = {
  id: string
  ownerId: string
  title: string
  contentHtml: string
  createdAt: number
  updatedAt: number
}

export type ShareWithUser = {
  userId: string
  name: string
  email: string
  role: ShareRole
  createdAt: number
}

export type OwnedDocumentSummary = {
  id: string
  title: string
  excerpt: string
  createdAt: number
  updatedAt: number
  shareCount: number
}

export type SharedDocumentSummary = {
  id: string
  title: string
  excerpt: string
  updatedAt: number
  ownerName: string
  role: ShareRole
}

export type DocumentAccess = {
  document: DocumentRecord
  role: DocumentRole | null
  ownerName: string
}

type UserRow = {
  id: string
  name: string
  email: string
  password_hash: string
  created_at: number
}

type DocumentRow = {
  id: string
  owner_id: string
  title: string
  content_html: string
  created_at: number
  updated_at: number
}

function toUser(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  }
}

function toDocument(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    contentHtml: row.content_html,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function toPublicUser(user: UserRecord): PublicUser {
  return { id: user.id, name: user.name, email: user.email }
}

/* Users */

export function countUsers(db: DB): number {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  return row.count
}

export function findUserById(db: DB, id: string): UserRecord | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
  return row ? toUser(row) : null
}

export function findUserByEmail(db: DB, email: string): UserRecord | null {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined
  return row ? toUser(row) : null
}

export function createUser(
  db: DB,
  input: { name: string; email: string; passwordHash: string },
): UserRecord {
  const record: UserRecord = {
    id: randomUUID(),
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    createdAt: Date.now(),
  }
  db.prepare('INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
    record.id,
    record.name,
    record.email,
    record.passwordHash,
    record.createdAt,
  )
  return record
}

/* Sessions */

export function createSession(
  db: DB,
  input: { userId: string; tokenHash: string; expiresAt: number },
): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    input.tokenHash,
    input.userId,
    input.expiresAt,
    Date.now(),
  )
}

export function findSession(db: DB, tokenHash: string): { userId: string; expiresAt: number } | null {
  const row = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: string; expires_at: number } | undefined
  return row ? { userId: row.user_id, expiresAt: row.expires_at } : null
}

export function deleteSession(db: DB, tokenHash: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash)
}

/* Documents */

export function createDocument(
  db: DB,
  input: { ownerId: string; title: string; contentHtml: string },
): DocumentRecord {
  const now = Date.now()
  const record: DocumentRecord = {
    id: randomUUID(),
    ownerId: input.ownerId,
    title: input.title,
    contentHtml: input.contentHtml,
    createdAt: now,
    updatedAt: now,
  }
  db.prepare(
    'INSERT INTO documents (id, owner_id, title, content_html, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(record.id, record.ownerId, record.title, record.contentHtml, record.createdAt, record.updatedAt)
  return record
}

export function getDocumentById(db: DB, id: string): DocumentRecord | null {
  const row = db.prepare('SELECT * FROM documents WHERE id = ?').get(id) as DocumentRow | undefined
  return row ? toDocument(row) : null
}

/** Returns whether the content actually changed, so no-op saves do not bump "last edited". */
export function updateDocumentContent(db: DB, id: string, contentHtml: string): boolean {
  const existing = getDocumentById(db, id)
  if (!existing || existing.contentHtml === contentHtml) return false
  db.prepare('UPDATE documents SET content_html = ?, updated_at = ? WHERE id = ?').run(
    contentHtml,
    Date.now(),
    id,
  )
  return true
}

export function renameDocument(db: DB, id: string, title: string): void {
  db.prepare('UPDATE documents SET title = ?, updated_at = ? WHERE id = ?').run(title, Date.now(), id)
}

export function deleteDocument(db: DB, id: string): void {
  const remove = db.transaction(() => {
    db.prepare('DELETE FROM document_shares WHERE document_id = ?').run(id)
    db.prepare('DELETE FROM documents WHERE id = ?').run(id)
  })
  remove()
}

export function listOwnedDocuments(db: DB, userId: string): OwnedDocumentSummary[] {
  const rows = db
    .prepare(
      `SELECT d.id, d.title, d.content_html, d.created_at, d.updated_at,
              (SELECT COUNT(*) FROM document_shares s WHERE s.document_id = d.id) AS share_count
       FROM documents d
       WHERE d.owner_id = ?
       ORDER BY d.updated_at DESC`,
    )
    .all(userId) as (DocumentRow & { share_count: number })[]

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    excerpt: excerptFromHtml(row.content_html),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    shareCount: row.share_count,
  }))
}

export function listSharedDocuments(db: DB, userId: string): SharedDocumentSummary[] {
  const rows = db
    .prepare(
      `SELECT d.id, d.title, d.content_html, d.updated_at, u.name AS owner_name, s.role AS role
       FROM document_shares s
       JOIN documents d ON d.id = s.document_id
       JOIN users u ON u.id = d.owner_id
       WHERE s.user_id = ?
       ORDER BY d.updated_at DESC`,
    )
    .all(userId) as { id: string; title: string; content_html: string; updated_at: number; owner_name: string; role: ShareRole }[]

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    excerpt: excerptFromHtml(row.content_html),
    updatedAt: row.updated_at,
    ownerName: row.owner_name,
    role: row.role,
  }))
}

/** Loads a document and resolves the requesting user's role through the shared access policy. */
export function getDocumentForUser(db: DB, documentId: string, userId: string): DocumentAccess | null {
  const document = getDocumentById(db, documentId)
  if (!document) return null
  const owner = findUserById(db, document.ownerId)
  const shareRows = db
    .prepare('SELECT user_id AS userId, role FROM document_shares WHERE document_id = ?')
    .all(documentId) as { userId: string; role: ShareRole }[]
  const role = resolveDocumentRole(document.ownerId, shareRows, userId)
  return {
    document,
    role,
    ownerName: owner?.name ?? 'Unknown owner',
  }
}

/* Shares */

export function listDocumentShares(db: DB, documentId: string): ShareWithUser[] {
  const rows = db
    .prepare(
      `SELECT s.user_id AS userId, u.name AS name, u.email AS email, s.role AS role, s.created_at AS createdAt
       FROM document_shares s
       JOIN users u ON u.id = s.user_id
       WHERE s.document_id = ?
       ORDER BY s.created_at ASC`,
    )
    .all(documentId) as ShareWithUser[]
  return rows.map((row) => ({ ...row, role: row.role as ShareRole }))
}

export function findShare(db: DB, documentId: string, userId: string): { role: ShareRole } | null {
  const row = db
    .prepare('SELECT role FROM document_shares WHERE document_id = ? AND user_id = ?')
    .get(documentId, userId) as { role: ShareRole } | undefined
  return row ?? null
}

export function upsertShare(
  db: DB,
  input: { documentId: string; userId: string; role: ShareRole; sharedBy: string },
): { created: boolean } {
  const existing = findShare(db, input.documentId, input.userId)
  if (existing) {
    db.prepare('UPDATE document_shares SET role = ? WHERE document_id = ? AND user_id = ?').run(
      input.role,
      input.documentId,
      input.userId,
    )
    return { created: false }
  }
  db.prepare(
    'INSERT INTO document_shares (id, document_id, user_id, role, shared_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(randomUUID(), input.documentId, input.userId, input.role, input.sharedBy, Date.now())
  return { created: true }
}

export function deleteShare(db: DB, documentId: string, userId: string): void {
  db.prepare('DELETE FROM document_shares WHERE document_id = ? AND user_id = ?').run(documentId, userId)
}
