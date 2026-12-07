// How the interface moves, kept by the person (owner, 2026-12-02): the same in every app of the suite, as the scheme is.
// A person chooses whether the interface moves at all, a preset (premium, calm, quiet), the curve and the pace, and,
// in the choice's «Advanced» fold, each movement of the registry (`MOVEMENTS`) on its own. The app calls
// `applyKeptMotion` in its entry file, before React renders, so what was kept is on the root as soon as that script
// runs; `useKeptMotion` inside the app reads the same choice (and reaches the other pages and tabs that keep it under
// the same key); `useMotionCommands` puts the presets in the palette, in a group of their own, each with its icon (R6).
// The choice is the app's `animated`: `<MotionProvider animated={kept.enabled}>` (off by default, README, «Motion»).
// A value kept that is not valid is left out (`readMotionSettings`); where the browser gives no storage the choice
// holds in the page, until it is closed.
import * as React from 'react'
import { Icon } from '../icons'
import { applyMotionFeel, applyMotionSettings, isMotionEase, MOTION_PACE, presetEase, type MotionEase } from '../internal/motion'
import { DEFAULT_MOTION_SETTINGS, readMotionSettings, type MotionPresetName, type MotionSettings } from '../internal/motion-registry'
import { useWords } from '../words'
import { useCommand } from './commands'

/** What the person chose: whether the interface moves, which movements, with which curve and at which pace. */
export type KeptMotion = {
  /** The interface moves at all: the app's `animated`. Never with the system's «reduce motion», whatever this says. */
  enabled: boolean
  /** The preset and the movements turned off or on, and the speed of single ones. */
  settings: MotionSettings
  /** The curve of every movement. */
  ease: MotionEase
  /** How long movements take, as a multiple of the toolkit's times. */
  pace: number
}

/** Where the choice is kept and what it is until the person has made one. */
export type KeptMotionOptions = {
  /** The key of the browser's storage (`localStorage`) the choice is kept under: one for the app, the same in each of its pages. */
  storageKey: string
  /** Whether the interface moves before the person has chosen. Default `false`: motion is off until it is turned on. */
  defaultEnabled?: boolean | undefined
}

const FIRST: KeptMotion = { enabled: false, settings: DEFAULT_MOTION_SETTINGS, ease: 'fluent', pace: 1 }
const FIRST_ON: KeptMotion = { ...FIRST, enabled: true }
const first = (defaultEnabled: boolean | undefined): KeptMotion => (defaultEnabled === true ? FIRST_ON : FIRST)

// A choice made where the browser gives no storage at all holds until the page is closed.
const unstored = new Map<string, string>()
// The hooks of this document that read a key: a choice made here reaches them at once (the `storage` event reaches only
// the other documents).
const readers = new Map<string, Set<() => void>>()
// The last value read for a key (and what the app starts with) and the text it came from, so the same text is the same
// object (`useSyncExternalStore`).
const read = new Map<string, { text: string; value: KeptMotion }>()

function parse(text: string, fallback: KeptMotion): KeptMotion {
  try {
    const given: unknown = JSON.parse(text)
    if (typeof given !== 'object' || given === null) return fallback
    const own = given as Record<string, unknown>
    const pace = typeof own.pace === 'number' && Number.isFinite(own.pace) ? Math.min(MOTION_PACE.max, Math.max(MOTION_PACE.min, own.pace)) : fallback.pace
    return {
      enabled: typeof own.enabled === 'boolean' ? own.enabled : fallback.enabled,
      settings: readMotionSettings(own.settings),
      ease: isMotionEase(own.ease) ? own.ease : fallback.ease,
      pace,
    }
  } catch {
    return fallback
  }
}

/** The choice kept under the key: nothing, or a value that cannot be read, is what the app starts with. */
function keptChoice(key: string, defaultEnabled: boolean | undefined): KeptMotion {
  const fallback = first(defaultEnabled)
  if (typeof window === 'undefined') return fallback
  let text: string | null
  try {
    text = window.localStorage.getItem(key)
  } catch {
    text = unstored.get(key) ?? null
  }
  if (text === null) return fallback
  // What the app starts with is part of what a text means (a field it lacks takes it), so it is part of the cache's key.
  const id = `${key}|${fallback.enabled}`
  const hit = read.get(id)
  if (hit && hit.text === text) return hit.value
  const value = parse(text, fallback)
  read.set(id, { text, value })
  return value
}

