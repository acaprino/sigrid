// Keeps a file the person chose equal to the selection, and brings back what an agent answered in it. No React and no
// browser global but timers: the board passes the file handle and what to do, and a test passes its own.
// One loop does everything, so writes never overlap and the file always ends on the latest selection. Before a write it
// takes the answers in the file, and it looks again just before the write lands. What still slips in between is written
// again by the MCP server, which waits to see its answer in `taken` (bin/sigrid-canvas-mcp.mjs).
import { MAX_FILE, MAX_NOTES, answerEntry, answerKey, readAnswers, selectionText, type Answer, type Selection } from '../../bin/canvas-selection.mjs'

export type SyncHandle = {
  name: string
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void>; abort?(): Promise<void> }>
  getFile(): Promise<{ lastModified: number; size?: number; text(): Promise<string> }>
}
export type SyncError = 'read' | 'write' | 'size'
/** What to say for each error. Each is tried again at the next poll. */
export const SYNC_ERRORS: Record<SyncError, string> = {
  read: 'Could not read the file. Choose it again.',
  write: 'Could not write the file. Choose it again.',
  size: 'The selection is larger than 4 MiB. Resolve or shorten some comments.',
}
/** `writtenAt` is an ISO time, absent until the first write. */
export type SyncState = { name: string; writtenAt?: string; error?: SyncError }
export type SyncHost = {
  /** The selection as it stands now: read it from the board store, not from the last render. */
  make(): Selection
  /** Uses the answers it can and gives back those for a board that is not open, which stay in the file. */
  take(answers: Answer[]): Answer[]
  report(state: SyncState): void
}
export type SelectionSync = {
  /** The board changed: write it if an agent would read something else. */
  changed(): void
  /** Look for answers now, as when the window comes to the front. Settles when nothing is left to do. */
  check(): Promise<void>
  stop(): void
}

/** How often the file is read, and a write that failed is tried again, while the page is visible. */
export const POLL = 2000
/** Changes that follow each other within this time are one write. */
export const SETTLE = 150
/** Rounds of one run. A file that keeps changing under it waits for the next poll. */
const ROUNDS = 8

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function syncSelection(handle: SyncHandle, host: SyncHost, { poll = POLL, settle = SETTLE, visible = () => true }: {
  poll?: number; settle?: number; visible?: () => boolean
} = {}): SelectionSync {
  let state: SyncState = { name: handle.name }
  let stopped = false
  /** The file is behind the board. Stays so until a write succeeds. */
  let dirty = true
  /** The text of the file as this loop last read or wrote it, and the version that was read. */
  let known: string | null = null
  let version = ''
  /** What the last write said, without its time. */
  let said: string | null = null
  let kept: Answer[] = []
  const used = new Set<string>()

  function report(change: Partial<SyncState>) {
    const next = { ...state, ...change }
    if (stopped || (next.error === state.error && next.writtenAt === state.writtenAt)) return
    state = next
    host.report(state)
  }

  /** The text of the file, or null when it is still the version read last. */
  async function read(always: boolean) {
    const file = await handle.getFile()
    const stamp = `${file.lastModified} ${file.size ?? ''}`
    if (!always && stamp === version) return null
    // Only a version read whole is passed over next time.
    version = ''
    const text = (file.size ?? 0) > MAX_FILE ? '' : await file.text()
    version = stamp
    return text
  }

  /** Offers the host the answers of a file this loop did not write, and those kept from before. */
  function take(text: string) {
    const found = text === known ? [] : readAnswers(parse(text))?.answers ?? []
    known = text
    const offered = [...new Map([...kept, ...found].map(answer => [answerKey(answer), answer])).values()]
    if (!offered.length) return
    kept = host.take(offered)
    const left = new Set(kept.map(answerKey))
    for (const key of offered.map(answerKey)) if (!left.has(key)) used.add(key)
    // An answer leaves the file once Canvas has dealt with it, also when nothing on the board changed.
    if (found.length) {
      dirty = true
      said = null
    }
  }

  /** The selection, the answers kept for other boards and the names of those already used. */
  function compose() {
    const { format, exportedAt, ...rest } = host.make()
    const body = {
      ...rest, taken: [...new Set([...rest.taken ?? [], ...used])].slice(-MAX_NOTES), ...(kept.length ? { resolutions: kept.map(answerEntry) } : {}),
    }
    return { content: JSON.stringify(body), selection: { format, exportedAt, ...body } }
  }

  /** Writes over the file as it was `before`. False when someone else wrote meanwhile: the copy is dropped. */
  async function write(text: string, before: string) {
    const writable = await handle.createWritable()
    try {
      await writable.write(text)
      if (await read(true) !== before || stopped) {
        await writable.abort?.()
        return false
      }
      await writable.close()
      return true
    } catch (problem) {
      await writable.abort?.().catch(() => {})
      throw problem
    }
  }

  // A round reads, takes and writes. The one after a write reads it back and writes what changed on the board meanwhile.
  async function rounds() {
    for (let round = 0; round < ROUNDS && !stopped; round++) {
      let before: string | null
      try {
        before = await read(dirty)
      } catch {
        return report({ error: 'read' })
      }
      if (state.error === 'read') report({ error: undefined })
      if (before !== null) take(before)
      if (!dirty) return
      if (before === null) continue
      dirty = false
      const { content, selection } = compose()
      if (content === said) return report({ error: undefined })
      let text: string
      try {
        text = selectionText(selection)
      } catch {
        dirty = true
        return report({ error: 'size' })
      }
      try {
        if (!await write(text, before)) {
          dirty = true
          continue
        }
      } catch {
        dirty = true
        return report({ error: 'write' })
      }
      said = content
      known = text
      version = ''
      report({ writtenAt: new Date().toISOString(), error: undefined })
    }
  }

  // One loop at a time. A change that comes while it runs is handled by the same loop.
  let running: Promise<void> | null = null
  let asked = false
  async function drain() {
    try {
      while (asked && !stopped) {
        asked = false
        await rounds()
      }
    } finally {
      running = null
    }
  }
  let settling: ReturnType<typeof setTimeout> | undefined
  function run() {
    clearTimeout(settling)
    settling = undefined
    asked = true
    return running ??= drain()
  }
  const timer = setInterval(() => { if (dirty || visible()) void run() }, poll)
  void run()

  return {
    changed() {
      dirty = true
      settling ??= setTimeout(run, settle)
    },
    check: run,
    stop() {
      stopped = true
      clearInterval(timer)
      clearTimeout(settling)
    },
  }
}
