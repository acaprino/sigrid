// A sigrid-diagram fence accepts data only. Keep incomplete, invalid or unusually large input as the original code.
import * as React from 'react'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { useWords } from '../words'
import type { MarkdownPlugin } from '../internal/markdown'
import type { DiagramHandle, DiagramProps } from './Diagram'
import { exportDiagram } from './diagram-export'
import { DiagramImage, prepareImage } from './diagram-image'
import { DIAGRAM_TYPES, NODE_ROLES, RELATIONS, validateDiagram, type DiagramModel, type DiagramNode, type DiagramEdge } from './diagram-model'

/** Options for `createDiagramPlugin`: zoom/export/source controls, custom export handler, or opt-in interactive `Diagram`. */
export type DiagramPluginOptions = {
  /** Show the zoom, export and source-toggle bar above the diagram. Default `true`. */
  readonly controls?: boolean | undefined
  /** Show Save SVG and Save PNG actions when controls are enabled. Default `true`. */
  readonly export?: boolean | undefined
  /** Handle exported SVG/PNG blobs in the app. Absent: downloads `diagram-<type>.<format>` in the browser. */
  readonly onExport?: ((blob: Blob, format: 'svg' | 'png', model: DiagramModel) => void) | undefined
  /** Optional `Diagram` component from `@acaprino/sigrid/graph`, used when `interactive` is true. */
  readonly diagram?: React.ComponentType<DiagramProps> | undefined
  /** Delegate rendering to the supplied interactive `diagram` (zoom + graph view). Requires `diagram` and `graph.css`. */
  readonly interactive?: boolean | undefined
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const text = (value: unknown): value is string => typeof value === 'string' && value.length <= 512
const strings = (value: unknown) => Array.isArray(value) && value.every(text)

function timingState(value: unknown): boolean {
  if (!record(value) || !Number.isFinite(value.at) || !text(value.label)) return false
  return Object.entries(value).every(([key]) => key === 'at' || key === 'label')
}

function node(value: unknown): value is DiagramNode {
  if (!record(value) || !text(value.id) || !text(value.label)) return false
  return Object.entries(value).every(([key, field]) => {
    switch (key) {
      case 'id': case 'label': case 'detail': return text(field)
      case 'external': return typeof field === 'boolean'
      case 'members': case 'operations': return strings(field)
      case 'states': return Array.isArray(field) && field.every(timingState)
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
  if (Object.keys(value).some(key => FORBIDDEN_KEYS.has(key))) return null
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

function downloadBlob(blob: Blob, filename: string) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  try {
    link.click()
  } finally {
    link.remove()
    // Defer revoke so WebKit finishes starting the download before the object URL disappears.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

// A parent may supply a new source element on every streaming update. Only a change to the text needs layout.
function DiagramFence({ code, source, options }: { code: string; source: React.ReactNode; options?: DiagramPluginOptions | undefined }) {
  const { diagram: words, graph } = useWords()
  const name = words.label
  const sourceId = React.useId()
  const svg = React.useRef<SVGSVGElement>(null)
  const diagramRef = React.useRef<DiagramHandle>(null)
  const [zoom, setZoom] = React.useState(1)
  const [showSource, setShowSource] = React.useState(false)
  const [exporting, setExporting] = React.useState(false)
  const [exportErrorFor, setExportErrorFor] = React.useState<string | null>(null)

  const showControls = options?.controls !== false
  const showExport = options?.export !== false
  const DiagramComp = options?.interactive ? options.diagram : undefined
  const delegateDiagram = Boolean(DiagramComp)

  const parsed = React.useMemo(() => {
    const model = parseDiagram(code)
    if (!model) return null
    if (delegateDiagram) return { model, scene: null }
    try {
      return { model, scene: prepareImage(model) }
    } catch {
      // Keep reading the document even if the layout engine cannot route a particular graph.
      return null
    }
  }, [code, delegateDiagram])

  if (!parsed) return <>{source}</>

  const exportError = exportErrorFor === code

  async function handleExport(format: 'svg' | 'png') {
    if (!parsed || exporting) return
    setExporting(true)
    setExportErrorFor(null)
    try {
      const blob = delegateDiagram
        ? await (diagramRef.current ? diagramRef.current.exportImage(format) : Promise.reject(new Error(words.exportFailed)))
        : await (svg.current ? exportDiagram(svg.current, format) : Promise.reject(new Error(words.exportFailed)))
      if (options?.onExport) {
        options.onExport(blob, format, parsed.model)
      } else {
        downloadBlob(blob, `diagram-${parsed.model.type}.${format}`)
      }
    } catch {
      setExportErrorFor(code)
    } finally {
      setExporting(false)
    }
  }

  const fenceActions = showControls ? (
    <>
      {showExport && (
        <>
          <Button size="sm" variant="ghost" disabled={exporting} onClick={() => { void handleExport('svg') }}>
            {words.saveSvg}
          </Button>
          <Button size="sm" variant="ghost" disabled={exporting} onClick={() => { void handleExport('png') }}>
            {words.savePng}
          </Button>
        </>
      )}
      <Button
        size="sm"
        variant="ghost"
        aria-expanded={showSource}
        aria-controls={showSource ? sourceId : undefined}
        onClick={() => setShowSource(v => !v)}
      >
        {showSource ? words.hideSource : words.showSource}
      </Button>
    </>
  ) : null

  const toolbar = showControls ? (
    <div data-slot="diagram-toolbar" className="mb-2 flex flex-wrap items-center justify-end gap-1">
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={graph.zoomOut}
        disabled={zoom <= 0.5}
        onClick={() => setZoom(v => Math.max(0.5, v - 0.25))}
      >
        <Icon name="zoomOut" />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="min-w-14 font-numeric tabular-nums"
        aria-label={words.reset}
        disabled={zoom === 1}
        onClick={() => setZoom(1)}
      >
        {Math.round(zoom * 100)}%
      </Button>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={graph.zoomIn}
        disabled={zoom >= 3}
        onClick={() => setZoom(v => Math.min(3, v + 0.25))}
      >
        <Icon name="zoomIn" />
      </Button>
      {fenceActions}
    </div>
  ) : null

  if (DiagramComp) {
    return (
      <div data-find-skip="" className="min-w-0">
        {React.createElement(DiagramComp, {
          ref: diagramRef,
          type: parsed.model.type,
          'aria-label': name,
          nodes: parsed.model.nodes,
          edges: parsed.model.edges,
          interactive: true,
          toolbarExtra: fenceActions,
        })}
        {exportError && (
          <p role="alert" data-slot="diagram-export-error" className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
            {words.exportFailed}
          </p>
        )}
        {showSource && <div id={sourceId} data-slot="diagram-source" className="mt-2">{source}</div>}
      </div>
    )
  }

  if (!parsed.scene) return <>{source}</>

  return (
    <div data-find-skip="" data-slot="diagram" data-type={parsed.model.type} className="min-w-0">
      {toolbar}
      <DiagramImage type={parsed.model.type} name={name} scene={parsed.scene} svg={svg} scale={showControls ? zoom : 1} />
      {exportError && (
        <p role="alert" data-slot="diagram-export-error" className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-xs text-destructive">
          {words.exportFailed}
        </p>
      )}
      {showSource && <div id={sourceId} data-slot="diagram-source" className="mt-2">{source}</div>}
    </div>
  )
}

/** Build a Markdown plugin drawing closed `sigrid-diagram` fences with optional zoom, export, source toggle, or interactive `Diagram`. */
export function createDiagramPlugin(options?: DiagramPluginOptions): MarkdownPlugin {
  return {
    languages: ['sigrid-diagram'],
    render: ({ code, open, source }) => {
      if (open || !parseDiagram(code)) return source
      return <DiagramFence code={code} source={source} options={options} />
    },
  }
}

/** Draw JSON in closed sigrid-diagram fences in MarkdownBlocks and MarkdownDocument. */
export const diagramPlugin: MarkdownPlugin = /* @__PURE__ */ createDiagramPlugin()
