// The commands of an app in one registry: an app declares each command once, near the state it acts on (`useCommand`),
// with its name, its group, its key and whether it can be done now; the key runs it from anywhere in the window, the
// palette lists it (`CommandPalette` with no list), and Ctrl+K (Cmd+K on a Mac) opens the palette in every app. After
// Imago's command registry (`createRegistry`, `mountApp`), which every app of the suite declares its commands in.
// - A key is written as `KeyboardEvent.key` names it, after `Ctrl`, `Alt` and `Shift`: «Escape», «F6», «Ctrl+F»,
//   «Ctrl+Shift+T», «Shift+?», «Ctrl++». `Ctrl` is Cmd on a Mac (Control stays the system's there), and the key is shown
//   in the words of the system and the app's language («Ctrl F», «Cmd F», «Strg F»). A letter or a digit is also found
//   by its place on the keyboard when the layout writes another sign there (Cyrillic, Option on a Mac); a digit or a
//   sign is found whatever Shift it took (AZERTY), and a sign typed with AltGr is not read as Ctrl+Alt.
// - Where a key belongs to what has the focus, it is left there: in a field, a plain key (but Escape and the function
//   keys) and Ctrl or Alt with a key that moves the caret; on a control, Enter, Space and the keys that move inside it;
//   in an open surface (a dialog, a menu, a list of options), a key with neither Ctrl nor Alt; a plain key a widget
//   already handled (`preventDefault`, or not let through with `stopPropagation`); and every key in the places
//   `ownKeysIn` names (a terminal, a code editor). A combination another handler refused (`useDesktopGuard` refuses
//   the browser's Ctrl+F) still runs the app's command: the browser's use of the key is what was refused.
// - A command whose `when` is false does not run, and the palette shows it dimmed, so the list does not jump.
// - A command that chooses one of several (light, dark or the system's look: `useSchemeCommands`) says whether it is the
//   one in use (`checked`): the palette marks it with a check in the ink, as a chosen option of a list.
// - The registry is in the order the commands are declared in the tree; when two available commands share a key, the
//   one declared last runs.
// - `KeyHints`, in the window's foot, names the keys that work now of the commands the app picks (R5: plain text,
//   hidden on a phone).
// - An app that is one part of a larger page (a sample in a gallery, a widget) names its own place (`keysIn`): its keys
//   run only while the focus is inside it, so two apps on one page do not both answer one key.
import * as React from "react"
import { FIELDS, within } from "../internal/desktop-guard"
import { InteractionProvider, useInteractionBridge, useInteractionEvents, type InteractionCommandsAdapter, type InteractionSource, type InteractionTone, type InteractionUndo, type SigridCommandId, type SigridCueId } from "../internal/interaction"
import { escapeLeft, isBackEscape } from "../internal/overlay"
import { cn } from "../lib/utils"
import { DEFAULT_WORDS, useWords, type Words } from "../words"
import { Kbd, ON_PHONE_HIDDEN } from "../primitives/kbd"

export type CommandDeclaration = {
  /** Its name in the registry: one for each id, the one declared last stands for it. */
  id: SigridCommandId
  /** What it does, as the user would say it («Search in this view»): its name in the palette. */
  label: string
  /** The heading it sits under in the palette («Go to», «View»). */
  group?: string | undefined
  /** Its key, as `KeyboardEvent.key` names it, after `Ctrl`, `Alt`, `Shift` («Escape», «F6», «Ctrl+F», «Shift+?»); `Ctrl` is Cmd on a Mac. */
  keys?: string | undefined
  /** Other words it is found by in the palette (space-separated string or array of words). */
  keywords?: string | readonly string[] | undefined
  /** A 16px drawing before its name in the palette. */
  icon?: React.ReactNode
  /** Marks the row as a link in the palette. `run` decides how to open it. */
  href?: string | undefined
  /** Whether it can be done now (default true): when false its key does nothing and the palette shows it dimmed. */
  when?: boolean | undefined
  /** For a command that chooses one of several (light, dark, the system's look): true for the one in use, which the palette marks with a check, false for the others. Absent: the command is not a choice. */
  checked?: boolean | undefined
  /** Named target cue signaled on the interaction bridge when this command commits. */
  cue?: SigridCueId | undefined
  /** Reversible action emitted on commit so the shell or app can offer Undo in a notice and bind Z (R12). */
  undo?: InteractionUndo | undefined
  /** Semantic tone of the interaction. Absent: «toggle» when `checked` is set, otherwise «commit». */
  tone?: InteractionTone | undefined
  /** What it does (sync or async); the one of the latest render runs. Return or resolve `false`, throw or reject to refuse. */
  run: () => unknown
}

