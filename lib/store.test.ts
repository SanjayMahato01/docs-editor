import { beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type DB } from './db'
import { DEMO_ACCOUNTS } from './demo-accounts'
import { seedDemoData } from './seed'
import * as store from './store'

let db: DB

beforeEach(() => {
  db = openDatabase(':memory:')
  seedDemoData(db)
})

describe('seed', () => {
  it('creates the demo accounts once', () => {
    expect(store.countUsers(db)).toBe(3)
    seedDemoData(db)
    expect(store.countUsers(db)).toBe(3)
    for (const account of DEMO_ACCOUNTS) {
      expect(store.findUserByEmail(db, account.email)?.name).toBe(account.name)
    }
  })
})

describe('document listings', () => {
  it('lists owned documents newest-edited first with share counts', () => {
    const owned = store.listOwnedDocuments(db, 'usr_ada')
    expect(owned.map((doc) => doc.id)).toEqual(['doc_field_notes', 'doc_launch_checklist', 'doc_reading_list'])
    expect(owned.find((doc) => doc.id === 'doc_field_notes')?.shareCount).toBe(1)
    expect(owned.find((doc) => doc.id === 'doc_launch_checklist')?.shareCount).toBe(0)
    expect(owned[0].excerpt).toContain('Why quiet?')
  })

  it('lists documents others shared with a user, with role and owner', () => {
    const shared = store.listSharedDocuments(db, 'usr_ada')
    expect(shared.map((doc) => `${doc.id}:${doc.role}:${doc.ownerName}`)).toEqual([
      'doc_handoff:editor:June Okafor',
      'doc_specimen:viewer:Theo Lindqvist',
    ])
  })

  it('does not list documents shared with someone else', () => {
    expect(store.listSharedDocuments(db, 'usr_june').map((doc) => doc.id)).toEqual(['doc_field_notes'])
    expect(store.listOwnedDocuments(db, 'usr_june').map((doc) => doc.id)).toEqual(['doc_handoff'])
  })
})

describe('getDocumentForUser', () => {
  it('resolves owner, editor, viewer and no access', () => {
    expect(store.getDocumentForUser(db, 'doc_field_notes', 'usr_ada')?.role).toBe('owner')
    expect(store.getDocumentForUser(db, 'doc_field_notes', 'usr_june')?.role).toBe('editor')
    expect(store.getDocumentForUser(db, 'doc_reading_list', 'usr_theo')?.role).toBe('viewer')
    expect(store.getDocumentForUser(db, 'doc_launch_checklist', 'usr_theo')?.role).toBeNull()
    expect(store.getDocumentForUser(db, 'doc_missing', 'usr_ada')).toBeNull()
  })
})

describe('editing', () => {
  it('updates content only when it changed', async () => {
    const before = store.getDocumentById(db, 'doc_launch_checklist')!
    await new Promise((resolve) => setTimeout(resolve, 5))

    expect(store.updateDocumentContent(db, 'doc_launch_checklist', '<p>New body</p>')).toBe(true)
    const after = store.getDocumentById(db, 'doc_launch_checklist')!
    expect(after.contentHtml).toBe('<p>New body</p>')
    expect(after.updatedAt).toBeGreaterThan(before.updatedAt)

    expect(store.updateDocumentContent(db, 'doc_launch_checklist', '<p>New body</p>')).toBe(false)
    expect(store.getDocumentById(db, 'doc_launch_checklist')!.updatedAt).toBe(after.updatedAt)
  })

  it('renames a document', () => {
    store.renameDocument(db, 'doc_launch_checklist', 'Launch checklist v2')
    expect(store.getDocumentById(db, 'doc_launch_checklist')?.title).toBe('Launch checklist v2')
  })

  it('creates a document owned by the creator', () => {
    const created = store.createDocument(db, {
      ownerId: 'usr_theo',
      title: 'Fresh sheet',
      contentHtml: '<p></p>',
    })
    expect(store.getDocumentForUser(db, created.id, 'usr_theo')?.role).toBe('owner')
    expect(store.listOwnedDocuments(db, 'usr_theo')[0].id).toBe(created.id)
  })
})

describe('sharing', () => {
  it('grants, updates and revokes access', () => {
    const first = store.upsertShare(db, {
      documentId: 'doc_launch_checklist',
      userId: 'usr_theo',
      role: 'viewer',
      sharedBy: 'usr_ada',
    })
    expect(first.created).toBe(true)
    expect(store.getDocumentForUser(db, 'doc_launch_checklist', 'usr_theo')?.role).toBe('viewer')

    const second = store.upsertShare(db, {
      documentId: 'doc_launch_checklist',
      userId: 'usr_theo',
      role: 'editor',
      sharedBy: 'usr_ada',
    })
    expect(second.created).toBe(false)
    expect(store.getDocumentForUser(db, 'doc_launch_checklist', 'usr_theo')?.role).toBe('editor')
    expect(store.listDocumentShares(db, 'doc_launch_checklist')).toHaveLength(1)

    store.deleteShare(db, 'doc_launch_checklist', 'usr_theo')
    expect(store.getDocumentForUser(db, 'doc_launch_checklist', 'usr_theo')?.role).toBeNull()
  })

  it('lists shares with account details', () => {
    expect(store.listDocumentShares(db, 'doc_field_notes')).toEqual([
      expect.objectContaining({ userId: 'usr_june', name: 'June Okafor', email: 'june@quire.dev', role: 'editor' }),
    ])
  })

  it('removes shares when a document is deleted', () => {
    store.deleteDocument(db, 'doc_field_notes')
    expect(store.getDocumentById(db, 'doc_field_notes')).toBeNull()
    expect(store.findShare(db, 'doc_field_notes', 'usr_june')).toBeNull()
    expect(store.listSharedDocuments(db, 'usr_june')).toEqual([])
  })

  it('rejects a second share row for the same person on the same document', () => {
    expect(() =>
      db
        .prepare(
          'INSERT INTO document_shares (id, document_id, user_id, role, shared_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .run('dup', 'doc_field_notes', 'usr_june', 'viewer', 'usr_ada', Date.now()),
    ).toThrow()
  })
})

describe('accounts and sessions', () => {
  it('creates accounts with unique emails', () => {
    const user = store.createUser(db, {
      name: 'New Writer',
      email: 'writer@quire.dev',
      passwordHash: 'scrypt$salt$hash',
    })
    expect(store.findUserByEmail(db, 'writer@quire.dev')?.id).toBe(user.id)
    expect(store.listOwnedDocuments(db, user.id)).toEqual([])
    expect(() =>
      store.createUser(db, { name: 'Copycat', email: 'writer@quire.dev', passwordHash: 'x' }),
    ).toThrow()
  })

  it('stores sessions by hashed token', () => {
    const expiresAt = Date.now() + 60_000
    store.createSession(db, { userId: 'usr_ada', tokenHash: 'hash-1', expiresAt })
    expect(store.findSession(db, 'hash-1')).toEqual({ userId: 'usr_ada', expiresAt })
    store.deleteSession(db, 'hash-1')
    expect(store.findSession(db, 'hash-1')).toBeNull()
  })
})
