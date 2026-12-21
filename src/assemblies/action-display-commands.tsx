// How action buttons with semantic icons display, kept by the person (owner, 2026-12-21): the same across every app of
// the suite, like scheme, motion and sound. The person chooses among `'icons'` (clear semantic icons with Tooltip, the
// toolkit default), `'both'` (icon beside label) and `'labels'` (text only). Until the person chooses, the app's
// `defaultMode` or the active theme's `actionDisplay` dial applies (falling back to `'icons'`). Calling
// `applyKeptActionDisplay` in the entry file applies the stored preference on the document root before first paint;
// `useKeptActionDisplay` stays synchronized across readers and tabs; `useActionDisplayCommands` registers the three
// choices in `CommandPalette`.
import * as React from 'react'
import { Icon } from '../icons'
import { applyActionDisplay, useThemeActionDisplay } from '../internal/action-display'
import { DEFAULT_ACTION_DISPLAY, isActionDisplay, type ActionDisplay } from '../theme-catalog'
import { useWords } from '../words'
import { useCommand } from './commands'

/** Where the person's action display choice is kept and what applies before they choose. */
export type KeptActionDisplayOptions = {
  /** The `localStorage` key the choice is kept under: one for the app, shared across its pages. */
  storageKey: string
  /** Optional app-level default before the person chooses. Absent: inherits the active theme's `actionDisplay` (default `'icons'`). */
  defaultMode?: ActionDisplay | undefined
}

const unstored = new Map<string, ActionDisplay | null>()
const readers = new Map<string, Set<() => void>>()

function storedChoice(key: string): ActionDisplay | null {
  if (typeof window === 'undefined') return null
  if (unstored.has(key)) return unstored.get(key) ?? null
  try {
    const raw = window.localStorage.getItem(key)
    return isActionDisplay(raw) ? raw : null
  } catch {
    return unstored.get(key) ?? null
  }
}

function writeChoice(key: string, next: ActionDisplay | null): void {
  try {
    if (next === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, next)
    unstored.delete(key)
  } catch {
    unstored.set(key, next)
  }
  if (typeof document !== 'undefined') applyActionDisplay(document.documentElement, next)
  for (const reader of [...(readers.get(key) ?? [])]) reader()
}

function listen(key: string, reader: () => void): () => void {
  const own = readers.get(key) ?? new Set<() => void>()
  readers.set(key, own)
  own.add(reader)
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      unstored.delete(key)
      reader()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    own.delete(reader)
    if (own.size === 0) readers.delete(key)
    window.removeEventListener('storage', onStorage)
  }
}

/**
 * Applies the person's kept action display choice on the document root before React renders, and returns the resolved
 * mode. When nothing has been saved yet, applies `defaultMode` if provided (or leaves the active theme default intact).
 */
export function applyKeptActionDisplay(options: KeptActionDisplayOptions): ActionDisplay {
  const saved = storedChoice(options.storageKey)
  const effective = saved ?? options.defaultMode ?? null
  if (typeof document !== 'undefined') applyActionDisplay(document.documentElement, effective)
  return effective ?? DEFAULT_ACTION_DISPLAY
}

const onServer = () => null

/**
 * Reads and updates the person's saved action display choice (`'icons'`, `'both'`, or `'labels'`), synchronized across
 * components and tabs sharing `storageKey`. Passing `null` to `change` clears the saved override back to the app or
 * theme default.
 */
export function useKeptActionDisplay(
  options: KeptActionDisplayOptions,
): [mode: ActionDisplay, change: (next: ActionDisplay | null) => void] {
  const { storageKey, defaultMode } = options
  const themeDefault = useThemeActionDisplay()
  const subscribe = React.useCallback((reader: () => void) => listen(storageKey, reader), [storageKey])
  const snapshot = React.useCallback(() => storedChoice(storageKey), [storageKey])
  const saved = React.useSyncExternalStore(subscribe, snapshot, onServer)
  const effective = saved ?? defaultMode ?? themeDefault
  React.useLayoutEffect(() => {
    if (typeof document !== 'undefined') applyActionDisplay(document.documentElement, saved ?? defaultMode ?? null)
  }, [saved, defaultMode])
  const change = React.useCallback(
    (next: ActionDisplay | null) => {
      writeChoice(storageKey, isActionDisplay(next) ? next : null)
    },
    [storageKey],
  )
  return [effective, change]
}

// R6: every palette entry carries a semantic Sigrid icon, stable across renders.
const ICONS: Readonly<Record<ActionDisplay, React.ReactNode>> = {
  icons: <Icon name="changeIcon" />,
  both: <Icon name="layout" />,
  labels: <Icon name="font" />,
}

/**
 * Registers the three action display choices (`icons`, `both`, `labels`) in `CommandsProvider` / `CommandPalette`,
 * marking the active mode as checked. Call with the same options passed to `useKeptActionDisplay`.
 */
export function useActionDisplayCommands(options: KeptActionDisplayOptions): void {
  const [mode, change] = useKeptActionDisplay(options)
  const words = useWords().actionDisplay
  const item = (target: ActionDisplay) => ({
    id: `sigrid.actionDisplay.${target}` as const,
    label: words[target],
    group: words.group,
    keywords: words.keywords,
    icon: ICONS[target],
    checked: mode === target,
    run: () => change(target),
  })
  useCommand(item('icons'))
  useCommand(item('both'))
  useCommand(item('labels'))
}
