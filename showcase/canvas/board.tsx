// Sigrid Canvas: the screens of a local source side by side, each in a frame of its own size and look, with comments
// for an agent. This file joins the parts: the boards (use-boards), the canvas (board-canvas, on the code copied from
// Antidraw), the toolbar, the inspector with its comments, look, layout import and agent handoff, and the footer.
import * as React from 'react'
import type { Root } from 'react-dom/client'
import { ReactFlowProvider, useReactFlow } from '@xyflow/react'
import { BASE_THEME, applyTheme } from '../../src/index'
import { Button, Column, Combobox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Icon, Select, Text } from '../../src/primitives'
import { Disclosure, FormField, Toasts } from '../../src/components'
import { AppShell, Inspector, TitleBar, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer } from '../../src/layout'
import { CommandPalette, CommandsProvider, useCommands } from '../../src/assemblies'
import pkg from '../../package.json'
import { FRAME_PADDING, useFocusComponent, type FrameLayout } from './antidraw/renderer/canvas/Canvas'
import { useStore, useStoreApi } from './antidraw/renderer/canvas/flow-store'
import { boardFrames } from './antidraw/renderer/canvas-edit/board-frames'
import { focusFrame, inSight } from './antidraw/renderer/canvas-edit/frame-focus'
import type { NoteActions } from './antidraw/renderer/comments/CommentFlow'
import { openNote, useCommentStore } from './antidraw/renderer/comments/store'
import type { FrameNode } from './antidraw/renderer/canvas/Canvas'
import { getCanvasTool, setCanvasTool, useCanvasTool } from './antidraw/renderer/store/canvas-tool'
import { BoardCanvas } from './board-canvas'
import { CanvasTools, CommandButton } from './canvas-tools'
import { FrameLook, describeLook, lookSummary } from './frame-look'
import { Handoff, syncStatus } from './handoff'
import { LayoutImport, useLayoutImport } from './layout-import'
import {
  addNote, addScreen, arrangeFrames, closeNote, defaultFrames, frameLimit, handoff, noteLimit, reachedBy, readAnswers, reopenNote, resizeFrame,
  type BoardFrame, type Note, type NoteElement, type NotePin, type Selection,
} from './layout'
import { NotesList } from './notes-list'
import { FIRST_SOURCE, loadSource, type LoadedSource } from './sources'
import { leftMessage, useBoards, type Boards } from './use-boards'
import { useFileSync, type FileSync } from './use-file-sync'

