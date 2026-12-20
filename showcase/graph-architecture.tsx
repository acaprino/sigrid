// The architecture of a command-line runtime, as a graph the showcase and the graph bench both draw: callers, the
// entry surfaces, a router, a policy boundary around the three steps that run a request, the provider adapters and
// what comes back. It exercises what `GraphCanvas` has for a diagram read at a glance: the things wear the colour of
// their kind (`colored`), the areas are open groups, one nested in another and dashed as a boundary (`frame`), the
// lines have colours of the palette (`color`) and the request that runs is a flow (`flow`). The places are the
// showcase's own (a thing's `x` and `y` are from the corner of its group, a line's `points` in the canvas's px), so the
// first steps stay together on a phone. `ArchitectureDetails` is the card of the chosen thing (`details`): what it is and
// the lines it is part of, in words. `ArchitecturePlayground` is the showcase's sample: the same diagram with a switch
// for each way to read it and to act on it, and a line that says what the person last did.
import * as React from 'react'
import { COLORS } from '../src'
import { Disclosure } from '../src/components'
import { GraphCanvas, GraphLegend, type GraphEdge, type GraphLegendEntry, type GraphNode } from '../src/graph'
import { Cluster, Column, PopoverDescription, PopoverHeader, PopoverTitle, Switch, Text } from '../src/primitives'

/** The same icons identify kinds on the canvas and in the key, even with forced colours. */
const KIND = {
  surface: { icon: 'terminal', color: COLORS[9] },
  logic: { icon: 'code', color: COLORS[7] },
  storage: { icon: 'data', color: COLORS[13] },
  policy: { icon: 'lock', color: COLORS[0] },
  transport: { icon: 'layers', color: COLORS[2] },
  outside: { icon: 'globe', color: COLORS[11] },
  area: { icon: 'package', color: COLORS[4] },
} as const

// The first column holds the start of the request. The other three carry it across the boundary and back.
export const ARCHITECTURE: readonly GraphNode[] = [
  { id: 'callers', label: 'Callers', detail: 'human · agent', ...KIND.outside, external: true, x: 0, y: 0, width: 272, height: 56 },
  { id: 'runtime', label: 'Local package', detail: 'Python runtime', ...KIND.area, open: true, x: 24, y: 88, width: 1072, height: 392 },
  { id: 'entry', label: 'Entry surfaces', detail: 'npm · Python CLI · MCP', ...KIND.surface, group: 'runtime', x: 16, y: 64, width: 224, height: 56 },
  { id: 'router', label: 'Command router', detail: 'run · review · doctor', ...KIND.logic, group: 'runtime', x: 16, y: 212, width: 224, height: 56 },
  { id: 'config', label: 'Config and selection', detail: 'files · provider team', ...KIND.storage, group: 'runtime', x: 288, y: 64, width: 224, height: 56 },
  { id: 'boundary', label: 'Execution-policy boundary', ...KIND.policy, frame: 'dashed', open: true, group: 'runtime', x: 272, y: 136, width: 784, height: 148 },
  { id: 'policy', label: 'Execution policy', detail: 'read · write · yolo', ...KIND.policy, group: 'boundary', x: 16, y: 76, width: 224, height: 56 },
  { id: 'workflow', label: 'Invocation workflow', detail: 'parallel · chain · debate', ...KIND.logic, group: 'boundary', x: 280, y: 76, width: 224, height: 56 },
  { id: 'adapters', label: 'Provider adapters', detail: 'detect · run · poll', ...KIND.transport, group: 'boundary', x: 544, y: 76, width: 224, height: 56 },
  { id: 'daemon', label: 'Session daemon', detail: 'worker · Unix socket', ...KIND.logic, group: 'runtime', x: 16, y: 320, width: 224, height: 56 },
  { id: 'state', label: 'Session state', detail: 'state.json · history.jsonl', ...KIND.storage, group: 'runtime', x: 288, y: 320, width: 224, height: 56 },
  { id: 'transport', label: 'Answer transport', detail: 'plain · JSON · JSONL', ...KIND.transport, group: 'runtime', x: 552, y: 320, width: 224, height: 56 },
  { id: 'artifacts', label: 'Invocation artifacts', detail: 'result.md · run.json', ...KIND.storage, group: 'runtime', x: 816, y: 320, width: 224, height: 56 },
  { id: 'providers', label: 'Provider CLIs', detail: 'Claude · Codex · Pi', ...KIND.outside, external: true, x: 688, y: 0, width: 272, height: 56 },
  { id: 'consumers', label: 'Output consumers', detail: 'terminal · agent · CI', ...KIND.outside, external: true, x: 784, y: 520, width: 336, height: 56 },
]