function keep(key: string, choice: KeptMotion): void {
  const text = JSON.stringify(choice)
  try {
    window.localStorage.setItem(key, text)
    unstored.delete(key)
  } catch {
    unstored.set(key, text)
  }
  for (const reader of [...(readers.get(key) ?? [])]) reader()
}

function listen(key: string, reader: () => void): () => void {
  const own = readers.get(key) ?? new Set<() => void>()
  readers.set(key, own)
  own.add(reader)
  // Another page or tab of the app kept a choice, or the storage was cleared.
  const stored = (event: StorageEvent) => {
    if (event.key === key || event.key === null) reader()
  }
  window.addEventListener('storage', stored)
  return () => {
    own.delete(reader)
    if (own.size === 0) readers.delete(key)
    window.removeEventListener('storage', stored)
  }
}

/** Puts what the person chose on the page: the curve and the pace, and which movements play. */
function put(choice: KeptMotion): void {
  applyMotionFeel({ ease: choice.ease, pace: choice.pace })
  applyMotionSettings(choice.settings)
}

/**
 * Puts the kept choice on the document's root (`applyMotionFeel`, `applyMotionSettings`) and says it: for the app's
 * entry file, before React renders, so what was kept is on the root as soon as that script runs. Without a document
 * (a server) it puts nothing and says what the app starts with. Pass its `enabled` to `MotionProvider`'s `animated`.
 */
export function applyKeptMotion(options: KeptMotionOptions): KeptMotion {
  const choice = keptChoice(options.storageKey, options.defaultEnabled)
  if (typeof document !== 'undefined') put(choice)
  return choice
}

const onServer = (defaultEnabled: boolean | undefined) => () => first(defaultEnabled)

/**
 * The choice kept under the key, and a function that changes it: a change is kept, put on the page and sent to the
 * other hooks of the document and to the other pages of the app that keep it under the same key. Hand `kept` and `change`
 * to `MotionChoice`, and `kept.enabled` to `MotionProvider`'s `animated`.
 */
export function useKeptMotion(options: KeptMotionOptions): [kept: KeptMotion, change: (next: Partial<KeptMotion>) => void] {
  const { storageKey, defaultEnabled } = options
  const subscribe = React.useCallback((reader: () => void) => listen(storageKey, reader), [storageKey])
  const snapshot = React.useCallback(() => keptChoice(storageKey, defaultEnabled), [storageKey, defaultEnabled])
  const server = React.useMemo(() => onServer(defaultEnabled), [defaultEnabled])
  const kept = React.useSyncExternalStore(subscribe, snapshot, server)
  React.useLayoutEffect(() => put(kept), [kept])
  const change = React.useCallback((next: Partial<KeptMotion>) => keep(storageKey, { ...keptChoice(storageKey, defaultEnabled), ...next }), [storageKey, defaultEnabled])
  return [kept, change]
}

// R6: every entry of a menu has its icon, by its meaning in Sigrid's set. The same elements at every render.
const ICONS = { off: <Icon name="pause" />, on: <Icon name="play" /> }

/**
 * Declares the presets in the registry of commands (`CommandsProvider`), in a group of their own where the hook is
 * called: no motion, and each preset (premium, calm, quiet), the one in use checked. A preset turns motion on if it
 * was off and keeps what the person turned off on its own. Call it with the same options as `useKeptMotion`.
 */
export function useMotionCommands(options: KeptMotionOptions): void {
  const [kept, change] = useKeptMotion(options)
  const words = useWords().motion
  const preset = (name: MotionPresetName) => ({
    id: `sigrid.motion.${name}` as const,
    label: words[name],
    group: words.group,
    keywords: words.keywords,
    icon: ICONS.on,
    checked: kept.enabled && kept.settings.preset === name,
    run: () => change({ enabled: true, settings: { ...kept.settings, preset: name, effects: {} }, ease: presetEase(name) }),
  })
  useCommand({ id: 'sigrid.motion.off', label: words.off, group: words.group, keywords: words.keywords, icon: ICONS.off, checked: !kept.enabled, run: () => change({ enabled: false }) })
  useCommand(preset('premium'))
  useCommand(preset('calm'))
  useCommand(preset('quiet'))
}
