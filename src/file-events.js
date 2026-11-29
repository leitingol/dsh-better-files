/** Project files from authenticated DSH session records, preserving action coordinates. */
export function fileEvents(records) {
  const deliveries = []
  for (const record of records) {
    if (record?.type !== 'event') continue
    const event = record.event
    const data = event?.data
    if (!Number.isSafeInteger(event?.seq) || event.seq < 0 || !Number.isSafeInteger(data?.turn) || data.turn < 1) continue
    const coordinates = { seq: event.seq, turn: data.turn }
    if (event.type === 'deliverables/presented' && Array.isArray(data.files)) {
      data.files.forEach((file, index) => {
        if (typeof file?.path !== 'string' || file.path.trim() === '') return
        deliveries.push({ ...coordinates, index, path: file.path, description: typeof file.description === 'string' ? file.description : '' })
      })
    }
  }
  return {
    deliveries: deliveries.sort((a, b) => b.seq - a.seq),
  }
}

/** Build document-relative file routes with session and event coordinates only. */
export function fileRoute(route, sessionId, seq, options = {}) {
  return route + '?' + new URLSearchParams({ sessionId, seq: String(seq), ...options })
}

/** Preserve the Host's original coordinates, including when two reads overlap. */
export function mergeHistoryPage(previous, page, before) {
  const available = page.records.filter(record => Number.isSafeInteger(record?.event?.seq))
  const records = before === undefined ? available : available.filter(record => record.event.seq < before)
  const oldest = records[0]?.event.seq
  const newest = records.length > 0 ? records[records.length - 1].event.seq : undefined
  const result = { ...fileEvents(records), oldest, newest, hasMore: Boolean(page.hasMore && oldest !== undefined) }

  if (previous === null) return result
  if (before !== undefined) {
    if (oldest === undefined) return { ...previous, hasMore: false }
    return {
      deliveries: [...previous.deliveries, ...result.deliveries],
      oldest,
      newest: previous.newest,
      hasMore: result.hasMore,
    }
  }

  // A disjoint or truncated head needs a fresh cursor so paging can fill the gap.
  if (!result.hasMore || previous.oldest >= oldest || previous.newest < oldest || previous.newest > newest) return result
  return {
    deliveries: [...result.deliveries, ...previous.deliveries.filter(file => file.seq < oldest)],
    oldest: previous.oldest,
    newest,
    hasMore: previous.hasMore,
  }
}

export function sessionLabel(session) {
  const title = session.title?.trim()
  return title || '未命名会话 · ' + session.id.slice(-6)
}

/** ES2024 Map.groupBy shim for desktop WebViews that predate the method. */
export function groupBy(items, keyOf) {
  const groups = new Map()
  for (const item of items) {
    const key = keyOf(item)
    const bucket = groups.get(key)
    if (bucket) bucket.push(item)
    else groups.set(key, [item])
  }
  return groups
}

/** Per-session view state. SessionFiles remounts on switch, so the store is keyed. */
export function initialView(store, sessionId) {
  const fresh = { sessionId, query: '', types: [], sort: 'seq', favoriteOnly: false, page: 0 }
  const saved = store.get(sessionId)
  if (saved === undefined) return fresh
  // Normalize views saved before multi-select/favorites existed.
  const { type, ...rest } = saved
  return {
    ...fresh, ...rest, sessionId,
    types: Array.isArray(saved.types) ? saved.types : (type ? [type] : []),
  }
}

export function saveView(store, view) {
  store.set(view.sessionId, view)
  return view
}

/** Toggle one type in a multi-select filter, keeping the tab order stable. */
export function toggleType(types, id) {
  const current = types ?? []
  return current.includes(id) ? current.filter(type => type !== id) : [...current, id]
}

/** Sort deliveries by event recency, name, or description. Always stable by key. */
export function sortDeliveries(files, sort) {
  const sorted = [...files]
  if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  else if (sort === 'type') sorted.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, 'zh-CN'))
  else sorted.sort((a, b) => b.seq - a.seq || b.index - a.index)
  return sorted
}

/** Global favorite identity: session + event + file index. */
export function favoriteKey(sessionId, file) {
  return sessionId + ':' + file.seq + ':' + file.index
}