const REQUEST = { color: KIND.logic.color, directed: true, flow: true } as const
const ANSWER = { color: KIND.transport.color, directed: true, style: 'dotted' } as const
const SESSION = { color: KIND.storage.color, directed: true, style: 'dashed' } as const

export const ARCHITECTURE_LINES: readonly GraphEdge[] = [
  // Keep the lines beside the frames and below their titles, so each line and title has its own hit target.
  { id: 'a1', from: 'callers', to: 'entry', ...REQUEST, points: [{ x: 136, y: 56 }, { x: 136, y: 72 }, { x: 8, y: 72 }, { x: 8, y: 180 }, { x: 40, y: 180 }] },
  { id: 'a2', from: 'entry', to: 'router', ...REQUEST, points: [{ x: 152, y: 208 }, { x: 152, y: 300 }] },
  { id: 'a3', from: 'router', to: 'policy', ...REQUEST },
  { id: 'a4', from: 'config', to: 'policy', ...SESSION, points: [{ x: 312, y: 180 }, { x: 280, y: 180 }, { x: 280, y: 280 }, { x: 424, y: 280 }, { x: 424, y: 300 }] },
  { id: 'a5', from: 'policy', to: 'workflow', ...REQUEST },
  { id: 'a6', from: 'workflow', to: 'adapters', ...REQUEST },
  { id: 'a7', from: 'adapters', to: 'providers', label: 'native CLI / ACP', ...REQUEST, points: [{ x: 1064, y: 328 }, { x: 1112, y: 328 }, { x: 1112, y: 72 }, { x: 824, y: 72 }, { x: 824, y: 56 }] },
  { id: 'a8', from: 'adapters', to: 'transport', label: 'decode events', ...ANSWER, points: [{ x: 952, y: 356 }, { x: 952, y: 388 }, { x: 688, y: 388 }, { x: 688, y: 408 }] },
  { id: 'a9', from: 'transport', to: 'artifacts', ...ANSWER },
  { id: 'a10', from: 'artifacts', to: 'consumers', label: 'raw answers', ...ANSWER, points: [{ x: 952, y: 464 }, { x: 952, y: 520 }] },
  { id: 'a11', from: 'router', to: 'daemon', ...SESSION, label: 'start · send · resume', points: [{ x: 152, y: 356 }, { x: 152, y: 408 }] },
  { id: 'a12', from: 'daemon', to: 'state', ...SESSION },
]

const THINGS: readonly GraphLegendEntry[] = [
  { thing: true, ...KIND.surface, label: 'Surface', count: 1 },
  { thing: true, ...KIND.logic, label: 'Logic', count: 3 },
  { thing: true, ...KIND.storage, label: 'Storage', count: 3 },
  { thing: true, ...KIND.policy, label: 'Policy', count: 2 },
  { thing: true, ...KIND.transport, label: 'Transport', count: 2 },
  { thing: true, ...KIND.outside, label: 'Outside', count: 3 },
  { thing: true, ...KIND.area, label: 'Area', count: 1 },
]

function architectureKey(colored: boolean, running: boolean, answer: boolean): readonly GraphLegendEntry[] {
  return [
    ...(colored ? THINGS : THINGS.map((entry) => ({ ...entry, color: undefined }))),
    { ...REQUEST, flow: running, label: running ? 'Request running' : 'Request', count: 6 },
    { ...ANSWER, tone: answer ? 'accent' : 'default', label: answer ? 'Answer path' : 'Answer', count: 3 },
    { ...SESSION, label: 'Session and config', count: 3 },
  ]
}

export const ARCHITECTURE_KEY = architectureKey(true, true, false)

const nameOf = (id: string) => ARCHITECTURE.find((it) => it.id === id)?.label ?? id

/** The card of a thing of the architecture: its name, the line under it, and where its lines lead and come from. */
export function ArchitectureDetails({ id }: { id: string }) {
  const thing = ARCHITECTURE.find((it) => it.id === id)
  if (!thing) return null
  const out = ARCHITECTURE_LINES.filter((line) => line.from === id)
  const into = ARCHITECTURE_LINES.filter((line) => line.to === id)
  const held = ARCHITECTURE.filter((it) => it.group === id)
  return (
    <Column gap="sm">
      <PopoverHeader>
        <PopoverTitle>{thing.label}</PopoverTitle>
        {thing.detail ? <PopoverDescription>{thing.detail}</PopoverDescription> : null}
      </PopoverHeader>
      {held.length > 0 ? <Text variant="note">{`Holds ${held.map((it) => it.label).join(', ')}`}</Text> : null}
      {into.length > 0 ? <Text variant="note">{`Comes from ${into.map((line) => nameOf(line.from) + (line.label ? ` (${line.label})` : '')).join(', ')}`}</Text> : null}
      {out.length > 0 ? <Text variant="note">{`Leads to ${out.map((line) => nameOf(line.to) + (line.label ? ` (${line.label})` : '')).join(', ')}`}</Text> : null}
    </Column>
  )
}

