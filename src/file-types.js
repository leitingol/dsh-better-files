export const deliveryTypes = {
  document: '文档与演示',
  image: '图片与媒体',
  data: '表格与数据',
  code: '代码与网页',
  archive: '压缩包',
  other: '其他文件',
}

/** Reading-oriented types only. Code and web files are not documents. */
export const documentTypes = ['document', 'image', 'data', 'archive']

export function isDocumentType(type) {
  return documentTypes.includes(type)
}

/** Split deliveries into reading documents and everything else (code/web/etc). */
export function splitDocuments(files) {
  const documents = files.filter(file => isDocumentType(file.type))
  return { documents, others: files.filter(file => !isDocumentType(file.type)) }
}

// Web pages are classified as code but render in a viewer, so they stay
// recordable. Source files (c, py, java, ...) are meaningful only to
// programmers or machines and are not kept as user-facing deliverables.
const readableWebExtensions = new Set(['html', 'htm', 'xhtml', 'mhtml'])

/** Whether a delivered file is worth recording: it can be shown to a reader. */
export function isReadableDelivery(file) {
  if (isDocumentType(file.type)) return true
  return file.type === 'code' && readableWebExtensions.has(String(file.extension ?? '').toLowerCase())
}

/** Keep only reader-facing deliverables; drop source and unknown files. */
export function filterReadableFiles(files) {
  return files.filter(isReadableDelivery)
}

export const temporaryTypes = {
  document: '文档处理',
  drag: '拖拽暂存',
  workspace: '系统缓存',
  desktop: '桌面工具',
  other: '其他临时目录',
}

// Extension map for a public plugin: cover mainstream formats across offices,
// designers, developers and data work, not just the author's local files.
// Anything absent falls through to `other` rather than creating an ad-hoc type.
const extensions = {
  document: [
    // documents & presentations
    'pdf doc docx docm dot dotx odt rtf txt text md markdown mdx',
    'ppt pptx pps ppsx odp pot potx key',
    // e-books
    'epub mobi azw azw3 djvu fb2',
  ].join(' '),
  image: [
    // raster & vector
    'png jpg jpeg jpe gif gifv svg svgz webp bmp tif tiff ico cur heic heif avif jfif psd psb ai eps',
    // design & diagrams
    'fig sketch xd xmind mm drawio excalidraw',
    // photo RAW
    'raw cr2 cr3 nef arf dng orf rw2',
    // audio & video
    'mp4 webm mov mkv avi flv wmv m4v mpg mpeg 3gp m2ts',
    'wav mp3 m4a aac flac ogg oga opus wma aiff midi',
  ].join(' '),
  data: [
    'csv tsv xls xlsx xlsm xlsb ods json jsonl ndjson yaml yml toml xml parquet sql db sqlite',
  ].join(' '),
  code: [
    'js jsx ts tsx mjs cjs html htm xhtml mhtml css scss sass less styl',
    'py pyw sh bash zsh fish ps1 bat cmd vbs',
    'java go rs c cpp cc h hpp cs php rb vue svelte kt kts swift dart lua r jl pl pm scala groovy',
    'ipynb tf hcl proto graphql sol gradle',
  ].join(' '),
  archive: 'zip rar gz tgz 7z tar bz2 xz zst lz4 iso dmg deb rpm apk jar war whl',
}
const typeByExtension = new Map(Object.entries(extensions)
  .flatMap(([type, names]) => names.split(' ').map(extension => [extension, type])))

export function classifyDelivery(path) {
  const parts = path.split(/[\\/]/u).filter(Boolean)
  const name = parts.length > 0 ? parts[parts.length - 1] : path
  const extension = /\.([a-z0-9]{1,12})$/iu.exec(name)?.[1]?.toLowerCase()
  return { name, extension: extension?.toUpperCase() ?? '文件', type: typeByExtension.get(extension) ?? 'other' }
}

export function classifyTemporary(name) {
  if (name.startsWith('dsh-office-kit-')) return 'document'
  if (name.startsWith('dsh-file-drag-')) return 'drag'
  if (/^dsh-(?:workspace-changes|acl-skill)-/u.test(name)) return 'workspace'
  if (/^dsh-(?:open-in-app|native-command|hmr-clock)-/u.test(name)) return 'desktop'
  return 'other'
}

// Purpose subcategories for agent scratch. Ordered: most specific first.
const agentPurposes = [
  [/^workbuddy-product-spill-/u, '产物溢出'],
  [/^workbuddy-conversation-product-/u, '对话产物'],
  [/^workbuddy-update/u, '更新缓存'],
  [/^agent-harness-product-/u, '运行时产物'],
  [/^codex-index-/u, '索引缓存'],
  [/^codex-clipboard-/u, '剪贴板暂存'],
  [/^claude-.*scratchpad$/u, '草稿区'],
  [/^trae-/u, 'Trae 暂存'],
  [/^cursor-agent-/u, 'Cursor 暂存'],
  [/^grok-/u, 'Grok 暂存'],
]

/** Agent name + purpose label for a scratch directory name. */
export function classifyAgentScratch(name) {
  const agent = /^([a-z]+)-/iu.exec(name)?.[1]?.toLowerCase() ?? 'other'
  const purpose = agentPurposes.find(([pattern]) => pattern.test(name))?.[1] ?? '其他暂存'
  return { agent, purpose }
}

// Time boundary: a scratch directory untouched for a week is very unlikely to
// be in use. Recent ones are labelled so users do not clean a live scratch.
const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000

export function scratchAgeLabel(modifiedAt, now = Date.now()) {
  if (!Number.isFinite(modifiedAt) || modifiedAt <= 0) return '时间未知'
  return now - modifiedAt >= STALE_AFTER_MS ? '已闲置 7 天以上' : '近期仍在变动'
}

/** Summarize a batch move reply into a single user-facing message. */
export function summarizeMoveResult(results, action) {
  const statuses = (results ?? []).map(entry => entry?.status)
  const moved = statuses.filter(status => status === 'moved').length
  const changed = statuses.filter(status => status === 'changed').length
  const blocked = statuses.length - moved - changed
  const parts = []
  if (moved) parts.push(`${moved} 个已${action === 'recover' ? '移入待恢复区' : '恢复'}`)
  if (changed) parts.push(`${changed} 个目录已变动`)
  if (blocked) parts.push(`${blocked} 个无法操作`)
  return { moved, changed, blocked, message: parts.length ? parts.join('，') + '。' : '没有可操作的结果。' }
}

export function summarizeTemporary(items) {
  const entries = items.map(item => ({ ...item, type: classifyTemporary(item.name) }))
  const actions = { eligible: { count: 0, bytes: 0 }, recovery: { count: 0, bytes: 0 } }
  let total = 0
  for (const item of entries) {
    total += item.bytes
    if (Object.hasOwn(actions, item.status)) {
      actions[item.status].count++
      actions[item.status].bytes += item.bytes
    }
  }
  return { entries, total, actions }
}
