import { useEffect, useMemo, useRef, useState } from 'react'
import { favoriteKey, groupBy, initialView, mergeHistoryPage, saveView, sessionLabel, sortDeliveries, toggleType } from './file-events.js'
import { Temporary } from './temporary.jsx'
import { AgentPanel } from './agent-panel.jsx'
import { classifyDelivery, deliveryTypes, filterReadableFiles, isDocumentType } from './file-types.js'
import { Delivery } from './file-row.jsx'
import { CrossSearch } from './cross-search-panel.jsx'
import styles from './files.css'

const panel = 'better-files'
const sections = [['deliveries', '产物'], ['temporary', '临时文件'], ['agents', '其他智能体']]
const fontSizes = { small: '小', standard: '标准', large: '大' }
const fontPreference = 'dsh-better-files.font-size'
const favoritePreference = 'dsh-better-files.favorites.v1'
const deliveryPageSize = 48

function readFavorites() {
  try {
    const raw = JSON.parse(localStorage.getItem(favoritePreference) ?? '[]')
    if (Array.isArray(raw)) return new Set(raw.filter(item => typeof item === 'string'))
  } catch {
    // Favorites fall back to empty when storage is unavailable or corrupt.
  }
  return new Set()
}

function writeFavorites(favorites) {
  try { localStorage.setItem(favoritePreference, JSON.stringify([...favorites])) }
  catch { /* The preference still applies for this session. */ }
}

function readFontSize() {
  try {
    const size = localStorage.getItem(fontPreference)
    if (Object.hasOwn(fontSizes, size)) return size
  } catch {
    // The panel still uses a readable default when storage is unavailable.
  }
  return 'small'
}

export const inject = ['slots', 'layout', 'remote', 'remote.session', 'sessions', 'uiWorkspace']

/** Guide card data for the start page, kept stable and locale-neutral. */
const guideDefinition = {
  id: 'better-files', kind: 'better-files', priority: 'extension',
  title: () => '文件管理',
  guide: [{ id: 'main', order: 30, title: () => '文件管理',
    description: () => '交付产物与临时文件' }],
}

export function apply(ctx) {
  const registered = {
    refreshSessions: () => ctx.sessions.refresh(),
    history: (sessionId, beforeSeq, signal) => ctx.remote.session.page({
      address: { kind: 'session', sessionId }, beforeSeq, maxMessages: 40,
    }, signal),
    openSession: sessionId => ctx.uiWorkspace.openSession(sessionId),
  }
  ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main', key: panel, inject: () => ({ files: registered }),
  }, FileManager))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist', id: panel, order: 0, label: () => '文件管理',
  }, FolderIcon))
  // Start-page guide card. Registered through the slot's deferred inject so it
  // runs once the right sidebar exists; a profile without it simply never fires
  // this callback and the left panel entry above remains available.
  ctx.slots.inject('sidebar.right.pane.tab', () => {
    try {
      const tabs = ctx.get('sidebarRightTabs')
      if (tabs !== undefined) {
        ctx.effect(() => tabs.register({ ...guideDefinition,
          guide: [{ ...guideDefinition.guide[0], icon: FolderIcon }] }), 'better-files: guide card')
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title', key: 'better-files',
        }, () => '文件管理'))
      }
      return ctx.slots.register({
        name: 'sidebar.right.pane.tab', key: 'better-files',
        inject: () => ({ files: registered }),
      }, FileManager)
    } catch {
      return undefined
    }
  })
  ctx.slots.inject('settings.plugins.tab', () => ctx.slots.register({
    name: 'settings.plugins.tab', id: panel, order: 60, label: () => '文件管理',
  }, AboutFiles))
}

/** Settings tab: what the plugin does and where to reach it. */
function AboutFiles() {
  return <div className="bf-override">
    <p>文件管理插件提供交付产物与临时文件两个视图，支持跨会话搜索、收藏、批量移出与恢复。</p>
    <p>入口：左侧栏「文件管理」，或开始页的「文件管理」卡片。</p>
    <p>工作区目录树由侧边栏插件单独提供，与本插件并存。</p>
  </div>
}

function FolderIcon({ size }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M3.5 7.5V5.75A1.75 1.75 0 0 1 5.25 4h4.5l2 2h6.99a1.76 1.76 0 0 1 1.76 1.76v10.49A1.75 1.75 0 0 1 18.75 20H5.25a1.75 1.75 0 0 1-1.75-1.75V7.5h17" strokeLinejoin="round" />
  </svg>
}

const sessionDate = new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })

function SessionPicker({ sessions, selected, select }) {
  return <aside className="bf-sessions" aria-label="来源会话">
    <label className="bf-session-select">来源会话<select value={selected} onChange={event => select(event.target.value)}>
      {sessions.map(session => <option key={session.id} value={session.id}>{sessionLabel(session)}</option>)}
    </select></label>
    <div className="bf-session-rail">
      <h2>来源会话</h2>
      <ul>{sessions.map(session => <li key={session.id}>
        <button type="button" aria-pressed={session.id === selected} onClick={() => select(session.id)} title={sessionLabel(session)}>
          <strong>{sessionLabel(session)}</strong>
          <small>{session.updatedAt > 0 ? sessionDate.format(session.updatedAt) : ''}</small>
        </button>
      </li>)}</ul>
    </div>
  </aside>
}

