// The boards of this tab: their history, drafts and the answers they used, kept in the browser and shared with other
// tabs that show the same source. No React: `subscribe` and `get` fit useSyncExternalStore, and a test passes its own
// storage. Another tab's work is merged, never overwritten: a write first takes in what was written since this tab
// last looked, and a `storage` event brings it in at once. Two tabs can still write within the same moment, each before
// it can read the other's: every version names the ones it holds, so the tab that hears of it finds what both started from.
import {
  MAX_WRITES, applyAnswers, countIds, defaultFrames, reachedBy, restoreBoard, revise, same,
  type Answer, type BoardFrame, type Change, type Counters, type History, type Note, type Saved, type Screen, type View,
} from './layout'
import { MAX_NOTES, answerKey } from '../../bin/canvas-selection.mjs'

export const STORE = 'sigrid.canvas.v1.'
/** A draft is written once typing pauses, not at every key. */
export const DRAFT_PAUSE = 400

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>
/** What the store needs of a loaded source. */
export type BoardSource = { ref: { id: string }; screens: Screen[]; device: 'phone' | 'desktop'; themes: readonly string[] }
export type Board = {
  history: History
  drafts: Record<string, string>
  /** `answerKey` of every agent's answer the board has used. */
  taken: string[]
  /** False when this browser did not keep the last change. */
  kept: boolean
}
/** What came of an agent's answers: how many notes each open board closed, and the answers for boards that are not open. */
export type Taken = { closed: { source: string; done: number; dismissed: number }[]; left: Answer[] }

export type BoardStore = {
  /** The board of a source, read from the browser the first time. `frame` is the frame to select, when the board has it. */
  open(source: BoardSource, frame?: string | null): Board
  get(id: string): Board | undefined
  dispatch(id: string, change: Change): void
  setDraft(id: string, frame: string, text: string): void
  /** Uses each answer once, as one change per board that Undo takes back. */
  take(answers: readonly Answer[]): Taken
  subscribe(listener: () => void): () => void
  /** Writes a draft that is still waiting. Runs by itself when the page is hidden or closed. */
  flush(): void
  close(): void
}

/** localStorage, or null where the browser refuses it. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

type Entry = {
  source: BoardSource
  board: Board
  /** The text this tab last read or wrote. */
  text: string | null
  /** The versions this tab read or wrote, the last one at the end. */
  seen: Saved[]
  /** The names of the versions this tab's board holds the work of. */
  writes: string[]
}

const parse = (text: string | null): unknown => {
  try {
    return JSON.parse(text ?? 'null')
  } catch {
    return null
  }
}

/** Whether `board` names `version` among those it holds. One without a name came before all of them, while it names them all. */
const holds = ({ writes }: Saved, version: Saved) => {
  const name = version.writes.at(-1)
  return name === undefined ? writes.length > 0 && writes.length < MAX_WRITES : writes.includes(name)
}
const lastWrites = (names: Iterable<string>) => [...new Set(names)].slice(-MAX_WRITES)

/** When an answer was given: the last part of its key (`answerKey`). */
const timeOf = (key: string) => key.split(' ').slice(2).join(' ')
/** The latest answers used. Every tab keeps the same ones in the same order: else each would write its own for ever. */
const lastTaken = (keys: Iterable<string>) => [...new Set(keys)]
  .sort((a, b) => timeOf(a) < timeOf(b) ? -1 : timeOf(a) > timeOf(b) ? 1 : a < b ? -1 : 1).slice(-MAX_NOTES)

/**
 * Two versions of a list that started from `base`. What only one side has stays, unless the other took it out and
 * nobody changed it since. The order is this tab's only while this tab changed it: two tabs then settle on one.
 */
function mergeList<T extends { id: string }>(base: readonly T[], mine: readonly T[], theirs: readonly T[], both: (was: T | undefined, a: T, b: T) => T): T[] {
  const byId = (list: readonly T[]) => new Map(list.map(item => [item.id, item]))
  const [was, here, there] = [byId(base), byId(mine), byId(theirs)]
  const order = (list: readonly T[]) => list.map(item => item.id)
  const ids = new Set(same(order(base), order(mine)) ? [...order(theirs), ...order(mine)] : [...order(mine), ...order(theirs)])
  return [...ids].flatMap(id => {
    const [a, b] = [here.get(id), there.get(id)]
    if (a && b) return [both(was.get(id), a, b)]
    const only = (a ?? b)!
    return was.has(id) && same(was.get(id), only) ? [] : [only]
  })
}

const mergeNote = (was: Note | undefined, mine: Note, theirs: Note) => was && same(was, mine) ? theirs : mine

