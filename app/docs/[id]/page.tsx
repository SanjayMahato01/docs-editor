import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DocumentEditor } from '@/components/editor/document-editor'
import { Wordmark } from '@/components/wordmark'
import { getDb } from '@/lib/db'
import { requireUser } from '@/lib/session'
import * as store from '@/lib/store'

export const metadata: Metadata = {
  title: 'Document',
  description: 'Edit a document with rich text formatting, or read one that was shared with you.',
}

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const db = getDb()
  const access = store.getDocumentForUser(db, id, user.id)

  if (!access) notFound()

  if (!access.role) {
    return (
      <main className="desk-grid flex min-h-dvh flex-col items-center justify-center px-4 py-16">
        <div className="mb-8">
          <Wordmark href="/docs" />
        </div>
        <div className="paper-sheet w-full max-w-md px-7 py-10 text-center sm:px-10">
          <span className="stamp stamp-pink">Not shared with you</span>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance">
            This document is private
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            You are signed in as {user.email}. If someone meant to share this with you, ask them to
            add that address from the document&apos;s Share panel.
          </p>
          <Link
            href="/docs"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Back to your desk
          </Link>
        </div>
      </main>
    )
  }

  const shares = access.role === 'owner' ? store.listDocumentShares(db, id) : []

  return (
    <DocumentEditor
      document={{
        id: access.document.id,
        title: access.document.title,
        contentHtml: access.document.contentHtml,
        updatedAt: access.document.updatedAt,
      }}
      role={access.role}
      ownerName={access.ownerName}
      shares={shares}
      user={{ id: user.id, name: user.name }}
    />
  )
}
