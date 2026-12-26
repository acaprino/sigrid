// The data shared by Diagram's notation, the graph editor and Markdown. A node or a line can still go to GraphCanvas.
import type { GraphEdge, GraphNode } from './GraphCanvas'

/** In reading order: structural UML, behavioural UML, C4 levels and general graphs. */
export const DIAGRAM_TYPES = [
  'class', 'object', 'component', 'composite-structure', 'package', 'deployment', 'profile',
  'use-case', 'activity', 'state-machine', 'sequence', 'communication', 'interaction-overview', 'timing',
  'c4-context', 'c4-container', 'c4-component', 'c4-code', 'dag', 'dfd', 'graph',
] as const

export type DiagramType = (typeof DIAGRAM_TYPES)[number]
export const NODE_ROLES = [
  'actor', 'initial', 'final', 'decision', 'fork', 'join', 'person', 'system', 'container',
  'component', 'database', 'entity', 'store', 'process', 'metaclass', 'part', 'port',
] as const
export const RELATIONS = [
  'association', 'inheritance', 'realization', 'composition', 'aggregation',
  'dependency', 'extension', 'include', 'extend', 'return',
] as const

export type DiagramNode = GraphNode & {
  /** Overrides the default symbol, e.g. a decision in an activity or a data store in a DFD. */
  role?: (typeof NODE_ROLES)[number]
  /** Attributes, slots, tags or internal parts, in display order. */
  members?: readonly string[]
  /** Operations in a separate compartment. */
  operations?: readonly string[]
  /** A timing lifeline's states, with strictly increasing times in a common unit. */
  states?: readonly { at: number; label: string }[]
}
export type DiagramEdge = GraphEdge & {
  /** A generalisation points to the parent. Composition and aggregation start at the whole. */
  relation?: (typeof RELATIONS)[number]
}

export type DiagramData = { nodes: readonly DiagramNode[]; edges: readonly DiagramEdge[] }
export type DiagramModel = DiagramData & { type: DiagramType }

export type DiagramIssue = 'duplicate' | 'endpoint' | 'cycle' | 'undirected' | 'timing' | 'position'

/** Check identity, endpoints and the constraints that the renderer relies on. No changes to the caller's data. */
export function validateDiagram({ type, nodes, edges }: DiagramModel, autoLayout = true): DiagramIssue | null {
  const ids = new Set<string>()
  const lines = new Set<string>()
  for (const node of nodes) {
    if (!node.id || ids.has(node.id)) return 'duplicate'
    ids.add(node.id)
    if (type === 'timing') {
      if (!node.states?.length || node.states.some((s, i, all) =>
        !Number.isFinite(s.at) || s.at <= (all[i - 1]?.at ?? -Infinity))) return 'timing'
    } else if (type !== 'sequence' && !autoLayout && (!Number.isFinite(node.x) || !Number.isFinite(node.y))) return 'position'
  }
  if (type === 'timing' && edges.length) return 'timing'
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) return 'endpoint'
    if (!autoLayout && type !== 'sequence' && edge.points?.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return 'position'
    if (type === 'dag' && (edge.directed === false || edge.relation === 'association')) return 'undirected'
    if (edge.id !== undefined) {
      if (!edge.id || lines.has(edge.id)) return 'duplicate'
      lines.add(edge.id)
    }
  }
  if (type !== 'dag') return null

  // Kahn's algorithm includes isolated components, parallel edges and self loops. The editor uses this check too.
  const next = new Map<string, string[]>()
  const pending = new Map<string, number>()
  for (const id of ids) {
    next.set(id, [])
    pending.set(id, 0)
  }
  for (const { from, to } of edges) {
    next.get(from)!.push(to)
    pending.set(to, pending.get(to)! + 1)
  }
  const ready = [...ids].filter(id => !pending.get(id))
  for (const id of ready) {
    for (const to of next.get(id)!) {
      const remaining = pending.get(to)! - 1
      pending.set(to, remaining)
      if (!remaining) ready.push(to)
    }
  }
  return ready.length === ids.size ? null : 'cycle'
}

/** Shared line semantics for the notation and interactive canvas. */
export function edgeNotation(type: DiagramType, edge: DiagramEdge) {
  const r = edge.relation
  const start = r === 'aggregation' ? 'diamond' : r === 'composition' ? 'whole' : null
  const end = r === 'inheritance' || r === 'realization' ? 'triangle' : r === 'extension' ? 'solid' :
    start || edge.directed === false || r === 'association' || (!r && type === 'use-case' && !edge.directed) ? null :
      type === 'sequence' && r !== 'return' ? 'arrow' : 'open'
  const dashed = r === 'realization' || r === 'dependency' || r === 'include' || r === 'extend' || r === 'return'
  const dash = edge.style ?? (dashed ? 'dashed' : 'solid')
  return { start, end, dash }
}
