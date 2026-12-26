'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'
import { signInAction, signUpAction } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/lib/demo-accounts'
import { initials } from '@/lib/format'

type Mode = 'sign-in' | 'sign-up'

const DEMO_BLURBS: Record<string, string> = {
  'ada@quire.dev': 'owns three documents, two shared out',
  'june@quire.dev': 'has a document from Ada she can edit',
  'theo@quire.dev': 'can only view what Ada shared',
}

const FIELD_CLASS =
  'h-10 w-full rounded-lg border border-input bg-card px-3 text-[15px] text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none'

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [pendingDemo, setPendingDemo] = useState<string | null>(null)

  function enterDesk() {
    router.replace('/docs')
    router.refresh()
  }

  function signInAsDemo(email: string) {
    setError(null)
    setPendingDemo(email)
    startTransition(async () => {
      const result = await signInAction({ email, password: DEMO_PASSWORD })
      if (!result.ok) {
        setPendingDemo(null)
        setError(result.error)
        return
      }
      enterDesk()
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const result =
        mode === 'sign-in'
          ? await signInAction({
              email: String(form.get('email') ?? ''),
              password: String(form.get('password') ?? ''),
            })
          : await signUpAction({
              name: String(form.get('name') ?? ''),
              email: String(form.get('email') ?? ''),
              password: String(form.get('password') ?? ''),
            })
      if (!result.ok) {
        setError(result.error)
        return
      }
      enterDesk()
    })
  }

  const isSignIn = mode === 'sign-in'

  return (
    <div className="paper-sheet px-6 py-8 sm:px-9 sm:py-10">
      <p className="font-mono text-[11px] tracking-[0.16em] text-primary uppercase">
        {isSignIn ? 'Welcome back' : 'New to Quire'}
      </p>
      <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-balance">
        {isSignIn ? 'Open your desk' : 'Set up your desk'}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {isSignIn
          ? 'Sign in to pick up your drafts and the ones shared with you.'
          : 'Name, email, password. That is the whole sign-up.'}
      </p>

      {isSignIn && (
        <section className="mt-6" aria-labelledby="demo-heading">
          <h3 id="demo-heading" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Try a demo account
          </h3>
          <ul className="mt-2 space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => signInAsDemo(account.email)}
                  disabled={pending}
                  className="group flex w-full items-center gap-3 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink font-mono text-[11px] font-semibold text-background"
                    aria-hidden="true"
                  >
                    {initials(account.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{account.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {pendingDemo === account.email
                        ? 'Signing in…'
                        : `${account.email} — ${DEMO_BLURBS[account.email]}`}
                    </span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <span className="sr-only">Sign in as {account.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Every demo account uses the password <code className="font-mono text-foreground">{DEMO_PASSWORD}</code>.
          </p>
        </section>
      )}

      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {isSignIn ? 'or use your email' : 'or sign up with email'}
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!isSignIn && (
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium">
              Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              className={FIELD_CLASS}
              placeholder="Ada Whitfield"
            />
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={FIELD_CLASS}
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            {!isSignIn && <span className="text-xs text-muted-foreground">At least 8 characters</span>}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignIn ? 'current-password' : 'new-password'}
            required
            minLength={isSignIn ? undefined : 8}
            className={FIELD_CLASS}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={pending}
          className="h-10 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {pending && !pendingDemo ? 'One moment…' : isSignIn ? 'Sign in' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isSignIn ? (
          <>
            No account yet?{' '}
            <Link href="/sign-up" className="font-medium text-primary underline-offset-4 hover:underline">
              Create one
            </Link>
          </>
        ) : (
          <>
            Already have one?{' '}
            <Link href="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