function FileManager({ files, useSessions }) {
  const [section, setSection] = useState('deliveries')
  const [chosen, select] = useState('')
  const [crossSearch, showCrossSearch] = useState(false)
  const [fontSize, setFontSize] = useState(readFontSize)
  const cache = useRef(new Map()).current
  const tempCache = useRef(null)
  const agentCache = useRef(null)
  const deliveryViews = useRef(new Map())
  const [favorites, setFavorites] = useState(readFavorites)
  const catalog = useSessions(state => state)
  const sessions = useMemo(() => catalog.ids
    .map(id => catalog.byId[id])
    .filter(Boolean)
    .sort((left, right) => Number(left.blank) - Number(right.blank) || right.updatedAt - left.updatedAt),
  [catalog])
  const selected = sessions.find(session => session.id === chosen) ?? sessions[0]

  function updateFontSize(size) {
    setFontSize(size)
    try { localStorage.setItem(fontPreference, size) }
    catch { /* The preference still applies until this panel reloads. */ }
  }

  function toggleFavorite(key) {
    setFavorites(previous => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      writeFavorites(next)
      return next
    })
  }

  return <section className="better-files" aria-label="Better Files" data-font-size={fontSize}>
    <style>{styles}</style>
    <header className="bf-header">
      <h1>文件管理</h1>
      <nav aria-label="文件分类">{sections.map(([kind, label]) =>
        <button type="button" key={kind} aria-pressed={section === kind} onClick={() => { setSection(kind); showCrossSearch(false) }}>{label}</button>)}</nav>
      <div className="bf-header-end">
        <a className="bf-feedback-link" href="https://github.com/leitingol/dsh-better-files/issues/new" target="_blank" rel="noopener noreferrer"
          title="报告问题或提出建议（在新窗口打开）">反馈</a>
        <label className="bf-font-setting">字号
          <select value={fontSize} onChange={event => updateFontSize(event.target.value)}>
            {Object.entries(fontSizes).map(([size, label]) => <option key={size} value={size}>{label}</option>)}
          </select>
        </label>
      </div>
    </header>
    {section === 'agents' ? <AgentPanel cache={agentCache} />
      : section === 'temporary' ? <Temporary cache={tempCache} />
      : crossSearch ? <CrossSearch sessions={sessions} files={files} favorites={favorites} toggleFavorite={toggleFavorite} onBack={() => showCrossSearch(false)} />
      : !selected ? <div className="bf-empty" role="status">
        <p>{catalog.phase === 'pending' ? '正在读取会话…' : '有会话交付文件后，可以在这里查看产物。'}</p>
        <button type="button" onClick={() => void files.refreshSessions()}>重新读取会话</button>
      </div>
        : <div className="bf-layout">
          <SessionPicker sessions={sessions} selected={selected.id} select={select} />
          <SessionFiles key={selected.id} session={selected} files={files} cache={cache} savedViews={deliveryViews}
            favorites={favorites} toggleFavorite={toggleFavorite} onCrossSearch={() => showCrossSearch(true)} />
        </div>}
  </section>
}


