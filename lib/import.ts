import mammoth from 'mammoth'
import { marked } from 'marked'
import { ACCEPTED_EXTENSIONS, MAX_IMPORT_BYTES } from './import-limits'
import { sanitizeDocumentHtml } from './sanitize'
import { normalizeTitle } from './validation'

export type ImportedFile = {
  name: string
  size: number
  arrayBuffer: () => Promise<ArrayBuffer>
}

export type ImportResult =
  | { ok: true; title: string; html: string }
  | { ok: false; error: string }

class ImportError extends Error {}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf('.')
  return dot === -1 ? '' : filename.slice(dot).toLowerCase()
}

function titleFromFilename(filename: string): string {
  const dot = filename.lastIndexOf('.')
  const base = dot > 0 ? filename.slice(0, dot) : filename
  return normalizeTitle(base.replace(/[_-]+/g, ' ')) || 'Imported document'
}

/** Plain text becomes paragraphs; blank lines separate paragraphs, single newlines stay line breaks. */
export function plainTextToHtml(text: string): string {
  const paragraphs = text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
  if (paragraphs.length === 0) return ''
  return paragraphs
    .map((paragraph) => `<p>${paragraph.split('\n').map(escapeHtml).join('<br>')}</p>`)
    .join('')
}

/**
 * Splits an optional leading "# Title" heading off a markdown file so the heading
 * becomes the document title instead of repeating inside the body.
 */
export function extractMarkdownTitle(markdown: string, fallback: string): { title: string; body: string } {
  const match = markdown.match(/^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/)
  if (!match) return { title: fallback, body: markdown }
  const heading = normalizeTitle(match[1])
  if (!heading) return { title: fallback, body: markdown }
  return { title: heading, body: markdown.slice(match[0].length) }
}

async function markdownToHtml(markdown: string): Promise<string> {
  const { body } = extractMarkdownTitle(markdown, '')
  const rendered = await marked.parse(body, { gfm: true, breaks: false, async: false })
  return sanitizeDocumentHtml(rendered)
}

export async function importFileToDocument(file: ImportedFile): Promise<ImportResult> {
  try {
    const name = typeof file.name === 'string' ? file.name.trim() : ''
    const extension = extensionOf(name)
    if (!name) return { ok: false, error: 'That upload had no filename.' }
    if (!ACCEPTED_EXTENSIONS.includes(extension as (typeof ACCEPTED_EXTENSIONS)[number])) {
      return {
        ok: false,
        error: `Quire imports ${ACCEPTED_EXTENSIONS.join(', ')} files. "${extension || 'no extension'}" is not supported.`,
      }
    }
    if (file.size === 0) return { ok: false, error: 'That file is empty.' }
    if (file.size > MAX_IMPORT_BYTES) {
      return { ok: false, error: `Files can be at most ${MAX_IMPORT_BYTES / (1024 * 1024)} MB.` }
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const fallbackTitle = titleFromFilename(name)
    let title = fallbackTitle
    let html = ''

    if (extension === '.txt') {
      html = sanitizeDocumentHtml(plainTextToHtml(buffer.toString('utf8')))
    } else if (extension === '.md' || extension === '.markdown') {
      const markdown = buffer.toString('utf8')
      title = extractMarkdownTitle(markdown, fallbackTitle).title
      html = await markdownToHtml(markdown)
    } else if (extension === '.docx') {
      let result: { value: string }
      try {
        result = await mammoth.convertToHtml({ buffer })
      } catch {
        throw new ImportError('That .docx file could not be read. It may be damaged or not a Word document.')
      }
      html = sanitizeDocumentHtml(result.value)
    }

    if (!html) throw new ImportError('There is no readable text in that file.')
    return { ok: true, title, html }
  } catch (error) {
    if (error instanceof ImportError) return { ok: false, error: error.message }
    return { ok: false, error: 'That file could not be imported. Try a different file.' }
  }
}
