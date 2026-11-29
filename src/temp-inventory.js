import { createHash } from 'node:crypto'
import { lstat, mkdir, opendir, realpath, rename } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// Boundary rule for a public cleanup plugin: only list directories that are
// provably throwaway computation remnants. Three checks, all must hold:
//   1. Location — under the system temp root, with a known DSH scratch prefix.
//   2. Content — no profiles/sessions/storages/payload (user or runtime data).
//      Excluded on these grounds: harmony, flexus, workbench, theme, temp,
//      efficiency (holds profiles + sessions + storages), primary (payload).
//   3. State — matched entries are shared/read-only: visible for manual
//      cleanup, never moved or deleted by this plugin.
// Unknown prefixes stay out; a new producer must be reviewed explicitly.
const SCRATCH_PREFIXES = [
  'dsh-workspace-changes', 'dsh-acl-skill', 'dsh-file-drag',
  'dsh-office-kit', 'dsh-open-in-app', 'dsh-native-command', 'dsh-hmr-clock',
  'dsh-knowledge-agent', 'dsh-subprocess', 'dsh-bd-empty',
]
const SCRATCH = new RegExp('^(?:' + SCRATCH_PREFIXES.join('|') + ')-[A-Za-z0-9]{6}$', 'u')
const RUN = /^run-[1-9][0-9]*-[A-Za-z0-9]{6}$/u
const RECOVERY = 'better-files-recovery'
const SCAN_LIMIT = 20_000
const ITEM_LIMIT = 700

function identity(path) {
  const absolute = resolve(path)
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

async function statOrMissing(path) {
  try { return await lstat(path) }
  catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw error
  }
}

async function regularDirectory(path) {
  const stat = await statOrMissing(path)
  return stat?.isDirectory() === true && identity(await realpath(path)) === identity(path)
}

async function sealed(run) {
  const marker = await statOrMissing(join(run, '.closed'))
  return marker?.isFile() === true && marker.size === 0 && marker.nlink === 1
}

async function inspectTree(path, budget) {
  const hash = createHash('sha256')
  let bytes = 0
  let files = 0
  let modifiedAt = 0
  let partial = false
  let entries = 2000

  async function inspect(current, key, depth) {
    budget.remaining--
    entries--
    try {
      const stat = await lstat(current)
      modifiedAt = Math.max(modifiedAt, stat.mtimeMs)
      hash.update(JSON.stringify([key, stat.dev, stat.ino, stat.size, stat.mtimeMs, stat.ctimeMs, stat.mode]))
      if (stat.isFile()) {
        files++
        bytes += stat.size
        return
      }
      if (depth >= 32 || !stat.isDirectory() || !await regularDirectory(current)) {
        partial = true
        return
      }
      for await (const child of await opendir(current)) {
        if (budget.remaining <= 0 || entries <= 0) {
          partial = true
          break
        }
        await inspect(join(current, child.name), key + '/' + child.name, depth + 1)
      }
    } catch {
      partial = true
    }
  }
  await inspect(path, '', 0)
  return { bytes, files, modifiedAt, partial, fingerprint: hash.digest('hex') }
}

/** A bounded inventory of recognized scratch. Shared Windows temp directories are read-only. */
export class TempInventory {
  #observed = new Map()
  #scanning
  #moving = false

  constructor(temp, profile) {
    this.temp = temp
    this.profile = profile
  }

  scan() {
    this.#scanning ??= this.#scan().finally(() => { this.#scanning = undefined })
    return this.#scanning
  }

  async #scan() {
    const temp = await realpath(this.temp)
    const observed = new Map()
    const budget = { remaining: SCAN_LIMIT, partial: false }
    const hasRoom = () => {
      if (observed.size < ITEM_LIMIT && budget.remaining-- > 0) return true
      budget.partial = true
      return false
    }
    async function collect(parent, status, run) {
      if (!await regularDirectory(parent)) return
      for await (const entry of await opendir(parent)) {
        if (!hasRoom()) break
        if (!entry.isDirectory() || !SCRATCH.test(entry.name)) continue
        const path = join(parent, entry.name)
        try {
          if (!await regularDirectory(path)) continue
          const { fingerprint, ...measure } = await inspectTree(path, budget)
          const id = createHash('sha256').update(identity(path)).update(fingerprint).digest('hex')
          const item = { id, path, name: entry.name, status, ...measure }
          if (measure.partial && status !== 'shared') item.status = 'protected'
          observed.set(id, { item, fingerprint, parent, run })
        } catch {
          budget.partial = true
        }
      }
    }

    if (this.profile) {
      try {
        const key = createHash('sha256').update(identity(await realpath(this.profile))).digest('hex').slice(0, 16)
        const managed = join(temp, 'dsh-desktop-temp-' + key)
        if (await regularDirectory(managed)) {
          for await (const entry of await opendir(managed)) {
            if (!hasRoom()) break
            if (!entry.isDirectory() || !RUN.test(entry.name)) continue
            const run = join(managed, entry.name)
            if (!await regularDirectory(run)) continue
            const closed = await sealed(run)
            await collect(join(run, RECOVERY), 'recovery', run)
            await collect(join(run, 'files'), closed ? 'eligible' : 'protected', run)
          }
        }
      } catch {
        budget.partial = true
      }
    }

    try { await collect(temp, 'shared') }
    catch { budget.partial = true }
    this.#observed = observed
    const items = Array.from(observed.values(), record => record.item)
    return { items, scannedAt: Date.now(), partial: budget.partial || items.some(item => item.partial) }
  }

  async revealPath(id) {
    const record = this.#observed.get(id)
    if (!record || !await regularDirectory(record.parent) || !await regularDirectory(record.item.path)) return undefined
    return record.item.path
  }

  /** Move on the same volume so a failed operation never falls back to copying or deleting. */
  async move(ids, action) {
    if (this.#moving) return ids.map(id => ({ id, status: 'failed' }))
    this.#moving = true
    try {
      if (this.#scanning) await this.#scanning
      const budget = { remaining: SCAN_LIMIT }
      const results = []
      for (const id of new Set(ids)) {
        let status = 'protected'
        const record = this.#observed.get(id)
        if (record?.run && record.item.status === (action === 'recover' ? 'eligible' : 'recovery')) {
          try {
            status = await this.#moveOne(record, action, budget)
            if (status === 'moved') this.#observed.delete(id)
          } catch {
            status = 'failed'
          }
        }
        results.push({ id, status })
      }
      return results
    } finally {
      this.#moving = false
    }
  }

  async #moveOne(record, action, budget) {
    if (budget.remaining <= 0 || !await regularDirectory(record.run) || !await sealed(record.run)) return 'changed'
    const source = await this.revealPath(record.item.id)
    if (source === undefined) return 'changed'
    const fresh = await inspectTree(source, budget)
    if (fresh.partial || fresh.fingerprint !== record.fingerprint) return 'changed'
    const destinationRoot = join(record.run, action === 'recover' ? RECOVERY : 'files')
    if (action === 'recover') {
      await mkdir(destinationRoot, { mode: 0o700 }).catch(error => {
        if (error.code !== 'EEXIST') throw error
      })
    }
    const destination = join(destinationRoot, record.item.name)
    if (!await regularDirectory(destinationRoot) || await statOrMissing(destination) || !await regularDirectory(source)) return 'changed'
    await rename(source, destination)
    return 'moved'
  }
}
