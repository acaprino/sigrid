// Sigrid Canvas. React Flow owns the viewport and transient drag geometry.
// Only completed gestures go into AppModel, where every frame points to an existing screen.
import * as React from 'react'
import { Background, NodeResizer, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow, type Node, type NodeProps, type ResizeParams, type Viewport } from '@xyflow/react'
import { Button, Icon, Input, Select, Textarea } from '../../src/primitives'
import { CopyButton, Disclosure, FormField } from '../../src/components'
import { AppShell, Toolbar, ToolbarButton, ToolbarSeparator, ToolbarSpacer } from '../../src/layout'
import { PROPOSAL_PROMPT, REVIEW_PROMPT } from './agent-prompts'
import { arrangeFrames, duplicateFrame, handoff, intakeLayout, MAX_SIZE, MIN_HEIGHT, MIN_WIDTH, partsOf, PRESETS, proposedText, replaceText, type BoardFrame, type BoardPart } from './board-model'
import type { AppModel } from './model'
import { PreviewFrame } from './preview'
import type { Selection } from './project'
import type { HostKind } from './render'

type CanvasProps = {
  app: AppModel
  host: HostKind
  frames: BoardFrame[]
  frame: BoardFrame
  partId: string | null
  preview: AppModel
  viewport: React.RefObject<{ frame: string; view: Viewport } | null>
  onChange: (app: AppModel) => void
  onSelect: (selection: Partial<Selection>) => void
  onAdd: () => void
  titleBar: React.ReactNode
  inspector: (content: React.ReactNode) => React.ReactNode
  status: string
  download: (name: string, data: string, type: string) => void
}

const CAPTION = 48
type PreviewNode = Node<{
  name: string
  preview: AppModel | null
  src: string
  live: boolean
  notes: number
  resize: (id: string, box: ResizeParams) => void
}, 'preview'>

function Preview({ id, data, selected, width, height }: NodeProps<PreviewNode>) {
  const { resize } = data
  const settle = React.useCallback((_: unknown, box: ResizeParams) => resize(id, box), [id, resize])
  return (
    <div data-preview={id} className="flex size-full flex-col rounded-lg bg-paper shadow-lg">
      <NodeResizer isVisible={selected && !data.live} minWidth={MIN_WIDTH} minHeight={MIN_HEIGHT + CAPTION} maxWidth={MAX_SIZE} maxHeight={MAX_SIZE + CAPTION} onResizeEnd={settle} />
      <div className={`flex shrink-0 items-center gap-2 rounded-t-lg px-4 text-sm ${selected ? 'bg-selected text-selected-ink' : 'text-ink'}`} style={{ height: CAPTION }}>
        <Icon name="move" />
        <span className="min-w-0 flex-1 truncate font-medium">{data.name}</span>
        {data.notes > 0 && <span className="flex items-center gap-1"><Icon name="comment" />{data.notes}</span>}
        <span className="tabular-nums">{Math.round(width ?? 0)} × {Math.round((height ?? CAPTION) - CAPTION)}</span>
      </div>
      {data.preview ? <PreviewFrame app={data.preview} title={data.name + ' preview · ' + id} src={data.src} inert={!data.live} tabIndex={data.live ? 0 : -1}
        className={`min-h-0 w-full flex-1 rounded-b-lg border-0 ${data.live ? 'nodrag nopan nowheel' : 'pointer-events-none'}`} />
        : <div className="flex flex-1 items-center justify-center p-4 text-ink-mute">Select to load preview</div>}
    </div>
  )
}
const TYPES = { preview: Preview }
const MAX_PREVIEWS = 6
const FIT = { padding: 32, maxZoom: 1 }
const FOCUS = { padding: 12, maxZoom: 1 }

