// Native desktop menu bar and context menu bridge: mirrors Sigrid's `CommandsProvider` registry into Tauri's native OS
// menu (`@tauri-apps/api/menu`, macOS top menu bar or Windows/Linux window menu) without coupling `tauri/` to `src/`,
// and exposes `popupNativeMenu` for native OS context menus on desktop. Inert in browsers and on mobile.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { actsWhen, apiOf, reporter, run, type TauriApi, type TauriErrorHandler, type TauriMenuHandle, type TauriMenuItem, type TauriMenuPosition, type TauriPredefinedMenuItem } from './api'
import { readHost, readPlatform } from './host'

// Shared symbol with `CommandsProvider` (in `src/assemblies/commands.tsx`) so `@acaprino/sigrid/tauri` never imports `src/`.
const EXTERNAL_COMMANDS_KEY = Symbol.for('sigrid.commands.external')

/** One command entry exported from Sigrid's `CommandsProvider` or supplied manually to `useNativeMenu`. */
export type NativeMenuCommand = {
  /** Stable command identifier. */
  readonly id: string
  /** Human-readable menu item label. */
  readonly label: string
  /** Submenu heading (e.g. `'File'`, `'View'`). Absent: placed under `defaultGroup`. */
  readonly group?: string | undefined
  /** Sigrid shortcut string (e.g. `'Ctrl+K'`, `'Ctrl+Shift+T'`). Converted to Tauri accelerator syntax. */
  readonly keys?: string | undefined
  /** Whether the command can run right now (`false` disables the native menu item). */
  readonly when?: boolean | undefined
  /** When defined, renders a native checkable item reflecting this choice. */
  readonly checked?: boolean | undefined
  /** Invoked when the person picks the item from the native OS menu. */
  readonly run: () => void
}

type ExternalCommandsSource = {
  readonly depth: number
  readonly list: () => readonly NativeMenuCommand[]
  readonly subscribe: (listener: () => void) => () => void
}

type ExternalCommandsHost = {
  sources: Set<ExternalCommandsSource>
  listeners: Set<() => void>
}

const KEY_ALIASES: Readonly<Record<string, string>> = {
  '+': 'Plus',
  '-': 'Minus',
  ' ': 'Space',
  escape: 'Escape',
  esc: 'Escape',
  enter: 'Enter',
  return: 'Enter',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete',
  arrowup: 'Up',
  arrowdown: 'Down',
  arrowleft: 'Left',
  arrowright: 'Right',
}

/** Converts a Sigrid command shortcut (`'Ctrl+Shift+K'`, `'Ctrl++'`) into a Tauri accelerator (`'CmdOrCtrl+Shift+K'`, `'CmdOrCtrl+Plus'`). */
export function formatTauriAccelerator(keys: string): string | undefined {
  const raw = keys.trim()
  if (!raw) return undefined
  // Preserve trailing '+' as key ('Ctrl++' -> ['Ctrl', '+']).
  const parts: string[] = []
  let rest = raw
  while (rest.length > 0) {
    const idx = rest.indexOf('+')
    if (idx === -1) {
      parts.push(rest)
      break
    }
    if (idx === 0) {
      parts.push('+')
      rest = rest.slice(1)
      if (rest.startsWith('+')) rest = rest.slice(1)
      continue
    }
    parts.push(rest.slice(0, idx))
    rest = rest.slice(idx + 1)
    if (rest === '+') {
      parts.push('+')
      break
    }
  }
  const modifiers: string[] = []
  let mainKey: string | undefined
  for (let i = 0; i < parts.length; i += 1) {
    const token = parts[i]!.trim()
    if (!token) continue
    const lower = token.toLowerCase()
    const isLast = i === parts.length - 1
    if (!isLast && (lower === 'ctrl' || lower === 'cmd' || lower === 'meta' || lower === 'cmdorctrl')) {
      modifiers.push('CmdOrCtrl')
    } else if (!isLast && lower === 'shift') {
      modifiers.push('Shift')
    } else if (!isLast && (lower === 'alt' || lower === 'option')) {
      modifiers.push('Alt')
    } else {
      mainKey = KEY_ALIASES[lower] ?? (token.length === 1 ? token.toUpperCase() : token)
    }
  }
  if (!mainKey) return undefined
  return [...modifiers, mainKey].join('+')
}