/** The id of the command the registry holds by itself: Ctrl+K, which opens the palette. */
export const PALETTE_COMMAND = "sigrid.palette"

/** The id of the command registered by `useInteractionUndo`: Z, which reverses the latest undoable commit (R12). */
export const UNDO_COMMAND = "sigrid.undo"

/** Maximum undoable entries kept in reverse time order by `useInteractionUndo` (R12: ten). */
export const UNDO_STACK_MAX = 10

type Entry = { order: number; command: CommandDeclaration }
type Registry = {
  put: (entry: Entry) => void
  drop: (entry: Entry) => void
  changed: () => void
  subscribe: (listener: () => void) => () => void
  version: () => number
  allEntries: () => readonly Entry[]
  get: (id: string) => Entry | undefined
}

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && "then" in value && typeof (value as { then?: unknown }).then === "function"

const EXTERNAL_COMMANDS_KEY = Symbol.for("sigrid.commands.external")

type ExternalCommandEntry = {
  readonly id: string
  readonly label: string
  readonly group?: string | undefined
  readonly keys?: string | undefined
  readonly when: boolean
  readonly checked?: boolean | undefined
  readonly run: () => void
}

type ExternalCommandsSource = {
  readonly depth: number
  readonly list: () => readonly ExternalCommandEntry[]
  readonly subscribe: (listener: () => void) => () => void
}

type ExternalCommandsHost = {
  sources: Set<ExternalCommandsSource>
  listeners: Set<() => void>
  notify: () => void
}

function externalCommandsHost(): ExternalCommandsHost | null {
  if (typeof window === "undefined") return null
  let host = Reflect.get(window, EXTERNAL_COMMANDS_KEY) as ExternalCommandsHost | undefined
  if (!host) {
    const listeners = new Set<() => void>()
    host = {
      sources: new Set(),
      listeners,
      notify: () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch {
            // Keep command updates isolated from host observers.
          }
        }
      },
    }
    Reflect.set(window, EXTERNAL_COMMANDS_KEY, host)
  }
  return host
}

const useIsomorphicLayoutEffect = typeof document !== "undefined" ? React.useLayoutEffect : React.useEffect

function createRegistry(): Registry {
  const entries = new Set<Entry>()
  const listeners = new Set<() => void>()
  let snapshot: readonly Entry[] | undefined
  let version = 0
  const changed = () => {
    snapshot = undefined
    version += 1
    for (const listener of listeners) listener()
  }
  const allEntries = (): readonly Entry[] => {
    if (snapshot) return snapshot
    const sorted = [...entries].sort((a, b) => a.order - b.order)
    const last = new Map(sorted.map((entry) => [entry.command.id, entry]))
    snapshot = sorted.filter((entry) => last.get(entry.command.id) === entry)
    return snapshot
  }
  return {
    put: (entry) => {
      entries.add(entry)
      changed()
    },
    drop: (entry) => {
      entries.delete(entry)
      changed()
    },
    changed,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    version: () => version,
    allEntries,
    get: (id) => {
      const sorted = [...entries].filter((entry) => entry.command.id === id).sort((a, b) => a.order - b.order)
      return sorted[sorted.length - 1]
    },
  }
}

// The order of declaration: taken at a component's first render, which runs from the root down the tree.
let declared = 0

type CommandRunResult =
  | { status: "skipped" }
  | { status: "committed" }
  | { status: "refused" }
  | { status: "pending"; promise: Promise<boolean> }

type Commands = {
  registry: Registry
  open: boolean
  setOpen: (open: boolean) => void
  mac: boolean
  run: (id: string, source?: InteractionSource, origin?: DOMRect) => boolean
  runWithResult: (id: string, source?: InteractionSource, origin?: DOMRect) => CommandRunResult
  activeSource: () => InteractionSource
  /** How deep this registry is nested in other `CommandsProvider`s (1 for the outermost). */
  depth: number
}
const CommandsContext = React.createContext<Commands | null>(null)