function Dimensions({ frame, update }: { frame: BoardFrame; update: (change: Partial<BoardFrame>) => void }) {
  const preset = Object.entries(PRESETS).find(([, [w, h]]) => w === frame.width && h === frame.height)
  return <>
    <FormField label="Preview size">
      <Select value={preset?.[0] ?? 'Custom'} options={[
        ...Object.entries(PRESETS).map(([value, [w, h]]) => ({ value, label: `${value} · ${w} × ${h}` })),
        ...(!preset ? [{ value: 'Custom', label: 'Custom' }] : []),
      ]} onValueChange={name => {
        const size = PRESETS[name as keyof typeof PRESETS]
        if (size) update({ width: size[0], height: size[1] })
      }} />
    </FormField>
    <div className="grid grid-cols-2 gap-2">
      {(['width', 'height'] as const).map(axis => {
        const min = axis === 'width' ? MIN_WIDTH : MIN_HEIGHT
        return <FormField key={axis} label={axis === 'width' ? 'Width' : 'Height'}>
          <Input key={frame.id + frame[axis]} type="number" min={min} max={MAX_SIZE} defaultValue={frame[axis]}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
            onBlur={e => {
              const value = e.currentTarget.valueAsNumber
              if (Number.isInteger(value) && value >= min && value <= MAX_SIZE && value !== frame[axis]) update({ [axis]: value })
              else e.currentTarget.value = String(frame[axis])
            }} />
        </FormField>
      })}
    </div>
  </>
}

function Notes({ app, frames, frame, parts, part, choose, change, download }: {
  app: AppModel; frames: BoardFrame[]; frame: BoardFrame; parts: BoardPart[]; part: BoardPart | undefined
  choose: (part: string | null) => void; change: (app: AppModel) => void; download: CanvasProps['download']
}) {
  const [draft, setDraft] = React.useState('')
  const [proposal, setProposal] = React.useState('')
  const after = proposedText(proposal, app, frame, part)
  const save = (comments: BoardFrame['comments']) => change({ ...app, board: frames.map(f => f === frame ? { ...frame, comments } : f) })
  return <>
    <FormField label="Comment on">
      <Select value={part?.id ?? ''} options={[{ value: '', label: 'Whole frame' }, ...parts.map(p => ({ value: p.id, label: p.region + ' · ' + p.label }))]}
        onValueChange={id => { choose(id || null); setProposal('') }} />
    </FormField>
    <div className="flex flex-col gap-2">
      <Textarea aria-label="New comment" rows={2} placeholder="What should change?" maxLength={2000} value={draft} onChange={event => setDraft(event.target.value)} />
      <Button variant="outline" size="sm" disabled={!draft.trim()} onClick={() => {
        save([...frame.comments, { part: part?.id ?? null, text: draft.trim() }])
        setDraft('')
      }}>Add comment</Button>
      {frame.comments.map((note, i) => {
        const target = parts.find(p => p.id === note.part)
        return <div key={i} className="flex flex-col items-start gap-1 border-b border-line py-2">
          {target && target.id !== part?.id
            ? <Button variant="ghost" size="sm" onClick={() => { choose(target.id); setProposal('') }}><span className="truncate">{target.label}</span></Button>
            : <span className="text-xs text-ink-mute">{note.part ? target?.label ?? 'Part unavailable' : 'Whole frame'}</span>}
          <p className="whitespace-pre-wrap text-sm wrap-anywhere">{note.text}</p>
          <Button size="sm" variant="ghost" onClick={() => save(frame.comments.filter((_, n) => n !== i))}>Resolve</Button>
        </div>
      })}
    </div>
    <Disclosure label="Agent handoff">
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-xs text-ink-mute">Download the app name, frame layouts, selected part and this frame’s comments for your agent. Review the file before sharing.</p>
        <Button size="sm" variant="outline" onClick={() => download('sigrid-canvas.json', JSON.stringify(handoff(app, frames, frame, part), null, 2) + '\n', 'application/json')}>
          <Icon name="download" /> Download selection
        </Button>
        <CopyButton size="sm" label="Copy review prompt" value={REVIEW_PROMPT} showLabel />
        {part?.field && <CopyButton size="sm" label="Copy proposal prompt" value={PROPOSAL_PROMPT} showLabel />}
        <a className="text-sm text-accent underline" href="./?view=agents#agents-canvas" target="_blank" rel="noreferrer">How to work with an agent</a>
        {part?.field ? <>
          <FormField label="Agent proposal" help="Paste the JSON from propose_text_edit.">
            <Textarea rows={3} maxLength={20000} value={proposal} onChange={e => setProposal(e.target.value)} />
          </FormField>
          {after !== null ? <>
            <div className="text-sm wrap-anywhere">
              <p>Current</p><p className="whitespace-pre-wrap text-ink-mute">{part.value}</p>
              <p className="mt-2">Proposed</p><p className="whitespace-pre-wrap">{after}</p>
              {part.region.startsWith('Shared') && <p className="mt-2">This part is shared by all screens.</p>}
            </div>
            <Button onClick={() => { change(replaceText({ ...app, board: frames }, frame.screen, part, after)); setProposal('') }}>Apply text change</Button>
          </> : proposal && <p role="status" className="text-sm">Invalid proposal or selection changed. Request a fresh proposal.</p>}
        </> : <p className="text-xs text-ink-mute">Select a part with a text field or label to review a proposed edit.</p>}
      </div>
    </Disclosure>
  </>
}

