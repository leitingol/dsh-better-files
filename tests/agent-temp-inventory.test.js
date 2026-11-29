import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import test from 'node:test'
import { AgentTempInventory } from '../src/agent-temp-inventory.js'

async function tempRoot(t) {
  const parent = await realpath(tmpdir())
  const root = await mkdtemp(join(parent, 'agent-temp-test-'))
  t.after(async () => {
    assert.equal(dirname(root), parent)
    assert.match(basename(root), /^agent-temp-test-[a-z0-9]{6}$/i)
    await rm(root, { recursive: true, force: true })
  })
  return root
}

async function add(root, name, files = ['out.txt']) {
  const dir = join(root, name)
  await mkdir(dir, { recursive: true })
  for (const file of files) await writeFile(join(dir, file), 'x')
  return dir
}

test('agent scratch is collected by prefix with protected content excluded', async t => {
  const root = await tempRoot(t)
  const scratch = await add(root, 'claude-501-Ab12Cd')
  const spill = await add(root, 'workbuddy-product-spill-3fAe9Q')
  await add(root, 'trae-workspace-Cd34Ef')
  // Profile/user-data trees must be reported as excluded, never as candidates.
  await add(root, 'claude-501-browser-profile', ['cookies', 'settings.json'])
  // Unrelated tool caches are out of scope entirely.
  await add(root, 'pip-unpack-abc123')

  const { items } = await new AgentTempInventory(root).scan()
  const byName = new Map(items.map(item => [item.name, item]))
  assert.equal(byName.has('claude-501-Ab12Cd'), true)
  assert.equal(byName.has('workbuddy-product-spill-3fAe9Q'), true)
  assert.equal(byName.has('trae-workspace-Cd34Ef'), true)
  assert.equal(byName.has('pip-unpack-abc123'), false)

  const profile = byName.get('claude-501-browser-profile')
  assert.equal(profile.excluded, 'protected')
  assert.equal(profile.stale, undefined)
  assert.equal(byName.get('claude-501-Ab12Cd').excluded, '')
  assert.equal(byName.get('claude-501-Ab12Cd').stale, undefined) // no activity heuristics
  assert.match(byName.get('claude-501-Ab12Cd').id, /^[a-f0-9]{64}$/)
})

test('inventory is read-only and reports empty roots cleanly', async t => {
  const root = await tempRoot(t)
  const result = await new AgentTempInventory(root).scan()
  assert.deepEqual(result.items, [])
  assert.equal(result.partial, false)
  assert.equal(typeof result.scannedAt, 'number')

  const scratch = join(root, 'codex-session-Zz99Yy')
  await mkdir(scratch, { recursive: true })
  await writeFile(join(scratch, 'out.txt'), 'kept')
  await new AgentTempInventory(root).scan()
  const { readFile } = await import('node:fs/promises')
  assert.equal(await readFile(join(scratch, 'out.txt'), 'utf8'), 'kept')
})

test('empty scratch directories still report their real modification time', async t => {
  const root = await tempRoot(t)
  const dir = join(root, 'codex-index-EmptyDir')
  await mkdir(dir)
  const { items } = await new AgentTempInventory(root).scan()
  assert.equal(items.length, 1)
  assert.equal(items[0].files, 0)
  assert.ok(items[0].modifiedAt > 0, 'empty directory must carry its own mtime')
})
