import { useId, useState } from 'react'
import { fileRoute } from './file-events.js'

export function FileRow({ title, icon, type, meta, value, expanded, toggle, children, select }) {
  const detailId = useId()
  return <li className="bf-file-row">
    {select && <div className="bf-file-select">{select}</div>}
    <button className="bf-file-summary" type="button" aria-expanded={expanded} aria-controls={detailId} onClick={toggle}>
      <span className="bf-type-icon" data-type={type} aria-hidden="true">{icon}</span>
      <span className="bf-file-title"><strong title={title}>{title}</strong>{meta && <small>{meta}</small>}</span>
      {value && <span className="bf-file-value">{value}</span>}
      <span className="bf-chevron" aria-hidden="true" />
    </button>
    <div id={detailId} className="bf-file-detail" hidden={!expanded}>{expanded && children}</div>
  </li>
}

export function Delivery({ file, sessionId, expanded, toggle, favorite, onFavorite }) {
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  async function run(action) {
    setPending(true)
    setStatus('')
    try {
      const response = await fetch(fileRoute('api/present.open', sessionId, file.seq, { index: file.index, action }), { method: 'POST' })
      if (!response.ok) setStatus(response.status === 422 ? '当前桌面无法打开此文件。' : '无法访问文件，可能已移动或删除。')
    } catch {
      setStatus('文件操作失败。')
    } finally {
      setPending(false)
    }
  }
  return <FileRow title={file.name} icon={file.extension} type={file.type} meta={'第 ' + file.turn + ' 轮'} expanded={expanded} toggle={toggle}>
    {file.description && <p>{file.description}</p>}
    <p className="bf-detail-path">{file.path}</p>
    {status && <p role="alert">{status}</p>}
    <div className="bf-actions">
      <button type="button" disabled={pending} aria-label={'打开 ' + file.name} onClick={() => void run('open')}>打开</button>
      <button type="button" disabled={pending} aria-label={'定位 ' + file.name} onClick={() => void run('reveal')}>定位</button>
      {onFavorite && <button type="button" aria-pressed={favorite} aria-label={favorite ? '取消收藏 ' + file.name : '收藏 ' + file.name}
        onClick={() => onFavorite(file)}>{favorite ? '★ 已收藏' : '☆ 收藏'}</button>}
    </div>
  </FileRow>
}