function LayoutFile({ app, frames, apply }: { app: AppModel; frames: BoardFrame[]; apply: (next: BoardFrame[]) => void }) {
  const input = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<{ data: unknown }>()
  const parsed = React.useMemo(() => intakeLayout(file?.data, frames, app.screens), [file, frames, app.screens])
  return <Disclosure label="Antidraw layout">
    <div className="flex flex-col gap-2 pt-2">
      <p className="text-xs text-ink-mute">Match canvas.json v1 to screen names or IDs. Only the first frame of each match moves and resizes. Sizes stay within 320–4096 px.</p>
      <input ref={input} hidden type="file" accept=".json,application/json" aria-label="Antidraw canvas.json" onChange={async event => {
        const chosen = event.target.files?.[0]
        event.target.value = ''
        if (!chosen) return
        setFile(undefined)
        try {
          setFile({ data: chosen.size <= 4 * 1024 * 1024 ? JSON.parse(await chosen.text()) : null })
        } catch {
          setFile({ data: null })
        }
      }} />
      <Button size="sm" variant="outline" onClick={() => input.current?.click()}>Choose canvas.json</Button>
      {file && <p role="status" className="text-sm">{parsed ? `${parsed.matched} matched, ${parsed.skipped} skipped.` : 'Choose a canvas.json v1 file up to 4 MiB.'}</p>}
      {parsed && <div className="max-h-40 overflow-auto text-xs wrap-anywhere">
        {parsed.changes.map(change => <p key={change}>{change}</p>)}
        {parsed.skippedNames.length > 0 && <p className="text-ink-mute">Skipped · {parsed.skippedNames.join(', ')}</p>}
      </div>}
      {parsed && parsed.matched > 0 && <Button size="sm" onClick={() => { apply(parsed.frames); setFile(undefined) }}>Apply layout</Button>}
    </div>
  </Disclosure>
}

export function DesignCanvas(props: CanvasProps) {
  return <ReactFlowProvider><Board {...props} /></ReactFlowProvider>
}

