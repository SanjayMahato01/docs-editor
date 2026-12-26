export type ShareRole = 'editor' | 'viewer'
export type DocumentRole = 'owner' | ShareRole
export type Capability = 'read' | 'edit' | 'rename' | 'delete' | 'manageShares'

export const SHARE_ROLES: ShareRole[] = ['editor', 'viewer']

const CAPABILITIES: Record<DocumentRole, Capability[]> = {
  owner: ['read', 'edit', 'rename', 'delete', 'manageShares'],
  editor: ['read', 'edit'],
  viewer: ['read'],
}

/**
 * Works out what a user may do with a document from its ownership and share rows.
 * Owner always wins over a share row, so an owner can never be downgraded by a share.
 */
export function resolveDocumentRole(
  ownerId: string,
  shares: { userId: string; role: ShareRole }[],
  userId: string,
): DocumentRole | null {
  if (ownerId === userId) return 'owner'
  const share = shares.find((entry) => entry.userId === userId)
  return share ? share.role : null
}

export function can(role: DocumentRole | null | undefined, capability: Capability): boolean {
  if (!role) return false
  return CAPABILITIES[role].includes(capability)
}

export function isShareRole(value: unknown): value is ShareRole {
  return value === 'editor' || value === 'viewer'
}

export function roleLabel(role: DocumentRole): string {
  if (role === 'owner') return 'Owner'
  return role === 'editor' ? 'Can edit' : 'Can view'
}
