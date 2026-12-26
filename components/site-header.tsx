import { initials } from '@/lib/format'
import type { PublicUser } from '@/lib/store'
import { SignOutButton } from '@/components/sign-out-button'
import { Wordmark } from '@/components/wordmark'

export function SiteHeader({ user }: { user: PublicUser }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4 sm:px-6">
        <Wordmark />
        <span className="hidden text-sm text-muted-foreground sm:inline">the desk</span>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-background"
              aria-hidden="true"
            >
              {initials(user.name)}
            </span>
            <span className="hidden text-sm leading-tight sm:block">
              <span className="block font-medium text-foreground">{user.name}</span>
              <span className="block text-xs text-muted-foreground">{user.email}</span>
            </span>
          </div>
          <SignOutButton />
        </div>
      </div>
    </header>
  )
}
