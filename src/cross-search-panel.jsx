import { useEffect, useMemo, useRef, useState } from 'react'
import { newFileSearch, searchPages } from './cross-search.js'
import { favoriteKey, sessionLabel } from './file-events.js'
import { classifyDelivery } from './file-types.js'
import { Delivery } from './file-row.jsx'

const visibleBatch = 40

export function CrossSearch({ sessions, files, favorites, toggleFavorite, onBack }) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [reading, setReading] = useState(false)
  const [expanded, expand] = useState('')
  const [visible, show] = useState(visibleBatch)
  const active = useRef(null)

  useEffect(() => () => {
    active.current?.abort()
    active.current = null
  }, [])

  async function readBatch(state) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setResult(state)
    setReading(true)
    try {
      for await (const update of searchPages(state, files.history, controller.signal)) {
        if (active.current !== controller) break
        setResult(update)
      }
    } finally {
      if (active.current === controller) {
        active.current = null
        setReading(false)
      }
    }
  }

  function stop() {
    active.current?.abort()
    active.current = null
    setReading(false)
  }

  function submit(event) {
    event.preventDefault()
    if (!query.trim() || !sessions.length) return
    expand('')
    show(visibleBatch)
    void readBatch(newFileSearch(query, sessions))
  }

  const byId = useMemo(() => new Map(sessions.map(session => [session.id, session])), [sessions])
  // bySession is maintained by the search itself, so rendering never re-filters
  // the full hit list. Each yielded page is a new result object, so the memo
  // refreshes even though the bucket arrays are shared.
  const { groups, availableCount } = useMemo(() => {
    const groups = new Map()
    let count = 0
    let shown = 0
    for (const session of sessions) {
      const bucket = result?.bySession.get(session.id) ?? []
      count += bucket.length
      if (shown >= visible) continue
      const slice = bucket.slice(0, visible - shown)
      shown += slice.length
      if (slice.length) groups.set(session.id, slice)
    }
    return { groups, availableCount: count }
  }, [result, sessions, visible])
  const totalSessions = result && result.finished + result.queue.length + result.failed.length

  return <section className="bf-results bf-cross-search" aria-label="跨会话产物搜索">
    <header className="bf-results-heading">
      <div><h2>跨会话搜索</h2><small>搜索当前已加载会话的交付记录。</small></div>
      <button type="button" onClick={onBack}>返回当前会话</button>
    </header>
    <form className="bf-search bf-search-controls" onSubmit={submit}>
      <input autoFocus type="search" aria-label="跨会话搜索关键词" placeholder="文件名、路径或说明" value={query} onChange={event => setQuery(event.target.value)} />
      <button type="submit" disabled={!query.trim() || !sessions.length}>搜索</button>
    </form>
    {result && <>
      <div className="bf-cross-progress">
        <div role="status">
          <strong>{availableCount} 个匹配{result.truncated ? '（已达上限）' : ''}</strong>{query.trim().toLowerCase() !== result.query && <small>当前结果对应「{result.query}」</small>}
          <small>{reading ? '正在读取 · ' : ''}已读 {result.pages} 页 · {result.finished}／{totalSessions} 个会话已读完</small>
        </div>
        <div className="bf-actions">
          {reading ? <button type="button" onClick={stop}>停止读取</button> : <>
            {result.queue.length > 0 && <button type="button" onClick={() => void readBatch(result)}>继续搜索</button>}
            {result.failed.length > 0 && <button type="button" onClick={() => void readBatch({ ...result, queue: [...result.failed, ...result.queue], failed: [] })}>重试失败记录</button>}
          </>}
        </div>
      </div>
      {result.truncated && <p className="bf-temp-hint">匹配数量已达上限，仅显示前 2000 个。请缩小关键词后重新搜索。</p>}
      {result.failed.length > 0 && <p className="bf-temp-hint">{result.failed.length} 个会话有交付记录页读取失败。</p>}
      {availableCount === 0 && !reading && <p className="bf-feedback">
        {result.queue.length || result.failed.length ? '已读取的记录里暂未找到匹配。' : '没有匹配的产物。'}
      </p>}
      {[...groups].map(([id, group]) => <section className="bf-file-group" key={id} aria-label={sessionLabel(byId.get(id))}>
        <h3>{sessionLabel(byId.get(id))}</h3>
        <ul className="bf-list">{group.map(hit => {
          const key = id + ':' + hit.seq + ':' + hit.index
          const file = { ...hit, ...classifyDelivery(hit.path) }
          return <Delivery key={key} file={file} sessionId={id}
            favorite={favorites.has(favoriteKey(id, hit))} onFavorite={f => toggleFavorite(favoriteKey(id, f))}
            expanded={expanded === key} toggle={() => expand(expanded === key ? '' : key)} />
        })}</ul>
      </section>)}
      {availableCount > visible && <button type="button" onClick={() => show(visible + visibleBatch)}>显示更多匹配</button>}
    </>}
  </section>
}
