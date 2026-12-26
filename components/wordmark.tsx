import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Wordmark({ className, href = '/docs' }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-baseline font-display text-[1.65rem] leading-none font-semibold tracking-tight text-ink',
        className,
      )}
      aria-label="Quire home"
    >
      Quire<span className="text-primary">.</span>
    </Link>
  )
}
