// Configurable action display preference for buttons with semantic icons: `icons` (default — icon alone with an
// accessible name and Tooltip), `both` (icon beside the label), or `labels` (label alone).
// Resolution order (highest wins): per-button `actionDisplay` prop → nearest `ActionDisplayProvider` → saved user
// preference (`applyActionDisplay` / `useKeptActionDisplay`) → active theme/app default (`ThemeDef.actionDisplay`) →
// `DEFAULT_ACTION_DISPLAY` (`'icons'`). Destructive and hold-to-confirm actions keep their verb label under inherited
// `'icons'` mode (R3) unless explicitly overridden on the button.
import { createContext, createElement, useContext, useSyncExternalStore, type ReactNode } from 'react'
import { DEFAULT_ACTION_DISPLAY, isActionDisplay, type ActionDisplay } from '../theme-catalog'

/** Root/element attribute carrying a non-default action display mode (`both` or `labels`). */
export const ACTION_DISPLAY_ATTR = 'data-action-display'

let themeDefault: ActionDisplay | null = null
let userOverride: ActionDisplay | null = null
const listeners = new Set<() => void>()

function effectiveGlobal(): ActionDisplay {
  return userOverride ?? themeDefault ?? DEFAULT_ACTION_DISPLAY
}

function effectiveThemeDefault(): ActionDisplay {
  return themeDefault ?? DEFAULT_ACTION_DISPLAY
}

function serverDefault(): ActionDisplay {
  return DEFAULT_ACTION_DISPLAY
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify(): void {
  for (const listener of [...listeners]) listener()
}

function writeAttr(el: HTMLElement, mode: ActionDisplay): void {
  const wanted = mode === DEFAULT_ACTION_DISPLAY ? null : mode
  const current = el.getAttribute(ACTION_DISPLAY_ATTR)
  if (current === wanted) return
  if (wanted === null) el.removeAttribute(ACTION_DISPLAY_ATTR)
  else el.setAttribute(ACTION_DISPLAY_ATTR, wanted)
}

/**
 * Applies or clears the user's preferred action display mode (`'icons'`, `'both'`, or `'labels'`) on an element.
 * On `document.documentElement`, updates the shared store read by `Button`, `CopyButton` and `ToolbarButton` without
 * overwriting the active theme's default; passing `null` clears the user override back to the theme/app default.
 */
export function applyActionDisplay(el: HTMLElement, mode: ActionDisplay | null | undefined): void {
  const valid = isActionDisplay(mode) ? mode : null
  if (el === el.ownerDocument.documentElement) {
    const beforeGlobal = effectiveGlobal()
    userOverride = valid
    const afterGlobal = effectiveGlobal()
    writeAttr(el, afterGlobal)
    if (afterGlobal !== beforeGlobal) notify()
    return
  }
  writeAttr(el, valid ?? DEFAULT_ACTION_DISPLAY)
}

/** Internal theme-engine sync: updates the theme default without clobbering an explicit user preference. */
export function syncThemeActionDisplay(el: HTMLElement, mode: ActionDisplay | null | undefined): void {
  const valid = isActionDisplay(mode) ? mode : null
  if (el === el.ownerDocument.documentElement) {
    const beforeGlobal = effectiveGlobal()
    const beforeTheme = effectiveThemeDefault()
    themeDefault = valid
    const afterGlobal = effectiveGlobal()
    const afterTheme = effectiveThemeDefault()
    writeAttr(el, afterGlobal)
    if (afterGlobal !== beforeGlobal || afterTheme !== beforeTheme) notify()
    return
  }
  writeAttr(el, valid ?? DEFAULT_ACTION_DISPLAY)
}

const ActionDisplayContext = createContext<ActionDisplay | null>(null)

export interface ActionDisplayProviderProps {
  /** Overrides how action buttons with semantic icons render in this subtree (`'icons'`, `'both'`, `'labels'`). Passing `null` or `undefined` inherits the outer preference. */
  readonly value?: ActionDisplay | null | undefined
  readonly children: ReactNode
}

/**
 * Scopes the action display mode (`'icons'`, `'both'`, or `'labels'`) for a React subtree, including portals.
 * Individual `Button`, `CopyButton` and `ToolbarButton` controls can still override it with their own `actionDisplay` prop.
 */
export function ActionDisplayProvider({ value, children }: ActionDisplayProviderProps) {
  const parent = useContext(ActionDisplayContext)
  const resolved = isActionDisplay(value) ? value : parent
  return createElement(ActionDisplayContext.Provider, { value: resolved }, children)
}

/** Returns the active action display mode for the current subtree (`ActionDisplayProvider` → user preference → theme default → `'icons'`). */
export function useActionDisplay(): ActionDisplay {
  const local = useContext(ActionDisplayContext)
  const global = useSyncExternalStore(subscribe, effectiveGlobal, serverDefault)
  return local ?? global
}

/** Internal hook returning the active root theme default so persistence hooks stay aligned before a user chooses. */
export function useThemeActionDisplay(): ActionDisplay {
  return useSyncExternalStore(subscribe, effectiveThemeDefault, serverDefault)
}

export interface ResolveActionDisplayOptions {
  /** Destructive or hold-to-confirm actions keep their verb visible under inherited `'icons'` mode (R3). */
  readonly protectLabel?: boolean | undefined
}

/**
 * Resolves the effective display mode for one control from its local `actionDisplay` override, the inherited
 * `ActionDisplay` preference, and R3 label protection for destructive or deliberate hold actions.
 */
export function resolveActionDisplay(
  explicit: ActionDisplay | undefined,
  inherited: ActionDisplay,
  options?: ResolveActionDisplayOptions,
): ActionDisplay {
  if (explicit !== undefined) return explicit
  if (options?.protectLabel && inherited === 'icons') return 'both'
  return inherited
}