/** True on a Mac, an iPhone or an iPad: there Ctrl is the Command key. */
function onMac(): boolean {
  if (typeof navigator === "undefined") return false
  const data = (navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform
  return /mac|iphone|ipad/i.test(data ?? navigator.platform ?? "")
}

type Combination = { key: string; ctrl: boolean; shift: boolean; alt: boolean }

/** A key as written («Ctrl+Shift+T», «Ctrl++») into what it asks of a key press. */
function combination(keys: string): Combination {
  const written = keys.trim()
  const parts = written === "+" ? ["+"] : written.endsWith("++") ? [...written.slice(0, -2).split("+"), "+"] : written.split("+")
  const names = parts.map((part) => part.trim()).filter(Boolean)
  const key = (names.pop() ?? "").toLowerCase()
  const mods = new Set(names.map((part) => part.toLowerCase()))
  return { key: key === "space" ? " " : key, ctrl: mods.has("ctrl"), shift: mods.has("shift"), alt: mods.has("alt") }
}

function pressed(want: Combination, event: KeyboardEvent, mac: boolean): boolean {
  // AltGr writes a sign: it is not Ctrl and Alt held. Where the browser does not say so, Ctrl and Alt that write a sign
  // are AltGr (so Ctrl+Alt with a sign cannot be a command).
  const altGraph = event.getModifierState?.("AltGraph") === true || (event.ctrlKey && event.altKey && event.key.length === 1 && !/[a-z0-9]/i.test(event.key))
  // The other command key (Control on a Mac, the Windows key elsewhere) is the system's: never one of the app's keys.
  if (mac ? event.ctrlKey && !altGraph : event.metaKey) return false
  const ctrl = !altGraph && (mac ? event.metaKey : event.ctrlKey)
  const alt = !altGraph && event.altKey
  if (ctrl !== want.ctrl || alt !== want.alt) return false
  const key = event.key.toLowerCase()
  // A letter or a digit is found by its place when the layout (or Option) writes another sign there.
  const byPlace = !/^[a-z0-9]$/.test(key) && ((/^[a-z]$/.test(want.key) && event.code === `Key${want.key.toUpperCase()}`) || (/^[0-9]$/.test(want.key) && event.code === `Digit${want.key}`))
  if (key !== want.key && !byPlace) return false
  // Shift is asked of letters and named keys; a digit or a sign takes whatever Shift the keyboard needs for it.
  const sign = want.key.length === 1 && !/[a-z]/.test(want.key)
  return sign || event.shiftKey === want.shift
}

/** The words for the keys: those held (`Ctrl`, and `Cmd` on a Mac, `Alt` and `Option`, `Shift`) and those written by their name (`Esc`, `Enter`). */
export type KeyNames = Words["keys"]

type HeldKey = "ctrl" | "cmd" | "alt" | "option" | "shift"
type NamedKey = Exclude<keyof KeyNames, HeldKey>
/** The keys written out by their name in the app's language, by the name the browser gives them (lower case). */
const NAMED_KEYS: ReadonlyMap<string, NamedKey> = new Map<string, NamedKey>([
  [" ", "space"],
  ["enter", "enter"],
  ["escape", "escape"],
  ["esc", "escape"],
  ["delete", "delete"],
  ["del", "delete"],
  ["backspace", "backspace"],
  ["tab", "tab"],
  ["home", "home"],
  ["end", "end"],
  ["pageup", "pageUp"],
  ["pagedown", "pageDown"],
])

/**
 * A key as written («Ctrl+Shift+T») in the words of the system it runs on and of the app's language: «Ctrl Shift T», or
 * «Cmd Shift T» on a Mac. `names` are the toolkit's words for the keys (`useWords().keys`): the keys held, and the keys
 * with a name («Space», «Enter», «Esc», «Del», «Page Up» in English). Any other key is written as
 * the app wrote it, a letter in capitals. Words that name only the keys held (an app's own, written before the toolkit
 * named the others) still do: a key with a name they lack is said as `DEFAULT_WORDS` says it.
 */
export function formatKeys(keys: string, mac: boolean = onMac(), names: Pick<KeyNames, HeldKey> & Partial<KeyNames> = DEFAULT_WORDS.keys): string {
  const want = combination(keys)
  const named = NAMED_KEYS.get(want.key)
  const key = named !== undefined ? (names[named] ?? DEFAULT_WORDS.keys[named]) : want.key.length === 1 ? want.key.toUpperCase() : (keys.trim().split("+").pop() ?? want.key).trim()
  return [want.ctrl ? (mac ? names.cmd : names.ctrl) : null, want.alt ? (mac ? names.option : names.alt) : null, want.shift ? names.shift : null, key].filter(Boolean).join(" ")
}

// An open surface keeps its keys that have neither Ctrl nor Alt: the palette its Enter, a menu its arrows, a dialog
// its Escape. A combination goes through: Ctrl+K still opens the palette from the inspector shown as a sheet.
const SURFACES = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
// On a control, the keys that act on it or move inside it. An input that is not a field (`FIELDS`) is a control: a
// checkbox, a radio, a switch, a range.
const CONTROLS = 'button, a[href], summary, input,[role="button"], [role="tab"], [role="slider"], [role="treeitem"], [role="tree"], [role="gridcell"], [role="grid"], [role="option"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="application"]'
const CONTROL_KEYS = new Set(["enter", " ", "arrowup", "arrowdown", "arrowleft", "arrowright", "home", "end", "pageup", "pagedown", "delete", "backspace"])
// In a field, the keys that move the caret or edit, with Ctrl or Alt too (a word to the left, the start of the line).
const CARET_KEYS = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "home", "end", "pageup", "pagedown", "delete", "backspace", "enter", "tab"])

