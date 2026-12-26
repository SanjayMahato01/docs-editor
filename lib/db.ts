import Database from 'better-sqlite3'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { seedDemoData } from './seed'

export type DB = Database.Database

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS document_shares (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
  shared_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (document_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents (owner_id);
CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
`

function isServerless(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NETLIFY ||
      process.env.CF_PAGES,
  )
}

export function resolveDatabasePath(): string {
  // 1. Explicit override wins. Relative paths go to tmpdir (never cwd on serverless).
  const explicit = process.env.QUIRE_DB_PATH
  if (explicit) {
    return path.isAbsolute(explicit) ? explicit : path.join(os.tmpdir(), explicit)
  }

  // 2. Serverless hosts: only /tmp is writable.
  if (isServerless()) return path.join(os.tmpdir(), 'quire.db')

  // 3. Local dev: project ./.data
  return path.join(process.cwd(), '.data', 'quire.db')
}

function resolveWritablePath(filename: string): string {
  if (filename === ':memory:') return filename
  const dir = path.dirname(filename)
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.accessSync(dir, fs.constants.W_OK)
    return filename
  } catch {
    // Never crash a serverless function on a read-only FS — degrade to tmpdir.
    const fallback = path.join(os.tmpdir(), 'quire.db')
    fs.mkdirSync(path.dirname(fallback), { recursive: true })
    console.warn(`[db] ${dir} is not writable; falling back to ${fallback}`)
    return fallback
  }
}

export function openDatabase(filename: string): DB {
  const target = resolveWritablePath(filename)
  const db = new Database(target)
  db.pragma('journal_mode = WAL')
  db.exec(SCHEMA)
  return db
}

export function getDb(): DB {
  const holder = globalThis as unknown as { __quireDb?: DB }
  if (!holder.__quireDb) {
    const db = openDatabase(resolveDatabasePath())
    seedDemoData(db)
    holder.__quireDb = db
  }
  return holder.__quireDb
}