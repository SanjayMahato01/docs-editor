'use client'

import { Upload } from 'lucide-react'
import { useActionState, useRef, useState, type ChangeEvent } from 'react'
import { importDocumentAction, type ImportState } from '@/app/actions/documents'
import { Button } from '@/components/ui/button'
import { ACCEPTED_EXTENSIONS, MAX_IMPORT_BYTES } from '@/lib/import-limits'

function shorten(name: string, max = 18): string {
  if (name.length <= max) return name
  return `${name.slice(0, max - 1)}…`
}

export function ImportForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, formAction, pending] = useActionState<ImportState, FormData>(importDocumentAction, null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [clientError, setClientError] = useState<string | null>(null)

  const error = clientError ?? state?.error ?? null

  function reset() {
    setFileName(null)
    setClientError(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setClientError(null)
    if (!file) {
      setFileName(null)
      return
    }

    const dot = file.name.lastIndexOf('.')
    const extension = dot === -1 ? '' : file.name.slice(dot).toLowerCase()
    if (!ACCEPTED_EXTENSIONS.includes(extension as (typeof ACCEPTED_EXTENSIONS)[number])) {
      setFileName(null)
      setClientError(`Quire imports ${ACCEPTED_EXTENSIONS.join(', ')} files.`)
      event.target.value = ''
      return
    }
    if (file.size === 0) {
      setFileName(null)
      setClientError('That file is empty.')
      event.target.value = ''
      return
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setFileName(null)
      setClientError(`Files can be at most ${MAX_IMPORT_BYTES / (1024 * 1024)} MB.`)
      event.target.value = ''
      return
    }

    setFileName(file.name)
    formRef.current?.requestSubmit()
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id="import-file"
          name="file"
          type="file"
          accept=".txt,.md,.markdown,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          onChange={handleFileChange}
          tabIndex={-1}
          aria-hidden="true"
          aria-describedby={error ? 'import-error' : undefined}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="h-10 rounded-lg bg-card px-4 text-sm font-medium"
        >
          <Upload className="size-4" aria-hidden="true" />
          {pending ? 'Importing…' : fileName ? `Import ${shorten(fileName)}` : 'Import file'}
        </Button>
        {fileName && !pending && (
          <button
            type="button"
            onClick={reset}
            className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p id="import-error" role="alert" className="max-w-xs text-xs leading-snug text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
