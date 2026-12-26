# Architecture note

## Priorities

1. **A writing loop you can trust.** Typing, formatting and saving had to feel instant and never lose work. Everything else was built around that.
2. **Sharing that is obviously safe.** Three roles, one policy module, one server-side gate. Every mutation re-checks the session and the caller's role; the UI only reflects what the server will allow.
3. **Zero setup.** One `pnpm install && pnpm dev`, no accounts, no environment variables. A reviewer should reach a shared document in under a minute, which is why the sign-in page offers one-click demo accounts.
4. **Small, boring infrastructure.** Next.js App Router, SQLite, server actions, RSC. No ORM, no state library, no auth framework.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19 | Server components for reads, server actions for writes, one deployable |
| Editor | TipTap 3 (StarterKit + Placeholder) | Mature ProseMirror wrapper, keyboard shortcuts and schema for free, works read-only |
| Storage | SQLite via `better-sqlite3` | Real relational storage with zero operations; synchronous API keeps the store simple |
| Sanitising | `sanitize-html` | Server-side allowlist shared by editor saves and imports |
| Import | `marked`, `mammoth` | Markdown → HTML; Word → HTML without Office |
| Styling | Tailwind v4 tokens, two Google fonts (Fraunces, Instrument Sans) | Print-studio look without a component library beyond the pre-installed Button |
| Tests | Vitest | Fast unit + in-memory SQLite integration tests |

## Module map
