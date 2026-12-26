# AI-native workflow note

This note records how AI was used to build Quire, where it helped, what was changed or rejected, and how the result was verified.

## Tools

- **v0 agent** (an AI coding agent with a persistent Linux workspace, browser automation and a preview pane) wrote the code, ran the commands and did the browser QA in one session. There was no hand-typed application code; the human role was direction, constraints and review.
- **Vitest, TypeScript, Next.js build** were the automated referees.
- **agent-browser** (headless Chrome driven from the agent's shell) was used to click through the app as three different accounts.

## Where AI moved fastest

- **Scaffolding and wiring.** Next.js App Router pages, server actions, TipTap setup (including v3 specifics such as `immediatelyRender: false` and `useEditorState` for toolbar state), Tailwind v4 tokens and fonts.
- **Boilerplate with sharp edges.** SQLite schema and store functions, scrypt hashing, cookie/session handling, the sanitize-allowlist configuration and the `.docx` import path.
- **Volume of tests.** The four Vitest suites (45 tests) were generated quickly from the policy matrix and edge cases, including a real `.docx` fixture built with a short Python script.
- **Visual QA at several viewports.** Screenshots as Ada, June and Theo on desktop and at 375 px.

## What was rejected or changed after review

AI's first answer is often the default one; these are the places it was not kept:

- **"Add Neon + Better Auth" was offered first and rejected.** It conflicted with the zero-setup requirement. The replacement is a deliberately small email/password system (scrypt + server-side sessions) with the same server-side authorization discipline. The trade-off is documented in the README limitations.
- **Storing TipTap JSON was replaced with sanitised HTML.** It halves the import code (markdown and docx already produce HTML) and gives one sanitisation boundary for editor saves and uploads.
- **Word count was initially derived with `useEditorState` and rendered "0 words".** A browser screenshot showed the bug; it was replaced with `onCreate`/`onUpdate` bookkeeping and a regex fallback for first paint.
- **Excerpts read "shout . A good…".** The first tag-stripper replaced every tag with a space; the browser review caught the stray spaces around inline tags, and the stripper now only turns block boundaries into spaces.
- **The first dashboard test waited for "Owned by you" and timed out** because the heading is uppercase via CSS. That was a test-script mistake, not an app bug; the check moved to `document.body.innerText` matching the rendered casing.
- **A hidden file input was still reachable by keyboard and assistive tech.** It was removed from the tab order and accessibility tree (`tabIndex={-1}`, `aria-hidden`) so only the real "Import file" button interacts.
- **Toolbar buttons would not have shown active state by default** because TipTap v3 does not re-render on every transaction; `useEditorState` was added up front rather than discovered later.
- **Decorative ideas were dropped.** No gradient blobs, no fake statistics, no third colour gradient; the visual identity is one page of paper on a blueprint desk with risograph-blue ink and a pink stamp.
- **The editor originally saved only implicitly, with no way to confirm a finished edit.** A top-bar **Submit** button was added that calls `submitDocumentAction` (save + revalidate + return `savedAt`) and shows a "Submitted HH:MM" confirmation, so the writer gets an explicit signal that the current content is committed. Typing again clears the submitted marker and returns to "Unsaved changes".
- **Leaving the editor with pending edits was silent until `beforeunload`.** The header links (Quire. / Desk) were changed from `<Link>` to buttons that go through `requestNavigation`, which opens an **Unsaved changes** modal offering **Save & leave**, **Discard & leave** and **Stay**. Native `beforeunload` is still kept as a second guard for tab close / refresh.

## Human review points

A human should confirm the product decisions that are not derivable from code: the role names (owner / can edit / can view), owner-only rename and resharing, and the demo accounts being visible on the sign-in page. The wording of this note should be adjusted if the reviewer's own process differed (for example, if parts were rewritten by hand).

A human should also confirm whether **Submit** should mean only "save now" (as implemented) or a workflow state (lock editing / mark submitted). The UI already surfaces `submittedAt`, so adding a `submitted` column and disabling edits when set is a small follow-up.

## Verification

**Automated**

- `npm run test` — 45 tests in 4 suites (policy matrix, server authorization gate, import/parsing/sanitizing, store). `submitDocumentAction` reuses the `saveDocumentAction` path, so the existing authorization and sanitize tests cover it.
- `npm typecheck` — clean.
- `npm run build` — production build succeeds; all app routes are dynamic and the static 404 page builds.

**Browser walkthrough (headless Chrome against `next dev`)**

1. Signed out: `/docs` and a document URL both redirect to `/sign-in`.
2. Signed in with one click as Ada; desk lists 3 owned and 2 shared documents with counts and role stamps.
3. Opened "Field Notes on Quiet Software": loaded formatting intact (bold, italic, underline, H2, lists, blockquote), 115 words, status "Saved …".
4. Typed into the editor: status went "Unsaved changes" → "Saved …"; the row was confirmed in SQLite and the text survived a reload.
4a. Clicked **Submit** in the top bar: status switched to "Submitted …" and the row's `updated_at` was confirmed in SQLite; typing again cleared the submitted state and re-entered "Unsaved changes".
4b. With unsaved edits, clicked **Desk** (and the **Quire.** wordmark): the "Leave without saving?" modal appeared. **Stay** kept the edits, **Save & leave** saved first and then navigated, **Discard & leave** dropped the pending HTML and navigated without writing.
5. Applied **Bold** and **Heading 2** through the toolbar buttons: `<strong>` and `<h2>` appeared in the HTML, `aria-pressed` followed the cursor, autosave fired.
6. Title: renamed from the sheet (input + Enter) and from the desk's rename dialog; both persisted and reflected in the list.
7. Share dialog: unknown email produced an inline error; inviting `theo@quire.dev` showed a success message and a new row; changing Theo to "Can view" showed "They can view now."; removing him removed the row and the message confirmed it.
8. Imported a markdown file (H1 → title, bold/italic/H2/two lists/quote/link all rendered) and the real Word fixture (heading, bold, italic, 16 words). A `.pdf` was rejected in the browser; a damaged `.docx` produced the server's friendly error and a Cancel affordance.
9. "New document": blank sheet with placeholder, typed two paragraphs, autosaved; deleted it from the desk's confirm dialog.
10. Signed in as June in a separate browser session: "Field Notes…" appeared under "Shared with you" with **Can edit**, the editor had the pink "Shared · can edit" stamp, no Share button, no title input, editing saved, and the change was visible in the database. Her own document showed the Share button.
11. Signed in as Theo: "Reading list, autumn" opened read-only (`contenteditable=false`, status "Read only", no toolbar, no Share). Direct URLs to Ada's private checklist and to the document he was removed from showed "This document is private".
12. Sign-up created a new account, landed on empty states, sign-out returned to `/sign-in`, a wrong password showed the generic error, and the correct one signed back in.
13. Mobile (375 px): desk rows stack, editor toolbar wraps, sheet and dialog fit; one clipped long title on mobile was fixed by reducing the title size below `sm`.

Screenshots were taken under `/tmp/v0-workspace/browser/screenshots/` (outside the repo) for the sign-in, desk, editor, share dialog, delete dialog, import error, unsaved-changes modal and mobile states.