import { tmpdir } from 'node:os'
import { AgentTempInventory, SCRATCH_PREFIXES } from './agent-temp-inventory.js'
import { agentSnapshot } from './agent-summary.js'
import { readAudit, writeAudit } from './audit-store.js'

/**
 * DSH AI tools contributed by this plugin.
 *
 * Built as plain ToolDefinition objects (not defineTool) so the plugin does
 * not need a hard dependency on @deepseek-ai/dsh-tools. Schemas are already
 * in JSON Schema form, which is what ToolsService.register() validates.
 *
 * Both tools are READ-ONLY: they report and classify scratch directories,
 * never move or delete anything.
 */

const textOutput = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: String(value) }],
}

function platformGuard() {
  if (process.platform !== 'win32') throw new Error('临时文件扫描仅支持 Windows 桌面版。')
}

/** Raw evidence: per-directory hashes and mtimes for independent verification. */
function evidence(snapshot, limit = 200) {
  return snapshot.items.slice(0, limit).map(item => ({
    id: item.id,
    name: item.name,
    agent: item.agent,
    purpose: item.purpose,
    advice: item.advice,
    bytes: item.bytes,
    files: item.files,
    contentHash: item.contentHash ?? '',
    dupCount: item.dupCount,
    modifiedAt: item.modifiedAt ? new Date(item.modifiedAt).toISOString() : null,
    path: item.path,
  }))
}

/** Compact summary the model can reason about without a wall of paths. */
function summarize(snapshot) {
  return {
    scannedAt: new Date(snapshot.scannedAt).toISOString(),
    totalDirectories: snapshot.items.length,
    totalBytes: snapshot.total,
    partial: snapshot.partial,
    byAdvice: snapshot.byAdvice,
    emptyCount: snapshot.emptyCount,
    duplicateCount: snapshot.duplicateCount,
    byPurpose: snapshot.byPurpose.map(group => ({
      agent: group.agent,
      purpose: group.purpose,
      count: group.count,
      bytes: group.bytes,
      empty: group.empty,
    })),
  }
}

async function freshSnapshot() {
  platformGuard()
  return agentSnapshot(new AgentTempInventory(tmpdir()))
}

/**
 * Tool 1: scan and summarize. Returns the classification the UI computes.
 */
export const scanTool = {
  name: 'dev_better_files_scan',
  description:
    'Scan Windows temp scratch left by coding agents and return a read-only classification: empty, duplicate '
    + '(identical SHA-256), unique, grouped by agent/purpose. Set detail=true to include per-directory evidence '
    + '(path, size, content hash, mtime) so you can independently verify with your own commands. '
    + 'This tool NEVER deletes or moves anything. To audit, call detail=true and cross-check with your own commands. '
    + 'After you reach a verdict, WRITE IT BACK with dev_better_files_mark so the user sees it in the file manager UI.',
  parameters: {
    type: 'object',
    properties: {
      detail: {
        type: 'boolean',
        description: 'Include raw per-directory evidence (up to 200 items) for independent verification.',
      },
    },
    additionalProperties: false,
  },
  output: textOutput,
  async execute(args) {
    const snapshot = await freshSnapshot()
    const result = summarize(snapshot)
    if (args?.detail === true) result.evidence = evidence(snapshot)
    return JSON.stringify(result, null, 2)
  },
}

/**
 * Tool 2: query concrete directories filtered by advice level or agent.
 */
