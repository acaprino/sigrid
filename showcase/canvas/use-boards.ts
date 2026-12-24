// The boards of this tab for React: the source on show and its picker, the change of source, what another tab or an
// agent did to a board, and the one notice on show. The boards themselves are in board-store.ts.
import * as React from 'react'
import { useWorkspaceStore } from './antidraw/renderer/store/workspace'
import { createBoardStore, browserStorage, type Board, type Taken } from './board-store'
import type { Answer, Change, History } from './layout'
import { loadIndex, loadSource, type LoadedSource, type SourceEntry } from './sources'

const count = (n: number, one: string) => `${n} ${n === 1 ? one : one + 's'}`

/** What an agent did, in words. `here`: on the board on show, where Undo takes it back. */
export function answeredMessage({ closed }: Taken, here: string) {
  const done = closed.reduce((sum, board) => sum + board.done, 0)
  const dismissed = closed.reduce((sum, board) => sum + board.dismissed, 0)
  if (!done && !dismissed) return ''
  const said = [done ? `resolved ${count(done, 'comment')}` : '', dismissed ? `dismissed ${count(dismissed, 'comment')}` : ''].filter(Boolean).join(' and ')
  return `The agent ${said}.` + (closed.some(board => board.source === here) ? ` Undo reopens ${done + dismissed === 1 ? 'it' : 'them'}.` : '')
}

/** The answers of a file that belong to boards not open here, by the names the picker gives them. */
export function leftMessage(left: readonly Answer[], nameOf: (source: string) => string) {
  const sources = [...new Set(left.map(answer => answer.source))].map(nameOf)
  if (!sources.length) return ''
  const names = sources.map(name => `“${name}”`)
  return `${left.length === 1 ? '1 answer is' : `${left.length} answers are`} for ${[names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' and ')}. ` +
    `Open ${names.length === 1 ? 'it' : 'each'}, then read the file again.`
}

/**
 * Something that just happened, as a notice that goes by itself. `frames`: what the board held after a change that took
 * something away. The notice then has Undo, and goes with the next change, which Undo would take back instead.
 */
type Notice = { id: string; text: string; source: string; frames?: History['current']['frames'] }

export function useBoards(first: LoadedSource, frame: string | null | undefined, notice = '') {
  const [source, setSource] = React.useState(first)
  const id = source.ref.id
  const [shown, setShown] = React.useState<Notice | null>(notice ? { id: 'notice-0', text: notice, source: id } : null)
  const show = React.useCallback((next: Omit<Notice, 'id'>) => {
    setShown(last => ({ ...next, id: `notice-${Number(last?.id.slice(7) ?? 0) + 1}` }))
  }, [])
  /** Says something once. What lasts belongs in the footer instead. */
  const notify = React.useCallback((text: string) => {
    show({ text, source: useWorkspaceStore.getState().activeWorkspaceId ?? '' })
  }, [show])
  // Another tab's changes come one after the other: they are told of once for a board.
  const shared = React.useRef(new Set<string>())
  // What came of an agent's answers holds until the person's next change, which Undo would then take back instead.
  const [answered, setAnswered] = React.useState('')
  const [store] = React.useState(() => {
    const made = createBoardStore({
      storage: browserStorage(), events: window,
      onMerge: merged => {
        // A board this tab has left behind merges too.
        if (merged !== useWorkspaceStore.getState().activeWorkspaceId || shared.current.has(merged)) return
        shared.current.add(merged)
        notify('This board is open in another tab too. The changes of both are kept.')
      },
    })
    made.open(first, frame)
    useWorkspaceStore.getState().setActiveWorkspaceId(first.ref.id)
    return made
  })
  const board: Board = React.useSyncExternalStore(store.subscribe, () => store.get(id)!)

  const [index, setIndex] = React.useState<SourceEntry[]>()
  React.useEffect(() => {
    loadIndex().then(setIndex, () => notify('The list of apps and flows could not load. The examples are still here.'))
  }, [notify])

  const dispatch = React.useCallback((change: Change) => {
    // Selecting a frame is not a change to the board.
    if (typeof change === 'string' || 'frames' in change) setAnswered('')
    store.dispatch(id, change)
  }, [store, id])

  const asked = React.useRef('')
  // The source that is loading. The picker shows it, so that the one still on show can be chosen again.
  const [opening, setOpening] = React.useState<string | null>(null)
  const open = React.useCallback(async (next: string) => {
    // Also for the source on show: choosing it calls off one that is still loading.
    asked.current = next
    setOpening(next === id ? null : next)
    if (next === id) return
    const loaded = await loadSource(next).catch(() => null)
    if (asked.current !== next) return
    setOpening(null)
    if (!loaded) return notify('That example, app or flow could not load.')
    store.open(loaded)
    // Frame and note ids repeat in every source: the tools forget what they hold of the last one first.
    useWorkspaceStore.getState().setActiveWorkspaceId(next)
    setSource(loaded)
    setAnswered('')
  }, [store, id, notify])

  /** Uses an agent's answers and says what came of them. Gives back those for a board that is not open. */
  const take = React.useCallback((answers: readonly Answer[]) => {
    const taken = store.take(answers)
    const said = answeredMessage(taken, id)
    if (said) setAnswered(said)
    return { said, left: taken.left }
  }, [store, id])

  /** Says what was just taken away, with Undo beside it. Call it after the change. */
  const offerUndo = React.useCallback((text: string) => {
    show({ text, source: id, frames: store.get(id)!.history.current.frames })
  }, [store, id, show])
  const dismiss = React.useCallback(() => setShown(null), [])

  return {
    store, source, board, index, dispatch, open, opening, take, notify, answered, setAnswered, offerUndo, dismiss,
    /** The notice on show, if any. */
    notice: shown && shown.source === id && (!shown.frames || shown.frames === board.history.current.frames) ? shown : null,
  }
}
export type Boards = ReturnType<typeof useBoards>
