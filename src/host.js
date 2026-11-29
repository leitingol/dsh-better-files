import { tmpdir } from 'node:os'
import { TempInventory } from './temp-inventory.js'
import { AgentTempInventory } from './agent-temp-inventory.js'
import { agentSnapshot } from './agent-summary.js'
import { registerTools as installTools, toolDiagnostics } from './tools.js'
import { readAudit } from './audit-store.js'

export const inject = ['connection', 'sessionController', 'tools']

function reply(body, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}

const identity = /^[a-f0-9]{64}$/u

const MESSAGES = {
  platform: '临时文件管理目前仅支持 Windows 桌面版。',
  'desktop-service': '当前宿主不提供桌面工作区能力，无法管理临时文件。',
  workspace: '当前工作区没有可用的桌面环境。',
  'file-manager': '当前桌面的文件管理器不受支持，无法定位目录。',
  inventory: '当前环境无法访问临时目录。',
}

/**
 * Explicit capability negotiation. Replaces the old launch-mode fingerprint
 * (ELECTRON_RUN_AS_NODE==='1' + process.send), which turned any change to how
 * DSH spawns its host into a silent, reason-less 422. Every prerequisite is now
 * a named, independently testable capability and every failure states why.
 */
export function negotiate(controller, { platform, userDataDir } = {}) {
  const currentPlatform = platform ?? (typeof process === 'undefined' ? '' : process.platform)
  const desktopService = typeof controller?.workspaceDesktop === 'function'
  const desktop = desktopService ? controller.workspaceDesktop() : undefined
  const dir = userDataDir ?? process.env.DSH_DESKTOP_USER_DATA_DIR
  const capabilities = {
    platform: currentPlatform === 'win32',
    desktopService,
    workspace: Boolean(desktop?.available),
    explorer: desktop?.fileManager === 'explorer',
    profile: typeof dir === 'string' && dir.length > 0,
  }
  const reasons = []
  if (!capabilities.platform) reasons.push('platform')
  if (!capabilities.desktopService) reasons.push('desktop-service')
  if (!capabilities.workspace) reasons.push('workspace')
  if (!capabilities.explorer) reasons.push('file-manager')
  return { capabilities, reasons, supported: reasons.length === 0 }
}

export function supportMessage(state) {
  if (state.supported) return ''
  return MESSAGES[state.reasons.find(reason => MESSAGES[reason])] ?? '当前环境不支持临时文件管理。'
}

function unsupported(state) {
  const reasons = state.reasons.length > 0 ? state.reasons : ['inventory']
  return reply({ error: 'unsupported', reason: reasons[0], reasons, message: supportMessage({ ...state, reasons }) }, 422)
}

export function tempRoute(controller, inventory, negotiateFn = negotiate) {
  // Connection admits only an authenticated owner to registered exact routes.
  return async request => {
    const state = negotiateFn(controller)
    if (!state.supported || !inventory) return unsupported(state)
    try {
      if (request.method === 'GET') {
        return reply({ ...await inventory.scan(), managed: state.capabilities.profile })
      }
      if (!/^application\/json(?:\s*;|$)/iu.test(request.headers.get('content-type') ?? '')) return reply({ error: 'invalid' }, 400)
      const body = await request.text()
      if (body.length > 4500) return reply({ error: 'invalid' }, 400)
      let payload
      try { payload = JSON.parse(body) }
      catch { return reply({ error: 'invalid' }, 400) }
      const { action, ids } = payload ?? {}
      if (!['reveal', 'recover', 'restore'].includes(action) || !Array.isArray(ids)
        || Object.keys(payload).some(key => key !== 'action' && key !== 'ids') || ids.length < 1 || ids.length > 50
        || !ids.every(id => typeof id === 'string' && identity.test(id))) return reply({ error: 'invalid' }, 400)
      if (action !== 'reveal') return reply({ results: await inventory.move(ids, action) })
      if (ids.length !== 1) return reply({ error: 'invalid' }, 400)
      const path = await inventory.revealPath(ids[0])
      if (!path) return reply({ error: 'changed' }, 409)
      await controller.openWorkspacePath({ path, action: 'reveal' }, request.signal)
      return reply({ opened: true })
    } catch {
      return reply({ error: 'failed' }, 500)
    }
  }
}

export function apply(ctx) {
  // The route is always registered so an unsupported host is observable by the
  // renderer. Inventory construction no longer depends on how Electron was
  // launched; the request-time negotiation decides what the host can do.
  const inventory = process.platform === 'win32'
    ? new TempInventory(tmpdir(), process.env.DSH_DESKTOP_USER_DATA_DIR)
    : undefined
  const agentInventory = process.platform === 'win32' ? new AgentTempInventory(tmpdir()) : undefined
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/better-files/temp',
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: tempRoute(ctx.sessionController, inventory),
  }))
  // Read-only: only GET, no move/delete. Other agents' scratch is never ours to modify.
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/better-files/agents',
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async () => agentInventory
      ? reply({ ...await agentSnapshot(agentInventory), platform: true })
      : reply({ error: 'unsupported', message: MESSAGES.platform }, 422),
  }))
  // Contribute read-only scan tools to DSH's AI. 'tools' is declared in inject
  // (the official Cordis pattern), so ctx.tools is available here.
  const unregister = installTools(ctx)
  if (typeof ctx.effect === 'function') ctx.effect(() => unregister())

  // Diagnostic endpoint: tells the renderer whether THIS Host build actually
  // registered the AI tools. A 404 here means the Host is still an old process.
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/better-files/diagnostics',
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: () => reply({ tools: toolDiagnostics, platform: process.platform }),
  }))
  // AI audit marks: read-only to the renderer. The AI writes marks via its tool.
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/better-files/audit',
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async () => reply({ ...await readAudit(), platform: process.platform }),
  }))
}
