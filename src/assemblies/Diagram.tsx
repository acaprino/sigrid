// Diagram draws UML, C4 and data flows from nodes and edges. The notation stays available for export while
// GraphCanvas explores or edits the same data. The app owns edits, drill-down, selection and undo.
import * as React from 'react'
import { Icon } from '../icons'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import type { GraphCanvasProps, GraphChange } from './GraphCanvas'
import { validateDiagram, type DiagramData, type DiagramIssue, type DiagramModel } from './diagram-model'
import { DiagramImage, defaultDirection, prepareImage } from './diagram-image'
import { DiagramExplorer } from './diagram-explorer'
import { exportDiagram } from './diagram-export'

export type DiagramHandle = {
  /** The complete notation, including content outside the viewport. The app chooses where to save it. */
  exportImage: (format: 'svg' | 'png') => Promise<Blob>
}

export type DiagramProps = DiagramModel & Pick<GraphCanvasProps, 'direction' | 'onOpen' | 'onToggle' | 'details' | 'steps' | 'onSelect'> & {
  /** A short description for screen readers. */
  'aria-label'?: string
  /** Offer zoom and, for node-link diagrams, GraphCanvas exploration. Requires graph.css for the canvas. */
  interactive?: boolean
  /** Enable controlled edits in the graph view with onChange. Timing tracks are read-only. */
  editable?: boolean
  /** The app keeps the new graph and its undo. Invalid edits are refused. */
  onChange?: (next: DiagramData, change: GraphChange) => void
  /** Fired when an edit would violate a constraint, such as a cycle in a DAG. */
  onInvalidChange?: (issue: DiagramIssue) => void
  /** The selected node in both views. */
  selected?: string | null
  /** Set false to use each node's x and y. Sequence and timing always follow the data order. */
  autoLayout?: boolean
  /** Shown instead of an invalid model. */
  fallback?: React.ReactNode
  /** Optional extra controls rendered at the end of the single diagram toolbar row (e.g. export/source actions). */
  toolbarExtra?: React.ReactNode
  ref?: React.Ref<DiagramHandle>
  className?: string
}

/** A named diagram with SVG/PNG export. Add interactive for zoom and an optional graph view. */
export function Diagram({
  type, nodes, edges, direction = defaultDirection(type),
  interactive, editable, onChange, onInvalidChange, onSelect, selected, onOpen, onToggle, steps, details,
  autoLayout = true, 'aria-label': label, className, fallback, toolbarExtra, ref,
}: DiagramProps) {
  const { diagram: words, graph } = useWords()
  const name = label ?? words.label
  const svg = React.useRef<SVGSVGElement>(null)
  const [zoom, setZoom] = React.useState(1)
  const [explore, setExplore] = React.useState(false)
  const [refused, setRefused] = React.useState<DiagramIssue | null>(null)
  const [choice, setChoice] = React.useState<string | null>(null)
  const current = selected === undefined ? choice : selected
  const controls = interactive || editable
  const canExplore = controls && type !== 'timing'
  const canvas = canExplore && explore
  const scene = React.useMemo(() => {
    const model = { type, nodes, edges }
    const issue = validateDiagram(model, autoLayout)
    return issue ? { issue } : prepareImage(model, direction, autoLayout)
  }, [type, nodes, edges, autoLayout, direction])

  React.useImperativeHandle(ref, () => ({
    async exportImage(format) {
      if (!svg.current) throw new Error(words.failed)
      return exportDiagram(svg.current, format)
    },
  }), [words.failed])

  if ('issue' in scene) return <>{fallback ?? <p role="status">{words[scene.issue]}</p>}</>
  const { box } = scene
  const scale = controls ? zoom : 1
  const change: GraphCanvasProps['onChange'] = (next, edit) => {
    // GraphCanvas adds an unplaced node. A manually placed diagram needs a free spot for it immediately.
    if (!autoLayout && type !== 'sequence' && edit.kind === 'add') {
      const node = { ...edit.node, x: box.x + box.width + 48, y: box.y + 24 }
      next = { ...next, nodes: next.nodes.map(n => n.id === node.id ? node : n) }
      edit = { ...edit, node }
    }
    const issue = validateDiagram({ type, ...next }, autoLayout)
    setRefused(issue)
    if (issue) onInvalidChange?.(issue)
    else onChange?.(next, edit)
  }
  return (
    <div data-slot="diagram" data-type={type} className={cn('min-w-0', className)}>
      {(controls || toolbarExtra) && <div data-slot="diagram-toolbar" className="mb-2 flex flex-wrap items-center justify-end gap-1">
        {controls && !canvas && <>
          <Button size="icon-sm" variant="ghost" aria-label={graph.zoomOut} disabled={zoom <= 0.5} onClick={() => setZoom(v => v - 0.25)}><Icon name="zoomOut" /></Button>
          <Button size="sm" variant="ghost" className="min-w-14 font-numeric tabular-nums" aria-label={words.reset} disabled={zoom === 1} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</Button>
          <Button size="icon-sm" variant="ghost" aria-label={graph.zoomIn} disabled={zoom >= 3} onClick={() => setZoom(v => v + 0.25)}><Icon name="zoomIn" /></Button>
        </>}
        {controls && canExplore && <Button size="sm" variant="outline" onClick={() => { setExplore(!canvas); setRefused(null) }}>
          {canvas ? words.notation : editable && onChange ? words.edit : words.explore}
        </Button>}
        {toolbarExtra}
      </div>}
      <DiagramImage type={type} name={name} scene={scene} svg={svg} hidden={!!canvas} selected={current} scale={scale} />
      {canvas && <>
        <DiagramExplorer type={type} aria-label={name} model="graph" nodes={nodes} edges={edges} direction={direction}
          selected={current} onSelect={id => { setChoice(id); onSelect?.(id) }} steps={steps} details={details}
          onOpen={onOpen} onToggle={onToggle} search minimap editable={!!editable && !!onChange} onChange={change} />
        {refused && <p role="status">{words[refused]}</p>}
      </>}
    </div>
  )
}
