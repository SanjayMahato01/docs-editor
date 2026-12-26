import Database from 'better-sqlite3'
import fs from 'node:fs'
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

export function resolveDatabasePath(): string {
  if (process.env.QUIRE_DB_PATH) return process.env.QUIRE_DB_PATH
  // Serverless hosts (Vercel) have a read-only project directory; /tmp keeps the demo bootable.
  if (process.env.VERCEL) return '/tmp/quire.db'
  return path.join(process.cwd(), '.data', 'quire.db')
}

export function openDatabase(filename: string): DB {
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), { recursive: true })
  }
  const db = new Database(filename)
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
