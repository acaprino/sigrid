// The frames of a board on Antidraw's canvas, with its editing, find, comments and inspector, and what joins them to
// the board: the selected frame, the commands of the board and its tools.
import * as React from 'react'
import { Background } from '@xyflow/react'
import { useCommand as useBoardCommand } from '../../src/assemblies'
import { Canvas, FRAME_PADDING, type FrameLayer, type FrameLayout } from './antidraw/renderer/canvas/Canvas'
import { useStore, useStoreApi } from './antidraw/renderer/canvas/flow-store'
import { CanvasEditing } from './antidraw/renderer/canvas-edit/CanvasEditing'
import { layoutOf, type FrameBoard } from './antidraw/renderer/canvas-edit/board-frames'
import { focusFrame, selectFrames } from './antidraw/renderer/canvas-edit/frame-focus'
import { CanvasFind } from './antidraw/renderer/canvas-find/CanvasFind'
import { CommentFlow, renderFrameComments, type NoteActions } from './antidraw/renderer/comments/CommentFlow'
import { useCommentStore } from './antidraw/renderer/comments/store'
import { clearSelection, keepSelectionIn, pickFirst } from './antidraw/renderer/inspector/bridge'
import { renderFrameInspector } from './antidraw/renderer/inspector/FrameInspector'
import { useInspectorStore } from './antidraw/renderer/inspector/store'
import { useCommand } from './antidraw/renderer/keys/react'
import type { FrameNode } from './antidraw/renderer/canvas/Canvas'
import { getCanvasTool, pickCanvasTool, setCanvasTool, useCanvasTool, type CanvasTool } from './antidraw/renderer/store/canvas-tool'
import { InspectBar } from './inspect-bar'
import { previewAddress, type BoardFrame } from './layout'
import { describeLook } from './frame-look'
import type { LoadedSource } from './sources'

/** Screens loaded at once at most: the one selected and the one in use, then the nearest to the view. */
const LIVE = 12
const layer: FrameLayer = frame => <>{renderFrameInspector(frame)}{renderFrameComments(frame)}</>
const openAlone = (url: string) => void window.open(url, '_blank', 'noopener')

/** Keeps the board's selected frame and the frames selected on the canvas together. With none there, the board keeps its own. */
function SelectionLink({ primary, select }: { primary: string; select: (id: string) => void }) {
  const store = useStoreApi<FrameNode>()
  const ids = useStore(s => s.nodes.filter(n => n.selected).map(n => n.id).join(' '))
  const present = useStore(s => s.nodeLookup.has(primary))
  const was = React.useRef({ primary: '', present: false })
  React.useEffect(() => {
    // The board chose another frame, or the one it chose is now on the canvas: the canvas follows. Else the board does.
    const chosen = was.current.primary !== primary || (present && !was.current.present)
    was.current = { primary, present }
    const selected = ids ? ids.split(' ') : []
    if (!present || selected.includes(primary)) return
    if (chosen) selectFrames(store, [primary])
    else if (selected.length) select(selected.at(-1)!)
  }, [store, primary, present, ids, select])
  return null
}

/** A click a tool can't use yet: without a word it would seem to have opened something. */
function LoadingClicks({ notify }: { notify: (message: string) => void }) {
  const domNode = useStore(s => s.domNode)
  React.useEffect(() => {
    if (!domNode) return
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element).closest('[data-frame-shield]')) notify('This screen is still loading.')
    }
    domNode.addEventListener('click', onClick)
    return () => domNode.removeEventListener('click', onClick)
  }, [domNode, notify])
  return null
}

const toggle = (tool: CanvasTool) => pickCanvasTool(getCanvasTool() === tool ? 'pointer' : tool, 'shortcut')

