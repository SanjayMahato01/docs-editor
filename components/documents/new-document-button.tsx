'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { createDocumentAction } from '@/app/actions/documents'
import { Button } from '@/components/ui/button'

export function NewDocumentButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleClick() {
    setError(null)
    startTransition(async () => {
      const result = await createDocumentAction()
      if (!result.ok) {
        setError(result.error)
        return
      }
      router.push(`/docs/${result.id}`)
    })
  }

  return (
    <div>
      <Button
        onClick={handleClick}
        disabled={pending}
        className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        <Plus className="size-4" aria-hidden="true" />
        {pending ? 'Opening…' : 'New document'}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
