import type { Metadata } from 'next'
import { DocumentList } from '@/components/documents/document-list'
import { ImportForm } from '@/components/documents/import-form'
import { NewDocumentButton } from '@/components/documents/new-document-button'
import { SiteHeader } from '@/components/site-header'
import { getDb } from '@/lib/db'
import { requireUser } from '@/lib/session'
import * as store from '@/lib/store'

export const metadata: Metadata = {
  title: 'Your desk',
  description: 'Your documents, plus everything other people have shared with your account.',
}

export default async function DeskPage() {
  const user = await requireUser()
  const db = getDb()
  const owned = store.listOwnedDocuments(db, user.id)
  const shared = store.listSharedDocuments(db, user.id)

  return (
    <div className="desk-grid min-h-dvh">
      <SiteHeader user={user} />

      <main className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <section className="flex flex-col gap-8 py-10 sm:py-14 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">Your desk</p>
            <h1 className="mt-3 font-display text-5xl leading-none font-semibold tracking-tight sm:text-6xl">
              Documents
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Write here, bring in a file, or hand a draft to someone else. Everything saves while
              you type.
            </p>
          </div>

          <div className="flex flex-col gap-2 lg:items-end">
            <div className="flex flex-wrap items-start gap-2">
              <NewDocumentButton />
              <ImportForm />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground lg:text-right">
              Import accepts .txt, .md, or .docx files up to 2 MB.
              <br className="hidden sm:block" /> A markdown file that opens with{' '}
              <code className="font-mono text-foreground"># Title</code> uses it as the document
              name.
            </p>
          </div>
        </section>

        <DocumentList owned={owned} shared={shared} />
      </main>
    </div>
  )
}
