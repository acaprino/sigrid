// Sigrid Canvas. React Flow owns the viewport and transient drag geometry.
// Every frame displays a screen of a local source. Only geometry, the frame's look and review notes can change.
// A board is kept in this browser per source and read back as data.
import * as React from 'react'
import type { Root } from 'react-dom/client'
import { Background, NodeResizer, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow, type Node, type NodeProps, type ResizeParams } from '@xyflow/react'
import { BASE_THEME, applyTheme } from '../../src/index'
import { Button, Checkbox, Combobox, Icon, Input, Select, Textarea, ToggleGroup, ToggleGroupItem } from '../../src/primitives'
import { CopyButton, Disclosure, FormField } from '../../src/components'
import { AppShell, Toolbar, ToolbarButton, ToolbarSeparator, ToolbarSpacer, Inspector, TitleBar, ToolbarBrand } from '../../src/layout'
import pkg from '../../package.json'
import {
  ESCAPE_MESSAGE, MAX_NOTE, MAX_SIZE, MIN_HEIGHT, MIN_WIDTH, PRESETS, addNote, applyAnswers, arrangeFrames, defaultFrames, describeEntry,
  duplicateFrame, handoff, intakeLayout, previewAddress, readAnswers, restoreBoard, revise,
  type Answer, type BoardFrame, type Change, type History, type Note, type Screen,
} from './layout'
import { FIRST_SOURCE, loadIndex, loadSource, themeLabel, type LoadedSource, type SourceEntry } from './sources'
import { REVIEW_PROMPT } from './prompt'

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
const STORE = 'sigrid.canvas.v1.'
const TOOLKIT = pkg.version

type BoardState = { history: History; drafts: Record<string, string> }

function readBoard(source: LoadedSource, frame?: string | null): BoardState {
  let saved = null
  try {
    saved = restoreBoard(JSON.parse(localStorage.getItem(STORE + source.ref.id) ?? 'null'), source.screens)
  } catch { /* An unreadable board starts again from the source's screens. */ }
  const frames = saved?.frames ?? defaultFrames(source.screens, source.device)
  const selected = frames.some(f => f.id === frame) ? frame! : saved?.selected ?? frames[0]!.id
  return { history: { current: { frames, selected }, past: [], future: [] }, drafts: saved?.drafts ?? {} }
}

function keepBoard(id: string, { history, drafts }: BoardState) {
  try {
    localStorage.setItem(STORE + id, JSON.stringify({ ...history.current, drafts }))
    return true
  } catch {
    return false
  }
}

