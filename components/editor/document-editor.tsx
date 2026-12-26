'use client'

import Placeholder from '@tiptap/extension-placeholder'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ArrowLeft, Check, Save, Share2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  renameDocumentAction,
  saveDocumentAction,
  submitDocumentAction,
} from '@/app/actions/documents'
import { EditorToolbar } from '@/components/editor/editor-toolbar'
import { ShareDialog } from '@/components/editor/share-dialog'
import { Button } from '@/components/ui/button'
import { can, type DocumentRole } from '@/lib/access'
import { formatClock, initials } from '@/lib/format'
import type { ShareWithUser } from '@/lib/store'

type SaveState = 'saved' | 'dirty' | 'saving' | 'error'

type DocumentEditorProps = {
  document: { id: string; title: string; contentHtml: string; updatedAt: number }
  role: DocumentRole
  ownerName: string
  shares: ShareWithUser[]
  user: { id: string; name: string }
}

const AUTOSAVE_DELAY_MS = 900

function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed ? trimmed.split(/\s+/).length : 0
}

export function DocumentEditor({ document: doc, role, ownerName, shares, user }: DocumentEditorProps) {
  const router = useRouter()
  const canEdit = can(role, 'edit')
  const canRename = can(role, 'rename')
  const canManageShares = can(role, 'manageShares')

  const [title, setTitle] = useState(doc.title)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [savedAt, setSavedAt] = useState(doc.updatedAt)
  const [submittedAt, setSubmittedAt] = useState<number | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [wordCount, setWordCount] = useState(() => countWords(doc.contentHtml.replace(/<[^>]+>/g, ' ')))

  const [leaveOpen, setLeaveOpen] = useState(false)
  const pendingNavigation = useRef<string | null>(null)

  const pendingHtml = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const titleRef = useRef<HTMLTextAreaElement | null>(null)

  const isDirty = saveState === 'dirty' || pendingHtml.current !== null

  useEffect(() => {
    let cancelled = false
    const resize = () => {
      const field = titleRef.current
      if (cancelled || !field) return
      field.style.height = 'auto'
      field.style.height = `${field.scrollHeight}px`
    }
    resize()
    void document.fonts?.ready.then(resize)
    return () => {
      cancelled = true
    }
  }, [title])

  const save = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const html = pendingHtml.current
    if (html === null) return { ok: true as const, savedAt: Date.now() }
    pendingHtml.current = null
    setSaveState('saving')

    const result = await saveDocumentAction(doc.id, html)
    if (result.ok) {
      setSavedAt(result.savedAt)
      setSaveState(pendingHtml.current === null ? 'saved' : 'dirty')
      return result
    }
    if (pendingHtml.current === null) pendingHtml.current = html
    setSaveState('error')
    return result
  }, [doc.id])

  const editor = useEditor({
    immediatelyRender: false,
    editable: canEdit,
    content: doc.contentHtml,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
        },
      }),
      Placeholder.configure({
        placeholder: canEdit ? 'Start writing. Select text to format it.' : '',
      }),
    ],
    editorProps: {
      attributes: {
        id: 'document-content',
        class: 'doc-prose min-h-[48vh]',
        'aria-label': 'Document content',
      },
    },
    onCreate: ({ editor: current }) => {
      setWordCount(countWords(current.getText()))
    },
    onUpdate: ({ editor: current }) => {
      setWordCount(countWords(current.getText()))
      if (!canEdit) return
      pendingHtml.current = current.getHTML()
      setSaveState('dirty')
      setSubmittedAt(null)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        void save()
      }, AUTOSAVE_DELAY_MS)
    },
  })

  // Keyboard shortcut + beforeunload guard
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void save()
      }
    }
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (pendingHtml.current !== null) {
        event.preventDefault()
        event.returnValue = ''
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      if (timer.current) clearTimeout(timer.current)
      const unsaved = pendingHtml.current
      if (unsaved !== null) {
        pendingHtml.current = null
        void saveDocumentAction(doc.id, unsaved)
      }
    }
  }, [doc.id, save])

  async function commitTitle() {
    if (!canRename) return
    const next = title.replace(/\s+/g, ' ').trim()
    if (!next) {
      setTitle(doc.title)
      setTitleError('A document needs a title.')
      return
    }
    if (next === doc.title) {
      setTitle(next)
      setTitleError(null)
      return
    }
    setTitleError(null)
    const result = await renameDocumentAction(doc.id, next)
    if (result.ok) {
      setTitle(result.title)
      setSavedAt(Date.now())
      router.refresh()
      return
    }
    setTitle(doc.title)
    setTitleError(result.error)
  }

  /** Attempt to navigate to a given href, prompting if there are unsaved changes. */
  const requestNavigation = useCallback(
    (href: string) => {
      if (!canEdit || !isDirty) {
        router.push(href)
        return
      }
      pendingNavigation.current = href
      setLeaveOpen(true)
    },
    [canEdit, isDirty, router],
  )

  /** Save & leave (modal "Save & leave" option). */
  async function handleSaveAndLeave() {
    const result = await save()
    if (!result.ok) return // stay, error is shown in status
    const href = pendingNavigation.current ?? '/docs'
    pendingNavigation.current = null
    setLeaveOpen(false)
    router.push(href)
  }

  /** Discard & leave. */
  function handleDiscardAndLeave() {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    pendingHtml.current = null
    setSaveState('saved')
    const href = pendingNavigation.current ?? '/docs'
    pendingNavigation.current = null
    setLeaveOpen(false)
    router.push(href)
  }

  function handleStay() {
    pendingNavigation.current = null
    setLeaveOpen(false)
  }

  /** Explicit Submit button: save current HTML and show a confirmation. */
  async function handleSubmit() {
    if (!canEdit) return
    const html = editor?.getHTML() ?? pendingHtml.current
    if (html === null) {
      // nothing changed; still treat as submitted
      setSubmittedAt(Date.now())
      return
    }
    setSaveState('saving')
    const result = await submitDocumentAction(doc.id, html)
    if (result.ok) {
      pendingHtml.current = null
      setSavedAt(result.savedAt)
      setSubmittedAt(result.savedAt)
      setSaveState('saved')
      router.refresh()
      return
    }
    if (pendingHtml.current === null) pendingHtml.current = html
    setSaveState('error')
  }

  let status: ReactNode
  if (!canEdit) {
    status = <span className="text-muted-foreground">Read only</span>
  } else if (submittedAt && saveState === 'saved') {
    status = (
      <span className="inline-flex items-center gap-1 text-emerald-600">
        <Check className="size-3.5" aria-hidden="true" />
        Submitted {formatClock(submittedAt)}
      </span>
    )
  } else if (saveState === 'saved') {
    status = <span className="text-muted-foreground">Saved {formatClock(savedAt)}</span>
  } else if (saveState === 'dirty') {
    status = <span className="text-muted-foreground">Unsaved changes</span>
  } else if (saveState === 'saving') {
    status = <span className="text-muted-foreground">Saving…</span>
  } else {
    status = (
      <button
        type="button"
        onClick={() => void save()}
        className="text-destructive underline underline-offset-2 hover:text-destructive/80"
      >
        Could not save — retry
      </button>
    )
  }

  return (
    <div className="desk-grid min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-1.5 px-3 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => requestNavigation('/docs')}
            className="font-display text-[1.65rem] leading-none font-semibold tracking-tight text-ink"
            aria-label="Back to your desk"
          >
            Quire<span className="text-primary">.</span>
          </button>
          <span className="hidden text-sm text-muted-foreground sm:inline" aria-hidden="true">
            /
          </span>
          <button
            type="button"
            onClick={() => requestNavigation('/docs')}
            className="hidden items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none sm:inline-flex"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Desk
          </button>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div role="status" aria-live="polite" className="text-xs whitespace-nowrap tabular-nums">
              {status}
            </div>
            {canEdit && (
              <Button
                onClick={() => void handleSubmit()}
                disabled={saveState === 'saving'}
                aria-label="Submit document"
                className="h-8 rounded-lg bg-emerald-600 px-2.5 text-sm font-medium text-white hover:bg-emerald-600/90 sm:px-3"
              >
                <Save className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Submit</span>
              </Button>
            )}
            {canManageShares && (
              <Button
                onClick={() => setShareOpen(true)}
                aria-label="Share"
                className="h-8 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:px-3"
              >
                <Share2 className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Share</span>
              </Button>
            )}
            <span
              className="flex size-8 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-background"
              title={user.name}
            >
              {initials(user.name)}
              <span className="sr-only">{user.name}</span>
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-3 pt-6 pb-24 sm:px-6 sm:pt-10">
        <article className="paper-sheet px-5 py-8 sm:px-14 sm:py-12">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
            {role === 'owner' ? (
              <span className="stamp">Your document</span>
            ) : (
              <span className="stamp stamp-pink">
                {role === 'editor' ? 'Shared · can edit' : 'Shared · view only'}
              </span>
            )}
            {role !== 'owner' && <span>Shared by {ownerName}</span>}
            {role === 'owner' && shares.length > 0 && (
              <span>
                Shared with {shares.length} {shares.length === 1 ? 'person' : 'people'}
              </span>
            )}
            <span className="ml-auto font-mono tabular-nums">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
          </div>

          {canRename ? (
            <textarea
              ref={titleRef}
              aria-label="Document title"
              rows={1}
              value={title}
              onChange={(event) => setTitle(event.target.value.replace(/[\r\n]+/g, ' '))}
              onBlur={commitTitle}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.keyCode === 229) return
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
              }}
              maxLength={120}
              placeholder="Untitled document"
              className="mt-4 block w-full resize-none overflow-hidden border-b border-transparent bg-transparent pb-1 font-display text-[1.9rem] leading-[1.1] font-semibold tracking-tight break-words text-ink placeholder:text-muted-foreground/40 focus:border-primary/40 focus:outline-none sm:text-[2.65rem]"
            />
          ) : (
            <h1 className="mt-4 font-display text-[1.9rem] leading-[1.1] font-semibold tracking-tight text-balance text-ink sm:text-[2.65rem]">
              {title}
            </h1>
          )}
          {titleError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {titleError}
            </p>
          )}

          {canEdit && (
            <div className="mt-6">
              <EditorToolbar editor={editor} />
            </div>
          )}

          <div className="mt-6 border-t border-border pt-6">
            <EditorContent editor={editor} />
          </div>
        </article>

        <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
          {canEdit
            ? 'Changes save on their own after a short pause. Press ⌘S / Ctrl+S to save right now.'
            : 'You have view-only access. Ask the owner if you need to make changes.'}
        </p>
      </main>

      {canManageShares && (
        <ShareDialog
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          documentId={doc.id}
          shares={shares}
        />
      )}

      {leaveOpen && (
        <UnsavedChangesModal
          onSaveAndLeave={() => void handleSaveAndLeave()}
          onDiscardAndLeave={handleDiscardAndLeave}
          onStay={handleStay}
        />
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* UnsavedChangesModal                                                        */
/* -------------------------------------------------------------------------- */

function UnsavedChangesModal({
  onSaveAndLeave,
  onDiscardAndLeave,
  onStay,
}: {
  onSaveAndLeave: () => void
  onDiscardAndLeave: () => void
  onStay: () => void
}) {
  // Close on Escape → stay
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onStay()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStay])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unsaved-title"
    >
      <div className="paper-sheet w-full max-w-md px-6 py-6 sm:px-8">
        <span className="stamp stamp-pink">Unsaved changes</span>
        <h2
          id="unsaved-title"
          className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink"
        >
          Leave without saving?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          You have edits that haven&apos;t been saved yet. Save them before leaving, or discard
          them and go back to your desk.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={onStay}
            className="h-9 rounded-lg text-sm"
          >
            Stay
          </Button>
          <Button
            variant="outline"
            onClick={onDiscardAndLeave}
            className="h-9 rounded-lg text-sm text-destructive hover:text-destructive"
          >
            Discard &amp; leave
          </Button>
          <Button
            onClick={onSaveAndLeave}
            className="h-9 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Save &amp; leave
          </Button>
        </div>
      </div>
    </div>
  )
}