import { useEffect, useRef, useState } from 'react'
import { FileRow } from './file-row.jsx'
import { classifyAgentScratch } from './file-types.js'

/**
 * Older Host snapshots have byAgent but no byPurpose/emptyCount and no
 * per-item purpose. Derive them here so the renderer stays compatible across
 * a plugin upgrade before the Host process restarts.
 */
function normalizeSnapshot(snapshot) {
  if (!snapshot) return snapshot
  const items = (snapshot.items ?? []).map(item => {
    const derived = classifyAgentScratch(item.name ?? '')
    const empty = item.empty ?? (item.bytes === 0 && item.files === 0)
    const dupCount = item.dupCount ?? 0
    return {
      ...item,
      agent: item.agent ?? derived.agent,
      purpose: item.purpose ?? derived.purpose,
      empty,
      dupCount,
      advice: item.advice ?? (empty ? 'empty' : dupCount > 1 ? 'duplicate' : item.files > 0 ? 'unique' : 'unknown'),
    }
  })
  const byPurpose = snapshot.byPurpose ?? (() => {
    const groups = {}
    for (const item of items) {
      const key = item.agent + ':' + item.purpose
      const group = groups[key] ??= { agent: item.agent, purpose: item.purpose, count: 0, bytes: 0, empty: 0 }
      group.count++
      group.bytes += item.bytes
      if (item.empty) group.empty++
    }
    return Object.values(groups).sort((a, b) => b.bytes - a.bytes)
  })()
  const byAdvice = snapshot.byAdvice ?? items.reduce((result, item) => {
    result[item.advice] = (result[item.advice] ?? 0) + 1
    return result
  }, {})
  return {
    ...snapshot,
    items,
    byPurpose,
    byAdvice,
    emptyCount: snapshot.emptyCount ?? items.filter(item => item.empty).length,
  }
}

const sizeFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'short', timeStyle: 'short' })

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++ }
  return sizeFormat.format(value) + ' ' + units[unit]
}

const MARK_PREFERENCE = 'dsh-better-files.agent-marks.v1'
const MARK_OPTIONS = ['', '可删', '需确认', '保留']
const ADVICE_LABELS = {
  empty: '空壳',
  duplicate: '内容重复',
  unique: '独立内容',
  unknown: '未知',
}
const ADVICE_HINT = {
  empty: '空壳（无文件），可直接删除',
  duplicate: '与其他目录内容相同，确认后删；保留一份即可',
  unique: '内容独立，需确认用途后再决定',
  unknown: '无法判定，请自行查看',
}

