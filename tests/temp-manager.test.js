import assert from 'node:assert/strict'
import { randomBytes, createHash } from 'node:crypto'
import { mkdtemp, mkdir, realpath, rm, rmdir, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import test from 'node:test'
import { TempInventory } from '../src/temp-inventory.js'
import { negotiate, supportMessage, tempRoute } from '../src/host.js'
import { agentSnapshot } from '../src/agent-summary.js'

async function fixture(t) {
  const parent = await realpath(tmpdir())
  const root = await mkdtemp(join(parent, 'better-files-test-'))
  t.after(async () => {
    assert.equal(dirname(root), parent)
    assert.match(basename(root), /^better-files-test-[a-z0-9]{6}$/i)
    await rm(root, { recursive: true, force: true })
  })
  const profile = join(root, 'profile')
  await mkdir(profile)
  const key = createHash('sha256').update(process.platform === 'win32' ? profile.toLowerCase() : profile).digest('hex').slice(0, 16)
  const run = join(root, 'dsh-desktop-temp-' + key, 'run-1-Ab12Cd')
  const files = join(run, 'files')
  const add = async (parent, name) => {
    const dir = join(parent, name)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'sample.txt'), 'fixture')
    return dir
  }
  const scratch = await add(files, 'dsh-office-kit-Ab12Cd')
  const output = await add(files, 'dsh-spill-Ab12Cd')
  await writeFile(join(run, '.closed'), '')
  const shared = await add(root, 'dsh-office-kit-Ef34Gh')
  await add(root, 'unrelated')
  return { root, profile, scratch, output, shared }
}

test('stock inventory discovers known scratch as read-only and rejects fabricated identities', async t => {
  const { root, shared } = await fixture(t)
  const inventory = new TempInventory(root)
  const { items } = await inventory.scan()
  assert.deepEqual(items.map(({ path, status }) => [path, status]), [[shared, 'shared']])
  assert.equal((await inventory.move([items[0].id], 'recover'))[0].status, 'protected')
  assert.equal(await inventory.revealPath(randomBytes(32).toString('hex')), undefined)
})

test('stock inventory discovers DSH scratch caches beyond the original prefixes', async t => {
  const parent = await realpath(tmpdir())
  const root = await mkdtemp(join(parent, 'better-files-test-'))
  t.after(async () => {
    assert.equal(dirname(root), parent)
    assert.match(basename(root), /^better-files-test-[a-z0-9]{6}$/i)
    await rm(root, { recursive: true, force: true })
  })
  const names = [
    'dsh-knowledge-agent-Ab12Cd', 'dsh-subprocess-Cd34Ef', 'dsh-bd-empty-Ef56Gh',
  ]
  for (const name of names) {
    const dir = join(root, name)
    await mkdir(dir)
    await writeFile(join(dir, 'sample.txt'), 'fixture')
  }
  // Runtime trees holding user data must stay out even when the prefix
  // resembles scratch: efficiency carries profiles/sessions/storages,
  // primary carries a payload, flexus is a full profile tree.
  const excluded = [
    'dsh-efficiency-Gh78Ij', 'dsh-primary-Ij90Kl', 'dsh-spill-Kl12Mn',
  ]
  for (const name of excluded) {
    const dir = join(root, name)
    await mkdir(dir)
    await writeFile(join(dir, 'sample.txt'), 'fixture')
  }
  const profileTree = join(root, 'dsh-flexus-cache-tools')
  await mkdir(profileTree)
  await writeFile(join(profileTree, 'mobile.yml'), 'profile')

  const { items } = await new TempInventory(root).scan()
  assert.deepEqual(items.map(item => item.name).sort(), names.sort())
  assert.ok(items.every(item => item.status === 'shared'))
})

test('moves only unchanged sealed scratch, and restores it after reopening inventory', async t => {
  const { root, profile, scratch, output } = await fixture(t)
  const inventory = new TempInventory(root, profile)
  const { items } = await inventory.scan()
  const id = items.find(item => item.path === scratch).id
  assert.equal(items.some(item => item.path === output), false)
  await writeFile(join(scratch, 'new.txt'), 'new')
  assert.equal((await inventory.move([id], 'recover'))[0].status, 'changed')
  const latest = (await inventory.scan()).items.find(item => item.path === scratch)
  assert.equal((await inventory.move([latest.id], 'recover'))[0].status, 'moved')
  assert.equal(await readFile(join(output, 'sample.txt'), 'utf8'), 'fixture')
  await assert.rejects(readFile(join(scratch, 'sample.txt')), { code: 'ENOENT' })
  const restarted = new TempInventory(root, profile)
  const recovered = (await restarted.scan()).items.find(item => item.status === 'recovery')
  assert.equal(await readFile(join(recovered.path, 'sample.txt'), 'utf8'), 'fixture')
  await mkdir(scratch)
  assert.equal((await restarted.move([recovered.id], 'restore'))[0].status, 'changed')
  await rmdir(scratch)
  assert.equal((await restarted.move([recovered.id], 'restore'))[0].status, 'moved')
  assert.equal(await readFile(join(scratch, 'sample.txt'), 'utf8'), 'fixture')
})

test('route rejects unsupported hosts and renderer-supplied paths', async () => {
  const inventory = { scan() { throw new Error('must not scan') }, revealPath() { throw new Error('must not reveal') } }
  const controller = { workspaceDesktop: () => ({ available: true, fileManager: 'explorer' }) }
  const route = tempRoute(controller, inventory)
  const request = new Request('http://localhost/api/better-files/temp')
  assert.equal((await tempRoute(controller, undefined)(request)).status, 422)
  const invalid = new Request(request.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'reveal', path: 'C:\\Windows' }) })
  assert.equal((await route(invalid)).status, 400)
})

