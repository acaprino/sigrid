import { createContext, createElement, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'

import { DEFAULT_MOTION_SETTINGS, MOTION_PHYSICS, MOTION_SPRINGS, allowsMotionBlur, effectPlays, movementMs, movementPlays, registryVariables, resolveMotionSpring, springEasing, type MotionPhysicsName, type MotionPresetName, type MotionSettings, type MotionSpringTransition, type MovementName } from './motion-registry'

export { springEasing } from './motion-registry'

// Optional feedback for gestures and visible state changes, off by default, with timing, travel and springs from
// the registry (`motion-registry.ts`). A component animates when MotionProvider or the control enables it and the
// system allows motion. Motion lives in a separate chunk (`motion-impl`), loaded the first time it is needed: with
// animations off it never even reaches the browser.

/** The Motion chunk's module: what `useMotion` returns when a component animates. */
export type MotionImpl = typeof import('./motion-impl')
const MotionPreference = createContext(false)

// Local themes in a comparison share the user's motion preferences, never another preview's timing.
export const MotionScope = createContext<MotionFeel | null>(null)

export function useMotionFeel(): MotionFeel {
  const local = useContext(MotionScope)
  const global = useSyncExternalStore(onMotionChange, motionFeel, motionFeel)
  return local ?? global
}

/** The mark `MotionProvider` leaves on the document root while motion is on: theme.css eases the state changes of the controls under it. */
export const MOTION_ATTR = 'data-motion'
let marking = 0

/**
 * Enable motion for a subtree, including its portals. Individual controls can override the preference. While at least
 * one provider has motion on, the document root carries `data-motion`: with it (and only where the system allows
 * motion) a control's fill, border and text ease to the state under the pointer instead of snapping (theme.css).
 */
export function MotionProvider({ animated, ease, pace, figures, settings: chosen, children }: {
  animated: boolean
  /** Curve of every movement, initially Fluent. */
  ease?: MotionEase | undefined
  /** Duration as a multiple of the toolkit's times, initially 1. */
  pace?: number | undefined
  /** Default movement for figures, usually supplied by the theme. */
  figures?: MotionFeel['figures']
  /** Motion preset and individual movements to enable or disable. */
  settings?: Partial<MotionSettings> | undefined
  children: ReactNode
}) {
  useEffect(() => {
    if (!animated || typeof document === 'undefined') return
    const root = document.documentElement
    marking += 1
    root.setAttribute(MOTION_ATTR, '')
    return () => {
      marking -= 1
      if (marking === 0) root.removeAttribute(MOTION_ATTR)
    }
  }, [animated])
  useEffect(() => {
    if (ease === undefined && pace === undefined && figures === undefined) return
    applyMotionFeel({
      ...(ease === undefined ? {} : { ease }),
      ...(pace === undefined ? {} : { pace }),
      ...(figures === undefined ? {} : { figures }),
    })
  }, [ease, pace, figures])
  useEffect(() => {
    if (chosen !== undefined) applyMotionSettings(chosen)
  }, [chosen])
  return createElement(MotionPreference.Provider, { value: animated }, children)
}

// --- The feel of the motion: its curve and its pace, the app's to choose. ---

/**
 * The curve of a movement: one of the four of CSS, the same for every movement, or `fluent`, where each kind of
 * movement has its own of Fluent's (what enters decelerates, what leaves accelerates, what moves in place eases).
 */
export type MotionEase = 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'fluent'

/** The four curves of CSS as the control points of a cubic Bézier (CSS Easing Functions Level 1). */
export const MOTION_EASES = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
} as const

/** The curves a feel may name, in the order they are offered. */
export const MOTION_EASE_NAMES: readonly MotionEase[] = ['fluent', 'ease-in-out', 'ease', 'ease-out', 'ease-in']

/** True for a value that names a curve (one kept by the app between visits). */
export function isMotionEase(value: unknown): value is MotionEase {
  return typeof value === 'string' && (MOTION_EASE_NAMES as readonly string[]).includes(value)
}

/** Precision exponential-out / crisp-exit curves for the three kinds of movement, for the `fluent` feel and CSS. */
export const FLUENT_BY_KIND = { enter: [0.16, 1, 0.3, 1], leave: [0.4, 0, 1, 1], move: [0.22, 1, 0.36, 1] } as const

