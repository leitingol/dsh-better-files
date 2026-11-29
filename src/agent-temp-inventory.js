import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, opendir, realpath } from 'node:fs/promises'
import { join, resolve } from 'node:path'

/**
 * Read-only inventory of throwaway scratch left by OTHER coding agents.
 *
 * The prefix whitelist IS the definition of "useless temporary data": every
 * listed producer writes disposable scratch under the system temp root.
 * No process inspection, no activity heuristics — only prefix matching.
 * The plugin never moves or deletes these directories.
 */

// Reviewed prefixes from observed temp layouts + public agent scratch docs.
// Only throwaway output/scratch producers belong here. Profile trees (browser
// sessions, credentials, package caches) are excluded by content checks below.
export const SCRATCH_PREFIXES = [
  'claude',              // Claude Code: claude-<uid>/<project>/<session>/scratchpad
  'workbuddy-product-spill',
  'workbuddy-conversation-product',
  'workbuddy-update',
  'agent-harness-product',
  'trae',                // Trae scratch, when present under temp
  'cursor-agent',        // Cursor agent scratch (installs live outside temp)
  'codex',               // Codex scratch (installs live outside temp)
  'grok',                // Grok scratch (installs live outside temp)
]

const ITEM_LIMIT = 400
const SCAN_LIMIT = 20_000
const MAX_HASH_BYTES = 8 * 1024 * 1024  // skip content hashing for very large files
const HASH_FILE_LIMIT = 12             // per directory, keep hashing bounded

// Content markers that mean "user data or a live runtime", never scratch.
const PROTECTED_NAMES = new Set([
  'profile', 'profiles', 'session', 'sessions', 'storages', 'storage',
  'credentials', 'credential', 'cookies', 'cookie', 'user-data',
  'node_modules', 'cache', 'config', 'payload', 'key', 'keys', 'token',
])

function identity(path) {
  const absolute = resolve(path)
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

async function regularDirectory(path) {
  try {
    const stat = await lstat(path)
    return stat.isDirectory() && !stat.isSymbolicLink()
  } catch {
    return false
  }
}

/** Hash one file's contents. Returns '' for large/unreadable files. */
async function hashFile(path, size) {
  if (size > MAX_HASH_BYTES) return ''
  const hash = createHash('sha256')
  try {
    for await (const chunk of createReadStream(path)) hash.update(chunk)
    return hash.digest('hex')
  } catch {
    return ''
  }
}

/** Two-level inspection: size + mtime + protected-content check, bounded. */
async function inspect(path, budget) {
  let bytes = 0
  let files = 0
  let modifiedAt = 0
  let protectedFound = false
  let hashed = 0
  let unverifiable = false
  const fileHashes = []
  const stack = [path]
  while (stack.length > 0 && budget.remaining-- > 0) {
    const current = stack.pop()
    let stat
    try { stat = await lstat(current) } catch { budget.partial = true; continue }
    // Every entry, including an empty directory, has a meaningful mtime.
    if (stat.mtimeMs > modifiedAt) modifiedAt = stat.mtimeMs
    if (stat.isFile()) {
      files++
      bytes += stat.size
      if (fileHashes.length < HASH_FILE_LIMIT) {
        const hash = await hashFile(current, stat.size)
        if (hash) fileHashes.push(current.slice(path.length) + ':' + stat.size + ':' + hash)
        else unverifiable = true
      }
      continue
    }
    if (!stat.isDirectory() || budget.remaining <= 0) { budget.partial = true; continue }
    let children
    try { children = await opendir(current) } catch { budget.partial = true; continue }
    for await (const child of children) {
      if (PROTECTED_NAMES.has(child.name.toLowerCase())) protectedFound = true
      stack.push(join(current, child.name))
    }
  }
  hashed = fileHashes.length
  // Content signature: identical files across directories yield identical hash.
  // Empty when no verifiable files (empty dirs or oversized/unreadable files).
  const contentHash = hashed > 0 && !unverifiable
    ? createHash('sha256').update(fileHashes.sort().join('|')).digest('hex')
    : ''
  return { bytes, files, modifiedAt, protectedFound, partial: budget.partial, contentHash, hashed }
}

function matchesPrefix(name) {
  return SCRATCH_PREFIXES.some(prefix => name === prefix || name.startsWith(prefix + '-') || name.startsWith(prefix + '/'))
}

export class AgentTempInventory {
  constructor(temp = undefined) {
    this.temp = temp
  }

  async scan() {
    const root = await realpath(this.temp ?? (await import('node:os')).tmpdir())
    if (!await regularDirectory(root)) return { items: [], scannedAt: Date.now(), partial: true }
    const budget = { remaining: SCAN_LIMIT, partial: false }
    const items = []
    for await (const entry of await opendir(root)) {
      if (items.length >= ITEM_LIMIT || budget.remaining <= 0) { budget.partial = true; break }
      if (!entry.isDirectory() || !matchesPrefix(entry.name)) continue
      const path = join(root, entry.name)
      if (!await regularDirectory(path)) continue
      try {
        const measure = await inspect(path, budget)
        // Content boundary: protected trees are reported as excluded, never
        // presented as a cleanup candidate.
        if (measure.protectedFound) {
          items.push({
            id: createHash('sha256').update(identity(path)).digest('hex'),
            path, name: entry.name, bytes: measure.bytes, files: measure.files,
            modifiedAt: measure.modifiedAt, excluded: 'protected',
          })
        } else {
          items.push({
            id: createHash('sha256').update(identity(path)).digest('hex'),
            path, name: entry.name, bytes: measure.bytes, files: measure.files,
            modifiedAt: measure.modifiedAt, contentHash: measure.contentHash,
            excluded: '',
          })
        }
      } catch {
        budget.partial = true
      }
    }
    // Largest first: empty scratch shells should not bury real disk usage.
    items.sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
    return { items, scannedAt: Date.now(), partial: budget.partial }
  }
}
