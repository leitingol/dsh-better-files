import { useEffect, useMemo, useRef, useState } from 'react'
import { FileRow } from './file-row.jsx'
import { scratchAgeLabel, summarizeMoveResult, summarizeTemporary, temporaryTypes } from './file-types.js'

const labels = { shared: '共享目录', protected: '受保护', eligible: '可移出', recovery: '待恢复' }
const sizeFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' })
const pageSize = 24
const shortcutStatuses = ['eligible', 'recovery']
const icons = { document: '文', drag: '拖', workspace: '工', desktop: '具', other: '其' }

function formatSize(bytes) {
  if (bytes < 1024) return sizeFormat.format(bytes) + ' B'
  const units = ['KB', 'MB', 'GB', 'TB']
  let unit = 0
  let value = bytes / 1024
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return sizeFormat.format(value) + ' ' + units[unit]
}

async function tempRequest(body, signal) {
  const options = body ? {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
  } : { signal, cache: 'no-store' }
  const response = await fetch('api/better-files/temp', options)
  if (!response.ok) {
    let detail
    try { detail = await response.json() }
    catch { /* A non-JSON error still gets a generic message. */ }
    const messages = {
      403: '当前账号没有权限查看临时文件。',
      422: detail?.message ?? '临时文件管理请求失败，请检查当前环境。',
      409: '目录已变动，请重新扫描。',
    }
    throw new Error(messages[response.status] ?? '临时文件管理请求失败，请重试。')
  }
  return response.json()
}

function StorageOverview({ total, count, partial }) {
  return <section className="bf-storage" aria-label="临时文件占用概览">
    <div className="bf-storage-total">
      <h3>{partial ? '已统计占用' : '已识别占用'}</h3>
      <strong>{formatSize(total)}</strong>
      <p>{count} 个目录</p>
    </div>
  </section>
}