test('negotiation reports every failed prerequisite with an actionable reason', () => {
  const supported = { workspaceDesktop: () => ({ available: true, fileManager: 'explorer' }) }
  assert.deepEqual(negotiate(supported, { platform: 'win32', userDataDir: 'C:\\profile' }), {
    capabilities: { platform: true, desktopService: true, workspace: true, explorer: true, profile: true },
    reasons: [], supported: true,
  })
  const missing = negotiate(undefined, { platform: 'linux', userDataDir: '' })
  assert.deepEqual(missing.reasons, ['platform', 'desktop-service', 'workspace', 'file-manager'])
  assert.equal(missing.supported, false)
  assert.equal(missing.capabilities.profile, false)
  assert.match(supportMessage(missing), /Windows/)
  assert.equal(supportMessage(negotiate(supported, { platform: 'win32' })), '')
})

test('unsupported host returns a machine-readable reason and a human message', async () => {
  const controller = { workspaceDesktop: () => ({ available: false, fileManager: 'explorer' }) }
  const route = tempRoute(controller, { scan() { throw new Error('must not scan') } }, host =>
    negotiate(host, { platform: 'win32', userDataDir: 'C:\\profile' }))
  const response = await route(new Request('http://localhost/api/better-files/temp'))
  assert.equal(response.status, 422)
  const body = await response.json()
  assert.deepEqual(body.reasons, ['workspace'])
  assert.equal(body.reason, 'workspace')
  assert.equal(body.message, supportMessage({ supported: false, reasons: ['workspace'] }))
})

test('GET marks managed scratch detection availability', async () => {
  const inventory = { scan: async () => ({ items: [], scannedAt: 1 }) }
  const controller = { workspaceDesktop: () => ({ available: true, fileManager: 'explorer' }) }
  const route = tempRoute(controller, inventory, host =>
    negotiate(host, { platform: 'win32', userDataDir: '' }))
  const response = await route(new Request('http://localhost/api/better-files/temp'))
  assert.equal(response.status, 200)
  assert.equal((await response.json()).managed, false)
})

test('agent snapshot groups scratch by prefix and hides excluded paths', async () => {
  const inventory = {
    scan: async () => ({
      items: [
        { name: 'workbuddy-product-spill-a1', bytes: 100, excluded: '', files: 2 },
        { name: 'workbuddy-update-b2', bytes: 50, excluded: '', files: 1 },
        { name: 'claude-501-x3', bytes: 25, excluded: '', files: 3 },
        { name: 'claude-profile', bytes: 900, excluded: 'protected', files: 9 },
      ],
      scannedAt: 1, partial: false,
    }),
  }
  const result = await agentSnapshot(inventory)
  assert.equal(result.total, 175)
  assert.equal(result.items.length, 3)
  assert.deepEqual(result.byAgent.map(group => group.agent), ['workbuddy', 'claude'])
  assert.equal(result.byAgent[0].count, 2)
  assert.equal(result.excluded.length, 1)
  assert.deepEqual(result.excluded[0], { name: 'claude-profile', bytes: 900 })
  assert.equal(JSON.stringify(result).includes('"path"'), false) // no full paths leaked
})

test('agent route declares buffered body and awaits the async snapshot', async () => {
  const registered = []
  const ctx = {
    sessionController: {},
    connection: { fetch: { register: route => { registered.push(route); return () => {} } } },
    effect: disposer => { disposer() },
  }
  // Avoid platform gating by injecting a deterministic inventory through the module.
  const originalPlatform = process.platform
  Object.defineProperty(process, 'platform', { value: 'win32', configurable: true })
  try {
    const { apply } = await import('../src/host.js')
    apply(ctx)
  } finally {
    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true })
  }
  const route = registered.find(item => item.path === '/api/better-files/agents')
  assert.ok(route, 'agents route must be registered')
  assert.deepEqual(route.methods, ['GET'])
  assert.equal(route.requestBody, 'buffered')
  const response = await route.fetch(new Request('http://localhost/api/better-files/agents'))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(Array.isArray(body.items), true)
  assert.equal(typeof body.total, 'number')
})

test('agent snapshot flags identical content across directories', async () => {
  const inventory = {
    scan: async () => ({
      items: [
        { name: 'workbuddy-product-spill-A1', bytes: 100, files: 1, contentHash: 'same', excluded: '' },
        { name: 'workbuddy-product-spill-B2', bytes: 100, files: 1, contentHash: 'same', excluded: '' },
        { name: 'workbuddy-product-spill-C3', bytes: 50, files: 1, contentHash: 'unique', excluded: '' },
        { name: 'codex-index-D4', bytes: 0, files: 0, contentHash: '', excluded: '' },
      ],
      scannedAt: 1, partial: false,
    }),
  }
  const result = await agentSnapshot(inventory)
  assert.equal(result.items[0].advice, 'duplicate')
  assert.equal(result.items[0].dupCount, 2)
  assert.equal(result.items[1].advice, 'duplicate')
  assert.equal(result.items[2].advice, 'unique')
  assert.equal(result.items[2].dupCount, 1)
  assert.equal(result.items[3].advice, 'empty')
  assert.deepEqual(result.byAdvice, { empty: 1, duplicate: 2, unique: 1, unknown: 0 })
  assert.equal(result.duplicateCount, 2)
})
