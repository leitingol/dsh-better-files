import { readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * AI audit marks live in a sidecar file next to the plugin source, NOT in the
 * temp directories being scanned. Only marks (可删/需确认/保留) are written —
 * this module never touches, moves or deletes any scanned directory.
 */
const STORE_PATH = process.env.DSH_BETTER_FILES_AUDIT
  || join(dirname(fileURLToPath(import.meta.url)), '.ai-audit.json')
const VALID_MARKS = new Set(['', '可删', '需确认', '保留'])

export function auditStorePath() {
  return STORE_PATH
}

export async function readAudit() {
  try {
    const parsed = JSON.parse(await readFile(STORE_PATH, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { marks: {}, note: '' }
    const marks = {}
    for (const [key, value] of Object.entries(parsed.marks ?? {})) {
      if (VALID_MARKS.has(value)) marks[key] = value
    }
    return {
      marks,
      updatedAt: parsed.updatedAt ?? 0,
      note: typeof parsed.note === 'string' ? parsed.note : '',
    }
  } catch {
    return { marks: {}, note: '' }
  }
}

/** Merge marks by directory id; empty mark removes an entry. */
export async function writeAudit(updates, note = '') {
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    throw new TypeError('audit updates must be an object keyed by directory id')
  }
  const current = await readAudit()
  const marks = { ...current.marks }
  for (const [id, mark] of Object.entries(updates)) {
    if (!VALID_MARKS.has(mark)) throw new TypeError(`invalid mark for ${id}`)
    if (mark) marks[id] = mark
    else delete marks[id]
  }
  const next = { marks, updatedAt: Date.now(), note: typeof note === 'string' ? note.slice(0, 500) : '' }
  const tmp = STORE_PATH + '.tmp'
  await writeFile(tmp, JSON.stringify(next, null, 2), 'utf8')
  await rename(tmp, STORE_PATH)
  return { count: Object.keys(marks).length, updatedAt: next.updatedAt }
}

export async function clearAudit() {
  await writeFile(STORE_PATH + '.tmp', JSON.stringify({ marks: {}, updatedAt: Date.now() }, null, 2), 'utf8')
  await rename(STORE_PATH + '.tmp', STORE_PATH)
  return { count: 0 }
}
