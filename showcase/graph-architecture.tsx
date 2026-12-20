// The architecture of a command-line runtime, as a graph the showcase and the graph bench both draw: callers, the
// entry surfaces, a router, a policy boundary around the three steps that run a request, the provider adapters and
// what comes back. It exercises what `GraphCanvas` has for a diagram read at a glance: the things wear the colour of
// their kind (`colored`), the areas are open groups, one nested in another and dashed as a boundary (`frame`), the
// lines have colours of the palette (`color`) and the request that runs is a flow (`flow`). The places are the
// showcase's own (a thing's `x` and `y` are from the corner of its group, a line's `points` in the canvas's px), so the
// whole diagram is in sight at once. `ArchitectureDetails` is the card of the chosen thing (`details`): what it is and
// the lines it is part of, in words.
import type { GraphEdge, GraphLegendEntry, GraphNode } from '../src/graph'
import { Column, PopoverDescription, PopoverHeader, PopoverTitle, Text } from '../src/primitives'

/** The kinds of thing, each a colour of the palette (`COLORS`) and its word in the key. */
const KIND = { surface: '#1fa3b4', logic: '#2f9e6e', storage: '#7b68ee', policy: '#e34432', transport: '#e8772e', outside: '#6b7a8f', area: '#f5a623' } as const

export const ARCHITECTURE: readonly GraphNode[] = [
  { id: 'callers', label: 'Callers', detail: 'human · coding agent', color: KIND.outside, external: true, x: 0, y: 292, width: 192, height: 56 },
  { id: 'runtime', label: 'Local package', detail: 'Python runtime', color: KIND.area, open: true, x: 232, y: 96, width: 1152, height: 392 },
  { id: 'entry', label: 'Entry surfaces', detail: 'npm shim · Python CLI · MCP', icon: 'terminal', color: KIND.surface, group: 'runtime', x: 16, y: 196, width: 192, height: 56 },
  { id: 'router', label: 'Command router', detail: 'run · review · doctor · session', icon: 'code', color: KIND.logic, group: 'runtime', x: 240, y: 196, width: 192, height: 56 },
  { id: 'config', label: 'Config and selection', detail: 'files · explicit provider team', icon: 'data', color: KIND.storage, group: 'runtime', x: 480, y: 56, width: 192, height: 56 },
  { id: 'boundary', label: 'Execution-policy boundary', color: KIND.policy, frame: 'dashed', open: true, group: 'runtime', x: 464, y: 140, width: 672, height: 132 },
  { id: 'policy', label: 'Execution policy', detail: 'read_only · write · yolo', icon: 'lock', color: KIND.policy, group: 'boundary', x: 16, y: 56, width: 192, height: 56 },
  { id: 'workflow', label: 'Invocation workflow', detail: 'parallel · chain · debate', icon: 'code', color: KIND.logic, group: 'boundary', x: 240, y: 56, width: 192, height: 56 },
  { id: 'adapters', label: 'Provider adapters', detail: 'detect · run · poll · cancel', icon: 'layers', color: KIND.transport, group: 'boundary', x: 464, y: 56, width: 192, height: 56 },
  { id: 'daemon', label: 'Session daemon', detail: 'detached worker · Unix socket', icon: 'code', color: KIND.logic, group: 'runtime', x: 240, y: 312, width: 192, height: 56 },
  { id: 'state', label: 'Session state', detail: 'state.json · history.jsonl', icon: 'data', color: KIND.storage, group: 'runtime', x: 464, y: 312, width: 192, height: 56 },
  { id: 'transport', label: 'Answer transport', detail: 'plain · JSON · JSONL', icon: 'layers', color: KIND.transport, group: 'runtime', x: 704, y: 312, width: 192, height: 56 },
  { id: 'artifacts', label: 'Invocation artifacts', detail: 'answers · result.md · run.json', icon: 'inbox', color: KIND.storage, group: 'runtime', x: 928, y: 312, width: 192, height: 56 },
  { id: 'providers', label: 'Provider CLIs', detail: 'Claude · Codex · Pi · 7 more', icon: 'globe', color: KIND.outside, external: true, x: 1160, y: 0, width: 192, height: 56 },
  { id: 'consumers', label: 'Output consumers', detail: 'terminal · calling agent · CI', color: KIND.outside, external: true, x: 1160, y: 520, width: 192, height: 56 },
]

/** The request that runs, from the caller to the provider: a flow, in the colour of the logic. */
const REQUEST = { color: KIND.logic, flow: true } as const
/** The answer on its way back: the colour of the transport. */
const ANSWER = { color: KIND.transport, directed: true } as const

export const ARCHITECTURE_LINES: readonly GraphEdge[] = [
  { id: 'a1', from: 'callers', to: 'entry', ...REQUEST },
  { id: 'a2', from: 'entry', to: 'router', ...REQUEST },
  { id: 'a3', from: 'router', to: 'policy', ...REQUEST },
  { id: 'a4', from: 'config', to: 'policy', style: 'dashed', color: KIND.storage, directed: true, points: [{ x: 808, y: 208 }, { x: 808, y: 292 }] },
  { id: 'a5', from: 'policy', to: 'workflow', ...REQUEST },
  { id: 'a6', from: 'workflow', to: 'adapters', ...REQUEST },
  { id: 'a7', from: 'adapters', to: 'providers', label: 'native CLI / ACP', ...REQUEST, points: [{ x: 1256, y: 292 }, { x: 1256, y: 56 }] },
  { id: 'a8', from: 'adapters', to: 'transport', label: 'decode events', ...ANSWER, points: [{ x: 1256, y: 348 }, { x: 1256, y: 384 }, { x: 1032, y: 384 }, { x: 1032, y: 408 }] },
  { id: 'a9', from: 'transport', to: 'artifacts', ...ANSWER },
  { id: 'a10', from: 'artifacts', to: 'consumers', label: 'raw answers', ...ANSWER, points: [{ x: 1256, y: 464 }, { x: 1256, y: 520 }] },
  { id: 'a11', from: 'router', to: 'daemon', style: 'dashed', color: KIND.storage, directed: true, label: 'start · send · resume', points: [{ x: 568, y: 348 }, { x: 568, y: 408 }] },
  { id: 'a12', from: 'daemon', to: 'state', style: 'dashed', color: KIND.storage, directed: true },
]

/** The key: the kinds of thing, then the kinds of line. */
export const ARCHITECTURE_KEY: readonly GraphLegendEntry[] = [
  { thing: true, color: KIND.surface, label: 'Surface', count: 1 },
  { thing: true, color: KIND.logic, label: 'Logic', count: 3 },
  { thing: true, color: KIND.storage, label: 'Storage', count: 3 },
  { thing: true, color: KIND.policy, label: 'Policy', count: 1 },
  { thing: true, color: KIND.transport, label: 'Transport', count: 2 },
  { thing: true, color: KIND.outside, label: 'Outside', count: 3 },
  { color: KIND.logic, label: 'Request', count: 6 },
  { color: KIND.transport, label: 'Answer', count: 3 },
  { style: 'dashed', color: KIND.storage, label: 'Session and config', count: 3 },
]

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
