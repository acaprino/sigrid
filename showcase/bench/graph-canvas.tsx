// Isolated bench for `GraphCanvas` and `GraphLegend`: `model="graph"` with an open group (`Orders` holding `Cart`),
// routed edge (`gateway -> store`), `movable` drag + Reset the layout, keyboard & pointer selection,
// toolbar zoom/fit controls, and `GraphLegend` line styles in light, dark, RTL and narrow containers. On request, a
// coloured architecture (`colored`, a dashed boundary nested in a group, coloured lines, a flow, the card of the
// chosen thing) with its key, and a small tree opened and closed by a double press.
import '../../src/styles/graph.css'
import * as React from 'react'
import {
  GraphCanvas,
  GraphLegend,
  type GraphEdge,
  type GraphLegendEntry,
  type GraphNode,
} from '../../src/graph'
import { ARCHITECTURE, ARCHITECTURE_KEY, ARCHITECTURE_LINES, ArchitectureDetails } from '../graph-architecture'
import { Button, Cluster, Column, Heading, PopoverTitle, Separator, Text } from '../../src/primitives'

const SERVICE_NODES: readonly GraphNode[] = [
  { id: 'gateway', label: 'Gateway', detail: 'Edge proxy', x: 24, y: 16, width: 176, height: 56 },
  { id: 'orders', label: 'Orders', open: true, x: 16, y: 104, width: 192, height: 120 },
  { id: 'cart', label: 'Cart', detail: 'Line items', group: 'orders', x: 16, y: 56, width: 160, height: 56 },
  { id: 'store', label: 'Store', detail: 'Primary DB', x: 24, y: 256, width: 176, height: 56 },
]

const SERVICE_EDGES: readonly GraphEdge[] = [
  {
    id: 'gateway-store',
    from: 'gateway',
    to: 'store',
    style: 'dashed',
    tone: 'accent',
    label: 'Reads',
    points: [
      { x: 200, y: 44 },
      { x: 232, y: 44 },
      { x: 232, y: 284 },
      { x: 200, y: 284 },
    ],
  },
  { id: 'gateway-orders', from: 'gateway', to: 'orders', label: 'Routes' },
  {
    id: 'orders-store',
    from: 'orders',
    to: 'store',
    kind: 'link',
    style: 'dotted',
    tone: 'warning',
    label: 'Writes',
  },
]

/** A small tree: a thing with two hanging from it, opened and closed by its arrow or a double press. */
const PLAN_NODES: readonly GraphNode[] = [
  { id: 'launch', label: 'Launch' },
  { id: 'copy', label: 'Copy' },
  { id: 'pages', label: 'Pages' },
]
const PLAN_EDGES: readonly GraphEdge[] = [
  { from: 'launch', to: 'copy' },
  { from: 'launch', to: 'pages' },
]

function Plan() {
  const [selected, setSelected] = React.useState<string | null>(null)
  const [nodes, setNodes] = React.useState(PLAN_NODES)
  return (
    <GraphCanvas
      aria-label="Plan"
      nodes={nodes}
      edges={PLAN_EDGES.filter((edge) => nodes.some((node) => node.id === edge.to))}
      selected={selected}
      onSelect={setSelected}
      details={(id) => {
        const node = nodes.find((item) => item.id === id)
        if (!node) throw new Error(`Details requested for missing item ${id}`)
        if (id !== 'copy') return null
        return (
          <Column gap="sm">
            <PopoverTitle>{node.label}</PopoverTitle>
            <Text><a href="#plan">Back to the plan</a></Text>
            <Button
              size="sm"
              onClick={() => {
                setSelected(null)
                setNodes(nodes.filter((item) => item.id !== id))
              }}
            >
              Remove {node.label}
            </Button>
          </Column>
        )
      }}
      className="h-56"
    />
  )
}

const LEGEND_ENTRIES: readonly GraphLegendEntry[] = [
  { style: 'solid', label: 'Routes', count: 1 },
  { style: 'dashed', tone: 'accent', label: 'Reads', count: 1 },
  { style: 'dotted', tone: 'warning', label: 'Writes', count: 1 },
]

export default function GraphCanvasBench() {
  const [selected, setSelected] = React.useState<string | null>(null)
  const [lastMove, setLastMove] = React.useState('none')
  const [moveCount, setMoveCount] = React.useState(0)
  const [area, setArea] = React.useState<string | null>(null)
  const [shown, setShown] = React.useState(false)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Graph canvas bench</Heading>
        <Text variant="muted" data-testid="graph-telemetry">
          {`selected:${selected ?? 'none'} move:${lastMove} moves:${moveCount}`}
        </Text>
      </Column>

      <Column as="section" gap="md" data-testid="graph-section">
        <Heading level={2}>Service map</Heading>
        <GraphCanvas
          aria-label="Service map"
          model="graph"
          direction="down"
          nodes={SERVICE_NODES}
          edges={SERVICE_EDGES}
          selected={selected}
          onSelect={setSelected}
          movable
          onMove={(id, place) => {
            setLastMove(`${id}@${place.x},${place.y}`)
            setMoveCount((n) => n + 1)
          }}
          className="h-112"
        />
        <Cluster gap="md" align="center" wrap>
          <GraphLegend aria-label="Service map key" entries={LEGEND_ENTRIES} />
          <Button
            variant="outline"
            size="sm"
            disabled={selected === null}
            onClick={() => setSelected(null)}
          >
            Clear selection
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      <Column as="section" gap="md" data-testid="graph-architecture-section">
        <Heading level={2}>Architecture</Heading>
        {/* A wide diagram the person pans and a small tree: shown on request, so the narrow sweeps of the service map measure that map alone. */}
        <Cluster gap="md" align="center">
          <Button variant="outline" size="sm" aria-pressed={shown} onClick={() => setShown((now) => !now)}>
            Show the diagrams
          </Button>
        </Cluster>
        {shown ? (
          <>
            <GraphCanvas aria-label="Runtime architecture" model="graph" colored layoutKey="architecture" nodes={ARCHITECTURE} edges={ARCHITECTURE_LINES} selected={area} onSelect={setArea} details={(id) => <ArchitectureDetails id={id} />} className="h-160" />
            <GraphLegend aria-label="Architecture key" entries={ARCHITECTURE_KEY} />
            <Text variant="muted" data-testid="graph-architecture-telemetry">{`area:${area ?? 'none'}`}</Text>
            <Heading level={3} id="plan">Plan</Heading>
            <Plan />
          </>
        ) : null}
      </Column>

      <Separator decorative />

      <Column as="section" gap="xs" data-testid="graph-legend-section">
        <Heading level={2}>Legend reference</Heading>
        <Text variant="note">
          Solid routes, dashed accent reads and dotted warning writes remain distinct in light and dark schemes.
        </Text>
      </Column>
    </Column>
  )
}