/** Whether a key press that matches a command belongs to what has the focus instead. */
function leftToFocus(want: Combination, event: KeyboardEvent): boolean {
  const functionKey = /^f\d{1,2}$/.test(want.key)
  const plain = !want.ctrl && !want.alt && !functionKey
  // A key something answered is not a command's, but for an Esc a sheet declined (`closesOnEscape`): Ark marks it
  // handled, and it is the app's.
  if (plain && event.defaultPrevented && !escapeLeft(event)) return true
  if (within(event, SURFACES) && (plain || functionKey)) return true
  if (within(event, FIELDS)) return plain ? want.key !== "escape" || filledInInspector(event) : !functionKey && CARET_KEYS.has(want.key)
  return plain && CONTROL_KEYS.has(want.key) && within(event, CONTROLS)
}

/**
 * Escape in a field is the app's, but for a field of the `Inspector` that holds text: there the key is the field's (it
 * empties a search, gives up an edit) and the inspector itself stays open (app-shell.tsx), so a command does not run.
 */
function filledInInspector(event: KeyboardEvent): boolean {
  const target = event.target
  if (!(target instanceof Element) || target.closest("[data-inspector-form]") === null) return false
  return !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) || target.value !== ""
}

export type CommandsProviderProps = {
  /** A selector for the places that keep their own keys (`'.xterm, .cm-editor'`): there no command's key runs. */
  ownKeysIn?: string | undefined
  /** Whether Ctrl+K opens the registry's palette (default true). False leaves Ctrl+K to an app that opens its palette itself. */
  palette?: boolean | undefined
  /** A selector for the one place whose keys are the app's (`'[data-app="mail"]'`), for an app that is one part of a larger page: a key pressed with the focus elsewhere runs no command. Absent: the whole window. */
  keysIn?: string | undefined
  children?: React.ReactNode
}

/**
 * The registry of an app's commands, around the whole app (outside `AppShell`): it mounts an `InteractionProvider`
 * (or adopts an outer one), runs their keys, emits semantic interaction events, holds the palette's open state for a
 * `CommandPalette` with no list, and holds Ctrl+K itself.
 */
function CommandsProvider(props: CommandsProviderProps) {
  return (
    <InteractionProvider>
      <CommandsRoot {...props} />
    </InteractionProvider>
  )
}