function readMarks() {
  try {
    const raw = localStorage.getItem(MARK_PREFERENCE)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function writeMarks(marks) {
  try { localStorage.setItem(MARK_PREFERENCE, JSON.stringify(marks)) }
  catch { /* marks still apply for this session */ }
}

/** Structured text for one directory, ready to paste to another agent. */
function describeItem(item, mark) {
  const parts = [
    `- 名称: ${item.name}`,
    `  分类: ${item.agent} · ${item.purpose}`,
    `  路径: ${item.path}`,
    `  占用: ${formatSize(item.bytes)} · 文件数: ${item.files}${item.empty ? '（空壳）' : ''}`,
    `  修改时间: ${item.modifiedAt ? new Date(item.modifiedAt).toLocaleString('zh-CN') : '未知'}`,
    `  清理建议: ${ADVICE_HINT[item.advice] ?? ADVICE_HINT.unknown}${item.dupCount > 1 ? `（相同副本 ${item.dupCount} 份）` : ''}`,
  ]
  if (mark) parts.push(`  我的标记: ${mark}`)
  return parts.join('\n')
}

/** Copy-ready block for a batch of directories. */
function describeBatch(items, marks, scope) {
  const lines = [
    `# 其他智能体临时目录（${scope}）`,
    `共 ${items.length} 个目录 · 总占用 ${formatSize(items.reduce((sum, item) => sum + item.bytes, 0))}`,
    '',
  ]
  for (const item of items) lines.push(describeItem(item, marks[item.id]), '')
  lines.push('---', '由 Better Files 插件复制，仅供清理决策参考。')
  return lines.join('\n')
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

async function agentRequest(signal) {
  const response = await fetch('api/better-files/agents', { signal, cache: 'no-store' })
  if (!response.ok) {
    let detail
    try { detail = await response.json() }
    catch { /* non-JSON error still gets a generic message */ }
    throw new Error(detail?.message ?? '读取其他智能体目录失败，请重试。')
  }
  return response.json().then(normalizeSnapshot)
}

/** AI audit marks written by DSH's assistant (null = old Host / no route). */
async function auditStatus(signal) {
  try {
    const response = await fetch('api/better-files/audit', { signal, cache: 'no-store' })
    if (!response.ok) return null
    const data = await response.json()
    return data?.marks ? data : null
  } catch {
    return null
  }
}

/** Whether the running Host registered the AI tools (null = old Host / no route). */
async function diagnosticStatus(signal) {
  try {
    const response = await fetch('api/better-files/diagnostics', { signal, cache: 'no-store' })
    if (!response.ok) return null
    const data = await response.json()
    return data?.tools ?? null
  } catch {
    return null
  }
}

/** Build a shareable Markdown report for asking another agent about cleanup. */
function buildReport(snapshot) {
  const lines = [
    '# 其他智能体临时目录扫描报告',
    '',
    `- 扫描时间：${new Date(snapshot.scannedAt).toLocaleString('zh-CN')}`,
    `- 目录总数：${snapshot.items.length}（其中空壳 ${snapshot.emptyCount} 个）`,
    `- 总占用：${formatSize(snapshot.total)}`,
    `- 扫描完整性：${snapshot.partial ? '部分（达到上限或部分不可读）' : '完整'}`,
    '',
    '## 可删性判断参考',
    '',
    '以下为插件按前缀与内容给出的**初步判断**，请自行核实后再决定是否删除。',
    '本插件不执行任何删除。',
    '',
    `**快速结论**：${snapshot.byAdvice?.empty ?? snapshot.emptyCount} 个空壳（0 文件）可直接删除；`
    + `${snapshot.byAdvice?.duplicate ?? 0} 个目录内容与其他目录重复（保留一份即可）；`
    + `${snapshot.byAdvice?.unique ?? 0} 个为独立内容，需确认用途后再决定。`,
    '',
    '内容重复通过文件内容的 SHA-256 判断：相同哈希表示文件字节完全一致。',
    '',
    '| 类别 | 数量 | 占用 | 删除建议 |',
    '| --- | ---: | ---: | --- |',
  ]
  const advice = {
    '产物溢出': '明确临时产物，通常可删',
    '对话产物': '对话临时产物，确认无需追溯后可删',
    '更新缓存': '更新残留，通常可删',
    '运行时产物': '运行时产物，确认程序已退出后可删',
    '索引缓存': '索引缓存，无文件则可直接删；程序会重建',
    '剪贴板暂存': '剪贴板临时文件，通常可删',
    '草稿区': '草稿临时数据，确认后删',
  }
  for (const group of snapshot.byPurpose) {
    const note = group.empty === group.count
      ? '全部为空壳（0 文件），可直接删除'
      : group.empty > 0
        ? `${advice[group.purpose] ?? '需确认用途'}；其中 ${group.empty} 个空壳可直接删`
        : advice[group.purpose] ?? '需确认用途后决定'
    lines.push(`| ${group.agent} · ${group.purpose} | ${group.count} | ${formatSize(group.bytes)} | ${note} |`)
  }
  lines.push('', '## 已排除的目录（含用户数据，不展示路径）', '', `- 共 ${snapshot.excluded.length} 个`, '')
  lines.push('## 完整目录清单', '', '| 智能体 | 用途 | 目录名 | 文件数 | 占用 | 修改时间 | 路径 |', '| --- | --- | --- | ---: | ---: | --- | --- |')
  for (const item of snapshot.items) {
    lines.push(`| ${item.agent} | ${item.purpose} | ${item.name} | ${item.files} | ${formatSize(item.bytes)} | ${item.modifiedAt ? new Date(item.modifiedAt).toLocaleString('zh-CN') : '未知'} | \`${item.path}\` |`)
  }
  lines.push('', '---', '', '报告由 Better Files 插件生成，仅作清理决策参考。')
  return lines.join('\n')
}

function exportReport(snapshot, setNotice) {
  try {
    const blob = new Blob([buildReport(snapshot)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `其他智能体临时目录报告-${new Date().toISOString().slice(0, 10)}.md`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice('报告已导出为 Markdown 文件。')
  } catch {
    setNotice('导出失败，请重试。')
  }
}

/** Read-only view of scratch left by other coding agents. Never offers delete. */
export function AgentPanel({ cache }) {
  const [snapshot, setSnapshot] = useState(() => normalizeSnapshot(cache.current))
  const [loading, setLoading] = useState(() => cache.current === null)
  const [error, setError] = useState('')
  const [revision, rescan] = useState(0)
  const [expanded, expand] = useState('')
  const [notice, setNotice] = useState('')
  const [marks, setMarks] = useState(readMarks)
  const [selectedGroups, setSelectedGroups] = useState([])
  const [aiTools, setAiTools] = useState(undefined)
  const [aiAudit, setAiAudit] = useState(null)

  useEffect(() => {
    if (revision === 0 && cache.current !== null) return
    const scope = new AbortController()
    setLoading(true)
    setError('')
    agentRequest(scope.signal).then(result => {
      if (scope.signal.aborted) return
      cache.current = result
      setSnapshot(normalizeSnapshot(result))
    }).catch(err => {
      if (!scope.signal.aborted) setError(err.message)
    }).finally(() => {
      if (!scope.signal.aborted) setLoading(false)
    })
    diagnosticStatus(scope.signal).then(status => {
      if (!scope.signal.aborted) setAiTools(status)
    }).catch(() => {})
    auditStatus(scope.signal).then(status => {
      if (!scope.signal.aborted) setAiAudit(status)
    }).catch(() => {})
    return () => scope.abort()
  }, [cache, revision])

  function markItem(id, mark) {
    setMarks(previous => {
      const next = { ...previous }
      if (mark) next[id] = mark
      else delete next[id]
      writeMarks(next)
      return next
    })
  }

  const allItems = snapshot?.items ?? []
  const groupKey = item => item.agent + ':' + item.purpose
  const availableGroups = snapshot?.byPurpose ?? []
  const activeGroups = selectedGroups.filter(key => availableGroups.some(group => groupKey(group) === key))
  const items = activeGroups.length === 0 ? allItems
    : allItems.filter(item => activeGroups.includes(groupKey(item)))

  async function copyBatch() {
    const scope = activeGroups.length === 0 ? '全部目录'
      : activeGroups.map(key => {
        const group = availableGroups.find(g => groupKey(g) === key)
        return group ? `${group.agent} · ${group.purpose}` : key
      }).join('、')
    const ok = await copyText(describeBatch(items, marks, scope))
    setNotice(ok ? `已复制 ${items.length} 个目录的信息，可直接粘贴给智能体。` : '复制失败，请重试。')
  }

  async function copyOne(item) {
    const ok = await copyText(describeItem(item, marks[item.id]))
    setNotice(ok ? '已复制该目录的完整信息。' : '复制失败，请重试。')
  }

  return <section className="bf-results bf-agent-panel" aria-label="其他智能体临时目录" aria-busy={loading}>
    <header className="bf-results-heading">
      <div><h2>其他智能体临时目录</h2>
        <small>只读扫描 · 本插件不删除这些目录</small>
      </div>
      <div className="bf-actions">
        <button type="button" disabled={loading || !snapshot || items.length === 0} onClick={() => void copyBatch()}>复制当前筛选</button>
        <button type="button" disabled={loading || !snapshot} onClick={() => exportReport(snapshot, setNotice)}>导出报告</button>
        <button type="button" disabled={loading} onClick={() => { setNotice(''); rescan(previous => previous + 1) }}>{loading ? '扫描中…' : '重新扫描'}</button>
      </div>
    </header>

    <p className="bf-temp-hint">按前缀识别其他智能体产生的临时数据；含会话、登录或配置数据的目录已排除。本页只读，不提供删除。</p>
    {aiAudit?.note && <p className="bf-temp-hint">AI 复核说明：{aiAudit.note}</p>}
    {aiTools !== undefined && <p className="bf-temp-hint" role="status">
      AI 工具状态：{aiTools === null ? '诊断接口不可用——当前 Host 是旧进程，请重启启明星后工具才会生效。'
        : aiTools.registered ? `已注册 ${aiTools.names.join('、')}，可在会话中让 AI 扫描临时文件。`
          : `未注册${aiTools.error ? '（' + aiTools.error + '）' : ''}。`}
    </p>}

    {snapshot && <div className="bf-storage" aria-label="其他智能体占用概览">
      <div className="bf-storage-total">
        <h3>可查看占用</h3>
        <strong>{formatSize(snapshot.total)}</strong>
        <p>{items.length} 个目录 · 空壳 {snapshot.byAdvice?.empty ?? snapshot.emptyCount} 个 · 内容重复 {snapshot.byAdvice?.duplicate ?? 0} 个{snapshot.partial ? ' · 部分未统计' : ''}</p>
      </div>
    </div>}

    {snapshot && availableGroups.length > 0 && <div className="bf-agent-groups" role="group" aria-label="按用途筛选">
      <button type="button" className="bf-agent-chip" aria-pressed={activeGroups.length === 0}
        onClick={() => setSelectedGroups([])}>全部 <span>{allItems.length}</span></button>
      {availableGroups.map(group => {
        const key = groupKey(group)
        return <button type="button" key={key} className="bf-agent-chip" aria-pressed={activeGroups.includes(key)}
          onClick={() => setSelectedGroups(previous => previous.includes(key)
            ? previous.filter(value => value !== key) : [...previous, key])}>
          {group.agent} · {group.purpose} · {group.count} 个 · {formatSize(group.bytes)}{group.empty ? ' (空' + group.empty + ')' : ''}
        </button>
      })}
    </div>}
    {activeGroups.length > 0 && <p className="bf-temp-hint">已筛选 {activeGroups.length} 个分类 · {items.length} 个目录，点「复制当前筛选」发给智能体。</p>}

    {error && <p className="bf-feedback" role="alert">{error}</p>}
    {notice && <p className="bf-temp-hint" role="status">{notice}</p>}
    {!snapshot && loading && <div className="bf-skeleton" role="status"><span>正在扫描其他智能体目录…</span><i aria-hidden="true" /><i aria-hidden="true" /></div>}
    {snapshot && items.length === 0 && <p className="bf-feedback" role="status">没有发现其他智能体留下的临时目录。</p>}
    {snapshot && snapshot.excluded.length > 0 && <p className="bf-temp-hint">已排除 {snapshot.excluded.length} 个含用户数据的目录（不展示路径）。</p>}

    <ul className="bf-list">{items.map(item => <FileRow
      key={item.id}
      title={item.name}
      icon="智"
      type="other"
      meta={(marks[item.id] ? '[' + marks[item.id] + '] · ' : '')
        + (aiAudit?.marks?.[item.id] ? '[AI ' + aiAudit.marks[item.id] + '] · ' : '')
        + ADVICE_LABELS[item.advice] + ' · ' + item.purpose
        + (item.dupCount > 1 ? ' · 相同副本 ' + item.dupCount + ' 份' : '')
        + ' · ' + (item.empty ? '无文件' : item.files + ' 个文件')}
      value={formatSize(item.bytes)}
      expanded={expanded === item.id}
      toggle={() => expand(expanded === item.id ? '' : item.id)}>
      <p className="bf-detail-path">{item.path}</p>
      {item.modifiedAt > 0 && <p className="bf-temp-hint">修改于 {dateFormat.format(item.modifiedAt)}</p>}
      {aiAudit?.marks?.[item.id] && <p className="bf-temp-hint">AI 复核标记：{aiAudit.marks[item.id]}（仅供参考，最终由你决定）</p>}
      <p className="bf-temp-hint">清理建议：{ADVICE_HINT[item.advice] ?? ADVICE_HINT.unknown}</p>
      <p className="bf-temp-hint">只读：本插件不删除也不移动其他智能体的目录。</p>
      <label className="bf-agent-mark">我的标记
        <select value={marks[item.id] ?? ''} onChange={event => markItem(item.id, event.target.value)}>
          {MARK_OPTIONS.map(option => <option key={option} value={option}>{option || '未标记'}</option>)}
        </select>
      </label>
      <div className="bf-actions">
        <button type="button" onClick={() => void copyOne(item)}>复制信息</button>
        <button type="button" onClick={() => void copyText(item.path).then(ok => setNotice(ok ? '路径已复制。' : '复制失败。'))}>复制路径</button>
      </div>
    </FileRow>)}</ul>
  </section>
}
