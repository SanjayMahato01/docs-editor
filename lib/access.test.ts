import { describe, expect, it } from 'vitest'
import { can, isShareRole, resolveDocumentRole, roleLabel, type DocumentRole } from './access'

describe('resolveDocumentRole', () => {
  const shares = [
    { userId: 'june', role: 'editor' as const },
    { userId: 'theo', role: 'viewer' as const },
  ]

  it('gives the owner the owner role', () => {
    expect(resolveDocumentRole('ada', shares, 'ada')).toBe('owner')
  })

  it('resolves shared editors and viewers', () => {
    expect(resolveDocumentRole('ada', shares, 'june')).toBe('editor')
    expect(resolveDocumentRole('ada', shares, 'theo')).toBe('viewer')
  })

  it('returns null for accounts without a share', () => {
    expect(resolveDocumentRole('ada', shares, 'mallory')).toBeNull()
    expect(resolveDocumentRole('ada', [], 'june')).toBeNull()
  })

  it('never downgrades the owner, even if a share row exists for them', () => {
    const odd = [{ userId: 'ada', role: 'viewer' as const }]
    expect(resolveDocumentRole('ada', odd, 'ada')).toBe('owner')
  })
})

describe('can', () => {
  const matrix: [DocumentRole | null, string[]][] = [
    ['owner', ['read', 'edit', 'rename', 'delete', 'manageShares']],
    ['editor', ['read', 'edit']],
    ['viewer', ['read']],
    [null, []],
  ]

  const capabilities = ['read', 'edit', 'rename', 'delete', 'manageShares'] as const

  for (const [role, allowed] of matrix) {
    it(`${role ?? 'no role'} can only do ${allowed.join(', ') || 'nothing'}`, () => {
      for (const capability of capabilities) {
        expect(can(role, capability), `${role} -> ${capability}`).toBe(
          (allowed as readonly string[]).includes(capability),
        )
      }
    })
  }
})

describe('isShareRole', () => {
  it('accepts only editor and viewer', () => {
    expect(isShareRole('editor')).toBe(true)
    expect(isShareRole('viewer')).toBe(true)
    expect(isShareRole('owner')).toBe(false)
    expect(isShareRole(null)).toBe(false)
    expect(isShareRole('admin')).toBe(false)
  })
})

describe('roleLabel', () => {
  it('uses readable labels', () => {
    expect(roleLabel('owner')).toBe('Owner')
    expect(roleLabel('editor')).toBe('Can edit')
    expect(roleLabel('viewer')).toBe('Can view')
  })
})
