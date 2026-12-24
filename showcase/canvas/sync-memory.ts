// The file this tab keeps in sync, remembered over a reload. The browser keeps the handle of a real file (IndexedDB)
// but asks the person again before it is written; the name alone is kept beside it, so a sync never ends without a word.
import type { SyncHandle } from './selection-sync'

const KEY = 'sigrid.canvas.sync'
const TABLE = 'handles'
type Asked = { mode: 'readwrite' }
type RealHandle = SyncHandle & { queryPermission?(asked: Asked): Promise<string>; requestPermission?(asked: Asked): Promise<string> }
/** `handle` absent: the browser could not keep it, and the person has to choose the file again. */
export type Remembered = { name: string; handle?: RealHandle }

function request<T>(asked: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    asked.onsuccess = () => resolve(asked.result)
    asked.onerror = () => reject(asked.error)
  })
}

async function table(mode: IDBTransactionMode) {
  const opening = indexedDB.open('sigrid.canvas', 1)
  opening.onupgradeneeded = () => { opening.result.createObjectStore(TABLE) }
  const db = await request(opening)
  return db.transaction(TABLE, mode).objectStore(TABLE)
}

function kept(): { id: string; name: string } | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    return typeof value?.id === 'string' && typeof value.name === 'string' ? value : null
  } catch {
    return null
  }
}

export async function rememberSync(handle: SyncHandle) {
  const id = kept()?.id ?? crypto.randomUUID()
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ id, name: handle.name }))
    await request((await table('readwrite')).put(handle, id))
  } catch { /* Without storage, or for a handle it cannot hold, the name or nothing is remembered. */ }
}

export async function forgetSync() {
  const was = kept()
  if (!was) return
  sessionStorage.removeItem(KEY)
  await table('readwrite').then(handles => request(handles.delete(was.id))).catch(() => {})
}

export async function recallSync(): Promise<Remembered | null> {
  const was = kept()
  if (!was) return null
  const handle = await table('readonly').then(handles => request<RealHandle | undefined>(handles.get(was.id))).catch(() => undefined)
  return { name: was.name, ...(handle ? { handle } : {}) }
}

/** Whether the file can be written now. `ask` asks the person, which the browser allows in answer to a press only. */
export async function maySync({ handle }: Remembered, ask: boolean) {
  if (!handle) return false
  const answer = await (ask ? handle.requestPermission?.({ mode: 'readwrite' }) : handle.queryPermission?.({ mode: 'readwrite' }))?.catch(() => 'denied')
  return answer === 'granted'
}