function Board({ app, host, frames, frame, preview, partId, viewport, onChange: commit, onSelect, onAdd, titleBar, inspector, status, download }: CanvasProps) {
  const flow = useReactFlow<PreviewNode>()
  const [liveFrame, setLiveFrame] = React.useState<string | null>(null)
  const live = liveFrame === frame.id

  const [restored] = React.useState(() => viewport.current?.frame === frame.id ? viewport.current.view : undefined)
  const [zoom, setZoom] = React.useState(restored?.zoom ?? 1)
  const screen = app.screens.find(s => s.id === frame.screen)!
  const parts = React.useMemo(() => partsOf(app, screen), [app, screen])
  const part = parts.find(p => p.id === partId)
  // Keep the last comparisons available without mounting an iframe per imported frame.
  const [recent, setRecent] = React.useState<string[]>([])
  const loaded = React.useMemo(() => {
    const ids = frames.map(f => f.id)
    return new Set([...new Set([frame.id, ...recent.filter(id => ids.includes(id)), ...ids])].slice(0, MAX_PREVIEWS))
  }, [frame.id, frames, recent])

  const update = React.useCallback((id: string, change: Partial<BoardFrame>) => {
    commit({ ...app, board: frames.map(f => f.id === id ? { ...f, ...change } : f) })
  }, [app, commit, frames])
  const resize = React.useCallback((id: string, { x, y, width, height }: ResizeParams) => {
    update(id, { x, y, width, height: height - CAPTION })
  }, [update])
  const select = (id: string) => {
    if (frame.id === id) return
    const next = frames.find(f => f.id === id)
    setLiveFrame(null)
    setRecent(previous => [frame.id, ...previous.filter(f => f !== frame.id)].slice(0, MAX_PREVIEWS - 1))
    onSelect({ frameId: id, screenId: next?.screen ?? frame.screen, partId: null })
  }
  const names = React.useMemo(() => new Map(app.screens.map(s => [s.id, s.name || 'Screen'])), [app.screens])
  const layout = React.useMemo(() => frames.map((f): PreviewNode => ({
    id: f.id, type: 'preview', position: { x: f.x, y: f.y }, width: f.width, height: f.height + CAPTION,
    selected: f.id === frame.id,
    data: {
      name: names.get(f.screen)!, preview: loaded.has(f.id) ? preview : null, notes: f.comments.length, resize, live: live && f.id === frame.id,
      src: `run.html?host=${host}&touch=${f.width < 620 ? 1 : 0}&screen=${encodeURIComponent(f.screen)}`,
    },
  })), [frames, frame.id, host, live, names, resize, loaded, preview])
  const [initialFit] = React.useState(() => window.innerWidth < 620 ? { ...FOCUS, nodes: [{ id: frame.id }] } : FIT)
  const [nodes, setNodes, move] = useNodesState(layout)
  React.useLayoutEffect(() => setNodes(layout), [layout, setNodes])
  const focus = React.useCallback((id: string) => void flow.fitView({ ...FOCUS, nodes: [{ id }] }), [flow])
  const refit = React.useRef(false)
  React.useEffect(() => {
    viewport.current = { frame: frame.id, view: flow.getViewport() }
  }, [flow, frame.id, viewport])
  const count = React.useRef(frames.length)
  React.useEffect(() => {
    if (!refit.current && count.current === frames.length) return
    refit.current = false
    count.current = frames.length
    if (window.innerWidth < 620) focus(frame.id)
    else void flow.fitView(FIT)
  }, [frames, frame.id, flow, focus])
  const placeFrames = (board: BoardFrame[]) => {
    refit.current = true
    commit({ ...app, board })
  }
  const sizeFrame = (patch: Partial<BoardFrame>) => {
    // When the frames line up, give a wider preview room. Preserve any manual placements.
    const aligned = arrangeFrames(frames).every((f, index) => f.x === frames[index]!.x && f.y === frames[index]!.y)
    const next = frames.map(f => f.id === frame.id ? { ...frame, ...patch } : f)
    placeFrames(aligned ? arrangeFrames(next) : next)
  }
  const duplicate = () => {
    const copy = duplicateFrame(frames, frame)
    commit({ ...app, board: [...frames, copy] })
    select(copy.id)
  }
  const removable = frames.some(f => f.screen === frame.screen && f.id !== frame.id)
  const remove = () => {
    const other = frames.find(f => f.screen === frame.screen && f.id !== frame.id)
    if (!other) return
    commit({ ...app, board: frames.filter(f => f.id !== frame.id) })
    select(other.id)
  }

  return <AppShell className="text-ink" contentLabel="Design canvas" steps={{ sidebar: 0, rail: 0, inspector: 1000 }}
    titleBar={titleBar}
    tabs={
      <Toolbar aria-label="Design canvas tools">
        <ToolbarButton label="Add a screen" actionDisplay="both" icon={<Icon name="plus" />} onClick={onAdd}>New screen</ToolbarButton>
        <ToolbarButton label="Duplicate frame" actionDisplay="both" icon={<Icon name="copy" />} onClick={duplicate}>Duplicate</ToolbarButton>
        <ToolbarButton label="Arrange frames in a row" actionDisplay="both" icon={<Icon name="layout" />} onClick={() => placeFrames(arrangeFrames(frames))}>Arrange</ToolbarButton>
        <ToolbarSpacer />
        <ToolbarButton label="Zoom out" icon={<Icon name="minus" />} onClick={() => void flow.zoomOut()} />
        <ToolbarButton label="Fit all frames" onClick={() => void flow.fitView(FIT)}>Fit · {Math.round(zoom * 100)}%</ToolbarButton>
        <ToolbarButton label="Zoom in" icon={<Icon name="plus" />} onClick={() => void flow.zoomIn()} />
        <ToolbarButton label="Focus selected frame" icon={<Icon name="focus" />} onClick={() => focus(frame.id)} />
        <ToolbarSeparator />
        <ToolbarButton label="Interact with selected frame" actionDisplay="both" pressed={live} icon={<Icon name="play" />} onClick={() => setLiveFrame(live ? null : frame.id)}>Interact</ToolbarButton>
      </Toolbar>
    }
    inspector={inspector(<>
        <FormField label="Selected frame">
          <Select value={frame.id} options={frames.map((f, index) => ({ value: f.id, label: `${index + 1} · ${names.get(f.screen)}` }))}
            onValueChange={id => { select(id); focus(id) }} />
        </FormField>
        <Dimensions frame={frame} update={sizeFrame} />
        <Notes key={frame.id} app={app} frames={frames} frame={frame} parts={parts} part={part} choose={partId => onSelect({ partId })} change={commit} download={download} />
        <LayoutFile app={app} frames={frames} apply={placeFrames} />
        {removable && <Button variant="ghost" size="sm" onClick={remove}>Remove this frame</Button>}
    </>)}
    footer={<><span>{frames.length} {frames.length === 1 ? 'frame' : 'frames'} · {screen.name}</span><span className="ms-auto" role="status">{status || (live ? 'Interact is on. Turn it off to arrange frames.' : 'Drag to move. Double-click to interact.')}</span></>}
  >
    <div data-design-canvas="" className="size-full bg-paper-2">
      <span className="sr-only" id="canvas-keys">Use Alt and arrow keys to move the selected frame. Use the toolbar to adjust zoom.</span>
      <ReactFlow nodes={nodes} nodeTypes={TYPES} onNodesChange={move}
        className="outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label="Frame positions" aria-describedby="canvas-keys" tabIndex={0}
        onKeyDown={event => {
          const { key, altKey } = event
          if (altKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
            event.preventDefault()
            update(frame.id, { x: frame.x + (key === 'ArrowLeft' ? -16 : key === 'ArrowRight' ? 16 : 0), y: frame.y + (key === 'ArrowUp' ? -16 : key === 'ArrowDown' ? 16 : 0) })
          } else if (key === 'Escape') setLiveFrame(null)
        }}
        defaultViewport={restored ?? { x: 0, y: 0, zoom: 1 }} fitView={!restored} fitViewOptions={initialFit} minZoom={0.05} maxZoom={2}
        onMoveEnd={(_, view) => { setZoom(view.zoom); viewport.current = { frame: frame.id, view } }}
        elementsSelectable={false} nodesFocusable={false} nodesConnectable={false} deleteKeyCode={null}
        selectNodesOnDrag={false} nodeDragThreshold={4} zoomOnDoubleClick={false} onlyRenderVisibleElements
        onNodeClick={(_, node) => select(node.id)}
        onNodeDoubleClick={(_, node) => { select(node.id); setLiveFrame(node.id); focus(node.id) }}
        onNodeDragStop={(_, node) => { select(node.id); update(node.id, { x: Math.round(node.position.x), y: Math.round(node.position.y) }) }}>
        <Background gap={24} size={1} />
      </ReactFlow>
    </div>
  </AppShell>
}
