import { Eye, Pencil, Users } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { DocumentRowActions } from '@/components/documents/document-row-actions'
import { relativeTime } from '@/lib/format'
import type { OwnedDocumentSummary, SharedDocumentSummary } from '@/lib/store'
import { cn } from '@/lib/utils'

const TITLE_LINK_CLASS =
  'font-display text-xl leading-snug font-medium tracking-tight text-ink underline-offset-4 hover:underline hover:decoration-primary/60 focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none'

function SectionHeader({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <div className="flex items-baseline gap-3">
      <h2 id={id} className="font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
        {title}
      </h2>
      <span className="font-mono text-xs text-muted-foreground/70">{String(count).padStart(2, '0')}</span>
    </div>
  )
}

function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded-lg border border-dashed border-border bg-card/50 px-4 py-6 text-sm leading-relaxed text-muted-foreground">
      {children}
    </p>
  )
}

function OwnedRow({ doc }: { doc: OwnedDocumentSummary }) {
  return (
    <li className="group flex flex-col gap-1.5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <Link href={`/docs/${doc.id}`} className={TITLE_LINK_CLASS}>
          {doc.title}
        </Link>
        <p className="mt-1 line-clamp-1 max-w-2xl text-sm text-muted-foreground">
          {doc.excerpt || 'Empty document — open it and start writing.'}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          {doc.shareCount > 0 ? (
            <>
              <Users className="size-3.5" aria-hidden="true" />
              Shared with {doc.shareCount}
            </>
          ) : (
            'Private'
          )}
        </span>
        <span aria-hidden="true">·</span>
        <span>Edited {relativeTime(doc.updatedAt)}</span>
        <span className="-mr-1.5 ml-0.5 inline-flex items-center">
          <DocumentRowActions documentId={doc.id} title={doc.title} />
        </span>
      </div>
    </li>
  )
}

function SharedRow({ doc }: { doc: SharedDocumentSummary }) {
  const canEdit = doc.role === 'editor'
  return (
    <li className="group flex flex-col gap-1.5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={`/docs/${doc.id}`} className={TITLE_LINK_CLASS}>
            {doc.title}
          </Link>
          <span className={cn('stamp', canEdit ? 'stamp-pink' : 'stamp-ink')}>
            {canEdit ? 'Can edit' : 'Can view'}
          </span>
        </div>
        <p className="mt-1 line-clamp-1 max-w-2xl text-sm text-muted-foreground">
          {doc.excerpt || 'Empty document'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
        <span>From {doc.ownerName}</span>
        <span aria-hidden="true">·</span>
        <span>Edited {relativeTime(doc.updatedAt)}</span>
        <span aria-hidden="true">·</span>
        <Link
          href={`/docs/${doc.id}`}
          aria-label={canEdit ? `Edit ${doc.title}` : `View ${doc.title}`}
          title={canEdit ? 'Edit document' : 'View document'}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
            canEdit
              ? 'text-primary hover:bg-primary/10 hover:text-primary'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground',
          )}
        >
          {canEdit ? (
            <Pencil className="size-3.5" aria-hidden="true" />
          ) : (
            <Eye className="size-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{canEdit ? 'Edit' : 'View'}</span>
        </Link>
      </div>
    </li>
  )
}

export function DocumentList({
  owned,
  shared,
}: {
  owned: OwnedDocumentSummary[]
  shared: SharedDocumentSummary[]
}) {
  return (
    <div className="space-y-12">
      <section aria-labelledby="owned-heading">
        <SectionHeader id="owned-heading" title="Owned by you" count={owned.length} />
        {owned.length === 0 ? (
          <EmptyNote>
            Nothing on your desk yet. Start a blank document or import a file above — it will show
            up here.
          </EmptyNote>
        ) : (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {owned.map((doc) => (
              <OwnedRow key={doc.id} doc={doc} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="shared-heading">
        <SectionHeader id="shared-heading" title="Shared with you" count={shared.length} />
        {shared.length === 0 ? (
          <EmptyNote>
            When someone gives your account access to a document, it lands here with a stamp
            showing whether you can edit it or only read it.
          </EmptyNote>
        ) : (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {shared.map((doc) => (
              <SharedRow key={doc.id} doc={doc} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}