/** The default easing curve paired with each motion preset (`Rich → fluent`, `Calm → ease-out`, `Minimal → ease`). */
export const MOTION_PRESET_EASES: Readonly<Record<MotionPresetName, MotionEase>> = {
  premium: 'fluent',
  calm: 'ease-out',
  quiet: 'ease',
}

/** The default easing curve for a motion preset. */
export function presetEase(preset: MotionPresetName): MotionEase {
  return MOTION_PRESET_EASES[preset]
}

/** The kind of a movement: what arrives, what goes, what changes place or size while staying. */
export type MotionKind = keyof typeof FLUENT_BY_KIND

/** The limits of the pace: half the toolkit's times to twice them. */
export const MOTION_PACE = { min: 0.5, max: 2 } as const

/** How the toolkit moves: the curve, and the pace (1: the toolkit's own times; 1.5: half as long again). */
export type MotionFeel = {
  ease: MotionEase
  pace: number
  /** Numeric display values (Metric and Count figure). Omit for steady figures. Small queue counts keep the live timing. */
  figures?: 'still' | 'faster' | 'fast' | 'normal'
}

/**
 * Each kind of movement on its own curve of Fluent's, at the toolkit's own times: what enters starts fast and settles,
 * so it never reads as lag (the review of 2026-11-26; one curve for all three, ease-in-out, was the default before).
 */
export const DEFAULT_MOTION_FEEL: MotionFeel = { ease: 'fluent', pace: 1, figures: 'still' }

let feel: MotionFeel = DEFAULT_MOTION_FEEL

/** The feel in use. */
export function motionFeel(): MotionFeel {
  return feel
}

/** The curve of a kind of movement under the feel in use, as the control points of a cubic Bézier. */
export function motionCurve(kind: MotionKind): readonly [number, number, number, number] {
  return feel.ease === 'fluent' ? FLUENT_BY_KIND[kind] : MOTION_EASES[feel.ease]
}

/** A duration of the toolkit, in milliseconds, at the pace in use. */
export function motionMs(ms: number): number {
  return Math.round(ms * feel.pace)
}

/**
 * The toolkit's calm spring, for what changes place or size after a gesture (a sheet of a `SheetPile` rising, the pill
 * under the chosen item): nearly critically damped, so it settles with an overshoot of about one part in a hundred. The
 * owner's rule of 2026-11-28 (before it the toolkit had no springs). The lively one, with a small visible bounce for the
 * rare moments (2026-12-02), is `MOTION_SPRINGS.lively`.
 */
export const MOTION_SPRING = MOTION_SPRINGS.calm

/** What the person chose: the preset, the movements turned off, the ones of the keyboard turned on, the speeds. */
let settings: MotionSettings = DEFAULT_MOTION_SETTINGS
const changes = new Set<() => void>()

/** The settings in use. The same object until they change. */
export function motionSettings(): MotionSettings {
  return settings
}

/** Calls `listener` when the feel or the settings change; returns what stops it. For `useSyncExternalStore`. */
export function onMotionChange(listener: () => void): () => void {
  changes.add(listener)
  return () => {
    changes.delete(listener)
  }
}

const STATIC_SETTINGS = () => DEFAULT_MOTION_SETTINGS

/** The settings in use, for a part that draws them (the settings page, the gallery): it draws again when they change. Pass `false` to skip subscribing when motion features are inactive. */
export function useMotionSettings(enabled = true): MotionSettings {
  return useSyncExternalStore(enabled ? onMotionChange : never, enabled ? motionSettings : STATIC_SETTINGS, motionSettings)
}

/**
 * How long a named movement takes now, in milliseconds, at the pace in use: its time in the registry, 0 for one the
 * settings turn off (a movement of the keyboard is off until the person turns it on).
 */
export function moveMs(name: MovementName): number {
  return Math.round(movementMs(name, settings) * feel.pace)
}

/** True if the settings let a named movement play. */
export function moves(name: MovementName): boolean {
  return movementPlays(name, settings)
}