/** Field by field, so one tab can move a frame while the other changes its theme. */
function mergeFrame(was: BoardFrame | undefined, mine: BoardFrame, theirs: BoardFrame): BoardFrame {
  const pick = <K extends keyof BoardFrame>(key: K) => was && same(was[key], mine[key]) ? theirs[key] : mine[key]
  const theme = pick('theme')
  const scheme = pick('scheme')
  return {
    id: mine.id, screen: mine.screen, x: pick('x'), y: pick('y'), width: pick('width'), height: pick('height'),
    comments: mergeList(was?.comments ?? [], mine.comments, theirs.comments, mergeNote),
    ...(theme ? { theme } : {}), ...(scheme ? { scheme } : {}),
  }
}

const mergeView = (base: BoardFrame[], view: View, theirs: BoardFrame[]): View => {
  const frames = mergeList(base, view.frames, theirs, mergeFrame)
  return frames.length ? { frames, selected: frames.some(f => f.id === view.selected) ? view.selected : frames[0]!.id } : view
}

/** New ids for what both tabs added under the same id since `base`, so both stay. */
function clashes(base: BoardFrame[], mine: BoardFrame[], theirs: BoardFrame[], reached: Counters) {
  const list = (frames: BoardFrame[]) => new Map<string, unknown>(frames.flatMap(f => [
    [f.id, { ...f, comments: [] }] as const, ...f.comments.map(note => [note.id, [f.id, note.text]] as const),
  ]))
  const [was, here, there] = [list(base), list(mine), list(theirs)]
  const names = new Map<string, string>()
  const next = { ...reached }
  for (const [id, said] of here) {
    if (was.has(id) || !there.has(id) || same(there.get(id), said)) continue
    names.set(id, id.startsWith('frame-') ? 'frame-' + next.nextFrame++ : 'note-' + next.nextNote++)
  }
  return { names, counters: next }
}

function rename({ frames, selected }: View, names: Map<string, string>): View {
  const named = (id: string) => names.get(id) ?? id
  return {
    selected: named(selected),
    frames: frames.map(f => ({ ...f, id: named(f.id), comments: f.comments.map(note => names.has(note.id) ? { ...note, id: named(note.id) } : note) })),
  }
}

