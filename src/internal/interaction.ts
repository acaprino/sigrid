// The interaction bridge of an app: a lightweight, optional semantic event bus that links controls, keyboard commands,
// distant targets (such as counters) and the outer shell without coupling any component to notices, sounds or platform
// APIs. When no `InteractionProvider` is mounted (standalone primitives), every hook degrades cleanly to a no-op.
// - Closed vocabulary: events carry a `kind` (`start`, `commit`, `reject`, `undo`, `cue`, `detent`), a `source`
//   (`pointer`, `keyboard`, `palette`, `program`) and an auto-derived semantic `tone`.
// - Cue coalescing: repeated signals to the same `cue` target within `CUE_COOLDOWN_MS` (160 ms) trigger a single reaction
//   so bulk updates stay calm.
// - Inspection: while mounted in a browser, the active bridge exposes a small ring buffer (`INTERACTION_TRACE_LIMIT` = 50)
//   and unresolved `command`/`cue` orphan diagnostics on `window.__sigridInteractions` for tests and coding agents.
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { SigridCommands, SigridCues } from '../index'

/** Built-in command ids registered by Sigrid itself (`PALETTE_COMMAND`, `UNDO_COMMAND`, `useSchemeCommands`, `useActionDisplayCommands`). */
export type SigridBuiltinCommandId =
  | 'sigrid.palette'
  | 'sigrid.undo'
  | 'sigrid.scheme.light'
  | 'sigrid.scheme.dark'
  | 'sigrid.scheme.system'
  | 'sigrid.actionDisplay.icons'
  | 'sigrid.actionDisplay.both'
  | 'sigrid.actionDisplay.labels'

/** Typed command id: augmented keys of `SigridCommands` (plus built-in Sigrid commands), otherwise `string`. */
export type SigridCommandId = keyof SigridCommands extends never
  ? string
  : Extract<keyof SigridCommands, string> | SigridBuiltinCommandId

/** Typed cue target name: `Extract<keyof SigridCues, string>` when an app augments `SigridCues`, otherwise `string`. */
export type SigridCueId = keyof SigridCues extends never ? string : Extract<keyof SigridCues, string>

/** Minimum time between two reactions on the same cue target, in milliseconds, so bulk updates stay calm. */
export const CUE_COOLDOWN_MS = 160

/** Maximum number of recent interaction events retained in the inspection ring buffer. */
export const INTERACTION_TRACE_LIMIT = 50

/** Semantic tone of an interaction, derived from the control or command when not explicitly overridden. */
export type InteractionTone = 'commit' | 'toggle' | 'delete' | 'reject' | 'detent'

/** Lifecycle phase or signal emitted on the interaction bridge. */
export type InteractionKind = 'start' | 'commit' | 'reject' | 'undo' | 'cue' | 'detent'

/** How the interaction was initiated. */
export type InteractionSource = 'pointer' | 'keyboard' | 'palette' | 'program'

/** Reversible action attached to a `commit` event so a shell or app can offer Undo in a notice and bind Z (R12). */
export type InteractionUndo = {
  /** Notice text describing what was done. Absent: the action's own label. */
  label?: string | undefined
  /** Key hint shown beside the Undo button (e.g. «Z»). */
  hint?: string | undefined
  /** Reverses the committed action (sync or async). Return or resolve `false`, throw or reject to leave it undoable. */
  run: () => unknown
}

/** One event flowing across the interaction bridge. */
export type InteractionEvent = {
  /** Phase or signal of the interaction. */
  kind: InteractionKind
  /** Input channel that triggered the interaction. */
  source: InteractionSource
  /** Semantic tone guiding visual, audio or platform feedback. */
  tone: InteractionTone
  /** Identifier of the command in the registry, when triggered through commands. */
  commandId?: string | undefined
  /** Human-readable label of the action, when known. */
  label?: string | undefined
  /** Named target to cue on the page (e.g. a counter in the sidebar). */
  cue?: string | undefined
  /** Reversible handler emitted with a `commit` event; the bridge never renders notices itself. */
  undo?: InteractionUndo | undefined
  /** Cause of a `reject` event. */
  error?: unknown
  /** Bounding box of the element that initiated the gesture, when available. */
  origin?: DOMRect | undefined
  /** Event timestamp in milliseconds (`Date.now()`). */
  ts: number
}

/** Input accepted by `bridge.emit`: `ts` defaults to `Date.now()`. */
export type InteractionEventInput = Omit<InteractionEvent, 'ts'> & {
  ts?: number | undefined
}

/** Subscriber notified whenever an interaction event is emitted. */
export type InteractionListener = (event: InteractionEvent) => void

