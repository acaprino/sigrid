// A selection travels with a project revision. Selecting, panning and running don't create revisions.
import type { AppModel } from './model'

export type Selection = { screenId: string; frameId: string | null; partId: string | null }
type Revision = Selection & { app: AppModel }
type Project = { current: Revision; past: Revision[]; future: Revision[]; epoch: number }
type Action =
  | { type: 'select'; selection: Partial<Selection> }
  | { type: 'change'; update: AppModel | ((app: AppModel) => AppModel) }
  | { type: 'undo' | 'redo' }

export function project(app: AppModel): Project {
  return { current: { app, screenId: app.start, partId: null, frameId: null }, past: [], future: [], epoch: 0 }
}

export function revise(state: Project, action: Action): Project {
  const { current, past, future, epoch } = state
  if (action.type === 'select') {
    const next = { ...current, ...action.selection }
    if (next.partId === current.partId && next.screenId === current.screenId && next.frameId === current.frameId) return state
    return { ...state, current: next }
  }
  if (action.type === 'change') {
    const app = typeof action.update === 'function' ? action.update(current.app) : action.update
    if (app === current.app) return state
    return { current: { ...current, app }, past: [...past.slice(-39), current], future: [], epoch }
  }
  const back = action.type === 'undo'
  const source = back ? past : future
  const next = source[source.length - 1]
  if (!next) return state
  return {
    current: next,
    past: back ? past.slice(0, -1) : [...past, current],
    future: back ? [...future, current] : future.slice(0, -1),
    epoch: epoch + 1,
  }
}
