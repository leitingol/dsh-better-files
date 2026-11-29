import assert from 'node:assert/strict'
import test from 'node:test'
import { classifyAgentScratch, classifyDelivery, classifyTemporary, filterReadableFiles, isDocumentType, scratchAgeLabel, splitDocuments, summarizeMoveResult, summarizeTemporary } from '../src/file-types.js'

test('batch move summary counts moved, changed and blocked separately', () => {
  const results = [
    { status: 'moved' }, { status: 'moved' }, { status: 'changed' },
    { status: 'protected' }, { status: 'failed' },
  ]
  const recover = summarizeMoveResult(results, 'recover')
  assert.deepEqual(
    { moved: recover.moved, changed: recover.changed, blocked: recover.blocked },
    { moved: 2, changed: 1, blocked: 2 },
  )
  assert.equal(recover.message, '2 个已移入待恢复区，1 个目录已变动，2 个无法操作。')
  const restore = summarizeMoveResult(results, 'restore')
  assert.equal(restore.message, '2 个已恢复，1 个目录已变动，2 个无法操作。')
})

test('empty or missing results produce an empty summary', () => {
  assert.deepEqual(summarizeMoveResult([], 'recover'), { moved: 0, changed: 0, blocked: 0, message: '没有可操作的结果。' })
  assert.equal(summarizeMoveResult(undefined, 'restore').moved, 0)
})

test('temporary directories are classified and summarized by action', () => {
  assert.equal(classifyTemporary('dsh-acl-skill-Ab12Cd'), 'workspace')
  assert.equal(classifyTemporary('dsh-workspace-changes-Zz99Yy'), 'workspace')
  assert.equal(classifyTemporary('dsh-file-drag-Qq11Ww'), 'drag')

  const items = [
    { name: 'dsh-acl-skill-Ab12Cd', bytes: 100, status: 'shared' },
    { name: 'dsh-desktop-temp-Kk22', bytes: 250, status: 'eligible' },
    { name: 'dsh-file-drag-Qq11Ww', bytes: 50, status: 'recovery' },
  ]
  const { entries, total, actions } = summarizeTemporary(items)
  assert.equal(entries.length, 3)
  assert.equal(entries[0].type, 'workspace')
  assert.equal(total, 400)
  assert.deepEqual(actions, {
    eligible: { count: 1, bytes: 250 },
    recovery: { count: 1, bytes: 50 },
  })
})

test('common formats map to stable categories for a public audience', () => {
  const cases = [
    ['proposal.key', 'document'], ['novel.epub', 'document'],
    ['mockup.fig', 'image'], ['art.psd', 'image'], ['clip.mov', 'image'],
    ['ledger.xlsx', 'data'], ['feed.jsonl', 'data'],
    ['notebook.ipynb', 'code'], ['styles.css', 'code'], ['app.ts', 'code'],
    ['bundle.whl', 'archive'], ['unknown.xyz', 'other'],
  ]
  for (const [name, type] of cases) {
    assert.equal(classifyDelivery(name).type, type, `${name} should be ${type}`)
  }
  assert.equal(isDocumentType('image'), true)
  assert.equal(isDocumentType('code'), false)
})

test('only reader-facing deliveries are recorded', () => {
  const files = [
    'report.pdf', 'chart.xlsx', 'photo.png', 'slides.pptx', 'archive.zip',
    'page.html', 'viewer.xhtml',
    'main.py', 'app.c', 'App.java', 'index.ts', 'script.js', 'notes.md',
    'data.bin', 'config.unknown',
  ].map(path => ({ path, ...classifyDelivery(path) }))
  const kept = filterReadableFiles(files).map(file => file.path)
  assert.deepEqual(kept, [
    'report.pdf', 'chart.xlsx', 'photo.png', 'slides.pptx', 'archive.zip',
    'page.html', 'viewer.xhtml', 'notes.md',
  ])
})

test('scratch age distinguishes stale leftovers from live directories', () => {
  const now = Date.UTC(2026, 10, 29)
  assert.equal(scratchAgeLabel(now - 8 * 86400000, now), '已闲置 7 天以上')
  assert.equal(scratchAgeLabel(now - 2 * 86400000, now), '近期仍在变动')
  assert.equal(scratchAgeLabel(0, now), '时间未知')
})

test('code and web files are not reading documents', () => {
  assert.equal(isDocumentType('document'), true)
  assert.equal(isDocumentType('image'), true)
  assert.equal(isDocumentType('data'), true)
  assert.equal(isDocumentType('archive'), true)
  assert.equal(isDocumentType('code'), false)
  assert.equal(isDocumentType('other'), false)

  const files = [
    { name: 'report.pdf', type: 'document' },
    { name: 'app.tsx', type: 'code' },
    { name: 'chart.xlsx', type: 'data' },
    { name: 'build.zip', type: 'archive' },
    { name: 'notes.txt', type: 'document' },
    { name: 'mystery.bin', type: 'other' },
  ]
  const { documents, others } = splitDocuments(files)
  assert.deepEqual(documents.map(file => file.name), ['report.pdf', 'chart.xlsx', 'build.zip', 'notes.txt'])
  assert.deepEqual(others.map(file => file.name), ['app.tsx', 'mystery.bin'])
})

test('agent scratch names map to agent and purpose labels', () => {
  assert.deepEqual(classifyAgentScratch('workbuddy-product-spill-Ab12Cd'), { agent: 'workbuddy', purpose: '产物溢出' })
  assert.deepEqual(classifyAgentScratch('codex-index-0267b0f3'), { agent: 'codex', purpose: '索引缓存' })
  assert.deepEqual(classifyAgentScratch('claude-501-scratchpad'), { agent: 'claude', purpose: '草稿区' })
  assert.deepEqual(classifyAgentScratch('mystery-Xy99Zz'), { agent: 'mystery', purpose: '其他暂存' })
})