export const queryTool = {
  name: 'dev_better_files_query',
  description:
    'List concrete temporary directories from the latest scan, filtered by advice level (empty/duplicate/unique) '
    + 'or agent name. Use after dev_better_files_scan to inspect specific candidates. Read-only; never deletes.',
  parameters: {
    type: 'object',
    properties: {
      advice: {
        type: 'string',
        enum: ['empty', 'duplicate', 'unique', 'unknown', 'all'],
        description: 'Advice level to list. "all" returns every directory.',
      },
      agent: {
        type: 'string',
        description: 'Optional agent name filter, e.g. workbuddy, codex, claude.',
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 200,
        description: 'Maximum directories to return. Default 50.',
      },
    },
    additionalProperties: false,
  },
  output: textOutput,
  async execute(args) {
    const advice = args?.advice ?? 'all'
    const agent = typeof args?.agent === 'string' && args.agent.trim() ? args.agent.trim().toLowerCase() : ''
    const limit = Number.isInteger(args?.limit) ? Math.min(Math.max(args.limit, 1), 200) : 50
    const snapshot = await freshSnapshot()
    let items = snapshot.items
    if (advice !== 'all') items = items.filter(item => item.advice === advice)
    if (agent) items = items.filter(item => item.agent === agent)
    const shown = items.slice(0, limit)
    return JSON.stringify({
      matched: items.length,
      returned: shown.length,
      truncated: items.length > shown.length,
      items: shown.map(item => ({
        name: item.name,
        path: item.path,
        advice: item.advice,
        agent: item.agent,
        purpose: item.purpose,
        bytes: item.bytes,
        files: item.files,
        dupCount: item.dupCount,
        modifiedAt: item.modifiedAt ? new Date(item.modifiedAt).toISOString() : null,
      })),
    }, null, 2)
  },
}

/**
 * Tool 3: declare what the scanner covers and what it deliberately ignores.
 * Use this to find blind spots before concluding the temp directory is clean.
 */
export const boundariesTool = {
  name: 'dev_better_files_boundaries',
  description:
    'Report exactly what dev_better_files_scan covers and what it excludes: accepted prefixes, content exclusions, '
    + 'item limits, and known blind spots (e.g. dsh-* scratch, package caches). Call this before claiming the temp '
    + 'directory is fully clean — anything outside these boundaries needs your own independent check.',
  parameters: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  output: textOutput,
  async execute() {
    platformGuard()
    return JSON.stringify({
      tempRoot: tmpdir(),
      acceptedPrefixes: SCRATCH_PREFIXES,
      acceptedPrefixRule: 'directory name equals a prefix, or starts with prefix + "-" or prefix + "/"',
      contentExclusions: [
        'profile', 'profiles', 'session', 'sessions', 'storages', 'storage',
        'credentials', 'cookies', 'user-data', 'node_modules', 'cache', 'config',
        'payload', 'key', 'keys', 'token',
      ],
      limits: { itemLimit: 400, scanLimit: 20000, hashFileMaxBytes: 8388608, hashFilesPerDir: 12 },
      knownBlindSpots: [
        'dsh-* directories (DSH own scratch, reported by the separate temp page)',
        'playwright-* and agent-browser-chrome-* browser profiles',
        'pip/cookie/electron/npm package caches',
        'directories outside the system temp root',
        'items beyond the 400-directory cap (partial=true when hit)',
        'top-level FILES directly in the temp root (e.g. codex-clipboard-*.png): '
          + 'the scanner only inspects directories, and these may be user data — check them yourself, never auto-delete',
      ],
      readOnly: true,
      note: 'Verdicts are heuristic. Verify with your own commands before advising deletion.',
    }, null, 2)
  },
}

/**
 * Tool 4: re-verify a set of directories against a live filesystem check.
 * Returns fresh hashes/mtimes so the AI can confirm whether a prior scan is stale.
 */
