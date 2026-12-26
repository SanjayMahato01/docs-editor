import type { DB } from './db'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from './demo-accounts'
import { hashPassword } from './password'

const DAY = 1000 * 60 * 60 * 24
const HOUR = 1000 * 60 * 60
const MINUTE = 1000 * 60

const FIELD_NOTES_HTML =
  '<h2>Why quiet?</h2>' +
  '<p>Some tools <strong>shout</strong>. A good document editor should feel more like a <em>desk</em>: flat, well lit, and exactly as large as the work needs it to be.</p>' +
  '<p>These notes collect what we keep learning while building <u>Quire</u>:</p>' +
  '<ul>' +
  '<li><p>Opening a document should take less time than deciding to open it.</p></li>' +
  '<li><p>Formatting is a verb, not a mode — bold lives one shortcut away.</p></li>' +
  '<li><p>Sharing is a sentence, not a settings page: <strong>give June access</strong>, done.</p></li>' +
  '</ul>' +
  '<h2>What we are testing</h2>' +
  '<ol>' +
  '<li><p>Import a draft and keep its shape.</p></li>' +
  '<li><p>Hand it to a collaborator without losing the thread.</p></li>' +
  '<li><p>Come back tomorrow and find it waiting.</p></li>' +
  '</ol>' +
  '<blockquote><p>The best document software is the one you forget you are using.</p></blockquote>'

const LAUNCH_CHECKLIST_HTML =
  '<h2>Before we call it done</h2>' +
  '<ul>' +
  '<li><p><strong>Draft</strong> the announcement post</p></li>' +
  '<li><p>Export the specimen sheet</p></li>' +
  '<li><p>Send proofs to <em>The Printer&#39;s Review</em></p></li>' +
  '</ul>' +
  '<p>Still open: price the letterpress run and confirm the <u>paper stock</u>.</p>'

const READING_LIST_HTML =
  '<h2>On the nightstand</h2>' +
  '<ul>' +
  '<li><p><strong>Thinking with Type</strong> — Ellen Lupton</p></li>' +
  '<li><p><strong>The Elements of Typographic Style</strong> — Robert Bringhurst</p></li>' +
  '<li><p><strong>Grid Systems in Graphic Design</strong> — Josef Müller-Brockmann</p></li>' +
  '</ul>' +
  '<p>Next up, if the library ever gets it back: <em>Counterpunch</em>.</p>'

const HANDOFF_HTML =
  '<h2>Where everything lives</h2>' +
  '<p>Welcome to the studio! Here is what you need on day one.</p>' +
  '<ul>' +
  '<li><p>The <strong>press schedule</strong> is pinned above the guillotine.</p></li>' +
  '<li><p>Ink orders go out on <u>Thursdays</u> before noon.</p></li>' +
  '<li><p>Client proofs live in the blue cabinet — <em>not</em> the red one.</p></li>' +
  '</ul>' +
  '<h2>First week</h2>' +
  '<ol>' +
  '<li><p>Shadow the morning makeready.</p></li>' +
  '<li><p>Learn the two-colour registration dance.</p></li>' +
  '</ol>'

const SPECIMEN_HTML =
  '<h2>Specimen 04 — Fraunces</h2>' +
  '<p>Captions for the specimen wall, in running order.</p>' +
  '<ol>' +
  '<li><p>A soft serif for <strong>loud headlines</strong>.</p></li>' +
  '<li><p>Cut for the screen, drawn from <em>old-style</em> sources.</p></li>' +
  '<li><p>Set at <u>display sizes</u> only.</p></li>' +
  '</ol>'

/** Seeds three demo accounts, sample documents and shares the first time the database is created. */
export function seedDemoData(db: DB): void {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (count > 0) return

  const now = Date.now()

  const insertUser = db.prepare(
    'INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
  )
  const insertDocument = db.prepare(
    'INSERT INTO documents (id, owner_id, title, content_html, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
  const insertShare = db.prepare(
    'INSERT INTO document_shares (id, document_id, user_id, role, shared_by, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )

  const seed = db.transaction(() => {
    for (const account of DEMO_ACCOUNTS) {
      insertUser.run(account.id, account.email, account.name, hashPassword(DEMO_PASSWORD), now - 30 * DAY)
    }

    insertDocument.run(
      'doc_field_notes',
      'usr_ada',
      'Field Notes on Quiet Software',
      FIELD_NOTES_HTML,
      now - 6 * DAY,
      now - 42 * MINUTE,
    )
    insertDocument.run(
      'doc_launch_checklist',
      'usr_ada',
      'Launch checklist',
      LAUNCH_CHECKLIST_HTML,
      now - 3 * DAY,
      now - 5 * HOUR,
    )
    insertDocument.run(
      'doc_reading_list',
      'usr_ada',
      'Reading list, autumn',
      READING_LIST_HTML,
      now - 12 * DAY,
      now - 2 * DAY,
    )
    insertDocument.run(
      'doc_handoff',
      'usr_june',
      'Studio handoff notes',
      HANDOFF_HTML,
      now - 2 * DAY,
      now - 3 * HOUR,
    )
    insertDocument.run(
      'doc_specimen',
      'usr_theo',
      'Type specimen captions',
      SPECIMEN_HTML,
      now - 9 * DAY,
      now - 26 * HOUR,
    )

    insertShare.run('shr_field_june', 'doc_field_notes', 'usr_june', 'editor', 'usr_ada', now - 5 * DAY)
    insertShare.run('shr_reading_theo', 'doc_reading_list', 'usr_theo', 'viewer', 'usr_ada', now - 10 * DAY)
    insertShare.run('shr_handoff_ada', 'doc_handoff', 'usr_ada', 'editor', 'usr_june', now - 1 * DAY)
    insertShare.run('shr_specimen_ada', 'doc_specimen', 'usr_ada', 'viewer', 'usr_theo', now - 8 * DAY)
  })

  seed()
}
