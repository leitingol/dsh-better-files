import { classifyAgentScratch } from './file-types.js'

/** Summarize a read-only agent scan for renderers and AI tools alike. */
export async function agentSnapshot(inventory) {
  const scan = await inventory.scan()
  const candidates = scan.items.filter(item => !item.excluded).map(item => ({
    ...item,
    ...classifyAgentScratch(item.name),
    empty: item.bytes === 0 && item.files === 0,
  }))
  const excluded = scan.items.filter(item => item.excluded)
  // Count identical content across directories so duplicates can be flagged.
  const hashCounts = {}
  for (const item of candidates) {
    if (item.contentHash) hashCounts[item.contentHash] = (hashCounts[item.contentHash] ?? 0) + 1
  }
  for (const item of candidates) {
    item.dupCount = item.contentHash ? hashCounts[item.contentHash] : 0
    item.advice = item.empty ? 'empty'
      : item.dupCount > 1 ? 'duplicate'
        : item.files > 0 ? 'unique' : 'unknown'
  }
  const byAgent = {}
  const byPurpose = {}
  const byAdvice = { empty: 0, duplicate: 0, unique: 0, unknown: 0 }
  for (const item of candidates) {
    byAdvice[item.advice]++
    const agentGroup = byAgent[item.agent] ??= { agent: item.agent, count: 0, bytes: 0, empty: 0 }
    agentGroup.count++
    agentGroup.bytes += item.bytes
    if (item.empty) agentGroup.empty++
    const key = item.agent + ':' + item.purpose
    const purposeGroup = byPurpose[key] ??= { agent: item.agent, purpose: item.purpose, count: 0, bytes: 0, empty: 0 }
    purposeGroup.count++
    purposeGroup.bytes += item.bytes
    if (item.empty) purposeGroup.empty++
  }
  return {
    ...scan,
    items: candidates,
    excluded: excluded.map(item => ({ name: item.name, bytes: item.bytes })),
    byAgent: Object.values(byAgent).sort((a, b) => b.bytes - a.bytes),
    byPurpose: Object.values(byPurpose).sort((a, b) => b.bytes - a.bytes),
    byAdvice,
    duplicateCount: Object.values(hashCounts).filter(count => count > 1).reduce((sum, count) => sum + count, 0),
    total: candidates.reduce((sum, item) => sum + item.bytes, 0),
    emptyCount: candidates.filter(item => item.empty).length,
  }
}