function CommandsRoot({ ownKeysIn, palette = true, keysIn, children }: CommandsProviderProps) {
  const words = useWords()
  const bridge = useInteractionBridge()
  // A registry inside another answers first for its own commands on the shared bridge.
  const depth = (React.useContext(CommandsContext)?.depth ?? 0) + 1
  const [registry] = React.useState(createRegistry)
  const [open, setOpen] = React.useState(false)
  // The system is read after the first paint, so the page drawn on a server and in the browser is the same.
  const [mac, setMac] = React.useState(false)
  React.useEffect(() => setMac(onMac()), [])
  const macRef = React.useRef(mac)
  const keyNamesRef = React.useRef(words.keys)
  const dispatchSource = React.useRef<InteractionSource>("program")
  React.useEffect(() => {
    macRef.current = mac
    keyNamesRef.current = words.keys
    registry.changed()
  }, [registry, mac, words.keys])
  // Ctrl+K opens the palette: a command like the app's, first of the list, so the list of keys in the foot can name it.
  const [own] = React.useState<Entry>(() => ({ order: 0, command: { id: PALETTE_COMMAND, label: "", keys: "Ctrl+K", tone: "toggle", run: () => setOpen(true) } }))
  own.command = { ...own.command, label: words.palette.command }
  React.useEffect(() => {
    if (!palette) return
    registry.put(own)
    return () => registry.drop(own)
  }, [registry, own, palette])
  React.useEffect(() => {
    registry.changed()
  }, [registry, words.palette.command])

  const executeEntry = React.useCallback(
    (entry: Entry, source: InteractionSource, origin?: DOMRect): CommandRunResult => {
      const command = entry.command
      if (command.when === false) return { status: "skipped" }
      if (bridge?.isCommandBusy(command.id)) return { status: "skipped" }
      if (source === "keyboard" || source === "palette") bridge?.pulseCommand(command.id)
      // `useInteractionUndo` emits the authoritative `undo` or `reject` event for the original action.
      if (command.id === UNDO_COMMAND) {
        const previous = dispatchSource.current
        dispatchSource.current = source
        try {
          command.run()
        } finally {
          dispatchSource.current = previous
        }
        return { status: "committed" }
      }
      const tone: InteractionTone = command.tone ?? (command.checked !== undefined ? "toggle" : "commit")
      const { id, label, cue, undo } = command
      const base = {
        source,
        tone,
        commandId: id,
        label,
        ...(cue ? { cue } : {}),
        ...(origin ? { origin } : {}),
      }
      const reject = (error?: unknown) => bridge?.emit({ ...base, kind: "reject", tone: "reject", error })
      const complete = (result: unknown): boolean => {
        if (result === false) {
          reject()
          return false
        }
        bridge?.emit({ ...base, kind: "commit", ...(undo ? { undo } : {}) })
        return true
      }
      bridge?.emit({ ...base, kind: "start" })
      const previous = dispatchSource.current
      dispatchSource.current = source
      let result: unknown
      let pending: Promise<unknown> | undefined
      try {
        result = command.run()
        if (isPromiseLike(result)) pending = Promise.resolve(result)
      } catch (error) {
        reject(error)
        return { status: "refused" }
      } finally {
        dispatchSource.current = previous
      }
      if (pending) {
        bridge?.setCommandBusy(id, true)
        const settled = pending.then(
          (value) => {
            bridge?.setCommandBusy(id, false)
            return complete(value)
          },
          (error: unknown) => {
            bridge?.setCommandBusy(id, false)
            reject(error)
            return false
          },
        )
        return { status: "pending", promise: settled }
      }
      return complete(result) ? { status: "committed" } : { status: "refused" }
    },
    [bridge],
  )

  const runWithResult = React.useCallback(
    (id: string, source: InteractionSource = "program", origin?: DOMRect): CommandRunResult => {
      const entry = registry.get(id)
      if (!entry) return { status: "skipped" }
      return executeEntry(entry, source, origin)
    },
    [registry, executeEntry],
  )

  const runById = React.useCallback(
    (id: string, source: InteractionSource = "program", origin?: DOMRect): boolean => runWithResult(id, source, origin).status !== "skipped",
    [runWithResult],
  )

  const activeSource = React.useCallback(() => dispatchSource.current, [])

  useIsomorphicLayoutEffect(() => {
    if (!bridge) return
    const adapter: InteractionCommandsAdapter = {
      get: (id) => {
        const entry = registry.get(id)
        if (!entry) return undefined
        const { command } = entry
        return {
          id: command.id,
          label: command.label,
          shortcut: command.keys ? formatKeys(command.keys, macRef.current, keyNamesRef.current) : undefined,
          when: command.when !== false,
          checked: command.checked,
          busy: bridge.isCommandBusy(id),
        }
      },
      has: (id) => registry.get(id) !== undefined,
      run: (id, source, origin) => runById(id, source, origin),
      subscribe: registry.subscribe,
      version: registry.version,
      depth,
    }
    return bridge.attachCommands(adapter)
  }, [bridge, registry, runById, depth])

  React.useEffect(() => {
    const host = externalCommandsHost()
    if (!host) return
    const source: ExternalCommandsSource = {
      depth,
      list: () =>
        registry.allEntries().map(({ command }) => ({
          id: command.id,
          label: command.label,
          group: command.group,
          keys: command.keys,
          when: command.when !== false,
          checked: command.checked,
          run: () => {
            runById(command.id, "program")
          },
        })),
      subscribe: registry.subscribe,
    }
    host.sources.add(source)
    const unsubscribe = registry.subscribe(host.notify)
    host.notify()
    return () => {
      unsubscribe()
      host.sources.delete(source)
      host.notify()
      if (host.sources.size === 0 && host.listeners.size === 0 && Reflect.get(window, EXTERNAL_COMMANDS_KEY) === host) {
        Reflect.deleteProperty(window, EXTERNAL_COMMANDS_KEY)
      }
    }
  }, [registry, runById, depth])

  React.useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.isComposing || isBackEscape(event) || (ownKeysIn && within(event, ownKeysIn)) || (keysIn && !within(event, keysIn))) return
      for (const entry of [...registry.allEntries()].reverse()) {
        const { command } = entry
        if (!command.keys || command.when === false) continue
        const want = combination(command.keys)
        if (!pressed(want, event, mac) || leftToFocus(want, event)) continue
        event.preventDefault()
        executeEntry(entry, "keyboard")
        return
      }
    }
    window.addEventListener("keydown", listen)
    return () => window.removeEventListener("keydown", listen)
  }, [registry, ownKeysIn, keysIn, mac, executeEntry])
  const value = React.useMemo(
    () => ({ registry, open, setOpen, mac, run: runById, runWithResult, activeSource, depth }),
    [registry, open, mac, runById, runWithResult, activeSource, depth],
  )
  return <CommandsContext.Provider value={value}>{children}</CommandsContext.Provider>
}

