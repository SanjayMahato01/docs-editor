'use server'

import { getDb } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/password'
import { endSession, startSession } from '@/lib/session'
import * as store from '@/lib/store'
import { isValidEmail, normalizeEmail, validateName, validatePassword } from '@/lib/validation'

export type AuthResult = { ok: true } | { ok: false; error: string }

export async function signInAction(input: { email: string; password: string }): Promise<AuthResult> {
  const email = normalizeEmail(input?.email)
  const password = typeof input?.password === 'string' ? input.password : ''
  if (!email || !password) {
    return { ok: false, error: 'Enter your email and password to continue.' }
  }

  const db = getDb()
  const user = store.findUserByEmail(db, email)
  if (!user || !verifyPassword(password, user.passwordHash)) {
    // Same message either way so the form does not reveal which emails have accounts.
    return { ok: false, error: 'That email and password do not match an account.' }
  }

  await startSession(user.id)
  return { ok: true }
}

export async function signUpAction(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  const nameResult = validateName(input?.name)
  if (!nameResult.ok) return nameResult

  const email = normalizeEmail(input?.email)
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }

  const passwordResult = validatePassword(input?.password)
  if (!passwordResult.ok) return passwordResult

  const db = getDb()
  if (store.findUserByEmail(db, email)) {
    return { ok: false, error: 'An account already uses that email. Try signing in instead.' }
  }

  const user = store.createUser(db, {
    name: nameResult.name,
    email,
    passwordHash: hashPassword(passwordResult.password),
  })
  await startSession(user.id)
  return { ok: true }
}

export async function signOutAction(): Promise<void> {
  await endSession()
}
