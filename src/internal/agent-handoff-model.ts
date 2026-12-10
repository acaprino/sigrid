// Pure relay indexing and assignment rules for `AgentHandoff`: forward-only relay direction, latest-on-top handoff
// grouping between consecutive agents, and resolving each agent's visible active or up-next task.

export type HandoffItemKind = 'file' | 'source' | 'fact' | 'decision' | 'note' | 'subagent'

export type HandoffTaskStatus = 'todo' | 'working' | 'done' | 'warning'

export type HandoffAgentBase = {
  readonly id: string
  readonly name: string
}

export type HandoffTaskBase = {
  readonly id: string
  readonly title: string
  readonly status: HandoffTaskStatus
  readonly agent?: string | undefined
}

export type HandoffBase = {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly task: string
}

/** True when a card from `fromAgentIndex` may be assigned forward to `targetAgentIndex` (never backwards). */
export function canAssignForward(fromAgentIndex: number, targetAgentIndex: number): boolean {
  return fromAgentIndex >= 0 && targetAgentIndex > fromAgentIndex
}

/** Return the outgoing handoffs, optionally filtered to one destination, newest first. */
export function handoffsForColumn<T extends HandoffBase>(
  handoffs: readonly T[],
  fromId: string,
  toId?: string,
): readonly T[] {
  const matched: T[] = []
  for (let i = handoffs.length - 1; i >= 0; i -= 1) {
    const entry = handoffs[i]!
    if (entry.from === fromId && (toId === undefined || entry.to === toId)) matched.push(entry)
  }
  return matched
}

/** Resolve the primary task displayed on an agent card: working task first, else assigned non-todo, else first todo on agent 0. */
export function resolveAgentTask<T extends HandoffTaskBase>(
  tasks: readonly T[],
  agentId: string,
  isFirstAgent: boolean,
): { readonly task: T | undefined; readonly upNext: boolean } {
  const working = tasks.find((task) => task.agent === agentId && task.status === 'working')
  if (working) return { task: working, upNext: false }
  const warning = tasks.find((task) => task.agent === agentId && task.status === 'warning')
  if (warning) return { task: warning, upNext: false }
  const assigned = tasks.find((task) => task.agent === agentId)
  if (assigned) return { task: assigned, upNext: assigned.status === 'todo' }
  if (isFirstAgent) {
    const todo = tasks.find((task) => task.status === 'todo' && !task.agent)
    if (todo) return { task: todo, upNext: true }
  }
  return { task: undefined, upNext: false }
}

/**
 * Select up to `limit` items for a collapsed handoff preview while ensuring lost items stay visible at a glance
 * instead of being hidden behind «Show all», preserving original item order.
 */
export function previewHandoffItems<T extends { readonly lost?: boolean | undefined }>(
  items: readonly T[],
  limit = 3,
): readonly T[] {
  if (items.length <= limit) return items
  const picked = new Set<number>()
  for (let i = 0; i < items.length && picked.size < limit; i += 1) {
    if (items[i]!.lost) picked.add(i)
  }
  for (let i = 0; i < items.length && picked.size < limit; i += 1) {
    if (!picked.has(i)) picked.add(i)
  }
  return items.filter((_, idx) => picked.has(idx))
}