/** Real Motion spring transition for a named movement under the active `MotionSettings` and `pace`. */
export function motionSpring(name: MovementName, profile: MotionPhysicsName = 'layout'): MotionSpringTransition {
  return resolveMotionSpring(name, profile, settings, feel.pace)
}

/** True when subtle focus blur transitions are active (`Rich` preset only). */
export function motionBlur(): boolean {
  return allowsMotionBlur(settings)
}

/**
 * The CSS variables the stylesheet's own movements read (theme.css), for a feel and for the settings in use: the
 * curves of the feel, and the registry's times, travel, scales and springs at its pace.
 */
export function motionVariables(of: MotionFeel, chosen: MotionSettings = settings): Record<string, string> {
  const curve = (kind: MotionKind) => `cubic-bezier(${(of.ease === 'fluent' ? FLUENT_BY_KIND[kind] : MOTION_EASES[of.ease]).join(', ')})`
  const enter = curve('enter')
  return {
    ...registryVariables(chosen, of.pace),
    '--motion-ease-enter': enter,
    '--motion-surface-ease': of.ease === 'fluent' && chosen.preset === 'premium' && effectPlays('bounce', chosen)
      ? springEasing(MOTION_PHYSICS.surface).linear : enter,
    '--motion-ease-leave': curve('leave'),
    '--motion-ease-move': curve('move'),
  }
}

/** Writes the variables on the root and tells whoever listens. */
function publish(root: HTMLElement | null): void {
  // Only what changed: a property written on the root, even with the value it had, has the browser work out the style
  // of every element again, and the same choice is put more than once (the entry file, then the provider).
  if (root) for (const [name, value] of Object.entries(motionVariables(feel))) if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value)
  changes.forEach((listener) => listener())
}

/**
 * Chooses how the toolkit moves, for the whole page: the curve, the pace, or both (what is not given stays as it is).
 * What moves by script reads it at each movement, and what moves by the stylesheet reads the variables written on the
 * document root. It turns nothing on: `MotionProvider animated` (or a part's `animated`) does. An app calls it in
 * its entry file with what the user chose, as it does `applyTheme`; `MotionProvider` calls it for its `ease` and `pace`.
 */
export function applyMotionFeel(next: Partial<MotionFeel>, root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement): MotionFeel {
  const ease = next.ease !== undefined && isMotionEase(next.ease) ? next.ease : feel.ease
  const pace = typeof next.pace === 'number' && Number.isFinite(next.pace) ? Math.min(MOTION_PACE.max, Math.max(MOTION_PACE.min, next.pace)) : feel.pace
  feel = { ease, pace, figures: next.figures ?? feel.figures ?? 'still' }
  publish(root)
  return feel
}

/**
 * Chooses which movements play, for the whole page: a preset, the movements turned off, the movements of the keyboard
 * turned on, the speed of single ones (what is not given stays as it is). Like `applyMotionFeel` it turns nothing on:
 * `MotionProvider animated` does. An app calls it in its entry file with what the user kept (`applyKeptMotion` does).
 */
export function applyMotionSettings(next: Partial<MotionSettings>, root: HTMLElement | null = typeof document === 'undefined' ? null : document.documentElement): MotionSettings {
  settings = { ...settings, ...next }
  publish(root)
  return settings
}

type Impl = MotionImpl
let impl: Impl | null = null
let loading: Promise<Impl | null> | null = null

/**
 * Loads the chunk with Motion (only once). It never rejects: if the chunk does not arrive it resolves `null` and
 * forgets the attempt, so the next request tries again; meanwhile the components stay without animations, without
 * remounting anything.
 */
export function loadMotion(): Promise<Impl | null> {
  loading ??= import('./motion-impl').then(
    (m) => (impl = m),
    () => {
      loading = null
      return null
    },
  )
  return loading
}

/**
 * For the client: call it when the user turns animations on (or at startup, with the setting already on), so the
 * chunk is already here at the first action and the first render does not remount anything. Resolves `true` when
 * Motion is ready, `false` if the chunk did not arrive (it is retried on the next request). It never rejects.
 */
export async function preloadMotion(): Promise<boolean> {
  return (await loadMotion()) !== null
}

