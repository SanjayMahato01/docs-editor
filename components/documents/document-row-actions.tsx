'use client'

import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { deleteDocumentAction } from '@/app/actions/documents'
import { Button } from '@/components/ui/button'

export function DocumentRowActions({
  documentId,
  title,
}: {
  documentId: string
  title: string
}) {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirmDelete() {
    setDeleting(true)
    setError(null)
    const result = await deleteDocumentAction(documentId)
    setDeleting(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setDeleteOpen(false)
    setMenuOpen(false)
    router.refresh()
  }

  return (
    <div className="relative inline-flex">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        className="size-7 rounded-md text-muted-foreground hover:text-foreground"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Button>

      {menuOpen && (
        <>
          {/* click-away backdrop */}
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setMenuOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 top-8 z-40 w-40 overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg"
          >
            {/* Edit → navigates directly to the editor, no modal */}
            <Link
              href={`/docs/${documentId}`}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                setDeleteOpen(true)
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </>
      )}

      {/* Only Delete opens a modal */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
        >
          <div className="paper-sheet w-full max-w-sm px-6 py-6">
            <span className="stamp stamp-pink">Delete</span>
            <h2 id="delete-title" className="mt-3 font-display text-xl font-semibold tracking-tight">
              Delete “{title}”?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              This can&apos;t be undone. Anyone you shared it with will lose access.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setDeleteOpen(false)}
                disabled={deleting}
                className="h-9 rounded-lg text-sm"
              >
                Cancel
              </Button>
              <Button
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="h-9 rounded-lg bg-destructive text-sm font-medium text-white hover:bg-destructive/90"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}