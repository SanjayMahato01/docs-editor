import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getDb } from './db'
import * as store from './store'

export const SESSION_COOKIE = 'quire_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function cookieOptions() {
  return {
    httpOnly: true,
    // The v0 preview runs in a cross-site iframe, which needs SameSite=None; Secure to keep the
    // session cookie. Localhost counts as a secure context, so the same options work in dev.
    sameSite: process.env.NODE_ENV === 'production' ? ('lax' as const) : ('none' as const),
    secure: true,
    path: '/',
  }
}

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString('hex')
  store.createSession(getDb(), {
    userId,
    tokenHash: hashToken(token),
    expiresAt: Date.now() + SESSION_TTL_MS,
  })
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_TTL_MS / 1000 })
}

export async function endSession(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) store.deleteSession(getDb(), hashToken(token))
  jar.set(SESSION_COOKIE, '', { ...cookieOptions(), maxAge: 0 })
}

/** Verified session lookup for the current request. Never trust the cookie's presence alone. */
export const getCurrentUser = cache(async (): Promise<store.PublicUser | null> => {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  const db = getDb()
  const tokenHash = hashToken(token)
  const session = store.findSession(db, tokenHash)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    store.deleteSession(db, tokenHash)
    return null
  }
  const user = store.findUserById(db, session.userId)
  return user ? store.toPublicUser(user) : null
})

export async function requireUser(): Promise<store.PublicUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in')
  return user
}