function SessionFiles({ session, files, cache, savedViews, favorites, toggleFavorite, onCrossSearch }) {
  const { id: sessionId } = session
  const [history, setHistory] = useState(() => cache.get(sessionId) ?? null)
  const [request, load] = useState(() => cache.has(sessionId) ? null : {})
  const [error, setError] = useState(false)
  const [view, setView] = useState(() => initialView(savedViews.current, sessionId))
  const { query, types, sort, favoriteOnly } = view
  const panelRef = useRef(null)
  const [expanded, expand] = useState('')
  useEffect(() => {
    if (request === null) return
    const scope = new AbortController()
    files.history(sessionId, request.before, scope.signal).then(result => {
      if (scope.signal.aborted) return
      if (!result.ok) throw new Error('History unavailable')
      const next = mergeHistoryPage(cache.get(sessionId) ?? null, result.value, request.before)
      cache.delete(sessionId)
      cache.set(sessionId, next)
      if (cache.size > 8) cache.delete(cache.keys().next().value)
      setHistory(next)
      load(null)
    }).catch(() => {
      if (!scope.signal.aborted) setError(true)
    })
    return () => scope.abort()
  }, [cache, files, request, sessionId])

  function requestPage(before) {
    setError(false)
    load({ before })
  }

  const pending = request !== null && !error
  const deliveries = useMemo(() => filterReadableFiles((history?.deliveries ?? []).map(file =>
    ({ ...file, ...classifyDelivery(file.path), key: file.seq + ':' + file.index }))), [history])
  const byType = useMemo(() => groupBy(deliveries, file => file.type), [deliveries])
  const documentCount = Object.keys(deliveryTypes).filter(isDocumentType).reduce((sum, id) => sum + (byType.get(id)?.length ?? 0), 0)
  const otherCount = deliveries.length - documentCount
  const normalized = query.trim().toLowerCase()
  const activeTypes = (types ?? []).filter(id => byType.has(id))
  const matching = useMemo(() => sortDeliveries(deliveries.filter(file =>
    (activeTypes.length === 0 || activeTypes.includes(file.type)) &&
    (!favoriteOnly || favorites.has(favoriteKey(sessionId, file))) &&
    (!normalized || [file.path, file.description].some(text => text.toLowerCase().includes(normalized)))), sort),
  [deliveries, types, favoriteOnly, favorites, sessionId, normalized, sort])
  const pages = Math.max(1, Math.ceil(matching.length / deliveryPageSize))
  const page = Math.min(view.page, pages - 1)
  const visibleGroups = groupBy(matching.slice(page * deliveryPageSize, (page + 1) * deliveryPageSize), file => file.type)

  function updateView(changes) {
    const next = saveView(savedViews.current, { ...view, ...changes })
    setView(next)
    expand('')
    panelRef.current?.scrollTo({ top: 0 })
  }

  return <section ref={panelRef} className="bf-results" aria-label="交付产物" aria-busy={pending}>
    <header className="bf-results-heading">
      <div><h2 title={sessionLabel(session)}>{sessionLabel(session)}</h2>
        {history && <small>文档 {documentCount} · 代码与其他 {otherCount}{history.hasMore ? ' · 还有更早记录' : ''}</small>}
      </div>
      <div className="bf-actions">
        <button type="button" disabled={pending} onClick={() => requestPage()}>{pending && request.before === undefined ? '读取中…' : '刷新'}</button>
        <button type="button" onClick={() => files.openSession(sessionId)}>回到会话</button>
      </div>
    </header>
    {deliveries.length > 0 && <>
      <div className="bf-category-tabs" role="group" aria-label="产物类型">
        <button type="button" aria-pressed={activeTypes.length === 0} onClick={() => updateView({ types: [], page: 0 })}>全部 <span>{deliveries.length}</span></button>
        {Object.entries(deliveryTypes).filter(([id]) => byType.has(id)).map(([id, label]) => (
          <button type="button" key={id} data-document={isDocumentType(id) ? 'true' : 'false'}
            aria-pressed={activeTypes.includes(id)}
            onClick={() => updateView({ types: toggleType(activeTypes, id), page: 0 })}>
            {label} <span>{byType.get(id).length}</span>
          </button>
        ))}
      </div>
    </>}
    <div className="bf-search bf-search-controls">
      <input type="search" aria-label="搜索已加载的产物" placeholder="搜索文件名或说明" value={query} onChange={event => updateView({ query: event.target.value, page: 0 })} />
      <button type="button" aria-pressed={favoriteOnly} onClick={() => updateView({ favoriteOnly: !favoriteOnly, page: 0 })}>★ 只看收藏</button>
      <select aria-label="排序方式" value={sort} onChange={event => updateView({ sort: event.target.value, page: 0 })}>
        <option value="seq">按交付时间</option>
        <option value="name">按文件名</option>
        <option value="type">按类型</option>
      </select>
      <button type="button" onClick={onCrossSearch}>跨会话搜索</button>
    </div>
    {history === null && pending && <div className="bf-skeleton" role="status">
      <span>正在读取文件记录…</span><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
    </div>}
    {error && <div className="bf-feedback" role="alert">读取文件记录失败。 <button type="button" onClick={() => requestPage(request.before)}>重试</button></div>}
    {history && matching.length === 0 && <p className="bf-feedback" role="status">
      {deliveries.length > 0 ? '已加载的产物里没有匹配的文件。' : '已读取的记录中没有交付产物。'}
    </p>}
    {pages > 1 && <nav className="bf-list-pagination" aria-label="产物分页">
      <button type="button" disabled={page === 0} onClick={() => updateView({ page: page - 1 })}>上一页</button>
      <span role="status">第 {page + 1}／{pages} 页 · {matching.length} 个{activeTypes.length || normalized || favoriteOnly ? '匹配' : '产物'}</span>
      <button type="button" disabled={page === pages - 1} onClick={() => updateView({ page: page + 1 })}>下一页</button>
    </nav>}
    {[...visibleGroups].map(([id, group]) => <section className="bf-file-group" key={id} aria-label={deliveryTypes[id]}>
      <h3>{deliveryTypes[id]} <span>{group.length}</span></h3>
      <ul className="bf-list">{group.map(file => <Delivery key={file.key} file={file} sessionId={sessionId}
        favorite={favorites.has(favoriteKey(sessionId, file))} onFavorite={f => toggleFavorite(favoriteKey(sessionId, f))}
        expanded={expanded === file.key} toggle={() => expand(expanded === file.key ? '' : file.key)} />)}</ul>
    </section>)}
    {history?.hasMore && <footer className="bf-history-footer">
      <button type="button" disabled={pending} onClick={() => requestPage(history.oldest)}>
        {pending && request.before !== undefined ? '正在加载更早记录…' : '加载更早记录'}
      </button>
    </footer>}
  </section>
}