/**
 * Declares a command for as long as the component is mounted. The declaration of the latest render is the one that
 * runs and is listed, so `when` and `run` can follow the app's state.
 */
function useCommand(command: CommandDeclaration): void {
  const context = React.useContext(CommandsContext)
  const [entry] = React.useState<Entry>(() => ({ order: (declared += 1), command }))
  entry.command = command
  const registry = context?.registry
  React.useEffect(() => {
    if (!registry) return
    registry.put(entry)
    return () => registry.drop(entry)
  }, [registry, entry])
  // What the palette and the list of keys show changes with these: they are told.
  const keywordsKey = typeof command.keywords === "string" ? command.keywords : command.keywords?.join(" ")
  React.useEffect(() => {
    registry?.changed()
  }, [registry, command.id, command.label, command.group, command.keys, keywordsKey, command.href, command.when, command.checked])
}

const NONE: Registry = createRegistry()

/** The commands declared now, in their order, available or not, each key in the words of the system: for a palette or a list of keys. */
function useCommands(): readonly (CommandDeclaration & { shortcut: string | undefined })[] {
  const context = React.useContext(CommandsContext)
  const names = useWords().keys
  const registry = context?.registry ?? NONE
  const entries = React.useSyncExternalStore(registry.subscribe, registry.allEntries, registry.allEntries)
  const mac = context?.mac ?? false
  const run = context?.run
  return React.useMemo(
    () =>
      entries.map((entry) => ({
        ...entry.command,
        run: () => {
          if (run) run(entry.command.id, "program")
          else entry.command.run()
        },
        shortcut: entry.command.keys ? formatKeys(entry.command.keys, mac, names) : undefined,
      })),
    [entries, mac, names, run],
  )
}

/** The palette's open state, for a button that opens it (in a title bar) or an app that opens it itself. */
function useCommandPalette(): { open: boolean; setOpen: (open: boolean) => void } {
  const context = React.useContext(CommandsContext)
  return { open: context?.open ?? false, setOpen: context?.setOpen ?? (() => {}) }
}

/** One pending undoable action tracked by `useInteractionUndo`. */
export type UndoEntry = {
  /** Unique id of this undoable action (also suitable as a notice id). */
  readonly id: string
  /** Notice text describing what was done (`undo.label` or the command's own `label`). */
  readonly label: string
  /** Key hint shown on the notice's Undo button («Z»), or undefined when the shortcut is disabled. */
  readonly hint?: string | undefined
  /** Command id that produced this entry, when triggered through commands. */
  readonly commandId?: string | undefined
  /** Reverses the action. Duplicate attempts while it runs or after success are no-ops. Retry after failure. */
  readonly undo: () => void
}

