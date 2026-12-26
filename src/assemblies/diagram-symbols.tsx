// The SVG vocabulary of Diagram. All names are text nodes. No HTML, external fonts, images or app-supplied SVG.
import * as React from 'react'
import { textWidth, type Drawing, type SymbolBox, type Route } from './diagram-layout'
import { edgeNotation, type DiagramType, type DiagramNode } from './diagram-model'

const paper = 'var(--color-paper)'
const surface = 'var(--color-paper-2)'
const ink = 'var(--color-ink)'
const line = 'var(--color-ink-soft)'
const accent = 'var(--color-accent)'

function SymbolShape({ type, box }: { type: DiagramType; box: SymbolBox }) {
  const { node, width: w, height: h, top } = box
  const { role } = node
  if (role === 'initial' || role === 'final') return <>
    {role === 'final' && <circle cx="13" cy="13" r="13" />}
    <circle cx="13" cy="13" r={role === 'initial' ? 12 : 8} fill="currentColor" />
  </>
  if (role === 'fork' || role === 'join') return <rect width={w} height={h} fill="currentColor" rx="3" />
  if (role === 'actor') return <g transform={`translate(${w / 2} 0)`} strokeWidth="2">
    <circle cx="0" cy="9" r="8" /><path d="M0 17V34M-16 24H16M-12 50L0 34L12 50" fill="none" />
  </g>
  if (role === 'decision') return <polygon points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`} />
  if (role === 'process' || (type === 'use-case' && !role)) return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} />
  if (role === 'store') return <path d={`M0 0H${w}M0 ${h}H${w}`} />
  if (role === 'database') return <>
    <path d={`M0 8V${h - 8}a${w / 2} 8 0 0 0 ${w} 0V8`} />
    <ellipse cx={w / 2} cy="8" rx={w / 2} ry="8" />
  </>
  if (box.tag === 'ref') return <>
    <rect width={w} height={h} /><path d="M0 22H34L44 12V0" fill="none" />
    <text stroke="none" fill={ink} x="20" y="15" fontSize="12">ref</text>
  </>
  if (type === 'package') return <path d={`M0 0H${w * 0.4}L${w * 0.4 + 8} 13H${w}V${h}H0ZM0 13H${w * 0.4 + 8}`} />
  if (type === 'deployment') return <path d={`M0 12L12 0H${w}V${h - 12}L${w - 12} ${h}H0ZM0 12H${w - 12}L${w} 0M${w - 12} 12V${h}`} />
  if (type === 'component' && !role) return <>
    <rect width={w} height={h} /><rect x={w - 28} y="10" width="17" height="23" />
    <rect x={w - 33} y="14" width="10" height="5" /><rect x={w - 33} y="24" width="10" height="5" />
  </>
  const radius = type === 'activity' || type === 'state-machine' ? 16 : type.startsWith('c4-') && type !== 'c4-code' ? 6 : 0
  return <>
    <rect y={top} width={w} height={h - top} rx={radius} />
    {role === 'person' && <g transform={`translate(${w / 2} 0)`}>
      <circle cy="13" r="12" /><path d="M-25 52V44Q-25 28 0 28T25 44V52Z" />
    </g>}
  </>
}

function SymbolNode({ type, box, chosen }: { type: DiagramType; box: SymbolBox; chosen: boolean }) {
  const { x, y, node, width: w, height: h, top, header } = box
  const tag = box.tag === 'ref' ? '' : box.tag
  const mark = node.role === 'initial' || node.role === 'final' || node.role === 'fork' || node.role === 'join' || node.role === 'port'
  const center = (w - (type === 'component' && !node.role ? 30 : type === 'deployment' ? 12 : 0)) / 2
  const row = type === 'composite-structure' ? 36 : 20
  const y0 = (node.members?.length || node.operations?.length ? 0 : (h - header) / 2) + top + 27
  return <g data-slot="diagram-node" transform={`translate(${x} ${y})`}>
    <title>{node.label}</title>
    <g fill={chosen ? 'var(--color-selected)' : surface} stroke={chosen ? accent : line} strokeWidth={chosen ? 2 : 1.4} color={ink}>
      <SymbolShape type={type} box={box} />
    </g>
    {!mark && <>
      {tag && <text x={center} y={y0} fontSize="12" fill={line}>{tag}</text>}
      <text x={center} y={y0 + (tag ? 18 : 0)} fontWeight="600" textDecoration={type === 'object' || type === 'communication' ? 'underline' : undefined}>{node.label}</text>
      {node.detail && <text x={center} y={y0 + (tag ? 18 : 0) + 20} fontSize="13" fill={line}>{node.detail}</text>}
      {[node.members, node.operations].map((list, i) => {
        if (!list?.length) return null
        const start = header + (i && node.members?.length ? node.members.length * row + 12 : 0)
        return <g key={i} transform={`translate(0 ${start})`}>
          <path d={`M0 0H${w - (type === 'deployment' ? 12 : 0)}`} stroke={line} />
          {list.map((item, j) => <g key={j} transform={`translate(0 ${j * row + 6})`}>
            {type === 'composite-structure' && <rect x="10" y="2" width={w - 20} height="30" stroke={line} fill={paper} />}
            <text x={type === 'composite-structure' ? 18 : 12} y={row / 2 + 5} textAnchor="start" fontSize="13">{item}</text>
          </g>)}
        </g>
      })}
    </>}
  </g>
}

function Markers({ id }: { id: string }) {
  return <defs>
    {(['open', 'arrow', 'triangle', 'solid', 'diamond', 'whole'] as const).map(kind => {
      const diamond = kind === 'diamond' || kind === 'whole'
      return <marker key={kind} id={`${id}-${kind}`} markerWidth="16" markerHeight="14" refX="15" refY="7"
        orient="auto-start-reverse" markerUnits="userSpaceOnUse">
        <path stroke={line} strokeWidth="1.5" strokeLinejoin="round"
          fill={kind === 'open' ? 'none' : kind === 'triangle' || kind === 'diamond' ? paper : line}
          d={diamond ? 'M1 7L8 2L15 7L8 12Z' : kind === 'open' ? 'M5 2L15 7L5 12' :
            kind === 'arrow' ? 'M5 2L15 7L5 12Z' : 'M1 1L15 7L1 13Z'} />
      </marker>
    })}
  </defs>
}

function Connection({ type, route, id }: { type: DiagramType; route: Route; id: string }) {
  const { edge, points } = route
  const { start, end, dash } = edgeNotation(type, edge)
  return <g data-slot="diagram-edge">
    <polyline points={points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={edge.flow ? accent : line}
      strokeWidth={edge.flow ? 2.5 : 1.5} strokeLinejoin="round" strokeDasharray={dash === 'dashed' ? '6 4' : dash === 'dotted' ? '2 3' : undefined}
      markerStart={start ? `url(#${id}-${start})` : undefined} markerEnd={end ? `url(#${id}-${end})` : undefined} />
    {edge.flow && <circle cx={points[0]!.x} cy={points[0]!.y} r="3.5" fill={accent} />}
  </g>
}

export function Notation({ type, drawing, selected }: { type: DiagramType; drawing: Drawing; selected?: string | null }) {
  const id = React.useId().replace(/:/g, '')
  const { boxes, routes, y, height } = drawing
  return <>
    <Markers id={id} />
    {type === 'sequence' && boxes.map(box =>
      <path key={box.node.id} d={`M${box.x + box.width / 2} ${box.height}V${y + height - 12}`} stroke={line} strokeDasharray="5 5" />)}
    {routes.map((route, i) => <Connection key={i} type={type} route={route} id={id} />)}
    {boxes.map(box => <SymbolNode key={box.node.id} box={box} type={type} chosen={box.node.id === selected} />)}
    {routes.map(({ label, x, y: cy }, i) => label && <text key={i} x={x} y={cy + 5} fontSize="13"
      stroke={paper} strokeWidth="6" strokeLinejoin="round" paintOrder="stroke">{label}</text>)}
  </>
}

// Position transitions on one shared, linear clock. A short interval never changes its duration to fit a label.
export function timingLayout(nodes: readonly DiagramNode[]) {
  const ticks = new Set<number>()
  let left = 96
  let y = 16
  const tracks = nodes.map(node => {
    const states = node.states!
    const levels = [...new Set(states.map(s => s.label))]
    for (const { at, label } of states) {
      ticks.add(at)
      left = Math.max(left, textWidth(label) + 36)
    }
    left = Math.max(left, textWidth(node.label) + 36)
    const top = y
    y += levels.length * 28 + 56
    return { node, levels, top }
  })
  const times = [...ticks].sort((a, b) => a - b)
  const first = times[0] ?? 0
  const last = times[times.length - 1] ?? first
  left = Math.max(left, textWidth(String(first)) / 2 + 12)
  const span = Math.max(360, times.length * 64)
  const unit = Number.isFinite(last - first) ? 1 : 2
  const x = (t: number) => left + (t / unit - first / unit) / ((last / unit - first / unit) || 1) * span
  // Keep the first and last labels. Closely spaced intermediate ticks still have a line and a title.
  let previous = -Infinity
  const end = x(last) - textWidth(String(last)) / 2
  const labels = new Set(times.filter(t => {
    const half = textWidth(String(t)) / 2
    if (t !== first && t !== last && (x(t) - half < previous + 10 || x(t) + half > end - 10)) return false
    previous = x(t) + half
    return true
  }))
  const right = Math.max(68, textWidth(String(last)) / 2 + 12)
  return { x, tracks, times, labels, left, box: { x: 0, y: 0, width: left + span + right, height: y + 34 } }
}

export function Timing({ layout }: { layout: ReturnType<typeof timingLayout> }) {
  const { tracks, times, x, box, left } = layout
  const end = box.width - 22
  return <>
    <path d={`M${left} ${box.height - 34}H${end}`} stroke={line} />
    {times.map(t => <g key={t}>
      <path d={`M${x(t)} 16V${box.height - 30}`} stroke="var(--color-line)" strokeDasharray="3 4" />
      {layout.labels.has(t) && <text x={x(t)} y={box.height - 12} fontSize="12">{t}</text>}
    </g>)}
    {tracks.map(({ node, levels, top }) => {
      const ys = new Map(levels.map((label, i) => [label, top + 44 + i * 28]))
      const d = node.states!.map(({ at, label }, i) => i ? `H${x(at)}V${ys.get(label)}` : `M${x(at)} ${ys.get(label)}`).join('')
      return <g key={node.id} data-slot="diagram-node">
        <text x="16" y={top + 14} textAnchor="start" fontWeight="600">{node.label}</text>
        {levels.map(label => <text key={label} x={left - 14} y={ys.get(label)! + 4} textAnchor="end" fontSize="13">{label}</text>)}
        <path d={`${d}H${end}`} fill="none" stroke={accent} strokeWidth="2.5" />
        {node.states!.map(s => <circle key={s.at} cx={x(s.at)} cy={ys.get(s.label)} r="3" fill={ink}><title>{s.at} · {s.label}</title></circle>)}
      </g>
    })}
  </>
}