/** Each way to read the diagram and to act on it, by the prop that turns it on. */
const WAYS = [
  { id: 'colored', label: 'Colour by kind' },
  { id: 'flow', label: 'The request runs' },
  { id: 'answer', label: 'Mark the answer path' },
  { id: 'details', label: 'Card on the chosen thing' },
  { id: 'lines', label: 'Lines can be chosen' },
  { id: 'movable', label: 'Things can be moved' },
  { id: 'search', label: 'Find by name' },
  { id: 'minimap', label: 'Small map' },
  { id: 'animated', label: 'Motion' },
] as const
type Way = (typeof WAYS)[number]['id']
const START: readonly Way[] = ['colored', 'flow', 'details', 'lines']
/** The lines of the answer on its way back: the path the switch marks. */
const ANSWER_LINES: ReadonlySet<string> = new Set(['a8', 'a9', 'a10'])

/**
 * The architecture with a switch for each capability of the canvas, so each is seen alone and with the others: the
 * kinds in colour, the flow that runs, a path, the card, the lines and the things the person acts on, the field and
 * the map. Under it, the key and what was last chosen or moved.
 */
export function ArchitecturePlayground() {
  const [on, setOn] = React.useState<readonly Way[]>(START)
  const [thing, setThing] = React.useState<string | null>(null)
  const [line, setLine] = React.useState<string | null>(null)
  const [moved, setMoved] = React.useState<string | null>(null)
  const has = (way: Way) => on.includes(way)
  const running = has('flow')
  const answer = has('answer')
  const edges = React.useMemo(
    () => ARCHITECTURE_LINES.map((edge) => ({ ...edge, flow: running && edge.flow, path: answer && ANSWER_LINES.has(edge.id ?? '') })),
    [running, answer],
  )
  function toggle(way: Way, checked: boolean) {
    setOn((now) => (checked ? [...now, way] : now.filter((it) => it !== way)))
    if (way === 'lines' && !checked) setLine(null)
  }
  const switches = WAYS.map((way) => (
    <Switch key={way.id} checked={has(way.id)} onCheckedChange={(checked) => toggle(way.id, checked)}>
      {way.label}
    </Switch>
  ))
  const said = [
    thing ? `Chosen: ${nameOf(thing)}` : 'Nothing chosen',
    has('lines') ? (line ? `Line: ${lineName(line)}` : 'No line chosen') : '',
    has('movable') ? (moved ? `Moved: ${nameOf(moved)}` : 'Nothing moved') : '',
  ].filter(Boolean)
  return (
    <Column gap="md">
      <Cluster gap="md" wrap>{switches.slice(0, 4)}</Cluster>
      <Disclosure label="More options">
        <Cluster gap="md" wrap>{switches.slice(4)}</Cluster>
      </Disclosure>
      <GraphCanvas
        aria-label="Runtime architecture"
        model="graph"
        layoutKey="architecture"
        nodes={ARCHITECTURE}
        edges={edges}
        colored={has('colored')}
        selected={thing}
        onSelect={setThing}
        selectedEdge={has('lines') ? line : null}
        onSelectEdge={has('lines') ? setLine : undefined}
        details={has('details') ? (id) => <ArchitectureDetails id={id} /> : undefined}
        movable={has('movable')}
        onMove={(id) => setMoved(id)}
        search={has('search')}
        minimap={has('minimap')}
        animated={has('animated')}
        className="h-160"
      />
      <GraphLegend aria-label="Kinds of thing and of line" entries={architectureKey(has('colored'), running, answer)} />
      <Text variant="muted" aria-live="polite" data-testid="graph-said">
        {said.join(' · ')}
      </Text>
    </Column>
  )
}

/** A line said by its two things. */
function lineName(id: string): string {
  const edge = ARCHITECTURE_LINES.find((it) => it.id === id)
  return edge ? `${nameOf(edge.from)} to ${nameOf(edge.to)}` : id
}
