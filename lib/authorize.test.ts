import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authorizeDocument } from './authorize'
import { openDatabase, type DB } from './db'
import { seedDemoData } from './seed'

type SessionUser = { id: string; name: string; email: string } | null

const state = vi.hoisted(() => ({ db: null as unknown, user: null as unknown }))

vi.mock('./session', () => ({
  getCurrentUser: async () => state.user,
}))

vi.mock('./db', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./db')>()
  return {
    ...actual,
    getDb: () => {
      if (!state.db) throw new Error('test database not ready')
      return state.db
    },
  }
})

function useDatabase(): DB {
  return state.db as DB
}

function signInAs(user: SessionUser) {
  state.user = user
}

beforeEach(() => {
  const db = openDatabase(':memory:')
  seedDemoData(db)
  state.db = db
  state.user = null
})

describe('authorizeDocument', () => {
  it('rejects requests without a session', async () => {
    const result = await authorizeDocument('doc_launch_checklist', 'read')
    expect(result).toEqual({ ok: false, error: 'Your session has ended. Sign in again to continue.' })
    expect(useDatabase()).toBeTruthy()
  })

  it('lets the owner edit, rename, delete and manage shares', async () => {
    signInAs({ id: 'usr_ada', name: 'Ada Whitfield', email: 'ada@quire.dev' })
    for (const capability of ['read', 'edit', 'rename', 'delete', 'manageShares'] as const) {
      const result = await authorizeDocument('doc_launch_checklist', capability)
      expect(result.ok, capability).toBe(true)
      if (result.ok) expect(result.role).toBe('owner')
    }
  })

  it('lets a shared editor edit but not rename, delete or reshare', async () => {
    signInAs({ id: 'usr_june', name: 'June Okafor', email: 'june@quire.dev' })

    expect((await authorizeDocument('doc_field_notes', 'read')).ok).toBe(true)
    expect((await authorizeDocument('doc_field_notes', 'edit')).ok).toBe(true)
    expect(await authorizeDocument('doc_field_notes', 'rename')).toEqual({
      ok: false,
      error: 'Only the owner can rename this document.',
    })
    expect(await authorizeDocument('doc_field_notes', 'delete')).toEqual({
      ok: false,
      error: 'Only the owner can delete this document.',
    })
    expect(await authorizeDocument('doc_field_notes', 'manageShares')).toEqual({
      ok: false,
      error: 'Only the owner can manage sharing for this document.',
    })
  })

  it('keeps a shared viewer strictly read-only', async () => {
    signInAs({ id: 'usr_theo', name: 'Theo Lindqvist', email: 'theo@quire.dev' })

    expect((await authorizeDocument('doc_reading_list', 'read')).ok).toBe(true)
    expect(await authorizeDocument('doc_reading_list', 'edit')).toEqual({
      ok: false,
      error: 'You have view-only access to this document.',
    })
    expect((await authorizeDocument('doc_reading_list', 'delete')).ok).toBe(false)
  })

  it('denies accounts the document was never shared with', async () => {
    signInAs({ id: 'usr_theo', name: 'Theo Lindqvist', email: 'theo@quire.dev' })
    for (const capability of ['read', 'edit', 'delete'] as const) {
      expect(await authorizeDocument('doc_launch_checklist', capability)).toEqual({
        ok: false,
        error: 'You do not have access to this document.',
      })
    }
  })

  it('reports missing documents instead of leaking other errors', async () => {
    signInAs({ id: 'usr_ada', name: 'Ada Whitfield', email: 'ada@quire.dev' })
    expect(await authorizeDocument('doc_does_not_exist', 'read')).toEqual({
      ok: false,
      error: 'That document no longer exists.',
    })
  })

  it('returns the document and role on success', async () => {
    signInAs({ id: 'usr_june', name: 'June Okafor', email: 'june@quire.dev' })
    const result = await authorizeDocument('doc_field_notes', 'edit')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.document.title).toBe('Field Notes on Quiet Software')
    expect(result.role).toBe('editor')
    expect(result.ownerName).toBe('Ada Whitfield')
  })
})
