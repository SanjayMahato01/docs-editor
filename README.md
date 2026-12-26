# Quire — README

> **Ajaia LLC — AI-Native Full Stack Developer Assignment**
>
> A small, zero-setup document editor: rich text, file import, and safe sharing between accounts — built with Next.js App Router, server actions, Tailwind, TypeScript and SQLite.

---

## What is Quire?

Quire is a deliberately small writing app. You get a desk of documents, a clean editor, and a simple sharing model with three roles. No accounts to provision, no environment variables, no ORM, no auth framework — one `npm install && npm run dev` and you are writing.

The visual identity is one sheet of paper on a blueprint desk: risograph-blue ink, a pink stamp, and two typefaces (Fraunces + Instrument Sans).

---

## Features

- **Writing loop** — TipTap rich text (headings, bold, italic, lists, blockquote, links, code), autosave after a short pause, `⌘S` / `Ctrl+S` manual save, explicit **Submit** button.
- **Safe leaving** — leaving with unsaved edits opens an **Unsaved changes** modal (Save & leave / Discard & leave / Stay); `beforeunload` is kept as a second guard.
- **Import** — `.txt`, `.md`, `.docx` → sanitised HTML → new document. Validation on both client and server; only the server copy is trusted.
- **Sharing** — three roles: **owner**, **can edit**, **can view**. Owner-only rename, delete and resharing.
- **Desk** — documents split into *Owned by you* and *Shared with you*, with role stamps, share counts and relative edit times.
- **Auth** — email/password with scrypt hashing and hashed server-side session tokens. One-click demo accounts on the sign-in page.
- **Private by default** — direct links to documents you cannot access render a "This document is private" screen instead of leaking content.

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | Server components for reads, server actions for writes, one deployable |
| Editor | TipTap 3 (StarterKit + Placeholder) | Mature ProseMirror wrapper; keyboard shortcuts and schema for free; works read-only |
| Storage | SQLite via `better-sqlite3` | Real relational storage with zero operations; synchronous API keeps the store simple |
| Sanitising | `sanitize-html` | One server-side allowlist shared by editor saves and imports |
| Import | `marked`, `mammoth` | Markdown → HTML; Word → HTML without Office |
| Styling | Tailwind v4 tokens, Fraunces + Instrument Sans | Print-studio look without a component library beyond the pre-installed Button |
| Tests | Vitest | Fast unit + in-memory SQLite integration tests |

---

## Quick start (npm)

```bash
npm install or npm install --force 
npm run dev

# test
npm run test

# build
npm run build