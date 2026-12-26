import sanitizeHtml from 'sanitize-html'

/** The only tags and attributes Quire ever stores. Everything the editor can produce fits here. */
const ALLOWED_TAGS = [
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'hr',
  'a',
]

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        rel: 'noopener noreferrer nofollow',
        target: '_blank',
      },
    }),
    b: 'strong',
    i: 'em',
  },
}

/** Sanitizes editor output or imported file content before it is stored. */
export function sanitizeDocumentHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim()
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' ',
}

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
}

/** Plain-text preview used in document lists. Input is expected to be sanitized HTML. */
export function excerptFromHtml(html: string, maxLength = 150): string {
  const withoutTags = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    // Block boundaries become spaces; inline tags disappear so "shout</strong>." stays "shout.".
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:p|div|h[1-6]|li|ul|ol|blockquote|pre|hr)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
  const text = decodeEntities(withoutTags).replace(/\s+/g, ' ').trim()
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}…`
}