/** Snapshot of a registered command, exposed through the bridge so primitives need not import assemblies. */
export type InteractionCommandSnapshot = {
  id: string
  label: string
  shortcut?: string | undefined
  when: boolean
  checked?: boolean | undefined
  busy: boolean
}

/**
 * Adapter attached by `CommandsProvider` so controls at lower levels can bind to commands by id. Several can be attached
 * to one bridge at once (an app's own `CommandsProvider` inside an outer one): a command id is looked up in the deepest
 * registry first, then outward.
 */
export type InteractionCommandsAdapter = {
  get: (id: string) => InteractionCommandSnapshot | undefined
  has: (id: string) => boolean
  run: (id: string, source: InteractionSource, origin?: DOMRect) => boolean
  subscribe: (listener: () => void) => () => void
  version: () => number
  /** How deep the registry is nested (1 for an outermost `CommandsProvider`): deeper registries answer first. Absent: 0. */
  depth?: number | undefined
}

/** Bound controls or signaled cues that currently have no matching declaration or target. */
export type InteractionOrphans = {
  commands: readonly string[]
  cues: readonly string[]
}

/** Dev and test inspection handle attached to `window.__sigridInteractions` while a bridge is mounted. */
export type InteractionDebugHandle = {
  events: () => readonly InteractionEvent[]
  clear: () => void
  orphans: () => InteractionOrphans
}

/** The event bus and command/cue coordination store shared across a subtree. */
export interface InteractionBridge {
  /** Emits an event to subscribers, records it in the trace buffer and signals its cue target if any. */
  emit(input: InteractionEventInput): InteractionEvent
  /** Subscribes to every event emitted on the bridge. Returns an unsubscribe function. */
  subscribe(listener: InteractionListener): () => void
  /** Subscribes a named cue target (`cue`). Returns an unsubscribe function. */
  subscribeCue(cue: string, listener: InteractionListener): () => void
  /** Notifies controls bound to `commandId` that the command was triggered from keyboard or palette. */
  pulseCommand(commandId: string): void
  /** Subscribes to synthetic press pulses for `commandId`. Returns an unsubscribe function. */
  subscribeCommandPulse(commandId: string, listener: () => void): () => void
  /** Updates the async busy state of `commandId` and notifies listeners when it changes. */
  setCommandBusy(commandId: string, busy: boolean): void
  /** True while an async execution of `commandId` is in flight. */
  isCommandBusy(commandId: string): boolean
  /** Subscribes to busy-state changes for `commandId`. Returns an unsubscribe function. */
  subscribeCommandBusy(commandId: string, listener: () => void): () => void
  /** Attaches a command registry adapter (`CommandsProvider`) beside any already attached. Returns a detach function for that one. */
  attachCommands(adapter: InteractionCommandsAdapter): () => void
  /** Current snapshot of a command by id from the deepest registry that declares it, or undefined when none does. */
  command(id: string): InteractionCommandSnapshot | undefined
  /** Runs a command by id through the deepest attached registry that declares it. Returns true when a command ran. */
  runCommand(id: string, source?: InteractionSource, origin?: DOMRect): boolean
  /** Subscribes to command registry updates of every attached adapter. */
  subscribeCommands(listener: () => void): () => void
  /** Monotonic version counter incremented on command registry or adapter changes. */
  commandsVersion(): number
  /** Marks a mounted control as bound to `commandId`, for orphan diagnostics. */
  registerCommandControl(commandId: string): () => void
  /** Returns the recent events retained in the ring buffer, oldest first. */
  trace(): readonly InteractionEvent[]
  /** Clears the trace buffer and recorded orphan cues. */
  clearTrace(): void
  /** Reports mounted command controls with no matching command and signaled cues with no mounted target. */
  orphans(): InteractionOrphans
}

const DEBUG_KEY = '__sigridInteractions'
// Shared with optional host adapters outside `src/` so root feedback subscribers stay decoupled from toolkit imports.
const EXTERNAL_LISTENERS_KEY = Symbol.for('sigrid.interaction.external')

function safeNotify<T>(listeners: Iterable<(arg: T) => void>, arg: T): void {
  for (const listener of [...listeners]) {
    try {
      listener(arg)
    } catch (error) {
      console.warn('sigrid: interaction listener:', error)
    }
  }
}

function safeNotifyVoid(listeners: Iterable<() => void>): void {
  for (const listener of [...listeners]) {
    try {
      listener()
    } catch (error) {
      console.warn('sigrid: interaction listener:', error)
    }
  }
}

