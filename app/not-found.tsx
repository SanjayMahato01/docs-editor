import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

export default function NotFound() {
  return (
    <main className="desk-grid flex min-h-dvh flex-col items-center justify-center px-4 py-16">
      <div className="mb-8">
        <Wordmark href="/docs" />
      </div>
      <div className="paper-sheet w-full max-w-md px-7 py-10 text-center sm:px-10">
        <span className="stamp stamp-ink">Missing page</span>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-balance">
          Nothing on this part of the desk
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The page or document you were looking for does not exist, or it was deleted.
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
