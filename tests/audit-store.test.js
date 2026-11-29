import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

// Point the store at a throwaway path so tests never touch a real audit file
// and stay portable (no hardcoded machine paths).
const TEST_DIR = await mkdtemp(join(tmpdir(), 'bf-audit-test-'))
const STORE = join(TEST_DIR, '.ai-audit.json')
process.env.DSH_BETTER_FILES_AUDIT = STORE

async function withStore(t, initial) {
  let original = null
  try { original = await readFile(STORE, 'utf8') } catch { /* absent */ }
  if (initial === null) {
    try { await rm(STORE, { force: true }) } catch { /* ignore */ }
  } else {
    await writeFile(STORE, initial, 'utf8')
  }
  t.after(async () => {
    if (original === null) { try { await rm(STORE, { force: true }) } catch { /* ignore */ } }
    else await writeFile(STORE, original, 'utf8')
  })
}

test('audit store accepts only the three verdict marks', async t => {
  const { readAudit, writeAudit } = await import('../src/audit-store.js')
  await withStore(t, null)
  const result = await writeAudit({ abc123: '可删', def456: '保留', empty: '' }, 'AI review')
  assert.equal(result.count, 2)
  assert.ok(result.updatedAt > 0)
  const stored = await readAudit()
  assert.deepEqual(stored.marks, { abc123: '可删', def456: '保留' })
  assert.equal(stored.note, 'AI review')
  await assert.rejects(() => writeAudit({ x: '删掉' }), /invalid mark/u)
})

test('audit store ignores malformed files and clears marks', async t => {
  const { readAudit, clearAudit } = await import('../src/audit-store.js')
  await withStore(t, 'not json')
  assert.deepEqual((await readAudit()).marks, {})
  await clearAudit()
  assert.deepEqual((await readAudit()).marks, {})
})
