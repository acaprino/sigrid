// Optional diagram adapter for generative UI. The app supplies Diagram from @acaprino/sigrid/graph so apps without diagrams bundle no React Flow or dagre.
import type * as React from 'react'
import { Note } from '../components/note'
import { g, defineGenerativePart as defineReactPart, type AnyGenerativePart } from '../internal/generative-lang'
import { useWords } from '../words'
import type { DiagramProps } from './Diagram'
import {
  DIAGRAM_TYPES,
  NODE_ROLES,
  RELATIONS,
  validateDiagram,
  type DiagramEdge,
  type DiagramModel,
  type DiagramNode,
  type DiagramType,
} from './diagram-model'

export type GenerativeDiagramComponents = {
  readonly Diagram?: React.ComponentType<DiagramProps> | undefined
}

function GenerativeDiagramBlock({
  DiagramComp,
  type,
  label,
  nodes,
  edges,
  direction,
  interactive,
}: {
  readonly DiagramComp: React.ComponentType<DiagramProps>
  readonly type: DiagramType
  readonly label: string
  readonly nodes: readonly DiagramNode[]
  readonly edges: readonly DiagramEdge[]
  readonly direction?: 'right' | 'down' | undefined
  readonly interactive?: boolean | undefined
}) {
  const words = useWords()
  const model: DiagramModel = { type, nodes, edges }
  const issue = validateDiagram(model)
  if (issue) {
    return <Note tone="warning" announce={false} title={words.diagram[issue]} />
  }
  return (
    <DiagramComp
      type={type}
      aria-label={label}
      nodes={nodes}
      edges={edges}
      {...(direction !== undefined ? { direction } : {})}
      interactive={interactive ?? false}
    />
  )
}

/**
 * Builds an opt-in generative UI part for Sigrid's `Diagram` component from `@acaprino/sigrid/graph` without bundling
 * React Flow or dagre into apps that do not pass it:
 * `extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeDiagrams({ Diagram }))`.
 */
export function createGenerativeDiagrams(
  diagrams: GenerativeDiagramComponents,
): readonly AnyGenerativePart<React.ReactNode>[] {
  if (!diagrams.Diagram) return []
  const DiagramComp = diagrams.Diagram

  const nodeSchema = g.object({
    id: g.string({ description: 'Unique node identifier' }),
    label: g.string({ description: 'Visible node label' }),
    detail: g.optional(g.string({ description: 'Optional secondary line under the label' })),
    external: g.optional(g.boolean({ description: 'Marks an external system or dependency' })),
    role: g.optional(g.enum(NODE_ROLES, { description: 'Optional notation symbol override' })),
    members: g.optional(g.array(g.string(), { max: 64, description: 'Attributes, slots, tags or internal parts' })),
    operations: g.optional(g.array(g.string(), { max: 64, description: 'Operations in a separate compartment' })),
    states: g.optional(
      g.array(
        g.object({
          at: g.number({ description: 'Strictly increasing time point' }),
          label: g.string({ description: 'State label at this time' }),
        }),
        { max: 64, description: 'Timing lifeline states in increasing time order' },
      ),
    ),
  })

  const edgeSchema = g.object({
    from: g.string({ description: 'Source node id' }),
    to: g.string({ description: 'Target node id' }),
    label: g.optional(g.string({ description: 'Optional edge label' })),
    id: g.optional(g.string({ description: 'Optional unique edge id for parallel edges' })),
    directed: g.optional(g.boolean({ description: 'Set false for undirected edges (disallowed in DAGs)' })),
    flow: g.optional(g.boolean({ description: 'Highlights an active process or data flow along the edge' })),
    style: g.optional(g.enum(['solid', 'dashed', 'dotted'] as const, { description: 'Line dash style' })),
    relation: g.optional(g.enum(RELATIONS, { description: 'UML or graph relation semantics' })),
  })

  return [
    defineReactPart({
      name: 'Diagram',
      description: 'Structured UML, C4, DAG, DFD, sequence, timing, or general graph diagram.',
      role: 'content',
      positional: ['type', 'label', 'nodes', 'edges'],
      props: {
        type: g.enum(DIAGRAM_TYPES, { description: 'Diagram notation type (class, sequence, c4-context, dag, dfd, graph, ...)' }),
        label: g.string({ description: 'Accessible diagram summary label' }),
        nodes: g.array(nodeSchema, { max: 100 }),
        edges: g.array(edgeSchema, { max: 200 }),
        direction: g.optional(g.enum(['right', 'down'] as const, { description: 'Layout direction (right or down)' })),
        interactive: g.optional(g.boolean({ default: false, description: 'Enable zoom and interactive graph view (requires graph.css)' })),
      },
      render: ({ props }) => {
        const nodes: DiagramNode[] = props.nodes.map((n) => ({
          id: n.id,
          label: n.label,
          ...(n.detail !== undefined ? { detail: n.detail } : {}),
          ...(n.external !== undefined ? { external: n.external } : {}),
          ...(n.role !== undefined ? { role: n.role } : {}),
          ...(n.members !== undefined ? { members: n.members } : {}),
          ...(n.operations !== undefined ? { operations: n.operations } : {}),
          ...(n.states !== undefined ? { states: n.states.map((s) => ({ at: s.at, label: s.label })) } : {}),
        }))
        const edges: DiagramEdge[] = props.edges.map((e) => ({
          from: e.from,
          to: e.to,
          ...(e.label !== undefined ? { label: e.label } : {}),
          ...(e.id !== undefined ? { id: e.id } : {}),
          ...(e.directed !== undefined ? { directed: e.directed } : {}),
          ...(e.flow !== undefined ? { flow: e.flow } : {}),
          ...(e.style !== undefined ? { style: e.style } : {}),
          ...(e.relation !== undefined ? { relation: e.relation } : {}),
        }))
        return (
          <GenerativeDiagramBlock
            DiagramComp={DiagramComp}
            type={props.type}
            label={props.label}
            nodes={nodes}
            edges={edges}
            direction={props.direction}
            interactive={props.interactive}
          />
        )
      },
    }),
  ]
}
