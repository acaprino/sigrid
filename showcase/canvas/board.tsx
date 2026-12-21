// Sigrid Canvas. React Flow owns the viewport and transient drag geometry.
// Every frame displays a screen from a local example. Only geometry and review notes can change.
import * as React from 'react'
import { Background, NodeResizer, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow, type Node, type NodeProps, type ResizeParams } from '@xyflow/react'
import { Button, Icon, Input, Select, Textarea } from '../../src/primitives'
import { CopyButton, Disclosure, FormField } from '../../src/components'
import { AppShell, Toolbar, ToolbarButton, ToolbarSeparator, ToolbarSpacer, Inspector, TitleBar, ToolbarBrand } from '../../src/layout'
import { arrangeFrames, defaultFrames, duplicateFrame, handoff, intakeLayout, MAX_SIZE, MIN_HEIGHT, MIN_WIDTH, PRESETS, type BoardFrame, type Screen } from './layout'
import { REVIEW_PROMPT } from './prompt'

type Example = { id: string; name: string; screens: Screen[] }

const CAPTION = 48
type PreviewNode = Node<{
  name: string
  loaded: boolean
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
      {data.loaded ? <iframe key={data.live ? 'live' : 'still'} title={data.name + ' preview · ' + id} src={data.src} inert={!data.live} tabIndex={data.live ? 0 : -1}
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

function Notes({ frame, update }: { frame: BoardFrame; update: (comments: string[]) => void }) {
  const [draft, setDraft] = React.useState('')
  return <>
    <FormField label="Frame comment">
      <Textarea placeholder="What should change?" maxLength={2000} value={draft} onChange={event => setDraft(event.target.value)} />
    </FormField>
    <Button variant="outline" size="sm" disabled={!draft.trim()} onClick={() => {
      update([...frame.comments, draft.trim()])
      setDraft('')
    }}>Add comment</Button>
    {frame.comments.map((text, i) => <div key={i} className="flex flex-col items-start gap-1 border-b border-line pb-2">
      <p className="whitespace-pre-wrap text-sm wrap-anywhere">{text}</p>
      <Button size="sm" variant="ghost" onClick={() => update(frame.comments.filter((_, n) => n !== i))}>Resolve</Button>
    </div>)}
  </>
}

function download(example: Example, frames: BoardFrame[], frame: BoardFrame) {
  const json = JSON.stringify(handoff(example.name, frames, frame), null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'sigrid-canvas.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function LayoutFile({ screens, frames, apply }: { screens: Screen[]; frames: BoardFrame[]; apply: (next: BoardFrame[]) => void }) {
  const input = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<{ data: unknown }>()
  const parsed = React.useMemo(() => intakeLayout(file?.data, frames, screens), [file, frames, screens])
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

type View = { frames: BoardFrame[]; selected: string }
type History = { current: View; past: View[]; future: View[] }
type Change = { select: string } | { frames: BoardFrame[]; selected?: string } | 'undo' | 'redo'

function revise(history: History, action: Change): History {
  const { current, past, future } = history
  if ((action === 'undo' && !past.length) || (action === 'redo' && !future.length)) return history
  if (action === 'undo') return { current: past[past.length - 1]!, past: past.slice(0, -1), future: [current, ...future] }
  if (action === 'redo') return { current: future[0]!, past: [...past, current], future: future.slice(1) }
  if ('select' in action) return { past, future, current: { ...current, selected: action.select } }
  return { current: { ...current, ...action }, past: [...past.slice(-39), current], future: [] }
}

function initial(example: Example): History {
  const frames = defaultFrames(example.screens)
  return { current: { frames, selected: frames[0]!.id }, past: [], future: [] }
}

export function Comparison({ examples, first }: { examples: Example[]; first: Example }) {
  const [example, choose] = React.useState(first)
  const [reviews, setReviews] = React.useState(() => new Map(examples.map(item => [item.id, initial(item)])))
  const dispatch = React.useCallback((change: Change) => {
    setReviews(previous => new Map(previous).set(example.id, revise(previous.get(example.id)!, change)))
  }, [example])
  const picker = <Select aria-label="Example" value={example.id} options={examples.map(({ name, id }) => ({ label: name, value: id }))}
    onValueChange={id => {
      const next = examples.find(item => item.id === id)
      if (!next) return
      choose(next)
      window.history.replaceState(null, '', '?example=' + next.id)
    }} />
  return <ReactFlowProvider key={example.id}>
    <Board example={example} picker={picker} history={reviews.get(example.id)!} dispatch={dispatch} />
  </ReactFlowProvider>
}

function Board({ example, picker, history, dispatch }: {
  example: Example; picker: React.ReactNode; history: History; dispatch: (change: Change) => void
}) {
  const flow = useReactFlow<PreviewNode>()
  const { frames, selected } = history.current
  const frame = frames.find(f => f.id === selected)!
  const [liveFrame, setLiveFrame] = React.useState<string | null>(null)
  const [panel, setPanel] = React.useState(() => window.innerWidth >= 1000)
  const [zoom, setZoom] = React.useState(1)
  const live = liveFrame === frame.id
  const screen = example.screens.find(s => s.id === frame.screen)!
  const travel = React.useCallback((action: 'undo' | 'redo') => {
    setLiveFrame(null)
    dispatch(action)
  }, [dispatch])
  React.useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || event.defaultPrevented) return
      if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]')) return
      event.preventDefault()
      travel(event.shiftKey ? 'redo' : 'undo')
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [travel])

  // Keep the last comparisons available without mounting an iframe per imported frame.
  const [recent, setRecent] = React.useState<string[]>([])
  const loaded = React.useMemo(() => {
    const ids = frames.map(f => f.id)
    return new Set([...new Set([frame.id, ...recent.filter(id => ids.includes(id)), ...ids])].slice(0, MAX_PREVIEWS))
  }, [frame.id, frames, recent])

  const update = React.useCallback((id: string, change: Partial<BoardFrame>) => {
    dispatch({ frames: frames.map(f => f.id === id ? { ...f, ...change } : f) })
  }, [dispatch, frames])
  const resize = React.useCallback((id: string, { x, y, width, height }: ResizeParams) => {
    update(id, { x, y, width, height: height - CAPTION })
  }, [update])
  const select = (id: string) => {
    if (frame.id === id) return
    setLiveFrame(null)
    setRecent(previous => [frame.id, ...previous.filter(f => f !== frame.id)].slice(0, MAX_PREVIEWS - 1))
    dispatch({ select: id })
  }
  const names = React.useMemo(() => new Map(example.screens.map(s => [s.id, s.name || 'Screen'])), [example.screens])
  const layout = React.useMemo(() => frames.map((f): PreviewNode => ({
    id: f.id, type: 'preview', position: { x: f.x, y: f.y }, width: f.width, height: f.height + CAPTION,
    selected: f.id === frame.id,
    data: {
      name: names.get(f.screen)!, loaded: loaded.has(f.id), notes: f.comments.length, resize, live: live && f.id === frame.id,
      src: `canvas.html?example=${example.id}&screen=${encodeURIComponent(f.screen)}`,
    },
  })), [frames, frame.id, example.id, live, names, resize, loaded])
  const [initialFit] = React.useState(() => window.innerWidth < 620 ? { ...FOCUS, nodes: [{ id: frame.id }] } : FIT)
  const [nodes, setNodes, move] = useNodesState(layout)
  React.useLayoutEffect(() => setNodes(layout), [layout, setNodes])
  const focus = React.useCallback((id: string) => void flow.fitView({ ...FOCUS, nodes: [{ id }] }), [flow])
  const refit = React.useRef(false)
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
    dispatch({ frames: board })
  }
  const sizeFrame = (patch: Partial<BoardFrame>) => {
    // When the frames line up, give a wider preview room. Preserve any manual placements.
    const aligned = arrangeFrames(frames).every((f, index) => f.x === frames[index]!.x && f.y === frames[index]!.y)
    const next = frames.map(f => f.id === frame.id ? { ...frame, ...patch } : f)
    placeFrames(aligned ? arrangeFrames(next) : next)
  }
  const duplicate = () => {
    const copy = duplicateFrame(frames, frame)
    setLiveFrame(null)
    dispatch({ frames: [...frames, copy], selected: copy.id })
  }
  const removable = frames.some(f => f.screen === frame.screen && f.id !== frame.id)
  const remove = () => {
    const other = frames.find(f => f.screen === frame.screen && f.id !== frame.id)
    if (!other) return
    setLiveFrame(null)
    dispatch({ frames: frames.filter(f => f.id !== frame.id), selected: other.id })
  }

  return <AppShell className="text-ink" contentLabel="Design canvas" steps={{ sidebar: 0, rail: 0, inspector: 1000 }}
    titleBar={<TitleBar>
      <Toolbar aria-label="Sigrid Canvas">
        <ToolbarBrand name="Sigrid Canvas" className="hidden sm:flex" />
        {picker}
        <ToolbarSpacer />
        <ToolbarButton label="Undo" icon={<Icon name="undo" />} disabled={!history.past.length} onClick={() => travel('undo')} />
        <ToolbarButton label="Redo" icon={<Icon name="redo" />} disabled={!history.future.length} onClick={() => travel('redo')} />
        <ToolbarButton label="Frame settings and comments" icon={<Icon name="sliders" />} pressed={panel} onClick={() => setPanel(!panel)} />
      </Toolbar>
    </TitleBar>}
    tabs={
      <Toolbar aria-label="Design canvas tools">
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
    inspector={<Inspector title="Frame review" open={panel} onOpenChange={setPanel}>
      <div className="flex flex-col gap-4">
        <FormField label="Selected frame">
          <Select value={frame.id} options={frames.map((f, index) => ({ value: f.id, label: `${index + 1} · ${names.get(f.screen)}` }))}
            onValueChange={id => { select(id); focus(id) }} />
        </FormField>
        <Dimensions frame={frame} update={sizeFrame} />
        <LayoutFile screens={example.screens} frames={frames} apply={placeFrames} />
        <Notes key={frame.id} frame={frame} update={comments => update(frame.id, { comments })} />
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <h2 className="text-sm font-medium">Agent handoff</h2>
          <p className="text-xs text-ink-mute">Download frame sizes, positions and this frame’s comments. Changes last until reload. Check for private details before sharing.</p>
          <Button size="sm" onClick={() => download(example, frames, frame)}><Icon name="download" /> Download selection</Button>
          <CopyButton size="sm" label="Copy review prompt" value={REVIEW_PROMPT} showLabel />
          <a className="text-sm text-accent underline" href="./?view=agents#agents-canvas" target="_blank" rel="noreferrer">How to work with an agent</a>
        </div>
        {removable && <Button variant="ghost" size="sm" onClick={remove}>Remove this frame</Button>}
      </div>
    </Inspector>}
    footer={<><span>{frames.length} {frames.length === 1 ? 'frame' : 'frames'} · {screen.name}</span><span className="ms-auto" role="status">{live ? 'Interact is on. Turn it off to reset the preview.' : 'Drag to move. Double-click to interact.'}</span></>}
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
        fitView fitViewOptions={initialFit} minZoom={0.05} maxZoom={2}
        onMoveEnd={(_, view) => setZoom(view.zoom)}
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
