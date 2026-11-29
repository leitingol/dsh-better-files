import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_HITS, newFileSearch, searchPages } from '../src/cross-search.js'

const sessions = [{ id: 'one', title: '甲' }, { id: 'two', title: '乙' }]
const record = (seq, turn, path) => ({ type: 'event', event: { seq, type: 'deliverables/presented', data: { turn, files: [{ path }] } } })
const page = (records, hasMore = false) => ({ ok: true, value: { records, hasMore } })

async function readBatch(state, history, signal, limit) {
  for await (const update of searchPages(state, history, signal, limit)) state = update
  return state
}

test('searches recent pages across sessions before older ones and keeps duplicate names actionable', async () => {
  const calls = []
  const history = async (id, before) => {
    calls.push([id, before])
    if (id === 'one' && before === undefined) return page([record(10, 4, 'C:/one/report.txt')], true)
    if (id === 'two') return page([record(10, 8, 'D:/two/report.txt'), record(11, 9, 'D:/ignore/log.txt')])
    return page([record(4, 1, 'C:/old/report.txt'), record(10, 4, 'C:/one/report.txt')])
  }
  const signal = new AbortController().signal
  const first = await readBatch(newFileSearch(' REPORT ', sessions), history, signal, 2)
  assert.deepEqual(calls, [['one', undefined], ['two', undefined]])
  assert.deepEqual(first.hits.map(file => [file.sessionId, file.seq, file.turn]), [['one', 10, 4], ['two', 10, 8]])
  assert.deepEqual(first.queue, [{ id: 'one', before: 10 }])
  const next = await readBatch(first, history, signal, 2)
  assert.deepEqual(next.hits.map(file => [file.sessionId, file.seq, file.index]), [['one', 10, 0], ['two', 10, 0], ['one', 4, 0]])
  assert.equal(next.finished, 2)
  assert.equal(next.queue.length, 0)
})

test('bySession index groups hits without mutating the caller state and caps unbounded matches', async () => {
  const start = newFileSearch('report', sessions)
  const history = async id => page([record(1, 1, id + '/report.txt')])
  const signal = new AbortController().signal
  const result = await readBatch(start, history, signal)
  assert.equal(start.hits.length, 0)
  assert.equal(start.bySession.get('one').length, 0)
  assert.deepEqual(result.bySession.get('one').map(file => file.sessionId), ['one'])
  assert.deepEqual(result.bySession.get('two').map(file => file.sessionId), ['two'])
  assert.equal(result.hits.length, result.bySession.get('one').length + result.bySession.get('two').length)

  const many = newFileSearch('report', sessions)
  const bulk = Array.from({ length: MAX_HITS + 10 }, (_, index) => record(index + 1, 1, 'report.txt'))
  const flooded = await readBatch(many, async () => page(bulk), signal, 1)
  assert.equal(flooded.hits.length, MAX_HITS)
  assert.equal(flooded.truncated, true)
  assert.equal(flooded.bySession.get('one').length, MAX_HITS)
})

test('a failed read can be retried and cancellation keeps the unprocessed page', async () => {
  const controller = new AbortController()
  let state = await readBatch(newFileSearch('report', sessions), async id => {
    if (id === 'one') throw Error('temporarily unavailable')
    controller.abort()
    return page([record(1, 1, 'report.txt')])
  }, controller.signal)
  assert.equal(state.hits.length, 0)
  assert.deepEqual(state.failed, [{ id: 'one' }])
  assert.deepEqual(state.queue, [{ id: 'two' }])
  state = await readBatch({ ...state, queue: [...state.failed, ...state.queue], failed: [] },
    async () => page([record(1, 1, 'report.txt')]), new AbortController().signal)
  assert.equal(state.finished, 2)
  assert.equal(state.hits.length, 2)
})
