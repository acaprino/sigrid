# Diagram

Follow one order from the customer to the database. In **Assemblies → Diagram** choose a question,
then open **Use this example** to copy Markdown, React or a Codex prompt. The
[21 examples](../agents/diagrams.md) work from the installed package without the showcase.

| You have | Start with | What you get |
|---|---|---|
| Nodes and connections in React | `Diagram` from `@acaprino/sigrid/graph` | Named notation, optional controls and full SVG or PNG export |
| A chat, reader or generated Markdown | [`diagramPlugin` or `createDiagramPlugin`](#markdown-and-coding-agents) from `@acaprino/sigrid/graph` | A static drawing from a closed JSON fence with zoom, raw source toggle, SVG/PNG export and optional interactive graph mode |
| A streaming `sigrid-ui` surface | [`createGenerativeDiagrams`](#generative-ui-diagrams) from `@acaprino/sigrid/generative` | Any of the 21 diagram types composed alongside other Sigrid generative parts |
| A map with groups, selection and a legend | [`GraphCanvas` and `GraphLegend`](patterns.md#a-diagram-read-at-a-glance) | A workspace to navigate and edit relationships |
| Existing Mermaid text | `MermaidDiagram` or `mermaidPlugin` from `@acaprino/sigrid/mermaid` | A rendering of the original language with the optional Mermaid peer |

## Draw the first view

In an existing Sigrid app, add this file and render `<Orders />`. The app supplies the base styles and theme.
Only the API talks to the database. The labels show which protocol crosses each boundary.

```tsx
import { NARROW, useMedia } from '@acaprino/sigrid'
import { Diagram, type DiagramModel } from '@acaprino/sigrid/graph'
import '@acaprino/sigrid/graph.css'

const model = {
  type: 'c4-container',
  nodes: [
    { id: 'web', label: 'Web app', detail: 'React' },
    { id: 'api', label: 'Orders API', detail: 'TypeScript' },
    { id: 'db', label: 'Order database', role: 'database', detail: 'PostgreSQL' },
  ],
  edges: [
    { from: 'web', to: 'api', label: 'HTTPS', flow: true },
    { from: 'api', to: 'db', label: 'SQL', flow: true },
  ],
} satisfies DiagramModel

export default function Orders() {
  const narrow = useMedia(NARROW)
  return <Diagram {...model} aria-label="Order storage" direction={narrow ? 'down' : 'right'} interactive />
}
```

The SVG uses Sigrid's theme tokens. It scrolls inside its own region when wide. `interactive` adds zoom controls and
**Explore graph**, which opens the connections in [GraphCanvas](patterns.md#a-diagram-read-at-a-glance).
Use **Show notation** to return. Include the graph stylesheet for the canvas. You can omit it for the static
SVG and Markdown. Keep the node and edge arrays stable between changes so the component can reuse its layout.

## Document a repository with Codex

Start at a real entry point, such as the handler for submitting an order. Follow one feature through the
application. Use a separate diagram for each question.

| Question | View | Evidence to check |
|---|---|---|
| Who uses the shop? | [Context](../agents/diagrams.md#c4-context) | Actors, external contracts and system boundary |
| What runs separately? | [Container](../agents/diagrams.md#c4-container) | Entrypoints, deployment files, database clients |
| What handles a request inside the API? | [Component](../agents/diagrams.md#c4-component) | Handler, service, repository and actual wiring |
| Which method implements the operation? | [Code](../agents/diagrams.md#c4-code) | Type definitions and signatures |
| When does checkout receive confirmation? | [Sequence](../agents/diagrams.md#sequence) | Ordered calls, awaits, replies and tests |

Try this prompt after replacing the feature with one in your repository.

> Trace checkout from the submit handler to persistence. Read the source and configuration without
> changing files. Give me a `c4-container` view followed by a `sequence` view, each in a separate closed
> `sigrid-diagram` fence. Use JSON with `type`, `nodes` and `edges`. Each node needs an `id` and `label`.
> Each edge needs `from` and `to` matching node IDs. Order messages by execution and mark replies with
> `"relation": "return"`. Cite a file and symbol for each connection below the diagram. State gaps
> separately. Leave out secrets, private URLs and customer data.

Compare the last write and the first confirmation with the actual code. If a queue intervenes, show the
handoff. A successful enqueue alone cannot establish that the database write completed.

## Choose a type

`DIAGRAM_TYPES` lists the 21 values of `DiagramType`. The table describes the supported subset of each notation.
The component presents the data supplied by the app. It does not infer a model from source code, interpret XMI or
check full UML conformance.

| Family | Type | What to supply |
|---|---|---|
| UML structure | `class` | `members` for attributes and `operations` for methods. Set `relation` on each edge. |
| | `object` | An underlined `label` such as `cart42 : Order` and slot values in `members`. |
| | `component` | Components and dependency edges labelled with the interface. |
| | `composite-structure` | Internal parts in `members`. Separate nodes can use `part` and `port` roles. |
| | `package` | Tabbed packages and dependencies such as an import. |
| | `deployment` | Devices with deployed artifacts in `members`. Use a labelled association for a connection. |
| | `profile` | Stereotypes with tags in `members`, a `metaclass` node and an `extension` edge. |
| UML behaviour | `use-case` | An `actor` node and oval use cases. Use `include` or `extend` on the relevant edges. |
| | `activity` | Actions, guards in edge labels and the roles `initial`, `decision`, `fork`, `join`, `final`. |
| | `state-machine` | Rounded states and transitions labelled with events. |
| | `sequence` | Participants in node order, messages in edge order. Self calls and `return` messages are supported. |
| | `communication` | Instances and messages. The order of the edges supplies the message numbers. |
| | `interaction-overview` | Interaction references in frames and activity control nodes. |
| | `timing` | One track per node with ordered `states` on a shared time axis. Pass an empty edge list. |
| C4 | `c4-context` | People (`role: 'person'`), systems and external systems (`external: true`). |
| | `c4-container` | Containers and databases. Put the technology in `detail`. |
| | `c4-component` | Components inside one container and the calls between them. |
| | `c4-code` | The classes and operations implementing a component, using class notation. |
| Graphs | `dag` | Directed dependencies. The component rejects cycles, including self loops. |
| | `dfd` | Use `entity`, `process` and `store` roles. Label each edge with the data exchanged. |
| | `graph` | General relationships. Set `directed: false` for an undirected connection. |

## Shape the model

Nodes use `id` and `label`. Edges use `from` and `to` with optional `id` and `label`. IDs must be unique within
each collection. Use `relation: 'inheritance'` or `'realization'` from the implementing class to its parent or
interface. `'composition'` and `'aggregation'` put the diamond at the whole (`from`). `'association'` has no arrow,
`'dependency'` has a dashed arrow and `'extension'` points at the metaclass. A label can describe multiplicity.

`direction` is `right` or `down`. Activity and interaction overview default to `down`. To place symbols yourself,
pass `autoLayout={false}` and the top left `x` and `y` of each node in pixels. An edge may supply finite route points. Labels follow the midpoint of the routed path.
Sequence and timing always use their own axes. In timing diagrams use one time unit for the entire model and name it
in the labels. Every track needs at least one state. Times increase strictly within a track. The graph editor is
unavailable for timing tracks.

```tsx
import { Diagram } from '@acaprino/sigrid/graph'

export const writeTrack = <Diagram type="timing" aria-label="Database writes in milliseconds" edges={[]} nodes={[
  { id: 'db', label: 'DB (ms)', states: [
    { at: 0, label: 'Idle' }, { at: 12, label: 'Writing' }, { at: 45, label: 'Idle' },
  ] },
]} />
```

## Trace a repository

Use the optional `sigrid-diagrams` skill to turn an existing codebase into a set of views.
Search for `sigrid-diagrams` with Ctrl+K (Cmd+K on Mac) and copy the prompt from **For agents → Reference → Document a repository**. You can also ask for one specific view.

> Use sigrid-diagrams to trace an order from submission to storage. Draw the four C4 levels and a
> sequence diagram. Cite the file and symbol for each connection. List unverified assumptions separately.

The agent follows entry points, calls and configuration. The optional Node generator takes a chain of
C4 views with source fragments and checks each fragment against a local file. It outputs ordinary
`sigrid-diagram` blocks with line references underneath. It needs no project dependencies. A matching
line verifies the citation. The agent still checks direction, control flow and the active configuration.

Try the [catalogue example](https://github.com/acaprino/sigrid/tree/main/plugins/sigrid/skills/sigrid-diagrams)
in a toolkit checkout containing the skill. From the repository root run

```sh
skill=plugins/sigrid/skills/sigrid-diagrams
node "$skill/scripts/c4.mjs" < "$skill/examples/catalog.json"
```

The result follows `sigrid-catalog --search` into `searchMatcher`. A query with no exact matches can use
`needScore` to rank demos. The component view shows the condition on that connection.

## Edit and export

Use `editable` with `onChange` to add or remove nodes, connect them and delete connections in the graph view.
The app owns the model, labels, members and undo.
Each occurrence of a repeated message can be deleted separately. The graph lists self calls beneath the canvas.
The app receives the original edges without display numbers or temporary IDs. Keep the updated `DiagramData` in state. `selected` and
`onSelect` let the app inspect a node. Use `onOpen` with `openLabel` for drill-down or `onToggle` for groups.
GraphCanvas handles navigation, group frames, search, minimap, pan, path steps and motion for `flow` edges.
The SVG keeps the notation and a still mark for flow. Group expansion and other canvas controls stay in that view.

`validateDiagram(model)` returns `null` on success or a `DiagramIssue` for a duplicate ID, unknown endpoint, cycle,
undirected DAG edge or invalid track. Use `validateDiagram(model, false)` to check manual positions too.
Invalid input shows `fallback` or a localised message. An invalid edit calls `onInvalidChange` and leaves the model intact.

```tsx
import { useRef, useState } from 'react'
import { Diagram, type DiagramData, type DiagramHandle } from '@acaprino/sigrid/graph'
import { Button } from '@acaprino/sigrid/primitives'
import '@acaprino/sigrid/graph.css'

export function Pipeline({ initial, save }: { initial: DiagramData, save: (image: Blob) => void }) {
  const [data, setData] = useState(initial)
  const ref = useRef<DiagramHandle>(null)
  return <>
    <Diagram type="dag" aria-label="Release pipeline" {...data} ref={ref} editable onChange={setData} />
    <Button onClick={async () => {
      if (ref.current) save(await ref.current.exportImage('svg'))
    }}>Save SVG</Button>
  </>
}
```

`exportImage('svg')` and `exportImage('png')` return a Blob of the complete notation in the current theme, including
content outside the current viewport. PNG uses up to 2× resolution, bounded by 8192 pixels per side and 16 megapixels.

## Markdown and coding agents

Use `diagramPlugin` or `createDiagramPlugin` in `Chat` (`Chat.plugins`), `MarkdownBlocks` (`/components`) or
`MarkdownDocument` (`/markdown`). The plugin reads a closed `sigrid-diagram` fence containing JSON with `type`,
`nodes` and `edges`.

```tsx
import { Chat, type ChatProps } from '@acaprino/sigrid/assemblies'
import { MarkdownBlocks } from '@acaprino/sigrid/components'
import { createDiagramPlugin, diagramPlugin } from '@acaprino/sigrid/graph'

const plugins = [diagramPlugin]

export function ArchitectureNote({ text }: { text: string }) {
  return <MarkdownBlocks text={text} plugins={plugins} />
}

// Or in Chat, with custom export handling or interactive exploration:
const chatPlugins = [
  createDiagramPlugin({
    onExport: (blob, format, model) => saveDiagramFile(blob, `${model.type}.${format}`),
  }),
]

export function ArchitectureChat(props: ChatProps) {
  return <Chat {...props} plugins={chatPlugins} />
}
```

Pass the whole block below as `text`, including the opening and closing lines. The return message is dashed.

```sigrid-diagram
{
  "type": "sequence",
  "nodes": [{"id":"web","label":"Checkout"},{"id":"api","label":"Orders"}],
  "edges": [
    {"from":"web","to":"api","label":"submit()"},
    {"from":"api","to":"web","relation":"return","label":"confirmed"}
  ]
}
```

By default `diagramPlugin` (`createDiagramPlugin()`) draws static diagrams with zoom controls
(`Zoom out` / `100%` / `Zoom in`), a raw JSON `Show source` / `Hide source` toggle, and `Save SVG` / `Save PNG`
export (or a custom `onExport(blob, format, model)` callback), all with zero React Flow imports and without
requiring `@acaprino/sigrid/graph.css`. Pass `createDiagramPlugin({ controls: false })` for a bare static SVG
with no toolbar, or `createDiagramPlugin({ diagram: Diagram, interactive: true })` to opt into interactive
`GraphCanvas` exploration (import `@acaprino/sigrid/graph.css` once when interactive mode is enabled).

The plugin reuses a closed fence while its text stays unchanged. It accepts node fields `id`, `label`, `role`, `detail`, `external`, `members`,
`operations`, `states` and edge fields `from`, `to`, `id`, `label`, `relation`, `directed`, `flow`, `style`.
Open, malformed and oversized fences stay as source. A fence can contain up to 64,000 characters, 100 nodes,
200 edges, 512 characters per text field and a combined total of 1,024 members, operations and state changes.
This last limit bounds the number of SVG elements created from compact JSON. It applies only to Markdown.
Apply a document limit in your host if readers can submit many blocks. Treat labels as text and keep
control props, links and event handlers in the host app.

### Generative UI diagrams

To let a model compose a `Diagram` directly inside a `sigrid-ui` surface alongside notes, tables or forms, opt in
with `createGenerativeDiagrams` from `@acaprino/sigrid/generative` and inject `Diagram` from `@acaprino/sigrid/graph`:

```tsx
import { Diagram } from '@acaprino/sigrid/graph'
import {
  SIGRID_GENERATIVE, createGenerativeDiagrams, extendGenerativeLibrary, generativePlugin,
} from '@acaprino/sigrid/generative'

const library = extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeDiagrams({ Diagram }))
export const systemPrompt = library.prompt({ mode: 'fenced' })
export const plugins = [generativePlugin({ library, actions, onAction })]
```

This adds the `Diagram(type, label, nodes, edges, direction?, interactive?)` part covering all 21 diagram types
while keeping `@acaprino/sigrid/generative` free of graph dependencies when not opted in. Invalid models render
a localized warning `Note` instead of throwing. See [Available generative parts](ai-documents.md#available-generative-parts).

## Troubleshooting

| Symptom | Check | Fix |
|---|---|---|
| JSON is visible instead of the drawing | Check the language tag, closing backticks, reader plugins and input limits | Try a [known working fence](../agents/diagrams.md#sequence) in the same reader, then restore your data |
| The graph has no styles | The interactive view uses the graph stylesheet | Import `@acaprino/sigrid/graph.css` once |
| An edit disappears | The app owns the data | Save the next model in `onChange` and inspect `onInvalidChange` |
| A DAG connection is refused | Check for `cycle`, `undirected` or `endpoint` | Follow dependencies forward. Use `graph` when cycles are deliberate |
| Zoom changes the preview but the file stays the same | Export always uses the complete notation | Use SVG to preserve detail on a large drawing |
