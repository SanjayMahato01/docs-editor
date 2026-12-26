import type { ReactNode } from 'react'
import { Wordmark } from '@/components/wordmark'

const ROUTING_SLIP = [
  { step: '01', label: 'Write', detail: 'Bold, headings, underlined, lists — saved as you type.' },
  { step: '02', label: 'Import', detail: 'Drop in a .txt, .md, or .docx and keep its shape.' },
  { step: '03', label: 'Share', detail: 'Give another account edit or view access.' },
]

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-background lg:flex xl:p-16">
        <p className="font-display text-[1.65rem] leading-none font-semibold tracking-tight">
          Quire<span className="text-[oklch(0.72_0.15_266)]">.</span>
        </p>

        <div className="max-w-lg">
          <h1 className="font-display text-6xl leading-[1.02] font-medium tracking-tight text-balance">
            Write it down.
            <br />
            <em className="text-[oklch(0.78_0.1_266)]">Pass it on.</em>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-background/70">
            A small writing room for drafts that need a second pair of eyes. One sheet, a working
            desk, and a short list of people who can see it.
          </p>
        </div>

        <div className="flex items-end justify-between gap-8">
          <div className="w-full max-w-sm rotate-[-1.5deg] rounded-[3px] bg-card p-5 text-ink shadow-[0_18px_40px_-20px_oklch(0_0_0/0.7)]">
            <p className="border-b border-dashed border-border pb-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
              Routing slip · Quire
            </p>
            <ul className="mt-4 space-y-3">
              {ROUTING_SLIP.map((item) => (
                <li key={item.step} className="flex gap-3">
                  <span className="font-mono text-xs leading-5 text-primary">{item.step}</span>
                  <span className="text-sm leading-snug">
                    <strong className="font-semibold">{item.label}</strong>
                    <span className="text-muted-foreground"> — {item.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <span className="stamp stamp-pink mb-2 shrink-0 border-current text-[0.7rem] text-[oklch(0.75_0.19_8)]">
            Drafts welcome
          </span>
        </div>
      </aside>

      <main className="desk-grid flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Wordmark className="mb-8 lg:hidden" href="/sign-in" />
          {children}
        </div>
      </main>
    </div>
  )
}