/** Creates a standalone `InteractionBridge` store. */
export function createInteractionBridge(): InteractionBridge {
  const listeners = new Set<InteractionListener>()
  const cueListeners = new Map<string, Set<InteractionListener>>()
  const lastCueAt = new Map<string, number>()
  const emittedCues = new Set<string>()
  const pulseListeners = new Map<string, Set<() => void>>()
  const busyCommands = new Set<string>()
  const busyListeners = new Map<string, Set<() => void>>()
  const commandControls = new Map<string, number>()
  const commandSubscribers = new Set<() => void>()
  // Every attached registry, deepest first; among registries at one depth, the one attached last first.
  let adapters: { adapter: InteractionCommandsAdapter; order: number; unsubscribe: () => void }[] = []
  let attached = 0
  let commandVersion = 0
  const history: InteractionEvent[] = []

  const bumpCommands = () => {
    commandVersion += 1
    safeNotifyVoid(commandSubscribers)
  }

  const declaring = (id: string): InteractionCommandsAdapter | undefined => adapters.find((slot) => slot.adapter.has(id))?.adapter

  const dispatchCue = (cue: string, event: InteractionEvent) => {
    const targets = cueListeners.get(cue)
    if (!targets || targets.size === 0) {
      if (emittedCues.size >= INTERACTION_TRACE_LIMIT) {
        const oldest = emittedCues.values().next().value
        if (oldest !== undefined) emittedCues.delete(oldest)
      }
      emittedCues.add(cue)
      return
    }
    const previous = lastCueAt.get(cue)
    if (previous !== undefined && event.ts >= previous && event.ts - previous < CUE_COOLDOWN_MS) return
    lastCueAt.set(cue, event.ts)
    safeNotify(targets, event)
  }

  return {
    emit(input) {
      const event: InteractionEvent = { ...input, ts: input.ts ?? Date.now() }
      history.push(event)
      if (history.length > INTERACTION_TRACE_LIMIT) history.splice(0, history.length - INTERACTION_TRACE_LIMIT)
      safeNotify(listeners, event)
      if (event.cue && (event.kind === 'cue' || event.kind === 'commit')) {
        dispatchCue(event.cue, event)
      }
      return event
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    subscribeCue(cue, listener) {
      emittedCues.delete(cue)
      let set = cueListeners.get(cue)
      if (!set) {
        set = new Set()
        cueListeners.set(cue, set)
      }
      set.add(listener)
      return () => {
        set.delete(listener)
        if (set.size === 0) cueListeners.delete(cue)
      }
    },

    pulseCommand(commandId) {
      const set = pulseListeners.get(commandId)
      if (set) safeNotifyVoid(set)
    },

    subscribeCommandPulse(commandId, listener) {
      let set = pulseListeners.get(commandId)
      if (!set) {
        set = new Set()
        pulseListeners.set(commandId, set)
      }
      set.add(listener)
      return () => {
        set.delete(listener)
        if (set.size === 0) pulseListeners.delete(commandId)
      }
    },

    setCommandBusy(commandId, busy) {
      const wasBusy = busyCommands.has(commandId)
      if (wasBusy === busy) return
      if (busy) busyCommands.add(commandId)
      else busyCommands.delete(commandId)
      const set = busyListeners.get(commandId)
      if (set) safeNotifyVoid(set)
      bumpCommands()
    },

    isCommandBusy(commandId) {
      return busyCommands.has(commandId)
    },

    subscribeCommandBusy(commandId, listener) {
      let set = busyListeners.get(commandId)
      if (!set) {
        set = new Set()
        busyListeners.set(commandId, set)
      }
      set.add(listener)
      return () => {
        set.delete(listener)
        if (set.size === 0) busyListeners.delete(commandId)
      }
    },

    attachCommands(adapter) {
      attached += 1
      const slot = { adapter, order: attached, unsubscribe: adapter.subscribe(bumpCommands) }
      adapters = [...adapters, slot].sort((a, b) => (b.adapter.depth ?? 0) - (a.adapter.depth ?? 0) || b.order - a.order)
      bumpCommands()
      return () => {
        if (!adapters.includes(slot)) return
        slot.unsubscribe()
        adapters = adapters.filter((other) => other !== slot)
        bumpCommands()
      }
    },

    command(id) {
      const snapshot = declaring(id)?.get(id)
      if (!snapshot) return undefined
      return { ...snapshot, busy: busyCommands.has(id) }
    },

    runCommand(id, source = 'pointer', origin) {
      return declaring(id)?.run(id, source, origin) ?? false
    },

    subscribeCommands(listener) {
      commandSubscribers.add(listener)
      return () => {
        commandSubscribers.delete(listener)
      }
    },

    commandsVersion() {
      // Every attached registry reports its changes through `bumpCommands`, so this one counter moves with all of them.
      return commandVersion
    },

    registerCommandControl(commandId) {
      commandControls.set(commandId, (commandControls.get(commandId) ?? 0) + 1)
      return () => {
        const next = (commandControls.get(commandId) ?? 1) - 1
        if (next <= 0) commandControls.delete(commandId)
        else commandControls.set(commandId, next)
      }
    },

    trace() {
      return [...history]
    },

    clearTrace() {
      history.length = 0
      emittedCues.clear()
      lastCueAt.clear()
    },

    orphans() {
      const commands = [...commandControls.keys()].filter((id) => declaring(id) === undefined).sort()
      const cues = [...emittedCues].filter((cue) => !cueListeners.has(cue)).sort()
      return { commands, cues }
    },
  }
}

const InteractionContext = createContext<InteractionBridge | null>(null)

export type InteractionProviderProps = {
  /** An explicit bridge instance to share. Absent: reuses an outer provider's bridge, or creates one for this subtree. */
  bridge?: InteractionBridge | undefined
  /** The subtree connected to this interaction bridge. */
  children?: ReactNode
}

/**
 * Provides an `InteractionBridge` to a subtree. Nested providers without an explicit `bridge` adopt the outer bridge so
 * `CommandsProvider` and an outer shell always share one event bus.
 */
export function InteractionProvider({ bridge, children }: InteractionProviderProps) {
  const outer = useContext(InteractionContext)
  const [own] = useState(createInteractionBridge)
  const active = bridge ?? outer ?? own
  const ownsRoot = bridge !== undefined || outer === null

  useEffect(() => {
    if (!ownsRoot || typeof window === 'undefined') return
    const host = window as unknown as Record<string, unknown>
    const previous = host[DEBUG_KEY]
    const handle: InteractionDebugHandle = {
      events: () => active.trace(),
      clear: () => active.clearTrace(),
      orphans: () => active.orphans(),
    }
    host[DEBUG_KEY] = handle
    const unsubscribeExternal = active.subscribe((event) => {
      const external = Reflect.get(window, EXTERNAL_LISTENERS_KEY) as Set<InteractionListener> | undefined
      if (external && external.size > 0) safeNotify(external, event)
    })
    return () => {
      unsubscribeExternal()
      if (host[DEBUG_KEY] !== handle) return
      if (previous === undefined) delete host[DEBUG_KEY]
      else host[DEBUG_KEY] = previous
    }
  }, [active, ownsRoot])

  return createElement(InteractionContext.Provider, { value: active }, children)
}

/** Returns the nearest `InteractionBridge`, or null when no `InteractionProvider` (or `CommandsProvider`) is mounted. */
export function useInteractionBridge(): InteractionBridge | null {
  return useContext(InteractionContext)
}

/**
 * Subscribes to every semantic interaction event in the nearest `InteractionBridge`. Designed for a shell or app root
 * to route commits with `undo` to notices, trigger optional sound, or forward native feedback once for the whole page.
 */
export function useInteractionEvents(listener: InteractionListener): void {
  const bridge = useInteractionBridge()
  const latest = useRef(listener)
  useEffect(() => {
    latest.current = listener
  })
  useEffect(() => {
    if (!bridge) return
    return bridge.subscribe((event) => latest.current(event))
  }, [bridge])
}

/**
 * Registers a component as the target of a named `cue` and invokes `onCue` when that cue fires (coalesced within
 * `CUE_COOLDOWN_MS`). Does nothing when `cue` is omitted or no bridge is mounted.
 */
export function useInteractionCue(cue: SigridCueId | undefined, onCue: InteractionListener): void {
  const bridge = useInteractionBridge()
  const latest = useRef(onCue)
  const activeOnCue = bridge && cue ? onCue : null
  useEffect(() => {
    if (activeOnCue) latest.current = activeOnCue
  }, [activeOnCue])
  useEffect(() => {
    if (!bridge || !cue) return
    return bridge.subscribeCue(cue, (event) => latest.current(event))
  }, [bridge, cue])
}

const EMPTY_TRACE: readonly InteractionEvent[] = []

/** Imperative helpers to emit events, trigger a distant cue or read the inspection trace from inside a component. */
export function useInteraction(): {
  emit: (input: InteractionEventInput) => InteractionEvent | null
  cue: (target: SigridCueId, source?: InteractionSource) => InteractionEvent | null
  trace: () => readonly InteractionEvent[]
  bridge: InteractionBridge | null
} {
  const bridge = useInteractionBridge()
  const emit = useCallback((input: InteractionEventInput) => bridge?.emit(input) ?? null, [bridge])
  const cue = useCallback(
    (target: SigridCueId, source: InteractionSource = 'program') => bridge?.emit({ kind: 'cue', cue: target, source, tone: 'commit' }) ?? null,
    [bridge],
  )
  const trace = useCallback(() => bridge?.trace() ?? EMPTY_TRACE, [bridge])
  return useMemo(() => ({ emit, cue, trace, bridge }), [emit, cue, trace, bridge])
}
