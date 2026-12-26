// SVG coordinates, independent of the DOM. Dagre places ordinary symbols and their edge labels. Time has its own axes.
import dagre, { type EdgeLabel, type GraphLabel, type NodeLabel, type Point } from '@dagrejs/dagre'
import type { DiagramEdge, DiagramModel, DiagramNode, DiagramType } from './diagram-model'

export type Box = { x: number; y: number; width: number; height: number }
export type SymbolBox = Box & { node: DiagramNode; tag: string; top: number; header: number }
export type Route = Point & { points: readonly Point[]; label: string; edge: DiagramEdge }
export type Drawing = Box & { boxes: SymbolBox[]; routes: Route[] }

// Reserve room before the browser has a font. Wide glyphs get a full em.
export function textWidth(text: string) {
  let width = 0
  for (const char of text) width += /[^\u0000-\u024f]|[MW@%]/u.test(char) ? 15 : 9
  return width
}

export function lineLabel(type: DiagramType, edge: DiagramEdge, index: number) {
  const name = edge.label ?? ''
  if (type === 'communication') return name ? `${index + 1}: ${name}` : String(index + 1)
  if (edge.relation === 'include' || edge.relation === 'extend') return `«${edge.relation}» ${name}`.trim()
  return name
}

function tagOf(type: DiagramType, node: DiagramNode): string {
  if (type === 'profile') return node.role === 'metaclass' ? '«metaclass»' : '«stereotype»'
  if (type === 'deployment') return '«device»'
  if (type === 'interaction-overview' && !node.role) return 'ref'
  if (type === 'c4-context' || type === 'c4-container' || type === 'c4-component') {
    const role = node.role ?? (type === 'c4-context' ? 'system' : type === 'c4-container' ? 'container' : 'component')
    const name = role === 'system' ? 'Software system' : role[0]!.toUpperCase() + role.slice(1)
    return `[${name}${node.external ? ', external' : ''}]`
  }
  return ''
}

function symbolBox(type: DiagramType, node: DiagramNode): SymbolBox {
  const tag = tagOf(type, node)
  const top = tag === 'ref' ? 22 : type === 'package' ? 13 : type === 'deployment' ? 12 : node.role === 'actor' || node.role === 'person' ? 52 : node.role === 'database' ? 14 : 0
  const header = top + 44 + (tag && tag !== 'ref' ? 18 : 0) + (node.detail ? 20 : 0)
  const row = type === 'composite-structure' ? 36 : 20
  let height = header
  let width = Math.max(136, textWidth(tag) + 32, textWidth(node.label) + 40, textWidth(node.detail ?? '') + 32)
  for (const list of [node.members, node.operations]) {
    if (!list?.length) continue
    height += list.length * row + 12
    for (const item of list) width = Math.max(width, textWidth(item) + 44)
  }
  if (type === 'component' && !node.role) width += 38
  if (type === 'deployment') width += 12
  if ((type === 'use-case' && !node.role) || node.role === 'decision' || node.role === 'process') {
    width *= node.role === 'decision' ? 1.8 : 1.35
    height *= node.role === 'decision' ? 1.85 : 1.4
  }
  if (node.role === 'initial' || node.role === 'final') width = height = 26
  if (node.role === 'fork' || node.role === 'join') height = 8
  if (node.role === 'port') width = height = 18
  return { node, tag, top, header, width, height, x: 0, y: 0 }
}

// Intersect the actual outline, including a diamond's sloped sides, instead of ending at its bounding rectangle.
function anchor(type: DiagramType, box: SymbolBox, toward: Point) {
  const a = box.width / 2
  const b = box.height / 2
  const x = box.x + a
  const y = box.y + b
  const dx = toward.x - x
  const dy = toward.y - y
  const u = Math.abs(dx / a)
  const v = Math.abs(dy / b)
  const role = box.node.role
  if (role === 'actor' && Math.abs(dx) >= Math.abs(dy)) {
    return { x: x + Math.sign(dx) * 16, y: box.y + 24 }
  }
  const oval = role === 'initial' || role === 'final' || role === 'process' || (type === 'use-case' && !role)
  const k = (oval ? Math.hypot(u, v) : role === 'decision' ? u + v : Math.max(u, v)) || 1
  return { x: x + dx / k, y: y + dy / k }
}

function bounds(boxes: SymbolBox[], routes: Route[]): Drawing {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  function include(x: number, y: number, w = 0, h = 0) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x + w)
    bottom = Math.max(bottom, y + h)
  }
  for (const box of boxes) include(box.x, box.y, box.width, box.height)
  for (const route of routes) {
    for (const p of route.points) include(p.x, p.y)
    const w = textWidth(route.label)
    include(route.x - w / 2, route.y - 12, w, 24)
  }
  if (!boxes.length) include(0, 0)
  return { x: left - 24, y: top - 24, width: right - left + 48, height: bottom - top + 48, boxes, routes }
}