function SizeField({ axis, value, update }: { axis: 'width' | 'height'; value: number; update: (value: number) => void }) {
  const min = axis === 'width' ? MIN_WIDTH : MIN_HEIGHT
  const [text, setText] = React.useState(String(value))
  const [error, setError] = React.useState('')
  const commit = () => {
    const n = Number(text)
    if (!text.trim() || !Number.isInteger(n) || n < min || n > MAX_SIZE) return setError(`Use a whole number from ${min} to ${MAX_SIZE}.`)
    setError('')
    if (n !== value) update(n)
  }
  return <FormField label={axis === 'width' ? 'Width' : 'Height'} error={error || undefined}>
    <Input type="number" inputMode="numeric" min={min} max={MAX_SIZE} value={text} onChange={e => setText(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') commit() }} onBlur={commit} />
  </FormField>
}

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
      {(['width', 'height'] as const).map(axis => <SizeField key={`${frame.id}:${axis}:${frame[axis]}`} axis={axis} value={frame[axis]} update={value => update({ [axis]: value })} />)}
    </div>
  </>
}

function Look({ source, frame, update }: { source: LoadedSource; frame: BoardFrame; update: (change: Partial<BoardFrame>) => void }) {
  return <>
    <FormField label="Theme">
      <Select value={frame.theme ?? 'default'} options={[
        { value: 'default', label: `Default · ${themeLabel(source.theme)}` },
        ...source.themes.map(id => ({ value: id, label: themeLabel(id) })),
      ]} onValueChange={value => update({ theme: value === 'default' ? undefined : value })} />
    </FormField>
    <FormField label="Scheme" help={`Default follows ${source.scheme ? `the source: ${source.scheme}` : 'the system'}.`}>
      <ToggleGroup aria-label="Scheme" value={frame.scheme ?? 'default'} onValueChange={value => update({ scheme: value === 'light' || value === 'dark' ? value : undefined })}>
        <ToggleGroupItem value="default">Default</ToggleGroupItem>
        <ToggleGroupItem value="light">Light</ToggleGroupItem>
        <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
      </ToggleGroup>
    </FormField>
  </>
}

function Notes({ notes, draft, setDraft, add, update }: {
  notes: Note[]; draft: string; setDraft: (text: string) => void; add: () => void; update: (notes: Note[]) => void
}) {
  const open = notes.filter(note => !note.resolved)
  const resolved = notes.filter(note => note.resolved)
  const mark = (id: string, done: boolean) => update(notes.map(note => note.id === id ? { id: note.id, text: note.text, ...(done ? { resolved: true } : {}) } : note))
  return <>
    <FormField label="Frame comment" help="Kept as a draft until you add it.">
      <Textarea placeholder="What should change?" maxLength={MAX_NOTE} value={draft} onChange={event => setDraft(event.target.value)} />
    </FormField>
    <Button variant="outline" size="sm" disabled={!draft.trim()} onClick={add}>Add comment</Button>
    {open.map(note => <div key={note.id} className="flex flex-col items-start gap-1 border-b border-line pb-2">
      <p className="whitespace-pre-wrap text-sm wrap-anywhere">{note.text}</p>
      <Button size="sm" variant="ghost" onClick={() => mark(note.id, true)}>Resolve</Button>
    </div>)}
    {resolved.length > 0 && <Disclosure label={`Resolved · ${resolved.length}`}>
      <div className="flex flex-col gap-2 pt-2">
        {resolved.map(note => <div key={note.id} className="flex flex-col items-start gap-1">
          <p className="whitespace-pre-wrap text-sm text-ink-mute wrap-anywhere">{note.text}</p>
          {note.reply && <p className="whitespace-pre-wrap text-xs wrap-anywhere"><span className="font-medium">Agent:</span> {note.reply}</p>}
          <Button size="sm" variant="ghost" onClick={() => mark(note.id, false)}>Reopen</Button>
        </div>)}
      </div>
    </Disclosure>}
  </>
}

type Picked = { data: unknown } | { error: string }
const NOT_V1 = 'The file is not an Antidraw canvas.json version 1.'

function LayoutFile({ screens, frames, apply, onPending }: {
  screens: Screen[]; frames: BoardFrame[]; apply: (next: BoardFrame[]) => void; onPending: (pending: boolean) => void
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<Picked>()
  const [picks, setPicks] = React.useState<Record<string, string>>({})
  const parsed = React.useMemo(() => file && 'data' in file ? intakeLayout(file.data, frames, screens, picks) : null, [file, frames, screens, picks])
  const pending = !!parsed && parsed.matched > 0
  React.useEffect(() => onPending(pending), [pending, onPending])
  const choices = [{ value: 'none', label: 'No screen' }, ...screens.map(s => ({ value: s.id, label: s.name }))]
  const status = !file ? '' : 'error' in file ? file.error : !parsed ? NOT_V1
    : `${parsed.matched} matched, ${parsed.skipped} skipped` + (parsed.invalid ? `, ${parsed.invalid} unreadable` : '') + '.'
  return <Disclosure label="Antidraw layout">
    <div className="flex flex-col gap-2 pt-2">
      <p className="text-xs text-ink-mute">Antidraw names a component after its file. Match each one to a screen of this board. The first frame of each screen moves and resizes. Sizes stay within 320–4096 px.</p>
      <input ref={input} hidden type="file" accept=".json,application/json" aria-label="Antidraw canvas.json" onChange={async event => {
        const chosen = event.target.files?.[0]
        event.target.value = ''
        if (!chosen) return
        setFile(undefined)
        setPicks({})
        if (chosen.size > 4 * 1024 * 1024) return setFile({ error: 'The file is larger than 4 MiB.' })
        try {
          setFile({ data: JSON.parse(await chosen.text()) })
        } catch {
          setFile({ error: 'The file is not valid JSON.' })
        }
      }} />
      <Button size="sm" variant="outline" onClick={() => input.current?.click()}>Choose canvas.json</Button>
      {status && <p role="status" className="text-sm">{status}</p>}
      {parsed && <div className="flex max-h-80 flex-col gap-2 overflow-auto text-xs wrap-anywhere">
        {parsed.entries.map((entry, i) => <div key={entry.component + i} className="flex flex-col gap-1">
          <p className={entry.frame ? '' : 'text-ink-mute'}>{describeEntry(entry)}</p>
          {entry.pickable && <Select size="sm" aria-label={`Screen for ${entry.component}`} value={picks[entry.component] ?? entry.screen ?? 'none'} options={choices}
            onValueChange={value => setPicks(previous => ({ ...previous, [entry.component]: value }))} />}
        </div>)}
      </div>}
      {pending && <Button size="sm" onClick={() => { apply(parsed.frames); setFile(undefined) }}>Apply layout</Button>}
    </div>
  </Disclosure>
}

type SyncHandle = {
  name: string
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>
  getFile(): Promise<{ lastModified: number; text(): Promise<string> }>
}
type Sync = { handle: SyncHandle; at?: string; error?: string }
const savePicker = (window as unknown as { showSaveFilePicker?: (options: object) => Promise<SyncHandle> }).showSaveFilePicker
// How often a file kept in sync is read for an agent's answers, while the page is visible.
const POLL = 2000
const READ_ERROR = 'Could not read the file. Choose it again.'

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function download(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'sigrid-canvas.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Handoff({ make, readBack, answered, every, setEvery, sync, setSync, solid }: Shared & { solid: boolean }) {
  const input = React.useRef<HTMLInputElement>(null)
  return <div className="flex flex-col gap-2 border-t border-line pt-4">
    <h2 className="text-sm font-medium">Agent handoff</h2>
    <p className="text-xs text-ink-mute">The file holds frame sizes, positions, themes and open comments. Check for private details before sharing.
      An agent that made the change a comment asks for can mark it resolved in the file, and Canvas reads it back.</p>
    <Checkbox checked={every} onCheckedChange={checked => setEvery(checked === true)} label="Include comments on every frame" />
    <Button size="sm" variant={solid ? 'default' : 'outline'} onClick={() => download(make())}><Icon name="download" /> Download selection</Button>
    {savePicker && (sync
      ? <>
        <p role="status" className="text-xs">{sync.error ?? `Keeping ${sync.handle.name} in sync${sync.at ? ` · written ${sync.at}` : ''}.`}</p>
        <Button size="sm" variant="ghost" onClick={() => setSync(null)}>Stop keeping the file in sync</Button>
      </>
      : <Button size="sm" variant="outline" onClick={async () => {
        try {
          setSync({ handle: await savePicker({ suggestedName: 'sigrid-canvas.json', types: [{ description: 'Sigrid Canvas selection', accept: { 'application/json': ['.json'] } }] }) })
        } catch { /* The person closed the file picker. */ }
      }}>Keep a file in sync</Button>)}
    {!sync && <>
      <input ref={input} hidden type="file" accept=".json,application/json" aria-label="Selection file with the agent’s answers" onChange={async event => {
        const chosen = event.target.files?.[0]
        event.target.value = ''
        if (!chosen) return
        readBack(chosen.size > 4 * 1024 * 1024 ? null : await chosen.text())
      }} />
      <Button size="sm" variant="ghost" onClick={() => input.current?.click()}>Read answers from a file</Button>
      {/* The footer announces it; this copy keeps it beside the button when the inspector covers the footer. */}
      {answered && <p className="text-xs">{answered}</p>}
    </>}
    <CopyButton size="sm" label="Copy review prompt" value={REVIEW_PROMPT} showLabel />
    <a className="text-sm text-accent underline" href="./?view=agents#agents-canvas" target="_blank" rel="noreferrer">How to work with an agent</a>
  </div>
}

type Shared = {
  every: boolean; setEvery: (every: boolean) => void
  sync: Sync | null; setSync: React.Dispatch<React.SetStateAction<Sync | null>>
  /** The selection file of the board on show. */
  make: (exportedAt?: string) => string
  /** Takes the answers of a selection file the person picked. Null: the file is too large to read. */
  readBack: (text: string | null) => void
  /** What came of the last answers read, until the person's next change. */
  answered: string
}
type Panel = { panel: boolean; setPanel: (open: boolean) => void }

const resolvedMessage = (count: number, here: boolean) =>
  `The agent resolved ${count} ${count === 1 ? 'comment' : 'comments'}.` + (here ? ` Undo reopens ${count === 1 ? 'it' : 'them'}.` : '')

export function Comparison({ first, frame, notice }: { first: LoadedSource; frame?: string | null; notice?: string }) {
  const [source, setSource] = React.useState(first)
  const [boards, setBoards] = React.useState(() => new Map([[first.ref.id, readBoard(first, frame)]]))
  const [index, setIndex] = React.useState<SourceEntry[]>()
  const [query, setQuery] = React.useState('')
  const [message, setMessage] = React.useState(notice ?? '')
  const [kept, setKept] = React.useState(true)
  const [every, setEvery] = React.useState(false)
  const [sync, setSync] = React.useState<Sync | null>(null)
  const [panel, setPanel] = React.useState(() => window.innerWidth >= 1000)
  const asked = React.useRef('')
  const id = source.ref.id
  const board = boards.get(id)!
  React.useEffect(() => {
    loadIndex().then(setIndex, () => setMessage('The list of apps and flows could not load. The examples are still here.'))
  }, [])
  React.useEffect(() => setKept(keepBoard(id, board)), [id, board])
  // What came of an agent's answers holds until the person's next change, which Undo would then take back instead.
  const [answered, setAnswered] = React.useState('')
  const dispatch = React.useCallback((change: Change) => {
    setAnswered('')
    setBoards(previous => {
      const current = previous.get(id)!
      return new Map(previous).set(id, { ...current, history: revise(current.history, change) })
    })
  }, [id])
  const setDraft = React.useCallback((frameId: string, text: string) => {
    setBoards(previous => {
      const current = previous.get(id)!
      const drafts = { ...current.drafts }
      if (text) drafts[frameId] = text
      else delete drafts[frameId]
      return new Map(previous).set(id, { ...current, drafts })
    })
  }, [id])
  const open = async (next: string | null) => {
    if (!next || next === id) return
    asked.current = next
    const loaded = await loadSource(next).catch(() => null)
    if (asked.current !== next) return
    if (!loaded) return setMessage('That example, app or flow could not load.')
    setBoards(previous => previous.has(next) ? previous : new Map(previous).set(next, readBoard(loaded)))
    setSource(loaded)
    setMessage('')
    setAnswered('')
  }

  // An agent's answers resolve notes once each, as one change Undo takes back. A key read once is never applied again.
  const seen = React.useRef(new Set<string>())
  const latest = React.useRef(boards)
  React.useEffect(() => { latest.current = boards }, [boards])
  const take = React.useCallback(({ source: from, answers }: { source: string; answers: Answer[] }) => {
    const target = latest.current.get(from)
    if (!target) return null
    const key = (answer: Answer) => `${from} ${answer.note} ${answer.at}`
    const fresh = answers.filter(answer => !seen.current.has(key(answer)))
    fresh.forEach(answer => seen.current.add(key(answer)))
    const { count } = applyAnswers(target.history.current.frames, fresh)
    if (count) {
      setBoards(previous => {
        const current = previous.get(from)!
        return new Map(previous).set(from, { ...current, history: revise(current.history, { frames: applyAnswers(current.history.current.frames, fresh).frames }) })
      })
    }
    return { count, here: from === id }
  }, [id])
  const readBack = (text: string | null) => {
    const read = text === null ? null : readAnswers(parse(text))
    const taken = read && take(read)
    setAnswered(text === null ? 'The file is larger than 4 MiB.' : !read ? 'The file is not a Sigrid Canvas selection.'
      : !taken ? `The file is for “${read.source}”. Open it here, then read the file again.`
        : taken.count ? resolvedMessage(taken.count, taken.here) : 'The file has no new answers.')
  }

  const { frames: shown, selected } = board.history.current
  const chosen = shown.find(f => f.id === selected) ?? shown[0]!
  const make = React.useCallback((exportedAt?: string) => JSON.stringify(
    handoff(source.ref, shown, chosen, { all: every, toolkit: TOOLKIT, ...(exportedAt !== undefined ? { exportedAt } : {}) }), null, 2,
  ), [source.ref, shown, chosen, every])
  const handle = sync?.handle
  /** Takes the answers in the file kept in sync. True when they changed the board on show, which then writes again. */
  const answersIn = React.useCallback(async (file: { text(): Promise<string> }) => {
    const read = readAnswers(parse(await file.text()))
    const taken = read && take(read)
    if (taken?.count) setAnswered(resolvedMessage(taken.count, taken.here))
    return !!taken?.count && taken.here
  }, [take])
  // Write when what an agent would read changes: the time of writing is not part of that. Read first, so an answer
  // written since the last read is taken and not overwritten.
  const content = make('')
  React.useEffect(() => {
    if (!handle) return
    let stale = false
    void (async () => {
      try {
        if (await answersIn(await handle.getFile()) || stale) return
        // shortcut: an answer written between this read and this write is lost; a lock beside the file would close the gap.
        const writable = await handle.createWritable()
        await writable.write(make())
        await writable.close()
        if (!stale) setSync(current => current && { handle: current.handle, at: new Date().toLocaleTimeString() })
      } catch {
        if (!stale) setSync(current => current && { handle: current.handle, error: 'Could not write the file. Choose it again.' })
      }
    })()
    return () => { stale = true }
  }, [handle, content, make, answersIn])
  // Read the file kept in sync while the page is visible, and when the window comes back to the front.
  React.useEffect(() => {
    if (!handle) return
    let last = -1
    const poll = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const file = await handle.getFile()
        if (file.lastModified === last) return
        await answersIn(file)
        // Only a version read whole is skipped next time: a failed read is tried again at the next poll.
        last = file.lastModified
        setSync(current => current?.error === READ_ERROR ? { handle: current.handle } : current)
      } catch {
        setSync(current => current && current.error !== READ_ERROR ? { handle: current.handle, error: READ_ERROR } : current)
      }
    }
    const timer = setInterval(poll, POLL)
    window.addEventListener('focus', poll)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', poll)
    }
  }, [handle, answersIn])

  const options = React.useMemo(() => {
    const all = index ?? [{ value: id, label: source.ref.name, detail: '' }]
    const words = query.trim().toLowerCase()
    return words ? all.filter(entry => (entry.label + ' ' + entry.detail).toLowerCase().includes(words)) : all
  }, [index, id, source.ref.name, query])
  const picker = <Combobox size="sm" className="w-56 sm:w-72" aria-label="Example, app or flow" placeholder="Search examples, apps and flows"
    options={options} value={id} onQuery={setQuery} onValueChange={next => void open(next)} loading={!index && query !== ''} />
  const status = [message, answered, kept ? '' : 'This browser does not keep boards. Download comments before leaving.'].filter(Boolean).join(' ')
  return <ReactFlowProvider key={id}>
    <Board source={source} picker={picker} history={board.history} drafts={board.drafts} dispatch={dispatch} setDraft={setDraft} status={status}
      shared={{ every, setEvery, sync, setSync, make, readBack, answered, panel, setPanel }} />
  </ReactFlowProvider>
}