export function Temporary({ cache }) {
  const [snapshot, setSnapshot] = useState(cache.current)
  const [revision, rescan] = useState(0)
  const [loading, setLoading] = useState(cache.current === null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [expanded, expand] = useState('')
  const [sort, setSort] = useState('size')
  const [limit, setLimit] = useState(pageSize)
  const [selected, setSelected] = useState(() => new Set())
  const [confirm, setConfirm] = useState(null)
  const dialog = useRef(null)

  useEffect(() => {
    if (revision === 0 && cache.current !== null) return
    const scope = new AbortController()
    setLoading(true)
    setError('')
    tempRequest(undefined, scope.signal).then(result => {
      if (scope.signal.aborted) return
      cache.current = result
      setSnapshot(result)
    }).catch(error => {
      if (!scope.signal.aborted) setError(error.message)
    }).finally(() => {
      if (!scope.signal.aborted) setLoading(false)
    })
    return () => scope.abort()
  }, [cache, revision])

  useEffect(() => {
    if (confirm && !dialog.current.open) dialog.current.showModal()
    if (!confirm && dialog.current.open) dialog.current.close()
  }, [confirm])

  const { entries, total, actions } = useMemo(() => summarizeTemporary(snapshot?.items ?? []), [snapshot])
  const normalized = query.trim().toLowerCase()
  const matching = useMemo(() => entries.filter(item =>
    (!filter || filter === item.status) &&
    (!normalized || item.path.toLowerCase().includes(normalized) || temporaryTypes[item.type].includes(normalized)))
    .sort((a, b) => (sort === 'time' ? b.modifiedAt - a.modifiedAt : b.bytes - a.bytes) || a.path.localeCompare(b.path)),
  [entries, filter, normalized, sort])

  function resetList() {
    expand('')
    setLimit(pageSize)
    setSelected(new Set())
  }

  function showStatus(status) {
    setQuery('')
    setFilter(status)
    resetList()
  }

  function refresh() {
    setLoading(true)
    rescan(previous => previous + 1)
  }

  const movable = item => item.status === 'eligible' || item.status === 'recovery'
  const selectable = matching.filter(movable)
  const selectedItems = entries.filter(item => selected.has(item.id) && movable(item))
  const allVisibleSelected = selectable.length > 0 && selectable.every(item => selected.has(item.id))

  function toggleSelect(id) {
    setSelected(previous => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else if (next.size < 50) next.add(id)
      return next
    })
  }

  function toggleAllVisible() {
    setSelected(previous => {
      const next = new Set(previous)
      if (allVisibleSelected) selectable.forEach(item => next.delete(item.id))
      else selectable.forEach(item => { if (next.size < 50) next.add(item.id) })
      return next
    })
  }

  function clearSelection() {
    setSelected(new Set())
  }

  async function run(action, items) {
    setConfirm(null)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const ids = items.map(item => item.id)
      const result = await tempRequest({ action, ids })
      if (action === 'reveal') return
      const summary = summarizeMoveResult(result.results, action)
      setNotice(summary.message)
      if (summary.moved) {
        cache.current = null
        clearSelection()
      }
      refresh()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function copy(item) {
    try {
      await navigator.clipboard.writeText(item.path)
      setNotice('已复制目录路径。')
    } catch {
      setNotice('无法复制路径，可在文件资源管理器中定位。')
    }
  }

  return <section className="bf-temporary" aria-label="临时文件管理" aria-busy={loading || busy}>
    <header className="bf-results-heading">
      <div><h2>临时文件</h2>
        {snapshot && <small>上次扫描 {dateFormat.format(snapshot.scannedAt)}</small>}
      </div>
      <button type="button" disabled={loading || busy} onClick={() => { setNotice(''); refresh() }}>{loading ? '扫描中…' : '重新扫描'}</button>
    </header>
    {entries.length > 0 && <StorageOverview total={total} count={entries.length} partial={snapshot.partial} />}
    {snapshot && <div className="bf-status-shortcuts" role="group" aria-label="临时目录快捷筛选">
      {shortcutStatuses.map(status => (
        <button type="button" key={status} aria-pressed={filter === status}
          onClick={() => showStatus(filter === status && !normalized ? '' : status)}>
          <strong>{labels[status]}</strong>
          <span>{actions[status].count} 个{actions[status].count > 0 ? ' · ' + (snapshot.partial ? '≥ ' : '') + formatSize(actions[status].bytes) : ''}</span>
        </button>
      ))}
    </div>}
    {snapshot && !snapshot.managed && <p className="bf-temp-hint">未检测到桌面配置目录，本次仅统计系统共享临时目录。可移出与待恢复目录需要桌面配置目录才能识别。</p>}
    {snapshot?.partial && <p className="bf-temp-hint">扫描达到上限或部分位置不可读，统计可能偏低。</p>}
    {entries.length > 0 && <div className="bf-directory-toolbar">
      <div className="bf-directory-title">
        <h3>{labels[filter] ?? '目录明细'}</h3>
        <span>{matching.length} 个</span>
      </div>
      {selectable.length > 0 && <div className="bf-batch-bar" role="group" aria-label="批量操作">
        <label><input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} disabled={busy || loading} /> 全选可见</label>
        {selectedItems.length > 0 && <>
          <span>已选 {selectedItems.length}</span>
          <button type="button" disabled={busy || loading || !selectedItems.some(item => item.status === 'eligible')}
            onClick={() => setConfirm({ action: 'recover', items: selectedItems.filter(item => item.status === 'eligible') })}>批量移出</button>
          <button type="button" disabled={busy || loading || !selectedItems.some(item => item.status === 'recovery')}
            onClick={() => setConfirm({ action: 'restore', items: selectedItems.filter(item => item.status === 'recovery') })}>批量恢复</button>
          <button type="button" onClick={clearSelection}>清空</button>
        </>}
      </div>}
      <div className="bf-temp-filters">
        <input type="search" aria-label="搜索临时目录" placeholder="搜索目录" value={query} onChange={event => { setQuery(event.target.value); resetList() }} />
        <select aria-label="按状态筛选" value={filter} onChange={event => { setFilter(event.target.value); resetList() }}>
          <option value="">全部状态</option>
          {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select aria-label="排序方式" value={sort} onChange={event => { setSort(event.target.value); resetList() }}>
          <option value="size">按占用排序</option>
          <option value="time">按修改时间</option>
        </select>
      </div>
    </div>}
    {notice && <p className="bf-temp-hint" role="status">{notice}</p>}
    {error && <p className="bf-feedback" role="alert">{error}</p>}
    {!snapshot && loading && <div className="bf-skeleton" role="status"><span>正在扫描临时目录…</span><i aria-hidden="true" /><i aria-hidden="true" /></div>}
    {snapshot && matching.length === 0 && <div className="bf-feedback">
      <p role="status">{!normalized && filter === 'eligible' ? '当前没有可移出的临时目录。'
        : !normalized && filter === 'recovery' ? '当前没有待恢复的临时目录。'
          : entries.length ? '没有匹配的临时目录。' : '没有找到可识别的 DSH 临时目录。'}</p>
      {(filter || normalized) && <button type="button" onClick={() => showStatus('')}>查看全部目录</button>}
    </div>}
    <ul className="bf-list">{matching.slice(0, limit).map(item => <FileRow key={item.id} title={temporaryTypes[item.type] + ' · ' + item.name.slice(-6)}
      icon={icons[item.type]} type={item.type}
      meta={labels[item.status] + ' · ' + item.files + ' 个文件' + (item.status === 'shared' ? ' · ' + scratchAgeLabel(item.modifiedAt) : '')}
      value={(item.partial ? '≥ ' : '') + formatSize(item.bytes)}
      expanded={expanded === item.id} toggle={() => expand(expanded === item.id ? '' : item.id)}
      select={movable(item) ? <input type="checkbox" aria-label={'选择 ' + item.name} checked={selected.has(item.id)} onChange={() => toggleSelect(item.id)} disabled={busy || loading} /> : undefined}>
      <p className="bf-detail-path">{item.path}</p>
      {item.modifiedAt > 0 && <p className="bf-temp-hint">修改于 {dateFormat.format(item.modifiedAt)}</p>}
      {item.status === 'shared' && <p className="bf-temp-hint">{scratchAgeLabel(item.modifiedAt) === '已闲置 7 天以上'
        ? '共享目录，仅查看和定位；已长期未变动，可按需手动清理。'
        : '共享目录，仅查看和定位；近期仍有变动，可能正在使用。'}</p>}
      <div className="bf-actions">
        <button type="button" disabled={busy || loading} aria-label={'定位 ' + item.name} onClick={() => void run('reveal', item)}>定位</button>
        <button type="button" aria-label={'复制路径 ' + item.name} onClick={() => void copy(item)}>复制路径</button>
        {item.status === 'eligible' && <button type="button" disabled={busy || loading} onClick={() => setConfirm({ action: 'recover', items: [item] })}>移入待恢复区</button>}
        {item.status === 'recovery' && <button type="button" disabled={busy || loading} onClick={() => setConfirm({ action: 'restore', items: [item] })}>恢复</button>}
      </div>
    </FileRow>)}</ul>
    {matching.length > limit && <footer className="bf-history-footer">
      <button type="button" onClick={() => setLimit(previous => previous + pageSize)}>显示更多目录（{limit} / {matching.length}）</button>
    </footer>}
    <dialog className="bf-temp-dialog" ref={dialog} onCancel={() => setConfirm(null)} aria-labelledby="bf-temp-dialog-title">
      {confirm && <>
        <h2 id="bf-temp-dialog-title">{confirm.action === 'recover' ? '移入待恢复区' : '恢复临时目录'}</h2>
        {confirm.items.length === 1 && <p>{confirm.items[0].name}</p>}
        {confirm.items.length > 1 && <p>共 {confirm.items.length} 个目录 · 合计 {formatSize(confirm.items.reduce((sum, item) => sum + item.bytes, 0))}</p>}
        <p>{confirm.action === 'recover' ? '可以在待恢复区还原目录。移动后仍占用原磁盘空间。' : '目录将返回原位置。'}</p>
        <div className="bf-actions">
          <button type="button" autoFocus onClick={() => setConfirm(null)}>取消</button>
          <button type="button" onClick={() => void run(confirm.action, confirm.items)}>确认</button>
        </div>
      </>}
    </dialog>
  </section>
}
