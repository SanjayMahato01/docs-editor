'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition, type FormEvent } from 'react'
import { revokeShareAction, shareDocumentAction, updateShareRoleAction } from '@/app/actions/shares'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import type { ShareRole } from '@/lib/access'
import { initials } from '@/lib/format'
import type { ShareWithUser } from '@/lib/store'

const FIELD_CLASS =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-[15px] text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none'

const SELECT_CLASS =
  'h-10 rounded-lg border border-input bg-background px-2 text-sm text-foreground shadow-xs focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-60'

type Feedback = { tone: 'error' | 'success'; message: string } | null

export function ShareDialog({
  open,
  onClose,
  documentId,
  shares,
}: {
  open: boolean
  onClose: () => void
  documentId: string
  shares: ShareWithUser[]
}) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<ShareRole>('editor')
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [pending, startTransition] = useTransition()
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)

  useEffect(() => {
    if (open) setFeedback(null)
  }, [open])

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)
    setBusyUserId(null)
    setInviting(true)
    startTransition(async () => {
      const result = await shareDocumentAction(documentId, email, role)
      setInviting(false)
      if (!result.ok) {
        setFeedback({ tone: 'error', message: result.error })
        return
      }
      setFeedback({ tone: 'success', message: result.message })
      setEmail('')
      router.refresh()
    })
  }

  function handleRoleChange(userId: string, nextRole: ShareRole) {
    setFeedback(null)
    setBusyUserId(userId)
    startTransition(async () => {
      const result = await updateShareRoleAction(documentId, userId, nextRole)
      setBusyUserId(null)
      setFeedback(
        result.ok
          ? { tone: 'success', message: result.message }
          : { tone: 'error', message: result.error },
      )
      router.refresh()
    })
  }

  function handleRevoke(userId: string, name: string) {
    setFeedback(null)
    setBusyUserId(userId)
    startTransition(async () => {
      const result = await revokeShareAction(documentId, userId)
      setBusyUserId(null)
      setFeedback(
        result.ok
          ? { tone: 'success', message: `${name} no longer has access.` }
          : { tone: 'error', message: result.error },
      )
      router.refresh()
    })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Share this document"
      description="Give another Quire account access. It will appear under “Shared with you” on their desk."
    >
      <form onSubmit={handleInvite} className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="share-email" className="sr-only">
            Email address
          </label>
          <input
            id="share-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="teammate@example.com"
            className={FIELD_CLASS}
            autoComplete="off"
          />
        </div>
        <div>
          <label htmlFor="share-role" className="sr-only">
            Access level
          </label>
          <select
            id="share-role"
            value={role}
            onChange={(event) => setRole(event.target.value as ShareRole)}
            className={`${SELECT_CLASS} w-full sm:w-auto`}
          >
            <option value="editor">Can edit</option>
            <option value="viewer">Can view</option>
          </select>
        </div>
        <Button
          type="submit"
          disabled={pending && inviting}
          className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {pending && inviting ? 'Sharing…' : 'Share'}
        </Button>
      </form>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Demo accounts to try: <code className="font-mono text-foreground">june@quire.dev</code> or{' '}
        <code className="font-mono text-foreground">theo@quire.dev</code>.
      </p>

      {feedback && (
        <p
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={
            feedback.tone === 'error'
              ? 'mt-3 rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2 text-sm text-destructive'
              : 'mt-3 rounded-lg border border-primary/20 bg-accent px-3 py-2 text-sm text-accent-foreground'
          }
        >
          {feedback.message}
        </p>
      )}

      <div className="mt-5">
        <h3 className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          People with access
        </h3>
        {shares.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Only you, so far. This document stays private until you share it.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {shares.map((share) => (
              <li key={share.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[11px] font-semibold text-secondary-foreground"
                  aria-hidden="true"
                >
                  {initials(share.name)}
                </span>
                <div className="min-w-0 flex-1 basis-32">
                  <p className="truncate text-sm font-medium">{share.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{share.email}</p>
                </div>
                <label htmlFor={`share-role-${share.userId}`} className="sr-only">
                  Access level for {share.name}
                </label>
                <select
                  id={`share-role-${share.userId}`}
                  value={share.role}
                  disabled={pending}
                  onChange={(event) => handleRoleChange(share.userId, event.target.value as ShareRole)}
                  className={`${SELECT_CLASS} h-9`}
                >
                  <option value="editor">Can edit</option>
                  <option value="viewer">Can view</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleRevoke(share.userId, share.name)}
                  disabled={pending}
                  aria-label={`Remove access for ${share.name}`}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-destructive/30 focus-visible:outline-none disabled:opacity-50"
                >
                  {busyUserId === share.userId && pending ? 'Working…' : 'Remove'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