/** The width from which the inspector stands beside the canvas. Under it, it covers a part of the canvas. */
const INSPECTOR_STEP = 1000
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : one + 's'}`

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const coarse = window.matchMedia('(pointer: coarse)')

/** The picker of a source, in the title bar. `refocus` outlives it: whether the next one takes the focus. */
function SourcePicker({ boards, refocus }: { boards: Boards; refocus: React.RefObject<boolean> }) {
  const { index, source, open, opening } = boards
  const [query, setQuery] = React.useState('')
  const { name } = source.ref
  const options = React.useMemo(() => {
    const all = index ?? [{ value: source.ref.id, label: source.ref.name, detail: '' }]
    // The field holds the name of the open source: a click and some typing add to it.
    const words = (query.startsWith(name) ? query.slice(name.length) : query).trim().toLowerCase()
    return words ? all.filter(entry => (entry.label + ' ' + entry.detail).toLowerCase().includes(words)) : all
  }, [index, source, name, query])
  // Another source draws the whole board anew, this field too: the keyboard goes on from the new one.
  const box = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    box.current?.querySelector('input')?.focus()
  }, [refocus])
  return <div ref={box}><Combobox size="sm" className="w-56 sm:w-72" aria-label="Example, app or flow" placeholder="Search examples, apps and flows"
    options={options} value={opening ?? source.ref.id} onQuery={setQuery} loading={!index && query !== ''} onValueChange={next => {
      if (!next) return
      refocus.current = !coarse.matches && !!box.current?.contains(document.activeElement)
      void open(next)
    }} /></div>
}

function Workspace({ first, frame, notice }: { first: LoadedSource; frame?: string | null; notice?: string }) {
  const boards = useBoards(first, frame, notice)
  const { store, source, take } = boards
  const [every, setEvery] = React.useState(false)
  const [panel, setPanel] = React.useState(() => window.innerWidth >= INSPECTOR_STEP)
  const refocus = React.useRef(false)
  // Read from the store when it is asked for: a file in sync and a download get the board as it is then.
  const make = React.useCallback((): Selection => {
    const { history: { current: { frames, selected } }, taken } = store.get(source.ref.id)!
    return handoff(source.ref, frames, frames.find(f => f.id === selected) ?? frames[0]!, { all: every, toolkit: pkg.version, taken })
  }, [store, source, every])
  const sync = useFileSync({ make, take: answers => take(answers).left, subscribe: store.subscribe })
  return <ReactFlowProvider key={source.ref.id}>
    <Board boards={boards} make={make} every={every} setEvery={setEvery} sync={sync} panel={panel} setPanel={setPanel} refocus={refocus} />
  </ReactFlowProvider>
}

/** The comments of a board, for the canvas and for the inspector. Each change is one step for Undo. */
function useNotes({ store, source, dispatch, offerUndo }: Boards, say: (text: string) => void) {
  const id = source.ref.id
  return React.useMemo(() => {
    const frames = () => store.get(id)!.history.current.frames
    const change = (frame: string, note: string, to: (note: Note) => Note | null) => dispatch({
      frames: frames().map(f => f.id === frame ? { ...f, comments: f.comments.flatMap(n => n.id === note ? to(n) ?? [] : [n]) } : f),
    })
    return {
      add(frame: string, text: string, on: { pin?: NotePin; element?: NoteElement } = {}) {
        const target = frames().find(f => f.id === frame)
        if (!target || noteLimit(target)) return null
        const note = addNote(frames(), text.trim(), reachedBy(store.get(id)!.history), on)
        dispatch({ selected: frame, frames: frames().map(f => f.id === frame ? { ...f, comments: [...f.comments, note] } : f) })
        say('Comment added.')
        return note.id
      },
      edit(frame: string, note: string, text: string) {
        change(frame, note, n => ({ ...n, text: text.trim() || n.text }))
        say('Comment changed.')
      },
      resolve(frame: string, note: string) {
        change(frame, note, n => closeNote(n))
        say('Comment resolved.')
      },
      reopen(frame: string, note: string) {
        change(frame, note, reopenNote)
        say('Comment reopened.')
      },
      remove(frame: string, note: string) {
        change(frame, note, () => null)
        offerUndo('Comment deleted')
      },
      setDraft: (frame: string, text: string) => store.setDraft(id, frame, text),
    } satisfies NoteActions
  }, [store, id, dispatch, offerUndo, say])
}

function hintFor(interactive: boolean, tool: ReturnType<typeof getCanvasTool>) {
  if (interactive) return coarse.matches ? 'The screen is in use. Press Interact again to leave it.' : 'The screen is in use. Escape leaves it.'
  if (tool === 'inspect') return coarse.matches ? 'Tap an element to pick it.' : 'Click an element to pick it, or press Enter on a frame. The arrows go to the ones around it.'
  if (tool === 'comment') return coarse.matches ? 'Tap an element to comment on it.' : 'Click an element to comment on it. On the canvas, Escape leaves the tool.'
  return coarse.matches ? 'Swipe to move the view. Drag a frame by its name.' : 'Drag to move or to select several. Double-click or press Enter to interact.'
}

function Board({ boards, make, every, setEvery, sync, panel, setPanel, refocus }: {
  boards: Boards; make: () => Selection; every: boolean; setEvery: (every: boolean) => void; sync: FileSync; panel: boolean; setPanel: (open: boolean) => void
  refocus: React.RefObject<boolean>
}) {
  const { store, source, board, dispatch, take, index, answered, setAnswered, offerUndo, notice, dismiss, notify } = boards
  const id = source.ref.id
  const { frames, selected } = board.history.current
  const frame = frames.find(f => f.id === selected) ?? frames[0]!
  const tool = useCanvasTool()
  const flow = useReactFlow<FrameNode>()
  const flowStore = useStoreApi<FrameNode>()
  const focus = useFocusComponent()
  const commands = useCommands()
  const picked = useStore(s => s.nodes.filter(n => n.selected).map(n => n.id).join(' '))
  const live = picked ? picked.split(' ').filter(name => frames.some(f => f.id === name)) : []
  // What a change in the inspector goes to: the frames selected on the canvas, while the one shown is among them.
  const targets = live.includes(frame.id) ? live : [frame.id]

  const [asked, setInteractive] = React.useState<string | null>(null)
  const interactive = frames.some(f => f.id === asked) ? asked : null
  React.useEffect(() => { if (tool !== 'pointer') setInteractive(null) }, [tool])
  // What just happened, for a screen reader: it stays until something else does.
  const [said, say] = React.useState('')
  const notes = useNotes(boards, say)
  const commenting = useCommentStore(s => !!(s.box ?? s.opened))

  React.useEffect(() => {
    window.history.replaceState(null, '', '?' + new URLSearchParams({ source: id, frame: frame.id }))
  }, [id, frame.id])

  const names = React.useMemo(() => new Map(source.screens.map(s => [s.id, s.name || 'Screen'])), [source])
  const order = frames.map(f => `${f.id} ${f.screen}`).join('\n')
  const labels = React.useMemo(() => new Map(order.split('\n').map((line, index) => {
    const at = line.indexOf(' ')
    return [line.slice(0, at), `${index + 1} · ${names.get(line.slice(at + 1))}`]
  })), [order, names])
  const labelOf = React.useCallback((name: string) => labels.get(name) ?? '', [labels])

  const edits = React.useMemo(() => {
    const nameOf = (f: BoardFrame) => names.get(f.screen) ?? 'Screen'
    const base = boardFrames({ source: id, sourceName: source.ref.name, history: () => store.get(id)!.history, dispatch, label: nameOf, notice: notify })
    const travel = (go: () => void) => () => {
      setInteractive(null)
      say('')
      go()
    }
    return {
      ...base,
      undo: travel(base.undo),
      redo: travel(base.redo),
      remove(ids: string[]) {
        const gone = store.get(id)!.history.current.frames.filter(f => ids.includes(f.id))
        base.remove(ids)
        offerUndo(gone.length === 1 ? `“${nameOf(gone[0]!)}” removed` : `${gone.length} frames removed`)
      },
    }
  }, [store, id, source, names, dispatch, offerUndo, notify])

  // The view stays where it is, unless the selected frame could not be seen in it.
  const bringBack = () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const { current } = store.get(id)!.history
    const f = current.frames.find(x => x.id === current.selected)
    if (f && inSight(flowStore, [f])) return
    void flow.fitView({ padding: FRAME_PADDING, maxZoom: 1 })
  }))
  const place = (next: BoardFrame[], primary?: string) => {
    dispatch({ frames: next, ...(primary ? { selected: primary } : {}) })
    bringBack()
  }
  const arrange = () => place(arrangeFrames(frames))
  const reset = () => {
    setInteractive(null)
    const fresh = defaultFrames(source.screens, source.device, reachedBy(board.history))
    place(fresh, fresh[0]!.id)
    offerUndo('Board reset')
  }
  const addFrame = (screen: string) => {
    const added = addScreen(frames, screen, frame, reachedBy(board.history))
    place(added.frames, added.id)
  }
  const resize = (size: { width?: number; height?: number }) => dispatch({ frames: targets.reduce((all, name) => resizeFrame(all, name, size), frames) })
  const look = (change: Pick<Partial<BoardFrame>, 'theme' | 'scheme'>) => dispatch({ frames: frames.map(f => targets.includes(f.id) ? { ...f, ...change } as BoardFrame : f) })
  const commit = (moved: FrameLayout[]) => {
    const now = store.get(id)!.history.current.frames
    const [only] = moved
    const was = moved.length === 1 && now.find(f => f.id === only!.componentName)
    // A size from the frame's menu: the frames beside it make room, as for a size typed in the inspector.
    if (was && was.x === only!.x && was.y === only!.y) return dispatch({ frames: resizeFrame(now, was.id, { width: only!.width, height: only!.height }) })
    const to = new Map(moved.map(l => [l.componentName, l]))
    dispatch({ frames: now.map(f => {
      const l = to.get(f.id)
      return l ? { ...f, x: l.x, y: l.y, width: l.width, height: l.height } : f
    }) })
  }
  const select = React.useCallback((name: string) => dispatch({ select: name }), [dispatch])
  const intake = useLayoutImport(source.screens, frames, next => place(next))
  const readBack = (text: string | null) => {
    if (text === null) return setAnswered('The file is larger than 4 MiB.')
    const read = readAnswers(parse(text))
    if (!read) return setAnswered('The file is not a Sigrid Canvas selection.')
    const { said: taken, left } = take(read.answers)
    const elsewhere = leftMessage(left, name => index?.find(entry => entry.value === name)?.label ?? name)
    setAnswered([taken, elsewhere].filter(Boolean).join(' ') || 'The file has no new answers.')
  }

  const full = frameLimit(frames)
  const open = frame.comments.filter(note => !note.resolved).length
  const undo = commands.find(c => c.id === 'canvas.undo')
  const where = live.length > 1 ? `${live.length} of ${plural(frames.length, 'frame')} selected`
    : live.length ? `Frame ${frames.indexOf(frame) + 1} of ${frames.length}, ${names.get(frame.screen)}, ${frame.width} × ${frame.height} at ${frame.x}, ${frame.y}` : `${plural(frames.length, 'frame')}, none selected`
  const syncing = sync.state?.error || sync.stopped ? syncStatus(sync) : ''
  const news = [answered, syncing, board.kept ? '' : 'This browser does not keep boards. Download comments before leaving.'].filter(Boolean).join(' ')

  return <>
    <AppShell className="text-ink" contentLabel="Design canvas" steps={{ sidebar: 0, rail: 0, inspector: INSPECTOR_STEP }}
      titleBar={<TitleBar>
        <Toolbar aria-label="Sigrid Canvas">
          <ToolbarBrand name="Sigrid Canvas" className="hidden sm:flex" />
          <SourcePicker boards={boards} refocus={refocus} />
          <ToolbarSpacer />
          <CommandButton command="canvas.undo" label="Undo" icon="undo" />
          <CommandButton command="canvas.redo" label="Redo" icon="redo" />
          <ToolbarButton label="Frame settings and comments" icon={<Icon name="sliders" />} pressed={panel} onClick={() => setPanel(!panel)} />
        </Toolbar>
      </TitleBar>}
      tabs={<CanvasTools frame={frame.id} interactive={interactive !== null} />}
      inspector={<Inspector title="Frame review" open={panel} onOpenChange={setPanel}>
        <Column gap="lg" align="stretch">
          <FormField label="Selected frame">
            <Select value={frame.id} options={frames.map(f => ({ value: f.id, label: labelOf(f.id), description: describeLook(f, source) + (f.comments.some(n => !n.resolved) ? ` · ${plural(f.comments.filter(n => !n.resolved).length, 'comment')}` : '') }))}
              onValueChange={name => {
                setInteractive(null)
                select(name)
                focus(name)
              }} />
          </FormField>
          <NotesList key={frame.id} frame={frame} draft={board.drafts[frame.id] ?? ''} setDraft={text => notes.setDraft(frame.id, text)}
            add={() => {
              if (notes.add(frame.id, board.drafts[frame.id] ?? '') !== null) notes.setDraft(frame.id, '')
            }}
            resolve={note => notes.resolve(frame.id, note)} reopen={note => notes.reopen(frame.id, note)} remove={note => notes.remove(frame.id, note)}
            edit={(note, text) => notes.edit(frame.id, note, text)}
            open={note => {
              if (window.innerWidth < INSPECTOR_STEP) setPanel(false)
              openNote(note)
            }} />
          <Column gap="xs" align="stretch">
            <Disclosure label="Size and look" summary={lookSummary(frame, source)} summaryWhen="always">
              <FrameLook source={source} frame={frame} count={targets.length} resize={resize} look={look} />
            </Disclosure>
            <Disclosure label="Antidraw layout">
              <LayoutImport screens={source.screens} intake={intake} />
            </Disclosure>
            <Disclosure label="Agent handoff" summary={sync.stopped || sync.state?.error ? 'Sync stopped' : sync.state ? 'In sync' : open ? plural(open, 'open comment') : undefined}>
              <Handoff make={make} every={every} setEvery={setEvery} sync={sync} readBack={readBack} said={answered} solid={!intake.pending && !commenting} />
            </Disclosure>
            <Disclosure label="Board" summary={plural(frames.length, 'frame')}>
              <Column gap="sm" align="start">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="sm" variant="outline" disabled={!!full} {...(full ? { disabledReason: full } : {})} icon={<Icon name="plus" />} actionDisplay="both">Add a screen</Button></DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {source.screens.map(s => <DropdownMenuItem key={s.id} onSelect={() => addFrame(s.id)}>{names.get(s.id)}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="ghost" size="sm" edge="start" onClick={reset}>Reset board</Button>
                <Text variant="caption">Reset puts back one frame per screen and clears comments. Undo brings them back.</Text>
              </Column>
            </Disclosure>
          </Column>
        </Column>
      </Inspector>}
      footer={<>
        <span role="status" aria-label="Selection">{where}</span>
        <span role="status" className="ms-auto">{news}<span className="sr-only">{said}</span></span>
        {!news && <span>{hintFor(interactive !== null, tool)}</span>}
      </>}
    >
      <BoardCanvas source={source} frames={frames} primary={frame.id} drafts={board.drafts} board={edits} notes={notes}
        interactive={interactive} setInteractive={setInteractive} notify={notify} select={select} commit={commit} arrange={arrange} reset={reset} labelOf={labelOf} />
    </AppShell>
    <Toasts items={notice ? [{ id: notice.id, text: notice.text, ...(notice.frames ? { undo: { hint: undo?.shortcut, onClick: () => {
      focusFrame(flowStore, null)
      void undo?.run()
    } } } : {}) }] : []} durationMs={8000} onDismiss={dismiss} />
    <CommandPalette />
  </>
}

export async function mountBoard(root: Root, params: URLSearchParams) {
  const scheme = window.matchMedia('(prefers-color-scheme: dark)')
  const paint = () => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: scheme.matches ? 'dark' : 'light' })
  paint()
  scheme.addEventListener('change', paint)
  const asked = params.get('source') ?? params.get('example')
  let source = await loadSource(asked).catch(() => null)
  const notice = source || !asked ? '' : `Nothing called “${asked.slice(0, 80)}” can open here. Showing Tasks.`
  source ??= (await loadSource(FIRST_SOURCE))!
  root.render(<CommandsProvider><Workspace first={source} frame={params.get('frame')} notice={notice} /></CommandsProvider>)
}
