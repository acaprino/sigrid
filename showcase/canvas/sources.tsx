// What Sigrid Canvas can open: the written examples, the test and theme apps, and the UX flows and scenarios.
// Each kind loads on demand, so a preview frame loads only its own source and the board loads the full list once.
import * as React from 'react'
import { THEME_PRESET_IDS, themePresetById } from '../../src/index'
import type { Scheme, Screen, SourceRef } from './layout'

export type PreviewProps = { screen: string; theme?: string | undefined; scheme: Scheme }
export type LoadedSource = {
  ref: SourceRef
  screens: Screen[]
  device: 'phone' | 'desktop'
  /** The theme a frame shows when it names none, and the themes it can name. */
  theme: string
  themes: readonly string[]
  /** The scheme a frame shows when it names none. Absent: the system's. */
  scheme?: Scheme
  Preview: React.ComponentType<PreviewProps>
}
export type SourceEntry = { value: string; label: string; detail: string }

export const ALL_THEMES = ['base', ...THEME_PRESET_IDS] as const
export const themeLabel = (id: string) => id === 'base' ? 'Base' : THEME_PRESET_IDS.some(t => t === id) ? themePresetById(id as never).label : id

type Written = { SCREENS: Record<string, string>; App: React.ComponentType<{ initialScreen?: never }> }
// The examples whose screens can be opened one by one. The others in showcase/written start on one screen only.
const WRITTEN: Record<string, { name: string; load: () => Promise<Written> }> = {
  tasks: { name: 'Tasks', load: () => import('../written/tasks') as Promise<Written> },
  'document-desk': { name: 'Document desk', load: () => import('../written/document-desk') as Promise<Written> },
  mail: { name: 'Mail', load: () => import('../written/mail') as Promise<Written> },
  notes: { name: 'Notes', load: () => import('../written/notes') as Promise<Written> },
  triage: { name: 'Triage', load: () => import('../written/triage') as Promise<Written> },
  workspace: { name: 'Workspace', load: () => import('../written/workspace') as Promise<Written> },
}
export const FIRST_SOURCE = 'tasks'

async function written(id: string): Promise<LoadedSource | null> {
  const entry = WRITTEN[id]
  if (!entry) return null
  const { SCREENS, App } = await entry.load()
  const { ExamplePreview } = await import('./example-preview')
  const screens = Object.entries(SCREENS).map(([key, name]) => ({ id: key, name }))
  return {
    // The file to edit. `npm run agents` writes the packaged copy in agents/examples from it.
    ref: { kind: 'example', id, name: entry.name, file: `showcase/written/${id}.tsx` },
    screens, device: 'phone', theme: 'base', themes: ALL_THEMES,
    Preview: props => <ExamplePreview {...props} App={App} />,
  }
}

/** A source by its address: `tasks`, `app:specimen` or `flow:flow-copilot`. Unknown addresses give null. */
export async function loadSource(id: string | null): Promise<LoadedSource | null> {
  if (!id) return null
  if (id.startsWith('app:')) return (await import('./apps')).appSource(id.slice(4))
  if (id.startsWith('flow:')) return (await import('./flows')).flowSource(id.slice(5))
  return written(id)
}

/** Every source, for the picker: the label names it, the detail says its kind and how many screens it has. */
export async function loadIndex(): Promise<SourceEntry[]> {
  const [apps, flows] = await Promise.all([import('./apps'), import('./flows')])
  const examples = Object.entries(WRITTEN).map(([value, { name }]) => ({ value, label: name, detail: 'Example' }))
  return [...examples, ...apps.appEntries(), ...flows.flowEntries()]
}