function Board({ source, picker, history, drafts, dispatch, setDraft, status, shared }: {
  source: LoadedSource; picker: React.ReactNode; history: History; drafts: Record<string, string>; dispatch: (change: Change) => void
  setDraft: (frame: string, text: string) => void; status: string; shared: Shared & Panel
}) {
  const flow = useReactFlow<PreviewNode>()
  const { frames, selected } = history.current
  const frame = frames.find(f => f.id === selected) ?? frames[0]!
  const [liveFrame, setLiveFrame] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)
  const [zoom, setZoom] = React.useState(1)
  const [coarse] = React.useState(() => window.matchMedia('(pointer: coarse)').matches)
  const pane = React.useRef<HTMLDivElement>(null)
  const { panel, setPanel } = shared
  const live = liveFrame === frame.id
  const screen = source.screens.find(s => s.id === frame.screen)!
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
  // A preview tells the board when Escape should end Interact. Only the live frame's own window is heard.
  React.useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.data?.type !== ESCAPE_MESSAGE) return
      const own = pane.current?.querySelector<HTMLIFrameElement>(`[data-preview="${frame.id}"] iframe`)
      if (!own || event.source !== own.contentWindow) return
      setLiveFrame(null)
      pane.current?.querySelector<HTMLElement>('.react-flow')?.focus()
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [frame.id])
  React.useEffect(() => {
    window.history.replaceState(null, '', '?' + new URLSearchParams({ source: source.ref.id, frame: frame.id }))
  }, [source.ref.id, frame.id])

  // Prioritize the selection and recent frames when the board exceeds the preview limit.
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
  const names = React.useMemo(() => new Map(source.screens.map(s => [s.id, s.name || 'Screen'])), [source.screens])
  const layout = React.useMemo(() => frames.map((f): PreviewNode => ({
    id: f.id, type: 'preview', position: { x: f.x, y: f.y }, width: f.width, height: f.height + CAPTION,
    selected: f.id === frame.id,
    data: {
      name: names.get(f.screen)!, loaded: loaded.has(f.id), notes: f.comments.filter(n => !n.resolved).length, resize, live: live && f.id === frame.id,
      src: previewAddress(source.ref.id, f),
    },
  })), [frames, frame.id, source.ref.id, live, names, resize, loaded])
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
  const placeFrames = (board: BoardFrame[], selection?: string) => {
    refit.current = true
    dispatch({ frames: board, ...(selection ? { selected: selection } : {}) })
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
  const other = frames.find(f => f.screen === frame.screen && f.id !== frame.id)
  const remove = () => {
    if (!other) return
    setLiveFrame(null)
    dispatch({ frames: frames.filter(f => f.id !== frame.id), selected: other.id })
  }
  const draft = drafts[frame.id] ?? ''
  const hint = live ? 'Interact is on. Press Escape or turn it off to reset the preview.'
    : coarse ? 'Drag to move. Use Interact to try the screen.' : 'Drag to move. Double-click to interact.'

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
        <Look source={source} frame={frame} update={change => update(frame.id, change)} />
        <Dimensions frame={frame} update={sizeFrame} />
        <LayoutFile screens={source.screens} frames={frames} apply={placeFrames} onPending={setPending} />
        <Notes notes={frame.comments} draft={draft} setDraft={text => setDraft(frame.id, text)} update={comments => update(frame.id, { comments })}
          add={() => {
            update(frame.id, { comments: [...frame.comments, addNote(frames, draft.trim())] })
            setDraft(frame.id, '')
          }} />
        <Handoff {...shared} solid={!pending} />
        <div className="flex flex-col items-start gap-1 border-t border-line pt-4">
          {other && <Button variant="ghost" size="sm" onClick={remove}>Remove this frame</Button>}
          <Button variant="ghost" size="sm" onClick={() => {
            setLiveFrame(null)
            const fresh = defaultFrames(source.screens, source.device)
            placeFrames(fresh, fresh[0]!.id)
          }}>Reset board</Button>
          <p className="text-xs text-ink-mute">Reset puts back one frame per screen and clears comments. Undo brings them back.</p>
        </div>
      </div>
    </Inspector>}
    footer={<><span>{frames.length} {frames.length === 1 ? 'frame' : 'frames'} · {screen.name}</span><span className="ms-auto" role="status">{status ? status + ' ' : ''}{hint}</span></>}
  >
    <div ref={pane} data-design-canvas="" className="size-full bg-paper-2">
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

export async function mountBoard(root: Root, params: URLSearchParams) {
  const scheme = window.matchMedia('(prefers-color-scheme: dark)')
  const paint = () => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: scheme.matches ? 'dark' : 'light' })
  paint()
  scheme.addEventListener('change', paint)
  const asked = params.get('source') ?? params.get('example')
  let source = await loadSource(asked).catch(() => null)
  const notice = source || !asked ? '' : `Nothing called “${asked.slice(0, 80)}” can open here. Showing Tasks.`
  source ??= (await loadSource(FIRST_SOURCE))!
  root.render(<Comparison first={source} frame={params.get('frame')} notice={notice} />)
}