function sequence({ nodes, edges }: DiagramModel): Drawing {
  const boxes = nodes.map(node => symbolBox('sequence', node))
  const byId = new Map<string, number>()
  let spacing = 196
  for (const edge of edges) spacing = Math.max(spacing, textWidth(edge.label ?? '') + 72)
  for (const box of boxes) spacing = Math.max(spacing, box.width + 40)
  let start = 0
  boxes.forEach((box, i) => {
    byId.set(box.node.id, i * spacing)
    box.x = i * spacing - box.width / 2
    start = Math.max(start, box.height)
  })
  const routes = edges.map((edge, i) => {
    const from = byId.get(edge.from)!
    const to = byId.get(edge.to)!
    const y = start + i * 64 + 46
    const label = edge.label ?? ''
    if (from === to) {
      const end = from + Math.max(56, textWidth(label) + 16)
      return { x: (from + end) / 2, y: y - 15, edge, label,
        points: [{ x: from, y }, { x: end, y }, { x: end, y: y + 22 }, { x: from, y: y + 22 }] }
    }
    return { x: (from + to) / 2, y: y - 15, edge, label, points: [{ x: from, y }, { x: to, y }] }
  })
  const drawing = bounds(boxes, routes)
  drawing.height += 24
  return drawing
}

// Halfway along the actual route, including the two clipped ends. The centre of the bounding
// rectangle can be far from the line on a manually placed diagram.
function pathMiddle(points: readonly Point[]): Point {
  const lengths = points.slice(1).map((b, i) => Math.hypot(b.x - points[i]!.x, b.y - points[i]!.y))
  let left = lengths.reduce((a, b) => a + b, 0) / 2
  for (const [i, length] of lengths.entries()) {
    if (length && left <= length) {
      const a = points[i]!
      const b = points[i + 1]!
      return { x: a.x + (b.x - a.x) * left / length, y: a.y + (b.y - a.y) * left / length }
    }
    left -= length
  }
  return points[0]!
}

export function layoutDiagram(model: DiagramModel, direction: 'right' | 'down', autoLayout: boolean): Drawing {
  if (model.type === 'sequence') return sequence(model)
  const { type, nodes, edges } = model
  const boxes = nodes.map(node => symbolBox(type, node))
  if (!boxes.length) return bounds([], [])
  const ids = new Map(nodes.map((n, i) => [n.id, String(i)]))
  const labels = edges.map((edge, i) => lineLabel(type, edge, i))
  // Use internal keys so application IDs cannot collide with graphlib's keys.
  const g = new dagre.graphlib.Graph<GraphLabel, NodeLabel, EdgeLabel>({ multigraph: true })
  if (autoLayout) {
    g.setGraph({ rankdir: direction === 'right' ? 'LR' : 'TB', nodesep: 36, ranksep: 76, edgesep: 36 })
    boxes.forEach(({ width, height }, i) => g.setNode(String(i), { width, height }))
    edges.forEach(({ from, to }, i) => {
      const label = labels[i]!
      g.setEdge(ids.get(from)!, ids.get(to)!, {
        width: label ? textWidth(label) + 18 : 0, height: label ? 26 : 0, labelpos: 'c',
      }, String(i))
    })
    dagre.layout(g)
  }
  boxes.forEach((box, i) => {
    const p = autoLayout ? g.node(String(i)) : null
    box.x = p ? p.x! - box.width / 2 : box.node.x!
    box.y = p ? p.y! - box.height / 2 : box.node.y!
  })
  const routes = edges.map((edge, i) => {
    const from = ids.get(edge.from)!
    const to = ids.get(edge.to)!
    const a = boxes[Number(from)]!
    const b = boxes[Number(to)]!
    const placed = autoLayout ? g.edge(from, to, String(i)) : null
    const label = labels[i]!
    const outside = a.x + a.width + 40 + textWidth(label) / 2
    const points = placed?.points?.slice(1, -1) ?? (edge.points?.length ? [...edge.points] : a === b
      ? [{ x: outside, y: a.y - 24 }, { x: outside, y: a.y + a.height + 24 }]
      : [])
    const first = anchor(type, a, points[0] ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 })
    const last = anchor(type, b, points[points.length - 1] ?? { x: a.x + a.width / 2, y: a.y + a.height / 2 })
    const route = [first, ...points, last]
    const center = placed?.x !== undefined && placed.y !== undefined
      ? { x: placed.x, y: placed.y }
      : label && points.length ? pathMiddle(route) : { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
    return { edge, label, points: route, ...center }
  })
  return bounds(boxes, routes)
}
