export const TITLE_MAX_LENGTH = 120
export const NAME_MAX_LENGTH = 80
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 200

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_PATTERN.test(email)
}

/** Titles are single-line: trim, collapse runs of whitespace, cap the length. */
export function normalizeTitle(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX_LENGTH)
}

export function validateName(value: unknown): { ok: true; name: string } | { ok: false; error: string } {
  const name = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (name.length < 1) return { ok: false, error: 'Tell us what to call you.' }
  if (name.length > NAME_MAX_LENGTH) {
    return { ok: false, error: `Names can be at most ${NAME_MAX_LENGTH} characters.` }
  }
  return { ok: true, name }
}

export function validatePassword(value: unknown): { ok: true; password: string } | { ok: false; error: string } {
  if (typeof value !== 'string' || value.length < PASSWORD_MIN_LENGTH) {
    return { ok: false, error: `Passwords need at least ${PASSWORD_MIN_LENGTH} characters.` }
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return { ok: false, error: 'That password is too long.' }
  }
  return { ok: true, password: value }
}