function BoardCommands({ primary, interact, interactive, arrange, reset }: { primary: string; interact: () => void; interactive: boolean; arrange: () => void; reset: () => void }) {
  const store = useStoreApi<FrameNode>()
  const tool = useCanvasTool()
  const leave = () => {
    setCanvasTool('pointer')
    // A pin or a box that had the focus goes with its tool: the canvas has it then.
    requestAnimationFrame(() => { if (document.activeElement === document.body) focusFrame(store, primary) })
  }
  useCommand('tool.inspect', () => toggle('inspect'))
  useCommand('tool.comment', () => toggle('comment'))
  useCommand('tool.pointer', () => pickCanvasTool('pointer', 'shortcut'), () => tool !== 'pointer')
  useCommand('inspect.escape', () => useInspectorStore.getState().selection ? clearSelection() : leave(), () => tool === 'inspect')
  useCommand('comment.escape', leave, () => tool === 'comment')
  useBoardCommand({ id: 'canvas.interact', label: interactive ? 'Leave the screen in use' : 'Interact with the selected frame', group: 'Canvas', run: interact })
  useBoardCommand({ id: 'canvas.arrange', label: 'Arrange frames in rows', group: 'Canvas', run: arrange })
  useBoardCommand({ id: 'canvas.reset', label: 'Reset board', group: 'Canvas', run: reset })
  return null
}

export function BoardCanvas({ source, frames, primary, drafts, board, notes, interactive, setInteractive, select, commit, arrange, reset, labelOf, notify }: {
  source: LoadedSource
  frames: BoardFrame[]
  primary: string
  drafts: Record<string, string>
  board: FrameBoard
  notes: NoteActions
  interactive: string | null
  setInteractive: (frame: string | null) => void
  select: (frame: string) => void
  /** What a gesture on the canvas moved or resized, once it ends. */
  commit: (layouts: FrameLayout[]) => void
  arrange: () => void
  reset: () => void
  labelOf: (frame: string) => string
  /** Says something once, over the board. */
  notify: (message: string) => void
}) {
  const tool = useCanvasTool()
  const id = source.ref.id
  const layouts = React.useMemo(() => frames.map(layoutOf), [frames])
  const components = React.useMemo(() => frames.map(frame => ({
    name: frame.id, label: labelOf(frame.id), detail: describeLook(frame, source), notes: frame.comments.filter(note => !note.resolved).length,
  })), [frames, labelOf, source])
  const frameUrl = React.useCallback((name: string) => {
    const frame = frames.find(f => f.id === name)
    return frame ? new URL(previewAddress(id, frame, name), location.href).href : ''
  }, [frames, id])
  const screens = React.useRef(frames)
  screens.current = frames
  const sourceOf = React.useCallback((name: string) => {
    const screen = screens.current.find(f => f.id === name)?.screen
    return { file: source.ref.file, ...(screen ? { screen } : {}) }
  }, [source])
  // On a phone the board opens on one readable screen, elsewhere on all of them.
  const [first] = React.useState(() => ({ padding: FRAME_PADDING, maxZoom: 1, ...(window.innerWidth < 620 ? { nodes: [{ id: primary }] } : {}) }))
  React.useEffect(() => keepSelectionIn(new Set(frames.map(f => f.id))), [frames])
  // The inspector shows the frame a tool is being used in.
  const inspected = useInspectorStore(s => s.selection?.frame)
  const commented = useCommentStore(s => s.box?.frame)
  const used = commented ?? inspected
  React.useEffect(() => { if (used) select(used) }, [used, select])

  const use = (frame: string | null) => {
    if (frame === null || getCanvasTool() === 'pointer') return setInteractive(frame)
    // With a tool on, Enter on a frame is the keyboard's way to its first element.
    setCanvasTool('inspect')
    void pickFirst(frame)
  }
  return <Canvas components={components} savedLayouts={layouts} frameUrl={frameUrl} fitViewOptions={first} maxLive={LIVE} sizeMenu
    interactive={interactive} onInteractiveChange={use} onLayoutsCommit={commit} onFullscreen={openAlone}
    frameLayer={layer} framesTakePointer={tool !== 'pointer'}>
    <Background gap={24} size={1} />
    <CanvasEditing board={board} layouts={layouts} />
    <CanvasFind components={components} />
    <SelectionLink primary={primary} select={select} />
    <BoardCommands primary={primary} interactive={interactive !== null} arrange={arrange} reset={reset} interact={() => {
      setCanvasTool('pointer')
      setInteractive(interactive ? null : primary)
    }} />
    <CommentFlow frames={frames} drafts={drafts} actions={notes} />
    <LoadingClicks notify={notify} />
    <InspectBar sourceOf={sourceOf} labelOf={labelOf} />
  </Canvas>
}