export function createBoardStore({ storage, events, onMerge }: {
  storage: StorageLike | null
  /** The window: tells when another tab wrote and when the page goes. */
  events?: Pick<Window, 'addEventListener' | 'removeEventListener'>
  /** Another tab changed this board, on show or not, and its work is now here too. */
  onMerge?: (id: string) => void
}): BoardStore {
  const entries = new Map<string, Entry>()
  const listeners = new Set<() => void>()
  const waiting = new Map<string, ReturnType<typeof setTimeout>>()
  const tell = () => listeners.forEach(listener => listener())
  const opened = (id: string) => {
    const entry = entries.get(id)
    if (!entry) throw new Error(`The board of ${id} is not open.`)
    return entry
  }

  function set(entry: Entry, change: Partial<Board>) {
    entry.board = { ...entry.board, ...change }
  }

  /** What is kept of a board. Drafts of frames that are gone stay in the tab only, for Undo. */
  function kept({ board: { history, drafts, taken }, writes }: Entry, revision: number): Saved {
    const { frames, selected } = history.current
    const shown = new Set(frames.map(f => f.id))
    return { frames, selected, drafts: Object.fromEntries(Object.entries(drafts).filter(([id]) => shown.has(id))), counters: reachedBy(history), revision, taken, writes }
  }

  const remember = (entry: Entry, version: Saved) => { entry.seen = [...entry.seen, version].slice(-MAX_WRITES) }

  /** Takes in what another tab wrote. True when this tab still has something the other lacks. */
  function adopt(entry: Entry, text: string | null): boolean {
    const { source, seen } = entry
    const theirs = restoreBoard(parse(text), source.screens, source.themes)
    entry.text = text
    if (!theirs) return true
    const base = seen.filter(version => holds(theirs, version)).at(-1) ?? seen.at(-1)!
    const { history, drafts, taken } = entry.board
    const reached = reachedBy(history)
    const { names, counters } = clashes(base.frames, history.current.frames, theirs.frames, {
      nextFrame: Math.max(reached.nextFrame, theirs.counters.nextFrame), nextNote: Math.max(reached.nextNote, theirs.counters.nextNote),
    })
    // Every step of the history takes the other tab's work too: Undo here must not take it back there.
    const merge = (view: View) => mergeView(base.frames, rename(view, names), theirs.frames)
    const current = merge(history.current)
    const mine = Object.fromEntries(Object.entries(drafts).map(([id, draft]) => [names.get(id) ?? id, draft]))
    const merged: Record<string, string> = {}
    for (const id of new Set([...Object.keys(mine), ...Object.keys(theirs.drafts)])) {
      const draft = mine[id] === base.drafts[id] && current.frames.some(f => f.id === id) ? theirs.drafts[id] : mine[id]
      if (draft) merged[id] = draft
    }
    set(entry, {
      history: { counters: countIds(current.frames, counters), current, past: history.past.map(merge), future: history.future.map(merge) },
      drafts: merged, taken: lastTaken([...theirs.taken, ...taken]),
    })
    remember(entry, theirs)
    entry.writes = lastWrites([...entry.writes, ...theirs.writes])
    const now = kept(entry, theirs.revision)
    return !same({ ...now, selected: '', writes: [] }, { ...theirs, selected: '', writes: [] })
  }

  function save(id: string) {
    const entry = opened(id)
    clearTimeout(waiting.get(id))
    waiting.delete(id)
    try {
      if (!storage) throw new Error('No storage.')
      const text = storage.getItem(STORE + id)
      if (text !== entry.text) {
        adopt(entry, text)
        onMerge?.(id)
      }
      entry.writes = lastWrites([...entry.writes, crypto.randomUUID().slice(0, 8)])
      const next = kept(entry, entry.seen.at(-1)!.revision + 1)
      const written = JSON.stringify(next)
      storage.setItem(STORE + id, written)
      entry.text = written
      remember(entry, next)
      set(entry, { kept: true })
    } catch {
      set(entry, { kept: false })
    }
  }

  function flush() {
    const ids = [...waiting.keys()]
    ids.forEach(save)
    if (ids.length) tell()
  }

  /** Reads the board again. The text comes from the storage: an event can tell of a version that is already replaced. */
  function look(id: string) {
    const entry = entries.get(id)
    let text: string | null = null
    try {
      text = storage?.getItem(STORE + id) ?? null
    } catch { /* Nothing to read. */ }
    if (!entry || text === null || text === entry.text) return
    if (adopt(entry, text)) save(id)
    onMerge?.(id)
    tell()
  }
  const heard = (event: StorageEvent) => { if (event.key?.startsWith(STORE)) look(event.key.slice(STORE.length)) }
  // The page goes to the back or comes back to the front: a page the browser had set aside got no event meanwhile.
  const turned = () => {
    flush()
    for (const id of entries.keys()) look(id)
  }
  events?.addEventListener('storage', heard)
  events?.addEventListener('pagehide', turned)
  events?.addEventListener('visibilitychange', turned)

  return {
    open(source, frame) {
      const { id } = source.ref
      let entry = entries.get(id)
      if (!entry) {
        let text: string | null = null
        try {
          text = storage?.getItem(STORE + id) ?? null
        } catch { /* The first change says that nothing is kept. */ }
        const saved = restoreBoard(parse(text), source.screens, source.themes)
        const frames = saved?.frames ?? defaultFrames(source.screens, source.device)
        const base: Saved = saved ?? { frames, selected: frames[0]!.id, drafts: {}, counters: countIds(frames), revision: 0, taken: [], writes: [] }
        const history: History = { current: { frames, selected: base.selected }, past: [], future: [], counters: base.counters }
        entry = { source, text, seen: [base], writes: base.writes, board: { history, drafts: base.drafts, taken: base.taken, kept: !!storage } }
        entries.set(id, entry)
      }
      const { history } = entry.board
      if (frame && history.current.frames.some(f => f.id === frame)) set(entry, { history: revise(history, { select: frame }) })
      return entry.board
    },
    get: id => entries.get(id)?.board,
    dispatch(id, change) {
      const entry = opened(id)
      const { history } = entry.board
      const next = revise(history, change)
      if (next === history) return
      set(entry, { history: next })
      // Selecting a frame is not worth a write: it goes along with the next change.
      if (next.current.frames !== history.current.frames) save(id)
      tell()
    },
    setDraft(id, frame, text) {
      const entry = opened(id)
      const drafts = { ...entry.board.drafts }
      if (text) drafts[frame] = text
      else delete drafts[frame]
      set(entry, { drafts })
      clearTimeout(waiting.get(id))
      waiting.set(id, setTimeout(() => { save(id); tell() }, DRAFT_PAUSE))
      tell()
    },
    take(answers) {
      const closed: Taken['closed'] = []
      for (const source of new Set(answers.map(answer => answer.source))) {
        const entry = entries.get(source)
        if (!entry) continue
        const { history, taken } = entry.board
        const fresh = answers.filter(answer => answer.source === source && !taken.includes(answerKey(answer)))
        if (!fresh.length) continue
        const { frames, count, dismissed } = applyAnswers(history.current.frames, fresh)
        set(entry, { taken: lastTaken([...taken, ...fresh.map(answerKey)]), history: revise(history, { frames }) })
        save(source)
        if (count) closed.push({ source, done: count - dismissed, dismissed })
        tell()
      }
      return { closed, left: answers.filter(answer => !entries.has(answer.source)) }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    flush,
    close() {
      flush()
      events?.removeEventListener('storage', heard)
      events?.removeEventListener('pagehide', turned)
      events?.removeEventListener('visibilitychange', turned)
      listeners.clear()
    },
  }
}
