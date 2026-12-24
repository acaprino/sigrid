// A file kept in sync with the board on show, for React: which one, how it goes, and the one a reload interrupted.
// The loop that reads and writes it is selection-sync.ts.
import * as React from 'react'
import type { Answer, Selection } from './layout'
import { syncSelection, type SyncHandle, type SyncState } from './selection-sync'
import { forgetSync, maySync, recallSync, rememberSync, type Remembered } from './sync-memory'

const savePicker = (window as unknown as { showSaveFilePicker?: (options: object) => Promise<SyncHandle> }).showSaveFilePicker

export function useFileSync({ make, take, subscribe }: {
  /** The selection as it stands now. A new function when something else than the board changes what it says. */
  make: () => Selection
  take: (answers: Answer[]) => Answer[]
  /** Tells of every change of a board. */
  subscribe: (listener: () => void) => () => void
}) {
  const [handle, setHandle] = React.useState<SyncHandle | null>(null)
  const [state, setState] = React.useState<SyncState | null>(null)
  const [stopped, setStopped] = React.useState<Remembered | null>(null)
  const host = React.useRef({ make, take })
  React.useLayoutEffect(() => { host.current = { make, take } })
  const changed = React.useRef<() => void>(undefined)

  const start = React.useCallback((next: SyncHandle) => {
    setStopped(null)
    setState({ name: next.name })
    setHandle(next)
    void rememberSync(next)
  }, [])

  React.useEffect(() => {
    let gone = false
    void recallSync().then(async last => {
      if (!last || gone) return
      if (await maySync(last, false)) { if (!gone) start(last.handle!) } else if (!gone) setStopped(last)
    })
    return () => { gone = true }
  }, [start])

  React.useEffect(() => {
    if (!handle) return
    const sync = syncSelection(handle, {
      make: () => host.current.make(), take: answers => host.current.take(answers), report: setState,
    }, { visible: () => document.visibilityState === 'visible' })
    changed.current = sync.changed
    const unsubscribe = subscribe(sync.changed)
    const look = () => void sync.check()
    window.addEventListener('focus', look)
    return () => {
      window.removeEventListener('focus', look)
      unsubscribe()
      sync.stop()
      changed.current = undefined
    }
  }, [handle, subscribe])
  React.useEffect(() => changed.current?.(), [make])

  return {
    /** False where the browser cannot write a file the person chose. */
    possible: !!savePicker,
    /** Null while no file is kept in sync. */
    state: handle ? state : null,
    /** The file a reload stopped, until the person goes on with it, chooses another or lets it go. */
    stopped,
    choose: async () => {
      const next = await savePicker!({ suggestedName: 'sigrid-canvas.json', types: [{ description: 'Sigrid Canvas selection', accept: { 'application/json': ['.json'] } }] })
        .catch(() => null) // The person closed the picker.
      if (next) start(next)
    },
    resume: async () => {
      if (stopped && await maySync(stopped, true)) start(stopped.handle!)
    },
    stop: () => {
      setHandle(null)
      setStopped(null)
      void forgetSync()
    },
  }
}
export type FileSync = ReturnType<typeof useFileSync>
