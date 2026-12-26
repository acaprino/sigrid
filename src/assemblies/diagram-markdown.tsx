// A sigrid-diagram fence accepts data only. Keep incomplete, invalid or unusually large input as the original code.
import * as React from 'react'
import { useWords } from '../words'
import type { MarkdownPlugin } from '../internal/markdown'
import { DiagramImage, prepareImage } from './diagram-image'
import { DIAGRAM_TYPES, NODE_ROLES, RELATIONS, validateDiagram, type DiagramModel, type DiagramNode, type DiagramEdge } from './diagram-model'

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 512
const strings = (value: unknown) => Array.isArray(value) && value.every(text)

function node(value: unknown): value is DiagramNode {
  if (!record(value) || !text(value.id) || !text(value.label)) return false
  return Object.entries(value).every(([key, field]) => {
    switch (key) {
      case 'id': case 'label': case 'detail': return text(field)
      case 'external': return typeof field === 'boolean'
      case 'members': case 'operations': return strings(field)
      case 'states': return Array.isArray(field) && field.every(s => record(s) && Number.isFinite(s.at) && text(s.label))
      case 'role': return NODE_ROLES.some(item => item === field)
      default: return false
    }
  })
}

function edge(value: unknown): value is DiagramEdge {
  if (!record(value) || !text(value.from) || !text(value.to)) return false
  return Object.entries(value).every(([key, field]) => {
    switch (key) {
      case 'from': case 'to': case 'label': case 'id': return text(field)
      case 'directed': case 'flow': return typeof field === 'boolean'
      case 'style': return text(field) && ['dotted', 'dashed', 'solid'].includes(field)
      case 'relation': return RELATIONS.some(item => item === field)
      default: return false
    }
  })
}

export function parseDiagram(code: string): DiagramModel | null {
  if (code.length > 64_000) return null
  let value: unknown
  try { value = JSON.parse(code) } catch { return null }
  if (!record(value)) return null
  const { type, nodes, edges } = value
  const kind = DIAGRAM_TYPES.find(t => t === type)
  if (!kind || !Array.isArray(nodes) || !nodes.length || nodes.length > 100 || !nodes.every(node) ||
      !Array.isArray(edges) || edges.length > 200 || !edges.every(edge)) return null
  // A small JSON object can still contain thousands of very short rows, each creating multiple SVG elements.
  let rows = 0
  for (const n of nodes) {
    rows += (n.members?.length ?? 0) + (n.operations?.length ?? 0) + (n.states?.length ?? 0)
    if (rows > 1024) return null
  }
  const model = { type: kind, nodes, edges }
  return validateDiagram(model) ? null : model
}

// A parent may supply a new source element on every streaming update. Only a change to the text needs layout.
function DiagramFence({ code, source }: { code: string; source: React.ReactNode }) {
  const name = useWords().diagram.label
  const content = React.useMemo(() => {
    const model = parseDiagram(code)
    if (!model) return null
    try {
      return <div data-find-skip="" data-slot="diagram" data-type={model.type} className="min-w-0">
        <DiagramImage type={model.type} name={name} scene={prepareImage(model)} />
      </div>
    } catch {
      // Keep reading the document even if the layout engine cannot route a particular graph.
      return null
    }
  }, [code, name])
  return content ?? source
}

/** Draw JSON in closed sigrid-diagram fences in MarkdownBlocks and MarkdownDocument. */
export const diagramPlugin: MarkdownPlugin = {
  languages: ['sigrid-diagram'],
  render: ({ code, open, source }) => open ? source : <DiagramFence code={code} source={source} />,
}