const REDUCE = '(prefers-reduced-motion: reduce)'

// A single `MediaQueryList` and a single listener for all the components that animate (a list of hundreds of rows does
// not create hundreds). The `MediaQueryList` stays in memory as long as `matchMedia` is the same function; the listener
// lives only while someone is listening.
let shared: { query: MediaQueryList; from: typeof matchMedia } | null = null
const listeners = new Set<() => void>()
// Share one snapshot per change. Reading live matches during an unrelated render can consume a pending change.
let reducedSnapshot: boolean | undefined
function notify(event: MediaQueryListEvent) {
  reducedSnapshot = event.matches
  listeners.forEach((listener) => listener())
}

function reduceQuery(): MediaQueryList | null {
  if (typeof matchMedia !== 'function') return null
  if (shared === null || (listeners.size === 0 && shared.from !== matchMedia)) shared = { query: matchMedia(REDUCE), from: matchMedia }
  return shared.query
}

function subscribe(onChange: () => void): () => void {
  if (listeners.size === 0) {
    const query = reduceQuery()
    query?.addEventListener?.('change', notify)
    reducedSnapshot = query?.matches
  }
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0) {
      shared?.query.removeEventListener?.('change', notify)
      reducedSnapshot = undefined
    }
  }
}

/** True if the system asks for less motion, or if it cannot be known: when in doubt, still. */
function prefersReduced(): boolean {
  return reducedSnapshot ?? reduceQuery()?.matches ?? true
}

// Without `animated` nothing is read or listened to: off = zero cost, even with a Checkbox on every row.
const never = () => () => {}
const reduced = () => true

/**
 * Both whether the part may move (`allowed`, immediate) and the loaded Motion chunk (`motion`, once loaded) in a single
 * context + `matchMedia` subscription. Use instead of calling `useMotion` and `useMotionAllowed` side by side.
 */
export function useMotionState(animated?: boolean): { allowed: boolean; motion: Impl | null } {
  const preference = useContext(MotionPreference)
  const on = animated ?? preference
  const noMotion = useSyncExternalStore(on ? subscribe : never, on ? prefersReduced : reduced, reduced)
  const allowed = on && !noMotion
  const [, setReady] = useState(impl !== null)
  useEffect(() => {
    if (!allowed || impl !== null) return
    let live = true
    void loadMotion().then((m) => {
      if (live && m) setReady(true)
    })
    return () => {
      live = false
    }
  }, [allowed])
  return { allowed, motion: allowed ? impl : null }
}

/**
 * The chunk with Motion when the local or inherited preference is enabled and reduced motion is off,
 * otherwise `null`: with `null` the component renders exactly the usual DOM.
 */
export function useMotion(animated?: boolean): Impl | null {
  return useMotionState(animated).motion
}

/** Whether the focus is inside `root`: a part that would draw its elements afresh there must wait. */
export function holdsFocus(root: Element | null | undefined): boolean {
  return !!root && typeof document !== 'undefined' && root.contains(document.activeElement)
}

/**
 * The chunk (`motion`) for a part whose elements become Motion's with it (a list item, an article): taking it draws
 * them afresh, so a part drawn before it arrived takes it only while the focus is not inside `root`, as it arrives or
 * at a later drawing, never pulling the focused control from under the person. Motion turned off lets it go at once.
 */
export function useSteadyMotion(motion: Impl | null, root: Element | null | undefined): Impl | null {
  const [kit, setKit] = useState(motion)
  const next = motion === null || kit !== null || !holdsFocus(root) ? motion : null
  if (next !== kit) setKit(next)
  return next
}

/**
 * Whether a part may move: the local or inherited preference is on and the system does not ask for less motion. It
 * loads nothing: for a part that moves with CSS alone (the things of a `GraphCanvas` gliding to their new places).
 */
export function useMotionAllowed(animated?: boolean): boolean {
  const preference = useContext(MotionPreference)
  const on = animated ?? preference
  const noMotion = useSyncExternalStore(on ? subscribe : never, on ? prefersReduced : reduced, reduced)
  return on && !noMotion
}

