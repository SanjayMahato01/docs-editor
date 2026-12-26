import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  extractMarkdownTitle,
  importFileToDocument,
  plainTextToHtml,
  type ImportedFile,
} from './import'
import { excerptFromHtml, sanitizeDocumentHtml } from './sanitize'

function makeFile(name: string, content: string | Buffer): ImportedFile {
  const buffer = typeof content === 'string' ? Buffer.from(content, 'utf8') : content
  return {
    name,
    size: buffer.length,
    arrayBuffer: async () => {
      const copy = new Uint8Array(buffer)
      return copy.buffer
    },
  }
}

describe('plainTextToHtml', () => {
  it('turns blank-line separated blocks into paragraphs', () => {
    expect(plainTextToHtml('First paragraph.\n\nSecond paragraph.')).toBe(
      '<p>First paragraph.</p><p>Second paragraph.</p>',
    )
  })

  it('keeps single newlines as line breaks and escapes HTML', () => {
    expect(plainTextToHtml('Line one\nLine two\n\n<script>alert(1)</script>')).toBe(
      '<p>Line one<br>Line two</p><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>',
    )
  })

  it('ignores whitespace-only input', () => {
    expect(plainTextToHtml('   \n\n  ')).toBe('')
  })
})

describe('extractMarkdownTitle', () => {
  it('pulls a leading H1 off the body', () => {
    expect(extractMarkdownTitle('# Press notes\n\nBody text', 'Fallback')).toEqual({
      title: 'Press notes',
      body: 'Body text',
    })
  })

  it('falls back to the filename title when there is no leading H1', () => {
    expect(extractMarkdownTitle('Body text\n\n# Later heading', 'Fallback')).toEqual({
      title: 'Fallback',
      body: 'Body text\n\n# Later heading',
    })
  })
})

describe('importFileToDocument', () => {
  it('imports plain text with a title from the filename', async () => {
    const result = await importFileToDocument(makeFile('press_day_notes.txt', 'Ink was still wet.\n\nSecond note.'))
    expect(result).toEqual({
      ok: true,
      title: 'press day notes',
      html: '<p>Ink was still wet.</p><p>Second note.</p>',
    })
  })

  it('imports markdown into allowed rich text and strips scripts', async () => {
    const markdown = [
      '# Studio handoff',
      '',
      'Welcome **back** to the *press*.',
      '',
      '## First steps',
      '',
      '- Check the **grain**',
      '- Order more paper',
      '',
      '<script>alert("xss")</script>',
      '',
      '[Guide](https://example.com/guide)',
    ].join('\n')

    const result = await importFileToDocument(makeFile('handoff.md', markdown))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.title).toBe('Studio handoff')
    expect(result.html).toContain('<h2>First steps</h2>')
    expect(result.html).toContain('<strong>back</strong>')
    expect(result.html).toContain('<em>press</em>')
    expect(result.html).toContain('<li>Check the <strong>grain</strong></li>')
    expect(result.html).not.toContain('script')
    expect(result.html).toContain('href="https://example.com/guide"')
    expect(result.html).toContain('rel="noopener noreferrer nofollow"')
  })

  it('imports a real .docx file and keeps headings and emphasis', async () => {
    const fixture = fs.readFileSync(path.join(__dirname, '__fixtures__', 'press-day-notes.docx'))
    const result = await importFileToDocument(makeFile('press-day-notes.docx', fixture))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.title).toBe('press day notes')
    expect(result.html).toMatch(/<h1>Press day notes<\/h1>/)
    expect(result.html).toMatch(/<strong>ink<\/strong>/)
    expect(result.html).toMatch(/<em>Recheck registration tomorrow\.<\/em>/)
  })

  it('rejects unsupported extensions', async () => {
    const result = await importFileToDocument(makeFile('scan.pdf', 'not really a pdf'))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('.docx')
  })

  it('rejects empty and oversized files', async () => {
    const empty = await importFileToDocument(makeFile('empty.txt', ''))
    expect(empty).toEqual({ ok: false, error: 'That file is empty.' })

    const big = await importFileToDocument(makeFile('big.txt', Buffer.alloc(2 * 1024 * 1024 + 1, 'a')))
    expect(big.ok).toBe(false)
    if (!big.ok) expect(big.error).toContain('2 MB')
  })

  it('returns a friendly error for a damaged .docx', async () => {
    const result = await importFileToDocument(makeFile('broken.docx', 'definitely not a zip archive'))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('.docx')
  })

  it('rejects files that contain only markup or whitespace', async () => {
    const result = await importFileToDocument(makeFile('blank.md', '<!-- nothing here -->'))
    expect(result).toEqual({ ok: false, error: 'There is no readable text in that file.' })
  })
})

describe('sanitizeDocumentHtml', () => {
  it('keeps editor formatting and drops event handlers', () => {
    const cleaned = sanitizeDocumentHtml(
      '<p onclick="steal()">Hi <strong>there</strong></p><img src=x onerror="steal()"><p><a href="javascript:alert(1)">bad</a></p>',
    )
    expect(cleaned).toBe(
      '<p>Hi <strong>there</strong></p><p><a rel="noopener noreferrer nofollow" target="_blank">bad</a></p>',
    )
    expect(cleaned).not.toContain('onclick')
    expect(cleaned).not.toContain('onerror')
    expect(cleaned).not.toContain('javascript:')
  })
})

describe('excerptFromHtml', () => {
  it('flattens markup, decodes entities and truncates', () => {
    expect(excerptFromHtml('<h2>Notes</h2><p>Fish &amp; chips&nbsp;today</p>')).toBe('Notes Fish & chips today')
    expect(excerptFromHtml('<p>Some tools <strong>shout</strong>.</p>')).toBe('Some tools shout.')
    const long = excerptFromHtml(`<p>${'word '.repeat(60)}</p>`, 20)
    expect(long.endsWith('…')).toBe(true)
    expect(long.length).toBeLessThanOrEqual(21)
  })
})
