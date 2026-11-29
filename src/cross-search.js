import { fileEvents } from './file-events.js'
import { classifyDelivery, filterReadableFiles } from './file-types.js'

export const MAX_HITS = 2000

export function newFileSearch(query, sessions) {
  return {
    query: query.trim().toLowerCase(),
    queue: sessions.map(({ id }) => ({ id })),
    failed: [],
    hits: [],
    bySession: new Map(sessions.map(({ id }) => [id, []])),
    pages: 0,
    finished: 0,
    truncated: false,
  }
}

export async function* searchPages(start, history, signal, limit = 8) {
  // Clone the accumulators once per batch so in-place appends never mutate the
  // caller's state (which may still be rendered). Yielded states share these
  // containers, so React sees a new state object each page without re-filtering.
  let state = {
    ...start,
    hits: start.hits.slice(),
    bySession: new Map(Array.from(start.bySession, ([id, bucket]) => [id, bucket.slice()])),
  }
  for (let count = 0; count < limit && state.queue.length && !signal.aborted; count++) {
    const [job, ...queue] = state.queue
    let page
    try {
      const result = await history(job.id, job.before, signal)
      if (result.ok && Array.isArray(result.value?.records)) page = result.value
    } catch {
      // A failed page stays available for an explicit retry.
    }
    if (signal.aborted) return
    if (!page) {
      state = { ...state, queue, failed: [...state.failed, job] }
      yield state
      continue
    }

    const records = page.records.filter(record => Number.isSafeInteger(record?.event?.seq)
      && (job.before === undefined || record.event.seq < job.before))
    const oldest = records.reduce((min, record) => Math.min(min, record.event.seq), Infinity)
    if (page.hasMore && !Number.isFinite(oldest)) {
      state = { ...state, queue, failed: [...state.failed, job] }
      yield state
      continue
    }

    const found = filterReadableFiles(fileEvents(records).deliveries.map(file => ({ ...file, ...classifyDelivery(file.path) })))
      .filter(file => [file.path, file.description].some(text => text.toLowerCase().includes(state.query)))
      .map(file => ({ ...file, sessionId: job.id }))

    // Accumulate in place. Spreading a growing hits array on every yielded page
    // made long searches O(n²) in allocation and forced the renderer to filter
    // the whole result set on each render. bySession is the render-side index.
    const room = Math.max(0, MAX_HITS - state.hits.length)
    const accepted = found.slice(0, room)
    state.hits.push(...accepted)
    const bucket = state.bySession.get(job.id)
    if (bucket) bucket.push(...accepted)
    else state.bySession.set(job.id, [...accepted])
    const truncated = state.truncated || found.length > accepted.length

    if (page.hasMore) queue.push({ id: job.id, before: oldest })
    state = {
      ...state, queue, truncated,
      pages: state.pages + 1,
      finished: state.finished + Number(!page.hasMore),
    }
    yield state
    if (truncated) return
  }
}
