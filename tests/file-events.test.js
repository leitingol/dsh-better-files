import assert from 'node:assert/strict'
import { test } from 'node:test'
import { favoriteKey, fileEvents, fileRoute, initialView, saveView, sortDeliveries, toggleType } from '../src/file-events.js'

const record = (type, seq, data) => ({ type: 'event', event: { type, seq, data } })

test('returns only explicit deliveries, even when a turn has other file events', () => {
  const result = fileEvents([
    record('deliverables/presented', 7, { turn: 1, files: [
      { path: 'reports/first.md' }, { path: '' }, { path: 'reports/second.md', description: 'Summary' },
    ] }),
    record('workspace/changes', 8, { turn: 1 }),
    record('tool/result', 9, { meta: { path: 'other.md' } }),
    record('deliverables/presented', 14, { turn: 2, files: [{ path: 'final.pdf' }] }),
  ])
  assert.deepEqual(result.deliveries, [
    { seq: 14, turn: 2, index: 0, path: 'final.pdf', description: '' },
    { seq: 7, turn: 1, index: 0, path: 'reports/first.md', description: '' },
    { seq: 7, turn: 1, index: 2, path: 'reports/second.md', description: 'Summary' },
  ])
  assert.equal(Object.hasOwn(result, 'changes'), false)
})

test('file actions use durable coordinates and never include a filename as authority', () => {
  assert.equal(fileRoute('api/present.open', 'a/b', 7, { index: 2, action: 'reveal' }),
    'api/present.open?sessionId=a%2Fb&seq=7&index=2&action=reveal')
})


test('file history refresh keeps contiguous older pages and replaces the current head', async () => {
  const { mergeHistoryPage } = await import('../src/file-events.js')
  const event = (seq, path) => record('deliverables/presented', seq, { turn: 1, files: [{ path }] })
  const page = (records, hasMore) => ({ records, hasMore })
  let history = mergeHistoryPage(null, page([event(20, 'earlier.md'), event(21, 'latest.md')], true))
  history = mergeHistoryPage(history, page([event(10, 'old.md'), event(20, 'overlap.md')], false), 20)
  assert.deepEqual(history.deliveries.map(file => file.path), ['latest.md', 'earlier.md', 'old.md'])
  history = mergeHistoryPage(history, page([event(21, 'updated.md'), event(22, 'new.md')], true))
  assert.deepEqual(history.deliveries.map(file => file.path), ['new.md', 'updated.md', 'earlier.md', 'old.md'])
  assert.equal(history.oldest, 10)
  assert.equal(history.hasMore, false)
  history = mergeHistoryPage(history, page([event(30, 'new-window.md')], true))
  assert.deepEqual(history.deliveries.map(file => file.path), ['new-window.md'])
  assert.equal(history.oldest, 30)
  assert.equal(history.hasMore, true)
})

test('session labels keep actual titles and distinguish untitled sessions', async () => {
  const { sessionLabel } = await import('../src/file-events.js')
  assert.equal(sessionLabel({ title: '  开发记录  ', id: 'session-a' }), '开发记录')
  assert.equal(sessionLabel({ title: '', id: 'session-0000bb0033' }), '未命名会话 · bb0033')
})

const freshView = sessionId => ({ sessionId, query: '', types: [], sort: 'seq', favoriteOnly: false, page: 0 })

test('per-session views survive switching between sessions', () => {
  const store = new Map()
  assert.deepEqual(initialView(store, 'a'), freshView('a'))
  saveView(store, { ...freshView('a'), query: '报告', types: ['document'], page: 3 })
  saveView(store, { ...freshView('b'), query: '图', types: ['image'], sort: 'name', favoriteOnly: true, page: 1 })
  assert.deepEqual(initialView(store, 'a'), { ...freshView('a'), query: '报告', types: ['document'], page: 3 })
  assert.deepEqual(initialView(store, 'b'), { ...freshView('b'), query: '图', types: ['image'], sort: 'name', favoriteOnly: true, page: 1 })
  assert.deepEqual(initialView(store, 'c'), freshView('c'))
})

test('initialView upgrades views saved before multi-select and favorites', () => {
  const store = new Map([['old', { sessionId: 'old', query: '报告', type: 'document', page: 2 }]])
  assert.deepEqual(initialView(store, 'old'), {
    sessionId: 'old', query: '报告', types: ['document'], sort: 'seq', favoriteOnly: false, page: 2,
  })
})

test('toggleType, sortDeliveries and favoriteKey support the product-page controls', () => {
  assert.deepEqual(toggleType([], 'document'), ['document'])
  assert.deepEqual(toggleType(['document'], 'document'), [])
  assert.deepEqual(toggleType(['document'], 'image'), ['document', 'image'])

  const files = [
    { name: 'b.pdf', type: 'document', seq: 2, index: 0 },
    { name: 'a.png', type: 'image', seq: 5, index: 0 },
    { name: 'c.docx', type: 'document', seq: 3, index: 0 },
  ]
  assert.deepEqual(sortDeliveries(files, 'seq').map(f => f.name), ['a.png', 'c.docx', 'b.pdf'])
  assert.deepEqual(sortDeliveries(files, 'name').map(f => f.name), ['a.png', 'b.pdf', 'c.docx'])
  assert.deepEqual(sortDeliveries(files, 'type').map(f => f.type), ['document', 'document', 'image'])
  assert.equal(favoriteKey('S1', { seq: 7, index: 2 }), 'S1:7:2')
})


