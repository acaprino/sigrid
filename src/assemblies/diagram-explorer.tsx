// Graph adapter for Diagram. GraphCanvas normally merges identical unnamed edges and omits
// self loops. In a diagram every occurrence is a distinct message and the original order is significant.
import * as React from 'react'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import { GraphCanvas, type GraphCanvasProps, type GraphEdge } from './GraphCanvas'
import { edgeNotation, type DiagramModel } from './diagram-model'
import { lineLabel } from './diagram-layout'

export function editorLines(type: DiagramModel['type'], edges: DiagramModel['edges']) {
  const originals = new Map<GraphEdge, GraphEdge>()
  const lines = edges.map((edge, index) => {
    const { end, dash } = edgeNotation(type, edge)
    const name = lineLabel(type, edge, index)
    // Keep diagram IDs and display-only changes out of each other's namespaces.
    const line = {
      ...edge, id: edge.id ? `id-${edge.id}` : `line-${index}`,
      label: type === 'sequence' ? `${index + 1}. ${name}`.trim() : name,
      directed: !!end, style: dash,
    }
    originals.set(line, edge)
    return line
  })
  // New joins and additions arrive from the canvas without any projection.
  return { lines, original: (line: GraphEdge) => originals.get(line) ?? line }
}

export function DiagramExplorer({ type, nodes, edges, onChange, ...props }: DiagramModel & Omit<GraphCanvasProps, 'nodes' | 'edges'>) {
  const { graph, diagram } = useWords()
  const { lines, original } = React.useMemo(() => editorLines(type, edges), [type, edges])
  const [picked, setPicked] = React.useState<(typeof lines)[number] | null>(null)
  const names = React.useMemo(() => new Map(nodes.map(node => [node.id, node.label])), [nodes])
  return <>
    <GraphCanvas {...props} nodes={nodes} edges={lines}
      selectedEdge={picked && lines.includes(picked) ? picked.id : null}
      onSelectEdge={id => setPicked(lines.find(line => line.id === id) ?? null)}
      onChange={(next, edit) => onChange?.(
        { nodes: next.nodes, edges: next.edges.map(original) },
        edit.kind === 'remove' ? { ...edit, edges: edit.edges.map(original) } : edit,
      )} />
    {lines.map((line, i) => {
      if (line.from !== line.to) return null
      const name = names.get(line.from)!
      const label = graph.lineName(name, name, false, line.label)
      return <div key={line.id} data-slot="diagram-loop" className="flex items-center justify-between gap-2 py-1 text-sm">
        <span className="min-w-0 wrap-anywhere">{label}</span>
        {props.editable && <Button variant="ghost" size="sm" aria-label={`${diagram.remove} ${label}`}
          onClick={() => onChange?.({ nodes, edges: edges.filter((_, j) => i !== j) },
            { kind: 'remove', nodes: [], edges: [edges[i]!] })}>{diagram.remove}</Button>}
      </div>
    })}
  </>
}