/**
 * The `ref` of a surface that enters when it opens (a menu, a popover, a hint): `enter` is called once per element,
 * when it mounts, which is the user's gesture. The reference is stable and remembers the element it has seen: a later
 * render, a caller's `ref` that changes, or Motion arriving (or the system no longer asking for less motion) with the
 * surface already open do not play the entrance again.
 */
export function useEntrance<T extends Element>(animated: boolean | undefined, enter: (motion: Impl, el: T) => void, open = true): (el: T | null) => void {
  const motion = useMotion(animated)
  const latest = useRef({ motion, enter })
  latest.current = { motion, enter }
  const seen = useRef<T | null>(null)
  return useCallback((el: T | null) => {
    if (!open) {
      seen.current = null
      return
    }
    if (!el || el === seen.current) return
    seen.current = el
    const { motion, enter } = latest.current
    if (motion) enter(motion, el)
  }, [open])
}

/**
 * Animates direct `HTMLElement` children added to `container` after its initial mount via Motion Primitives
 * (`animateChatArrival`), keeping first-paint elements still even when the lazy Motion chunk resolves later and
 * letting in-flight arrivals finish across rapid streaming re-renders.
 */
export function useArrivalChildren(
  container: { readonly current: HTMLElement | null },
  motion: Impl | null,
  kind: 'turn' | 'block' | 'chip',
  enabled = true,
): (elements: readonly HTMLElement[], overrideKind?: 'turn' | 'block' | 'chip') => void {
  const seen = useRef<WeakSet<HTMLElement> | null>(null)
  const cleanups = useRef<Set<() => void>>(new Set())

  const play = useCallback(
    (elements: readonly HTMLElement[], overrideKind: 'turn' | 'block' | 'chip' = kind) => {
      if (!motion || elements.length === 0) return
      const stop = motion.animateChatArrival(elements, overrideKind)
      cleanups.current.add(stop)
    },
    [motion, kind],
  )

  useLayoutEffect(() => {
    const root = container.current
    if (!root) return
    const children = Array.from(root.children).filter((node): node is HTMLElement => node instanceof HTMLElement)
    if (seen.current === null) {
      seen.current = new WeakSet(children)
      return
    }
    const fresh: HTMLElement[] = []
    for (const child of children) {
      if (!seen.current.has(child)) {
        seen.current.add(child)
        if (enabled) {
          // A quiet wrapper isolates a request from the log. Animate the card itself, as in standalone use.
          const card = child.hasAttribute('data-request-id') && !child.hasAttribute('data-slot')
            ? child.firstElementChild : null
          fresh.push(card instanceof HTMLElement ? card : child)
        }
      }
    }
    if (fresh.length > 0) play(fresh)
  })

  useEffect(() => {
    if (motion) return
    cleanups.current.forEach((fn) => fn())
    cleanups.current.clear()
  }, [motion])

  useEffect(
    () => () => {
      cleanups.current.forEach((fn) => fn())
      cleanups.current.clear()
    },
    [],
  )

  return play
}

/**
 * Smoothly morphs an inline decision card (`Inquiry`, `PermissionRequest`) between its `asking` form and settled
 * receipt via Motion Primitives (`morphDecisionStage`), staying completely still on initial mount.
 */
export function useDecisionStageMorph(
  card: { readonly current: HTMLElement | null },
  stage: { readonly current: HTMLElement | null },
  mark: { readonly current: HTMLElement | null },
  decided: boolean,
  motion: Impl | null,
): void {
  const prevDecided = useRef(decided)
  const lastHeight = useRef(0)
  const cleanup = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    const el = card.current
    if (!el) return
    if (prevDecided.current === decided) {
      if (!el.style.height) lastHeight.current = el.getBoundingClientRect().height
      return
    }
    const fromHeight = lastHeight.current
    prevDecided.current = decided
    cleanup.current?.()
    cleanup.current = null
    lastHeight.current = el.getBoundingClientRect().height
    if (motion) {
      cleanup.current = motion.morphDecisionStage(el, fromHeight, stage.current, decided ? mark.current : null)
    }
  })

  useEffect(() => {
    if (!motion) {
      cleanup.current?.()
      cleanup.current = null
    }
  }, [motion])

  useEffect(() => () => cleanup.current?.(), [])
}