export type InteractionUndoOptions = {
  /** Called when a `commit` with `undo` arrives: show a notice (`Toasts`, `useNotify`) with `entry.undo`. */
  onOffer?: ((entry: UndoEntry) => void) | undefined
  /** Called when an entry is undone (via `Z` or `entry.undo()`) or evicted past `max`: dismiss its notice. */
  onConsumed?: ((entry: UndoEntry) => void) | undefined
  /** Called after a failed undo. The same entry is still available, so show the failure and keep its retry action. */
  onFailed?: ((entry: UndoEntry, error: unknown) => void) | undefined
  /** Maximum undo entries kept in reverse time order (R12 default: 10). */
  max?: number | undefined
  /** Shortcut key registered as a command (R12 default: «Z»). Pass `false` to disable the shortcut. */
  keys?: string | false | undefined
  /** Optional heading for the Undo command in the palette. */
  group?: string | undefined
  /** Whether undo collection and shortcut are active (default true). */
  enabled?: boolean | undefined
}

export type InteractionUndoState = {
  /** Number of pending undoable actions in reverse time order. */
  readonly count: number
  /** Reverses the most recent pending action, if any. Returns true when an action ran. */
  readonly undoLast: () => boolean
  /** Drops all pending undoable actions without running them. */
  readonly clear: () => void
}

type PendingUndo = {
  readonly entry: UndoEntry
  readonly run: (source: InteractionSource) => boolean
  done: boolean
}

let undoSeq = 0

/**
 * Connects `commit` events carrying `undo` on the interaction bridge to a LIFO undo history (up to `max`, default 10)
 * and registers the `Z` shortcut outside text fields (`UNDO_COMMAND`, R12). Sigrid draws no notices itself: the shell
 * or app supplies `onOffer`, `onConsumed` and `onFailed` to connect its own `Toasts` or notice stack.
 * Undo is consumed on success; a refusal leaves the entry available for another attempt.
 */
function useInteractionUndo(options: InteractionUndoOptions = {}): InteractionUndoState {
  const { max = UNDO_STACK_MAX, keys = "Z", group, enabled = true } = options
  const words = useWords()
  const bridge = useInteractionBridge()
  const context = React.useContext(CommandsContext)
  const latest = React.useRef(options)
  React.useEffect(() => {
    latest.current = options
  })
  const mounted = React.useRef(true)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const pending = React.useRef<PendingUndo[]>([])
  const undoInFlight = React.useRef(false)
  const [count, setCount] = React.useState(0)

  const syncCount = React.useCallback(() => {
    if (mounted.current) setCount(pending.current.length)
  }, [])

  const remove = React.useCallback(
    (item: PendingUndo) => {
      const index = pending.current.indexOf(item)
      if (index >= 0) {
        pending.current.splice(index, 1)
        syncCount()
      }
    },
    [syncCount],
  )

  const shortcutHint = keys === false ? undefined : formatKeys(keys, context?.mac ?? false, words.keys)

  useInteractionEvents((event) => {
    if (!enabled || event.kind !== "commit" || !event.undo) return
    const undoSpec = event.undo
    const id = `sigrid-undo-${++undoSeq}`
    const label = undoSpec.label ?? event.label ?? words.common.undo
    const hint = undoSpec.hint ?? shortcutHint
    const item: PendingUndo = {
      done: false,
      entry: {
        id,
        label,
        ...(hint ? { hint } : {}),
        ...(event.commandId ? { commandId: event.commandId } : {}),
        undo: () => item.run("pointer"),
      },
      run: (source) => {
        if (!mounted.current || item.done || undoInFlight.current) return false
        undoInFlight.current = true
        const base = {
          source,
          tone: "commit" as const,
          ...(event.commandId ? { commandId: event.commandId } : {}),
          label,
        }
        const reject = (error?: unknown) => {
          undoInFlight.current = false
          if (!mounted.current || item.done) return
          bridge?.emit({ ...base, kind: "reject", tone: "reject", error })
          latest.current.onFailed?.(item.entry, error)
        }
        const complete = (value: unknown) => {
          if (value === false) {
            reject()
            return
          }
          undoInFlight.current = false
          if (!mounted.current || item.done) return
          item.done = true
          remove(item)
          latest.current.onConsumed?.(item.entry)
          bridge?.emit({ ...base, kind: "undo" })
        }
        let result: unknown
        let resultPromise: Promise<unknown> | undefined
        try {
          result = undoSpec.run()
          if (isPromiseLike(result)) resultPromise = Promise.resolve(result)
        } catch (error) {
          reject(error)
          return true
        }
        if (resultPromise) {
          resultPromise.then(complete, reject)
        } else {
          complete(result)
        }
        return true
      },
    }
    const limit = Math.max(1, max)
    pending.current.push(item)
    while (pending.current.length > limit) {
      const evicted = pending.current.shift()
      if (evicted && !evicted.done) {
        evicted.done = true
        latest.current.onConsumed?.(evicted.entry)
      }
    }
    syncCount()
    latest.current.onOffer?.(item.entry)
  })

  const undoLast = React.useCallback((): boolean => {
    const top = pending.current[pending.current.length - 1]
    return top?.run("program") ?? false
  }, [])

  const clear = React.useCallback(() => {
    const dropped = pending.current.splice(0)
    for (const item of dropped) {
      if (!item.done) {
        item.done = true
        latest.current.onConsumed?.(item.entry)
      }
    }
    syncCount()
  }, [syncCount])

  useCommand({
    id: UNDO_COMMAND,
    label: words.common.undo,
    ...(group ? { group } : {}),
    keys: keys === false ? undefined : keys,
    when: enabled && count > 0,
    run: () => {
      const top = pending.current[pending.current.length - 1]
      if (!top) return
      const source = context?.activeSource() ?? "keyboard"
      top.run(source)
    },
  })

  return React.useMemo(() => ({ count, undoLast, clear }), [count, undoLast, clear])
}