export const verifyTool = {
  name: 'dev_better_files_verify',
  description:
    'Re-verify specific directories by id or name against a fresh scan. Returns current advice, hash, size and '
    + 'mtime so you can confirm a previous result is still accurate before advising deletion. Read-only. '
    + 'After verifying, call dev_better_files_mark to write your verdict back to the file manager UI.',
  parameters: {
    type: 'object',
    properties: {
      ids: {
        type: 'array',
        items: { type: 'string' },
        description: 'Directory ids from dev_better_files_scan detail evidence.',
      },
      names: {
        type: 'array',
        items: { type: 'string' },
        description: 'Directory names to verify (exact match).',
      },
    },
    additionalProperties: false,
  },
  output: textOutput,
  async execute(args) {
    const ids = Array.isArray(args?.ids) ? args.ids.slice(0, 200) : []
    const names = Array.isArray(args?.names) ? args.names.slice(0, 200) : []
    const snapshot = await freshSnapshot()
    const byId = new Map(snapshot.items.map(item => [item.id, item]))
    const byName = new Map(snapshot.items.map(item => [item.name, item]))
    const wanted = new Set([...ids, ...names])
    const matches = []
    for (const key of wanted) {
      const item = byId.get(key) ?? byName.get(key)
      matches.push(item
        ? { key, found: true, advice: item.advice, bytes: item.bytes, files: item.files,
            contentHash: item.contentHash ?? '', dupCount: item.dupCount,
            modifiedAt: item.modifiedAt ? new Date(item.modifiedAt).toISOString() : null, path: item.path }
        : { key, found: false })
    }
    return JSON.stringify({ verifiedAt: new Date().toISOString(), total: wanted.size, matches }, null, 2)
  },
}

/** Tool 5: write ONLY audit marks back to the file manager UI. Never deletes. */
export const auditTool = {
  name: 'dev_better_files_mark',
  description:
    'Write your review verdict as MARKS ONLY (可删/需确认/保留) into the file manager UI. '
    + 'This writes a small sidecar JSON of labels — it NEVER deletes, moves or modifies any scanned directory. '
    + 'Use after verifying, to hand decisions back to the user for final confirmation.',
  parameters: {
    type: 'object',
    properties: {
      marks: {
        type: 'object',
        description: 'Map of directory id -> one of: 可删, 需确认, 保留. Use empty string to clear a mark.',
        additionalProperties: { type: 'string', enum: ['', '可删', '需确认', '保留'] },
      },
      note: {
        type: 'string',
        description: 'Optional short summary of your reasoning, shown in the UI.',
      },
    },
    required: ['marks'],
    additionalProperties: false,
  },
  output: textOutput,
  async execute(args) {
    const result = await writeAudit(args?.marks, args?.note)
    return JSON.stringify({ ...result, warning: 'Marks only — no files were deleted or moved.' }, null, 2)
  },
}

/** Read current audit marks (useful to avoid overwriting the user's labels). */
export const auditReadTool = {
  name: 'dev_better_files_marks',
  description:
    'Read the audit marks currently stored for the file manager UI, so you can see the user’s existing labels '
    + 'before adding your own. Read-only.',
  parameters: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  output: textOutput,
  async execute() {
    return JSON.stringify(await readAudit(), null, 2)
  },
}

/**
 * Register tools and return a diagnostic status. A module-level snapshot is
 * kept so the renderer can verify whether this Host build actually registered
 * the AI tools (distinguishing "old process, no route" from "new code, failed").
 */
export const toolDiagnostics = {
  version: '0.14.1',
  registered: false,
  names: [],
  error: '',
  hasRegistry: false,
}

export function registerTools(ctx) {
  toolDiagnostics.hasRegistry = Boolean(ctx?.tools && typeof ctx.tools.register === 'function')
  if (!toolDiagnostics.hasRegistry) {
    toolDiagnostics.names = []
    toolDiagnostics.registered = false
    toolDiagnostics.error = '宿主未提供 tools 注册表'
    return () => {}
  }
  const disposers = []
  toolDiagnostics.names = []
  toolDiagnostics.error = ''
  toolDiagnostics.registered = false
  try {
    for (const tool of [scanTool, queryTool, boundariesTool, verifyTool, auditReadTool, auditTool]) {
      const dispose = ctx.tools.register(tool)
      if (typeof dispose !== 'function') throw new Error(`工具 ${tool.name} 的 register 未返回注销函数`)
      disposers.push(dispose)
      toolDiagnostics.names.push(tool.name)
    }
    toolDiagnostics.registered = true
  } catch (error) {
    toolDiagnostics.error = error?.message ?? String(error)
    for (const dispose of disposers) { try { dispose() } catch { /* best effort */ } }
    return () => {}
  }
  return () => { for (const dispose of disposers) { try { dispose() } catch { /* best effort */ } } }
}