export type BuildNativeMenuOptions = {
  /** Submenu label used for commands without a `group`. Default `'Commands'`. */
  defaultGroup?: string | undefined
  /** Optional predicate to filter which commands appear in the native menu bar. */
  filter?: ((command: NativeMenuCommand) => boolean) | undefined
  /** Additional top-level submenus appended before or after the command groups. */
  extraSubmenus?: readonly TauriMenuItem[] | undefined
}

/** Groups a flat list of Sigrid commands into top-level Tauri submenus preserving declaration order. */
export function buildMenuItemsFromCommands(
  commands: readonly NativeMenuCommand[],
  options: BuildNativeMenuOptions = {},
): TauriMenuItem[] {
  const fallbackGroup = options.defaultGroup ?? 'Commands'
  const grouped = new Map<string, TauriMenuItem[]>()
  for (const command of commands) {
    if (options.filter && !options.filter(command)) continue
    const heading = command.group?.trim() || fallbackGroup
    let list = grouped.get(heading)
    if (!list) {
      list = []
      grouped.set(heading, list)
    }
    const accelerator = command.keys ? formatTauriAccelerator(command.keys) : undefined
    list.push({
      id: command.id,
      text: command.label,
      enabled: command.when !== false,
      ...(command.checked !== undefined ? { checked: command.checked } : {}),
      ...(accelerator !== undefined ? { accelerator } : {}),
      action: command.run,
    })
  }
  const submenus: TauriMenuItem[] = [...grouped.entries()].map(([text, items]) => ({
    id: `sigrid.menu.${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    text,
    items,
  }))
  if (options.extraSubmenus?.length) submenus.push(...options.extraSubmenus)
  return submenus
}

/** The menus every macOS program has, and the words for them. */
export type StandardMenuOptions = {
  /** The app's name, as the heading of its own menu. macOS shows the program's name there whatever is given. */
  appName?: string | undefined
  /** Heading of the app's own file menu, which stays before Edit as macOS orders them. Default `'File'`. */
  file?: string | undefined
  /** Heading of the editing menu. Default `'Edit'`. */
  edit?: string | undefined
  /** Heading of the window menu. Default `'Window'`. */
  window?: string | undefined
  /** Labels for the system's own items instead of its defaults (a translation), by item. */
  labels?: Partial<Record<TauriPredefinedMenuItem, string>> | undefined
}

const usesKey = (items: readonly TauriMenuItem[], accelerator: string): boolean =>
  items.some((entry) => ('items' in entry ? usesKey(entry.items, accelerator) : 'accelerator' in entry && entry.accelerator === accelerator))

/**
 * The menus a macOS program is expected to have, around the app's own: its application menu (About, Services, Hide,
 * Quit), then the app's File menu if it has one, Edit (Undo, Redo, Cut, Copy, Paste, Select All), the app's other
 * menus and Window (Minimize, Zoom, Close). Without them a menu set
 * from the page takes away Cmd+C, Cmd+V, Cmd+Q and Cmd+H, which the system routes through the menu bar. An Undo or a
 * Redo the app's own commands already answer with the same keys is left to them.
 */
export function withStandardMenus(submenus: readonly TauriMenuItem[], options: StandardMenuOptions = {}): TauriMenuItem[] {
  const item = (predefined: TauriPredefinedMenuItem): TauriMenuItem => {
    const text = options.labels?.[predefined]
    return text === undefined ? { predefined } : { predefined, text }
  }
  const separator: TauriMenuItem = { separator: true }
  const history: TauriMenuItem[] = []
  if (!usesKey(submenus, 'CmdOrCtrl+Z')) history.push(item('Undo'))
  if (!usesKey(submenus, 'CmdOrCtrl+Shift+Z')) history.push(item('Redo'))
  const fileHeading = (options.file ?? 'File').toLowerCase()
  const isFile = (entry: TauriMenuItem) => 'items' in entry && entry.text.toLowerCase() === fileHeading
  return [
    {
      id: 'sigrid.menu.standard-app',
      text: options.appName ?? 'App',
      items: [item('About'), separator, item('Services'), separator, item('Hide'), item('HideOthers'), item('ShowAll'), separator, item('Quit')],
    },
    ...submenus.filter(isFile),
    {
      id: 'sigrid.menu.standard-edit',
      text: options.edit ?? 'Edit',
      items: [...history, ...(history.length ? [separator] : []), item('Cut'), item('Copy'), item('Paste'), item('SelectAll')],
    },
    ...submenus.filter((entry) => !isFile(entry)),
    {
      id: 'sigrid.menu.standard-window',
      text: options.window ?? 'Window',
      items: [item('Minimize'), item('Maximize'), item('Fullscreen'), separator, item('CloseWindow'), separator, item('BringAllToFront')],
    },
  ]
}

function collectExternalCommands(): readonly NativeMenuCommand[] {
  if (typeof window === 'undefined') return []
  const host = Reflect.get(window, EXTERNAL_COMMANDS_KEY) as ExternalCommandsHost | undefined
  if (!host || host.sources.size === 0) return []
  // Deepest CommandsProvider wins on duplicate ids, matching InteractionBridge precedence.
  const ordered = [...host.sources].sort((a, b) => a.depth - b.depth)
  const merged = new Map<string, NativeMenuCommand>()
  for (const source of ordered) {
    for (const command of source.list()) merged.set(command.id, command)
  }
  return [...merged.values()]
}

function menuSignature(items: readonly TauriMenuItem[]): string {
  return JSON.stringify(items, (key, value) => (key === 'action' ? undefined : value))
}

export type NativeMenuOptions = BuildNativeMenuOptions & {
  /** Explicit command list. Omitted: automatically observes every mounted `CommandsProvider`. */
  commands?: readonly NativeMenuCommand[] | undefined
  /** Where the menu installs: `'app'` (macOS global bar), `'window'` (Windows/Linux), or `'auto'` (macOS → `'app'`, others → `'window'`). Default `'auto'`. */
  scope?: 'auto' | 'app' | 'window' | undefined
  /**
   * The menus every macOS program has (its own, Edit and Window) around the app's (`withStandardMenus`). Default: on
   * for the global menu bar of macOS, where the keys for copy, paste, quit and hide go through the menu; off elsewhere.
   * `false` leaves the menu to the app's commands alone; an object gives the headings and translated labels.
   */
  standard?: boolean | StandardMenuOptions | undefined
  /** Where a refused or failed menu build goes, as `'menu'`. */
  onError?: TauriErrorHandler | undefined
  /** Default: on desktop Tauri (`readHost().ownWindow`), or when `api` is given. */
  enabled?: boolean | undefined
  /** What to call instead of Tauri's API (a fake `createMenu` in a test). */
  api?: Partial<TauriApi> | undefined
}

/**
 * Synchronizes Sigrid's registered `CommandsProvider` commands (or an explicit list) into a native desktop menu bar
 * via `@tauri-apps/api/menu`. Rebuilds only when labels, groups, shortcuts, `when` or `checked` states change, and
 * closes replaced handles to avoid native menu leaks. Inert in browsers and on mobile.
 */
export function useNativeMenu(options: NativeMenuOptions = {}): void {
  const latest = useRef(options)
  useLayoutEffect(() => { latest.current = options }, [options])
  const host = readHost()
  const enabled = actsWhen(options.enabled, options.api, () => host.ownWindow)
  const fail = useMemo(() => reporter(() => latest.current.onError), [])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!enabled || options.commands !== undefined || typeof window === 'undefined') return
    const bump = () => setTick((n) => n + 1)
    let attached: ExternalCommandsHost | undefined
    const attach = () => {
      const external = Reflect.get(window, EXTERNAL_COMMANDS_KEY) as ExternalCommandsHost | undefined
      if (external && external !== attached) {
        attached?.listeners.delete(bump)
        attached = external
        attached.listeners.add(bump)
        bump()
      }
    }
    attach()
    // Re-check once after microtask in case `TauriNative` mounted as a sibling before `CommandsProvider`.
    const timer = attached ? undefined : setTimeout(attach, 0)
    return () => {
      if (timer !== undefined) clearTimeout(timer)
      attached?.listeners.delete(bump)
    }
  }, [enabled, options.commands])

  const activeHandle = useRef<TauriMenuHandle | null>(null)
  const lastSig = useRef<string | null>(null)

  const commands = options.commands ?? (enabled ? collectExternalCommands() : [])
  const items = buildMenuItemsFromCommands(commands, {
    defaultGroup: options.defaultGroup,
    filter: options.filter,
    extraSubmenus: options.extraSubmenus,
  })
  const scope = options.scope ?? 'auto'
  const target = scope === 'auto' ? (readPlatform() === 'macos' ? 'app' : 'window') : scope
  const standard = options.standard ?? (target === 'app' && readPlatform() === 'macos')
  const menu = standard && items.length > 0 ? withStandardMenus(items, standard === true ? {} : standard) : items
  const sig = enabled ? `${target}|${menuSignature(menu)}` : ''

  useEffect(() => {
    if (!enabled || menu.length === 0) return
    if (lastSig.current === sig) return
    lastSig.current = sig
    let cancelled = false
    const { api } = latest.current
    const tauri = apiOf(api)
    const createMenu = tauri.createMenu
    if (!createMenu) return
    const install = async () => {
      const built = await createMenu(menu)
      if (cancelled) {
        await built.close()
        return
      }
      if (target === 'app') await built.setAsAppMenu()
      else await built.setAsWindowMenu()
      const prev = activeHandle.current
      activeHandle.current = built
      if (prev && prev !== built) await prev.close()
    }
    run(install).catch((error: unknown) => {
      if (lastSig.current === sig) lastSig.current = null
      fail('menu', error)
    })
    return () => {
      cancelled = true
    }
    // `tick` only triggers a re-render to recompute `sig`; never tear down an in-flight install when `sig` is unchanged.
  }, [enabled, sig, fail])

  useEffect(() => {
    if (!enabled) return
    return () => {
      const handle = activeHandle.current
      activeHandle.current = null
      lastSig.current = null
      if (handle) run(() => handle.close()).catch((error: unknown) => fail('menu', error))
    }
  }, [enabled, fail])
}

export type PopupNativeMenuOptions = {
  /** Window-relative logical coordinates (e.g. `{ x: event.clientX, y: event.clientY }`). Omit for cursor location. */
  at?: TauriMenuPosition | undefined
  /** Where a refused or failed popup goes, as `'menu'`. */
  onError?: TauriErrorHandler | undefined
  /** What to call instead of Tauri's API (a fake `createMenu` in a test). */
  api?: Partial<TauriApi> | undefined
}

/**
 * Displays a native OS context menu on desktop Tauri (`@tauri-apps/api/menu` `Menu.popup()`). Resolves `true` when
 * shown, or `false` in browsers / on mobile / on failure so the caller can fall back to a Sigrid menu.
 */
export async function popupNativeMenu(
  items: readonly TauriMenuItem[],
  options: PopupNativeMenuOptions = {},
): Promise<boolean> {
  if (items.length === 0) return false
  if (options.api === undefined && !readHost().ownWindow) return false
  const fail = reporter(() => options.onError)
  const tauri = apiOf(options.api)
  if (!tauri.createMenu) return false
  try {
    const menu = await tauri.createMenu(items)
    await menu.popup(options.at)
    return true
  } catch (error: unknown) {
    fail('menu', error)
    return false
  }
}