/** A key that is not a command of the registry but works all the same (F6 of the frame): its key and its name. */
export type KeyHint = { keys: string; label: string }

export type KeyHintsProps = {
  /** What it names, in this order: a command by its id (shown when it has a key and can be done now; `PALETTE_COMMAND` names Ctrl+K), or a key that is not a command (`{ keys: 'F6', label: 'Next region' }`). */
  ids: readonly (SigridCommandId | KeyHint)[]
  /** Its name for screen readers. Absent: the toolkit's words («Keys»). */
  "aria-label"?: string | undefined
}

/**
 * The keys that work now, for the window's foot (`AppShell`'s `footer`): each named command that has a key and can be
 * done now, its key as plain text and its name («Ctrl K Commands»). A command that cannot be done now leaves the list
 * and comes back with it. Hidden on a phone, where there is no keyboard to press them on. In a narrow foot the hints
 * that do not fit are left out whole, from the last: none is cut in the middle of a word.
 */
function KeyHints({ ids, "aria-label": label }: KeyHintsProps) {
  const words = useWords()
  const commands = useCommands()
  const context = React.useContext(CommandsContext)
  const shown = ids.flatMap((id) =>
    typeof id === "string"
      ? commands.filter((command) => command.id === id && command.shortcut !== undefined && command.when !== false).map((command) => ({ key: command.id, shortcut: command.shortcut, label: command.label }))
      : [{ key: `keys:${id.keys}`, shortcut: formatKeys(id.keys, context?.mac ?? false, words.keys), label: id.label }],
  )
  if (shown.length === 0) return null
  return (
    // One row of whole hints: the row wraps and is one row tall (20px, a boxed key's cap), so a hint that does not fit
    // goes whole onto a row that is not shown, never cut in the middle of a word (as `OverflowList` cuts). The first
    // one alone, wider than the room, ends in an ellipsis. `clip`, not `hidden`: the list is no scroll container.
    <ul role="list" aria-label={label ?? words.palette.keys} data-slot="key-hints" className={cn("flex h-5 min-w-0 flex-wrap content-start items-center gap-x-3 overflow-clip whitespace-nowrap", ON_PHONE_HIDDEN)}>
      {shown.map((hint) => (
        <li key={hint.key} className="inline-flex h-5 max-w-full items-center gap-1">
          <Kbd>{hint.shortcut}</Kbd>
          <span className="min-w-0 truncate">{hint.label}</span>
        </li>
      ))}
    </ul>
  )
}

export { CommandsContext, CommandsProvider, KeyHints, useCommand, useCommandPalette, useCommands, useInteractionUndo }
