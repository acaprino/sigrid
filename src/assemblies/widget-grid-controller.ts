// Gesture, motion, resize, keyboard and lifecycle controller hook for WidgetGrid.
// Adapted from Kokonut UI Widget Grid 3.0.0 (MIT, https://kokonutui.com/r/bento-grid.json), credited in THIRD_PARTY.md.
// Each cell's transform channels are Motion values animated by Motion on the registry's `reorder` springs.
import { animateSingleValue, attachFollow, cancelFrame, frame, frameData, motionValue, time, type MotionValue } from 'motion/react'
import * as React from 'react'
import { useInteractionBridge } from '../internal/interaction'
import { motionCurve, motionFeel, motionSettings, motionSpring, moveMs, onMotionChange, useMotionAllowed } from '../internal/motion'
import { effectPlays, type MotionPhysicsName } from '../internal/motion-registry'
import {
  COLUMNS,
  GAP,
  LIFT_Z,
  LONG_PRESS_MS,
  MAX_SLOT_ROWS,
  MAX_TILT,
  MIN_SPAN,
  NARROW_BELOW,
  NARROW_COLUMNS,
  PRESS_SLOP,
  clampSpan,
  containsRect,
  moveWidgetItem,
  narrowSpan,
  resolveWidgetSpan,
  sizeForSpan,
  type Rect,
  type WidgetSize,
} from '../internal/widget-grid-engine'
import { useWords } from '../words'

export type WidgetRecord = {
  id: string
  title: string
  span?: number | undefined
  size?: WidgetSize | undefined
}

interface DragState<Item extends WidgetRecord> {
  id: string
  mode: 'pointer' | 'keyboard'
  /** The pointer holding the cell; other contacts are ignored. */
  pointerId: number
  grabX: number
  grabY: number
  lastX: number
  lastY: number
  lastT: number
  skipId: string | null
  snapshot: Item[]
  changed: boolean
  abort: AbortController | null
  /**
   * Smoothed pointer velocity (px/ms) at the last move (`vx`, `vy`), and the same as it fades while the pointer rests
   * (`x`, `y`): the cell leans with it and throws with it. Null for the keyboard.
   */
  lean: { vx: number; vy: number; x: MotionValue<number>; y: MotionValue<number> } | null
}

interface ResizeState<Item extends WidgetRecord> {
  id: string
  pointerId: number
  startX: number
  startSpan: number
  snapshot: Item[]
  changed: boolean
  abort: AbortController
}

interface PressState {
  id: string
  pointerId: number
  pointerType: string
  startX: number
  startY: number
  x: number
  y: number
  timer: number
  abort: AbortController
}

/** Interactive descendants inside a widget body should never trigger card long-press lift. */
const NO_PRESS_SELECTOR =
  '[data-no-press], button, a, input, textarea, select, label, [role="button"], [role="checkbox"], [role="switch"], [role="slider"], [contenteditable="true"]'

function triggerFallbackHaptic(ms: number): void {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms)
    } catch {
      // Browser policies or embedded webviews may block vibration.
    }
  }
}

/** Each channel's resting value. `lift` is the float shadow's opacity, 1 as the cell rises `LIFT_Z` px along `z`. */
const REST = { x: 0, y: 0, lift: 0, z: 0, rotateX: 0, rotateY: 0, scaleX: 1, scaleY: 1 } as const
const LIFTED: Partial<Record<keyof typeof REST, number>> = { lift: 1, z: LIFT_Z }

/** A cell's transform channels, written by Motion straight to the DOM so React never draws per frame. */
export type CellMotion = Record<keyof typeof REST, MotionValue<number>>

const createCellMotion = () =>
  Object.fromEntries(Object.entries(REST).map(([key, rest]) => [key, motionValue<number>(rest)])) as CellMotion

const clampTilt = (v: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v))

/** The share of the pointer's velocity left `ms` after a move: it fades by e^-10 a second (at pace 1), so the lean settles. */
const leanLeft = (ms: number) => Math.exp(ms / (-100 * motionFeel().pace))
/** That fade as an ease: over 0.6 s (at pace 1) to e^-6 of it, where it rests. */
const leanFade = (p: number) => 1 - Math.exp(-6 * p)
/**
 * Plays the lean's fade in Motion's `preUpdate` step, where Motion also computes scroll, so that the tilt springs that
 * follow it, ticked in `update`, head each frame for the lean of that frame. In `update` each move would queue its fade
 * behind the springs, and they would head for the lean of the frame before: a frame without a move (a pointer slower
 * than the screen, a move that misses its frame on a busy device) would show the lean of the last move as if it had not
 * faded. With a move every other frame the cell leaned 8% further than it does with the fade first, and further still
 * as the moves came late.
 */
const fadeFirst = (update: (timestamp: number) => void) => {
  const step = ({ timestamp }: { timestamp: number }) => update(timestamp)
  return {
    start: (keepAlive = true) => frame.preUpdate(step, keepAlive),
    stop: () => cancelFrame(step),
    now: () => (frameData.isProcessing ? frameData.timestamp : time.now()),
  }
}
/** How much slower than its own time `reorder` plays now (pace and its speed), as `resolveMotionSpring` stretches it. */
const reorderScale = () => Math.max(0.25, motionFeel().pace * (motionSettings().speed.reorder ?? 1))

function useGridMotion(animated?: boolean) {
  const moving = useMotionAllowed(animated)
  const snapshot = React.useSyncExternalStore(
    onMotionChange,
    () => `${moving ? moveMs('reorder') : 0}|${motionFeel().ease}`,
    () => '0|fluent',
  )
  const durationMs = Number(snapshot.split('|')[0]) || 0
  return { durationMs, ease: motionCurve('move') }
}

export interface WidgetGridControllerOptions<Item extends WidgetRecord> {
  normalized: readonly { item: Item; span: number }[]
  layoutKey: string
  rowHeight: number
  editable: boolean
  animated?: boolean | undefined
  onLayoutChange?: ((items: Item[]) => void) | undefined
}

export function useWidgetGridController<Item extends WidgetRecord>({
  normalized,
  layoutKey,
  rowHeight,
  editable,
  animated,
  onLayoutChange,
}: WidgetGridControllerOptions<Item>) {
  const words = useWords().widgetGrid
  const bridge = useInteractionBridge()
  const { durationMs, ease: crossfadeEase } = useGridMotion(animated)
  const reduceMotion = durationMs === 0
  const crossfadeSec = reduceMotion ? 0 : Math.min(0.26, durationMs / 1000)

  const syncedItems = React.useMemo(
    () =>
      normalized.map(({ item, span }) =>
        item.span === span && item.size === sizeForSpan(span, false)
          ? item
          : ({ ...item, span, size: sizeForSpan(span, false) } as Item),
      ),
    [normalized],
  )

  const [narrow, setNarrow] = React.useState(false)
  const [liftedId, setLiftedId] = React.useState<string | null>(null)
  const [resizingId, setResizingId] = React.useState<string | null>(null)
  const [pointedId, setPointedId] = React.useState<string | null>(null)
  const [message, setMessage] = React.useState('')
  const [slotRows, setSlotRows] = React.useState(0)

  const wrapRef = React.useRef<HTMLDivElement>(null)
  const gridRef = React.useRef<HTMLUListElement>(null)
  const cellsRef = React.useRef(new Map<string, CellMotion>())
  const elsRef = React.useRef(new Map<string, HTMLElement>())
  const stillRef = React.useRef(reduceMotion)

  const rectsRef = React.useRef(new Map<string, Rect>())
  const gripsRef = React.useRef(new Map<string, HTMLButtonElement>())
  const pendingFlipRef = React.useRef<{ prev: Map<string, Rect>; movedId: string } | null>(null)
  const dragRef = React.useRef<DragState<Item> | null>(null)
  const pressRef = React.useRef<PressState | null>(null)
  const resizeRef = React.useRef<ResizeState<Item> | null>(null)
  const reorderingRef = React.useRef(false)
  const narrowRef = React.useRef(false)

  // Committed snapshots: mutated only in useLayoutEffect or imperative event handlers, never during render.
  const itemsRef = React.useRef<Item[]>(syncedItems)
  const latestRef = React.useRef({ onLayoutChange, words, bridge })
  const prevReducedRef = React.useRef(reduceMotion)

  const cellMotion = React.useCallback((id: string) => {
    let cell = cellsRef.current.get(id)
    if (!cell) {
      cell = createCellMotion()
      cellsRef.current.set(id, cell)
    }
    return cell
  }, [])

  /** Springs one channel to `target` on the registry's `reorder` movement, or puts it there at once when motion is still. */
  const glide = React.useCallback(
    (value: MotionValue<number>, target: number, profile: MotionPhysicsName, extra?: { velocity?: number; delay?: number; restDelta?: number }) => {
      const spring = stillRef.current ? { duration: 0 } : motionSpring('reorder', profile)
      if ('type' in spring) {
        animateSingleValue(value, target, { ...spring, ...extra })
      } else {
        value.jump(target)
      }
    },
    [],
  )

  /** Stops a cell where its springs were heading: home, except a pointer-held cell, which stays lifted under the pointer. */
  const settle = React.useCallback((id: string, cell: CellMotion) => {
    const drag = dragRef.current?.id === id ? dragRef.current : null
    for (const key of Object.keys(REST) as (keyof typeof REST)[]) {
      if (!(drag?.mode === 'pointer' && (key === 'x' || key === 'y'))) {
        cell[key].jump((drag && LIFTED[key]) ?? REST[key])
      }
    }
  }, [])

  /** Lifts a cell (it rises along Z as its float shadow fades in) or sets it down, on the lift spring. */
  const raise = React.useCallback(
    (cell: CellMotion, up: boolean) => {
      glide(cell.lift, up ? 1 : 0, 'lift')
      glide(cell.z, up ? LIFT_Z : 0, 'lift')
    },
    [glide],
  )

  const titleOf = React.useCallback((id: string) => itemsRef.current.find((item) => item.id === id)?.title ?? id, [])

  const announce = React.useCallback((text: string) => {
    // A trailing space makes a repeated message read again by assistive technology.
    setMessage((prev) => (prev === text ? `${text} ` : text))
  }, [])

  const positionOf = React.useCallback((id: string) => {
    const list = itemsRef.current
    return { position: list.findIndex((item) => item.id === id) + 1, total: list.length }
  }, [])

  const isRtl = React.useCallback(() => {
    const grid = gridRef.current
    return grid ? getComputedStyle(grid).direction === 'rtl' : false
  }, [])

  const commit = React.useCallback((next: Item[], movedId: string) => {
    pendingFlipRef.current = { prev: new Map(rectsRef.current), movedId }
    itemsRef.current = next
    latestRef.current.onLayoutChange?.(next)
  }, [])

  /* ------------------------------ measuring ------------------------------ */

  // offset* ignore CSS transforms, so these are the cells' resting slots.
  const measure = React.useCallback(() => {
    const next = new Map<string, Rect>()
    for (const [id, el] of elsRef.current) {
      next.set(id, {
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
      })
    }
    rectsRef.current = next
    return next
  }, [])

  const toGrid = React.useCallback((clientX: number, clientY: number) => {
    const box = gridRef.current?.getBoundingClientRect()
    return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) }
  }, [])

  /** Keeps a pointer-held cell under the pointer, even after its slot moved. */
  const placeDragged = React.useCallback(() => {
    const drag = dragRef.current
    const rect = drag ? rectsRef.current.get(drag.id) : undefined
    if (!(drag && rect) || drag.mode !== 'pointer') {
      return
    }
    const p = toGrid(drag.lastX, drag.lastY)
    const cell = cellMotion(drag.id)
    cell.x.jump(p.x - drag.grabX - rect.x)
    cell.y.jump(p.y - drag.grabY - rect.y)
  }, [cellMotion, toGrid])

  /** FLIP: start every moved cell where it was drawn, then spring it home, keeping the velocity it had. */
  const flip = React.useCallback(
    (prev: Map<string, Rect>, next: Map<string, Rect>, movedId: string) => {
      const origin = next.get(movedId)
      const cx = origin ? origin.x + origin.w / 2 : 0
      const cy = origin ? origin.y + origin.h / 2 : 0
      const pinnedId = dragRef.current?.mode === 'pointer' ? dragRef.current.id : null
      const staggerOn = effectPlays('stagger', motionSettings())
      for (const [id, n] of next) {
        const p = prev.get(id)
        if (!p || id === pinnedId || n.w === 0 || n.h === 0) {
          continue
        }
        const cell = cellMotion(id)
        const moved = Math.abs(p.x - n.x) > 0.5 || Math.abs(p.y - n.y) > 0.5 || p.w !== n.w
        // Nearer neighbours leave first, so the shuffle ripples outward.
        const dist = Math.hypot(n.x + n.w / 2 - cx, n.y + n.h / 2 - cy)
        const delay = moved && id !== movedId && staggerOn ? Math.min(0.1, dist * 0.000_16) * reorderScale() : 0
        const starts: [MotionValue<number>, number, number][] = [
          [cell.x, cell.x.get() + p.x - n.x, 0],
          [cell.y, cell.y.get() + p.y - n.y, 0],
          [cell.scaleX, (p.w * cell.scaleX.get()) / n.w, 1],
          [cell.scaleY, (p.h * cell.scaleY.get()) / n.h, 1],
        ]
        for (const [value, start, home] of starts) {
          if (start !== value.get()) {
            const velocity = value.getVelocity()
            value.jump(start)
            // A scale rests only within a thousandth: of a wide cell, Motion's own 0.5% would be a jump of pixels.
            glide(value, home, 'grid', { velocity, delay, restDelta: home === 1 ? 0.001 : 0.2 })
          }
        }
      }
    },
    [cellMotion, glide],
  )

  /* ------------------------- cleanup & abort helpers ----------------------- */

  const cancelPress = React.useCallback(() => {
    const press = pressRef.current
    if (!press) {
      return
    }
    window.clearTimeout(press.timer)
    press.abort.abort()
    pressRef.current = null
  }, [])

  const abortDragSilent = React.useCallback(() => {
    const drag = dragRef.current
    if (!drag) {
      return
    }
    drag.abort?.abort()
    drag.lean?.x.jump(0)
    drag.lean?.y.jump(0)
    dragRef.current = null
    settle(drag.id, cellMotion(drag.id))
  }, [cellMotion, settle])

  const abortResizeSilent = React.useCallback(() => {
    const resize = resizeRef.current
    if (!resize) {
      return
    }
    resize.abort.abort()
    resizeRef.current = null
  }, [])

  /* -------------------------- committed ref sync -------------------------- */

  React.useLayoutEffect(() => {
    latestRef.current = { onLayoutChange, words, bridge }
  }, [onLayoutChange, words, bridge])

  React.useLayoutEffect(() => {
    stillRef.current = reduceMotion
    if (reduceMotion && !prevReducedRef.current) {
      cellsRef.current.forEach((cell, id) => settle(id, cell))
    }
    prevReducedRef.current = reduceMotion
  }, [reduceMotion, settle])

  // Sync committed items, abort stale gestures on !editable or item removal, measure and FLIP.
  React.useLayoutEffect(() => {
    itemsRef.current = syncedItems
    const activeIds = new Set(syncedItems.map((item) => item.id))

    if (!editable) {
      cancelPress()
      abortDragSilent()
      abortResizeSilent()
      setLiftedId(null)
      setResizingId(null)
      setPointedId(null)
    } else {
      if (dragRef.current && !activeIds.has(dragRef.current.id)) {
        abortDragSilent()
        setLiftedId(null)
      }
      if (resizeRef.current && !activeIds.has(resizeRef.current.id)) {
        abortResizeSilent()
        setResizingId(null)
      }
      if (pressRef.current && !activeIds.has(pressRef.current.id)) {
        cancelPress()
      }
      setPointedId((prev) => (prev && !activeIds.has(prev) ? null : prev))
    }

    for (const id of cellsRef.current.keys()) {
      if (!activeIds.has(id)) {
        cellsRef.current.delete(id)
      }
    }
    const next = measure()
    const pending = pendingFlipRef.current
    pendingFlipRef.current = null
    if (pending) {
      flip(pending.prev, next, pending.movedId)
    }
    placeDragged()
    const drag = dragRef.current
    if (drag?.mode === 'keyboard') {
      // React may move the focused node when it reorders; keep focus on its grip.
      const grip = gripsRef.current.get(drag.id)
      if (grip && document.activeElement !== grip) {
        grip.focus({ preventScroll: true })
      }
    }
    reorderingRef.current = false
  }, [syncedItems, layoutKey, narrow, editable, measure, flip, placeDragged, cancelPress, abortDragSilent, abortResizeSilent])

  // Container width decides the 2- or 6-column layout; re-measure on resize.
  React.useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || typeof ResizeObserver === 'undefined') {
      return
    }
    const syncWidth = () => {
      if (wrap.clientWidth > 0) {
        const isNarrow = wrap.clientWidth < NARROW_BELOW
        narrowRef.current = isNarrow
        setNarrow(isNarrow)
      }
      measure()
      placeDragged()
    }
    syncWidth()
    const ro = new ResizeObserver(syncWidth)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [measure, placeDragged])

  /* ------------------------------ pointer drag ---------------------------- */

  const hitTest = React.useCallback(
    (x: number, y: number) => {
      const drag = dragRef.current
      if (!drag) {
        return
      }
      // Ignore the cell just swapped with until the pointer leaves it, so
      // cells of different widths don't flip back and forth.
      if (drag.skipId) {
        const skipRect = rectsRef.current.get(drag.skipId)
        if (skipRect && containsRect(skipRect, x, y)) {
          return
        }
        drag.skipId = null
      }
      const list = itemsRef.current
      const from = list.findIndex((c) => c.id === drag.id)
      const to = list.findIndex((c) => {
        const rect = rectsRef.current.get(c.id)
        return c.id !== drag.id && rect !== undefined && containsRect(rect, x, y)
      })
      if (from < 0 || to < 0) {
        return
      }
      const target = list[to]
      if (!target) {
        return
      }
      drag.skipId = target.id
      drag.changed = true
      commit(moveWidgetItem(list, from, to), drag.id)
      latestRef.current.bridge?.emit({ kind: 'detent', source: 'pointer', tone: 'detent', label: titleOf(drag.id) })
      announce(latestRef.current.words.moved(titleOf(drag.id), to + 1, list.length))
    },
    [announce, commit, titleOf],
  )

  const endDrag = React.useCallback(
    (cancel: boolean) => {
      const drag = dragRef.current
      if (!drag) {
        return
      }
      drag.abort?.abort()
      const cell = cellMotion(drag.id)
      if (drag.lean) {
        // Carry some of the throw, as it has faded since the last move, into the settle spring on deliberate drops.
        // A spring stretched `reorderScale` times starts as much slower: so does the throw it carries.
        const throwing = cancel ? 0 : (400 * leanLeft(performance.now() - drag.lastT)) / reorderScale()
        glide(cell.x, 0, 'grid', { velocity: drag.lean.vx * throwing })
        glide(cell.y, 0, 'grid', { velocity: drag.lean.vy * throwing })
        // The tilt springs back level as the lean it follows ends.
        drag.lean.x.jump(0)
        drag.lean.y.jump(0)
      }
      raise(cell, false)
      dragRef.current = null
      if (cancel && drag.changed) {
        commit(drag.snapshot, drag.id)
      }
      setLiftedId(null)
      const title = titleOf(drag.id)
      if (cancel) {
        const index = drag.snapshot.findIndex((c) => c.id === drag.id)
        announce(latestRef.current.words.cancelled(title, Math.max(1, index + 1), drag.snapshot.length))
      } else {
        const { position, total } = positionOf(drag.id)
        if (drag.changed) {
          latestRef.current.bridge?.emit({ kind: 'commit', source: drag.mode, tone: 'commit', label: title })
        }
        announce(latestRef.current.words.dropped(title, position, total))
      }
    },
    [announce, cellMotion, commit, glide, positionOf, raise, titleOf],
  )

  const liftPointer = React.useCallback(
    (id: string, pointerId: number, clientX: number, clientY: number) => {
      const rect = rectsRef.current.get(id)
      if (!rect || dragRef.current || resizeRef.current) {
        return
      }
      const abort = new AbortController()
      const { signal } = abort
      const cell = cellMotion(id)
      cell.x.stop()
      cell.y.stop()
      const p = toGrid(clientX, clientY)
      const lean = { vx: 0, vy: 0, x: motionValue(0), y: motionValue(0) }
      const tilt = motionSpring('reorder', 'tilt')
      if (!stillRef.current && 'type' in tilt) {
        // Lean toward the drag direction (the right edge dips when moving right), following on the tilt spring.
        // A follower's generator reads a spring's duration in milliseconds.
        const spring = 'bounce' in tilt ? { ...tilt, duration: tilt.duration * 1000 } : tilt
        for (const [rotate, axis, sign] of [[cell.rotateY, lean.x, 1], [cell.rotateX, lean.y, -1]] as const) {
          rotate.stop()
          attachFollow(rotate, rotate.get(), spring)
          axis.on('change', (v) => rotate.set(stillRef.current ? 0 : clampTilt(v * 9 * sign)))
        }
      }
      dragRef.current = {
        id,
        mode: 'pointer',
        pointerId,
        grabX: p.x - (rect.x + cell.x.get()),
        grabY: p.y - (rect.y + cell.y.get()),
        lastX: clientX,
        lastY: clientY,
        lastT: performance.now(),
        skipId: null,
        snapshot: itemsRef.current,
        changed: false,
        abort,
        lean,
      }
      raise(cell, true)
      setLiftedId(id)
      const { position, total } = positionOf(id)
      announce(latestRef.current.words.liftedPointer(titleOf(id), position, total))
      if (latestRef.current.bridge) {
        latestRef.current.bridge.emit({ kind: 'start', source: 'pointer', tone: 'detent', label: titleOf(id) })
      } else {
        triggerFallbackHaptic(8)
      }

      window.addEventListener(
        'pointermove',
        (e: globalThis.PointerEvent) => {
          const drag = dragRef.current
          if (!drag || drag.mode !== 'pointer' || e.pointerId !== drag.pointerId) {
            return
          }
          const now = performance.now()
          // The velocity has faded since the last move; this one pulls it 35% of the way to its own.
          const kept = leanLeft(now - drag.lastT) * 0.65
          const dt = Math.max(1, now - drag.lastT)
          lean.vx = lean.vx * kept + ((e.clientX - drag.lastX) / dt) * 0.35
          lean.vy = lean.vy * kept + ((e.clientY - drag.lastY) / dt) * 0.35
          if (!stillRef.current) {
            // The lean shows it and fades from here until the next move, each frame before the tilt that follows it.
            const fade = { duration: 0.6 * motionFeel().pace, ease: leanFade, driver: fadeFirst }
            lean.x.jump(lean.vx)
            lean.y.jump(lean.vy)
            animateSingleValue(lean.x, 0, fade)
            animateSingleValue(lean.y, 0, fade)
          }
          drag.lastX = e.clientX
          drag.lastY = e.clientY
          drag.lastT = now
          placeDragged()
          const pt = toGrid(e.clientX, e.clientY)
          hitTest(pt.x, pt.y)
        },
        { signal },
      )
      window.addEventListener(
        'pointerup',
        (e: globalThis.PointerEvent) => {
          if (e.pointerId === dragRef.current?.pointerId) {
            endDrag(false)
          }
        },
        { signal },
      )
      window.addEventListener(
        'pointercancel',
        (e: globalThis.PointerEvent) => {
          if (e.pointerId === dragRef.current?.pointerId) {
            endDrag(true)
          }
        },
        { signal },
      )
      window.addEventListener(
        'keydown',
        (e: globalThis.KeyboardEvent) => {
          if (e.key === 'Escape' && dragRef.current) {
            e.preventDefault()
            e.stopPropagation()
            endDrag(true)
          }
        },
        { capture: true, signal },
      )
      window.addEventListener('blur', () => endDrag(true), { signal })
    },
    [announce, cellMotion, endDrag, hitTest, placeDragged, positionOf, raise, titleOf, toGrid],
  )

  /* ------------------------------ long press ------------------------------ */

  const startPress = React.useCallback(
    (e: React.PointerEvent<HTMLLIElement>, id: string) => {
      if (e.isPrimary === false) {
        // A secondary touch (e.g. pinch-zoom) cancels any pending long-press immediately.
        cancelPress()
        return
      }
      const target = e.target as HTMLElement | null
      if (dragRef.current || resizeRef.current || e.button !== 0 || target?.closest(NO_PRESS_SELECTOR)) {
        return
      }
      cancelPress()
      const abort = new AbortController()
      const { signal } = abort
      pressRef.current = {
        id,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        abort,
        timer: window.setTimeout(() => {
          const press = pressRef.current
          cancelPress()
          if (press) {
            liftPointer(press.id, press.pointerId, press.x, press.y)
          }
        }, LONG_PRESS_MS),
      }
      window.addEventListener(
        'pointermove',
        (ev: globalThis.PointerEvent) => {
          const press = pressRef.current
          if (!press || ev.pointerId !== press.pointerId) {
            return
          }
          press.x = ev.clientX
          press.y = ev.clientY
          if (Math.hypot(ev.clientX - press.startX, ev.clientY - press.startY) > PRESS_SLOP) {
            cancelPress()
          }
        },
        { signal },
      )
      window.addEventListener(
        'pointerdown',
        (ev: globalThis.PointerEvent) => {
          const press = pressRef.current
          if (press && ev.pointerId !== press.pointerId) {
            cancelPress()
          }
        },
        { capture: true, signal },
      )
      const onEnd = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId === pressRef.current?.pointerId) {
          cancelPress()
        }
      }
      window.addEventListener('pointerup', onEnd, { signal })
      window.addEventListener('pointercancel', onEnd, { signal })
      window.addEventListener('blur', cancelPress, { signal })
    },
    [cancelPress, liftPointer],
  )

  const isTouchPress = React.useCallback(
    (id: string) => pressRef.current?.id === id && pressRef.current.pointerType === 'touch',
    [],
  )

  // A non-passive touchmove listener stops the page scrolling while a cell is
  // held or resized. Until the long press fires, touch scrolling is left alone.
  React.useEffect(() => {
    const grid = gridRef.current
    if (!grid) {
      return
    }
    const block = (e: TouchEvent) => {
      if (dragRef.current?.mode === 'pointer' || resizeRef.current) {
        e.preventDefault()
      }
    }
    grid.addEventListener('touchmove', block, { passive: false })
    return () => grid.removeEventListener('touchmove', block)
  }, [])

  /* -------------------------------- resize -------------------------------- */

  const applySpan = React.useCallback(
    (id: string, span: number, source: 'pointer' | 'keyboard') => {
      const list = itemsRef.current
      const entry = list.find((c) => c.id === id)
      if (!entry) {
        return false
      }
      const nextSpan = clampSpan(span)
      if (resolveWidgetSpan(entry) === nextSpan) {
        return false
      }
      const nextSize = sizeForSpan(nextSpan, false)
      commit(
        list.map((c) => (c.id === id ? ({ ...c, span: nextSpan, size: nextSize } as Item) : c)),
        id,
      )
      const isNarrow = narrowRef.current
      const shown = isNarrow ? narrowSpan(nextSpan) : nextSpan
      const cols = isNarrow ? NARROW_COLUMNS : COLUMNS
      const shownSize = sizeForSpan(nextSpan, isNarrow)
      latestRef.current.bridge?.emit({ kind: 'detent', source, tone: 'detent', label: titleOf(id) })
      announce(latestRef.current.words.resized(titleOf(id), shown, cols, latestRef.current.words[shownSize]))
      return true
    },
    [announce, commit, titleOf],
  )

  const spanFromPointer = React.useCallback(
    (clientX: number, startX: number, startSpan: number) => {
      const grid = gridRef.current
      if (!grid) {
        return null
      }
      const isNarrow = narrowRef.current
      const cols = isNarrow ? NARROW_COLUMNS : COLUMNS
      const colW = (grid.clientWidth + GAP) / cols
      if (colW <= 0) {
        return null
      }
      const dir = isRtl() ? -1 : 1
      const steps = Math.round(((clientX - startX) * dir) / colW)
      if (!isNarrow) {
        return clampSpan(startSpan + steps)
      }
      const n = Math.max(1, Math.min(2, narrowSpan(startSpan) + steps))
      return n === 1 ? MIN_SPAN : Math.max(3, startSpan)
    },
    [isRtl],
  )

  const endResize = React.useCallback(
    (cancel: boolean) => {
      const resize = resizeRef.current
      if (!resize) {
        return
      }
      resize.abort.abort()
      resizeRef.current = null
      setResizingId(null)
      if (cancel && resize.changed) {
        commit(resize.snapshot, resize.id)
        const isNarrow = narrowRef.current
        const cols = isNarrow ? NARROW_COLUMNS : COLUMNS
        const shown = isNarrow ? narrowSpan(resize.startSpan) : resize.startSpan
        const size = sizeForSpan(resize.startSpan, isNarrow)
        announce(latestRef.current.words.resized(titleOf(resize.id), shown, cols, latestRef.current.words[size]))
      } else if (!cancel && resize.changed) {
        latestRef.current.bridge?.emit({ kind: 'commit', source: 'pointer', tone: 'commit', label: titleOf(resize.id) })
      }
    },
    [announce, commit, titleOf],
  )

  const startResize = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
      if (e.isPrimary === false || e.button !== 0 || dragRef.current || resizeRef.current) {
        return
      }
      e.preventDefault()
      cancelPress()
      const current = itemsRef.current.find((c) => c.id === id)
      const startSpan = current ? resolveWidgetSpan(current) : MIN_SPAN
      const abort = new AbortController()
      const { signal } = abort
      resizeRef.current = {
        id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startSpan,
        snapshot: itemsRef.current,
        changed: false,
        abort,
      }
      setResizingId(id)

      window.addEventListener(
        'pointermove',
        (ev: globalThis.PointerEvent) => {
          const resize = resizeRef.current
          if (!resize || ev.pointerId !== resize.pointerId) {
            return
          }
          const span = spanFromPointer(ev.clientX, resize.startX, resize.startSpan)
          if (span !== null && applySpan(resize.id, span, 'pointer')) {
            resize.changed = true
          }
        },
        { signal },
      )
      window.addEventListener(
        'pointerup',
        (ev: globalThis.PointerEvent) => {
          if (ev.pointerId === resizeRef.current?.pointerId) {
            endResize(false)
          }
        },
        { signal },
      )
      window.addEventListener(
        'pointercancel',
        (ev: globalThis.PointerEvent) => {
          if (ev.pointerId === resizeRef.current?.pointerId) {
            endResize(true)
          }
        },
        { signal },
      )
      window.addEventListener(
        'keydown',
        (ev: globalThis.KeyboardEvent) => {
          if (ev.key === 'Escape' && resizeRef.current) {
            ev.preventDefault()
            ev.stopPropagation()
            endResize(true)
          }
        },
        { capture: true, signal },
      )
      window.addEventListener('blur', () => endResize(true), { signal })
    },
    [applySpan, cancelPress, endResize, spanFromPointer],
  )

  const onResizeKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => {
      const entry = itemsRef.current.find((c) => c.id === id)
      const rtl = isRtl()
      let delta = 0
      if (e.key === 'ArrowUp' || (e.key === 'ArrowRight' && !rtl) || (e.key === 'ArrowLeft' && rtl)) {
        delta = 1
      } else if (e.key === 'ArrowDown' || (e.key === 'ArrowLeft' && !rtl) || (e.key === 'ArrowRight' && rtl)) {
        delta = -1
      }
      if (!entry || delta === 0) {
        return
      }
      e.preventDefault()
      const currentSpan = resolveWidgetSpan(entry)
      const span = narrowRef.current
        ? delta > 0
          ? Math.max(3, currentSpan)
          : MIN_SPAN
        : clampSpan(currentSpan + delta)
      applySpan(id, span, 'keyboard')
    },
    [applySpan, isRtl],
  )

  /* ------------------------------- keyboard ------------------------------- */

  /** Index of the closest cell in the row above or below. */
  const verticalNeighbor = React.useCallback((id: string, up: boolean) => {
    const list = itemsRef.current
    const rects = rectsRef.current
    const cur = rects.get(id)
    let best = -1
    let bestDy = Number.POSITIVE_INFINITY
    let bestDx = Number.POSITIVE_INFINITY
    if (!cur) {
      return best
    }
    const cx = cur.x + cur.w / 2
    for (const [i, c] of list.entries()) {
      const r = rects.get(c.id)
      const inRow = r !== undefined && (up ? r.y + r.h <= cur.y + 1 : r.y >= cur.y + cur.h - 1)
      if (r && inRow) {
        const dy = Math.abs(r.y - cur.y)
        const dx = Math.abs(r.x + r.w / 2 - cx)
        if (dy < bestDy - 1 || (Math.abs(dy - bestDy) <= 1 && dx < bestDx)) {
          best = i
          bestDy = dy
          bestDx = dx
        }
      }
    }
    return best
  }, [])

  const neighborIndex = React.useCallback(
    (id: string, key: string) => {
      const list = itemsRef.current
      const index = list.findIndex((c) => c.id === id)
      const rtl = isRtl()
      if ((key === 'ArrowLeft' && !rtl) || (key === 'ArrowRight' && rtl)) {
        return Math.max(0, index - 1)
      }
      if ((key === 'ArrowRight' && !rtl) || (key === 'ArrowLeft' && rtl)) {
        return Math.min(list.length - 1, index + 1)
      }
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        const found = verticalNeighbor(id, key === 'ArrowUp')
        return found < 0 ? index : found
      }
      return null
    },
    [isRtl, verticalNeighbor],
  )

  const liftKeyboard = React.useCallback(
    (id: string) => {
      if (dragRef.current || resizeRef.current) {
        return
      }
      dragRef.current = {
        id,
        mode: 'keyboard',
        pointerId: -1,
        grabX: 0,
        grabY: 0,
        lastX: 0,
        lastY: 0,
        lastT: 0,
        skipId: null,
        snapshot: itemsRef.current,
        changed: false,
        abort: null,
        lean: null,
      }
      raise(cellMotion(id), true)
      setLiftedId(id)
      const { position, total } = positionOf(id)
      announce(latestRef.current.words.liftedKeyboard(titleOf(id), position, total))
    },
    [announce, cellMotion, positionOf, raise, titleOf],
  )

  const moveByKey = React.useCallback(
    (id: string, key: string) => {
      const to = neighborIndex(id, key)
      if (to === null) {
        return false
      }
      const list = itemsRef.current
      const from = list.findIndex((c) => c.id === id)
      if (to === from) {
        const { position, total } = positionOf(id)
        announce(latestRef.current.words.atPosition(titleOf(id), position, total))
        return true
      }
      reorderingRef.current = true
      if (dragRef.current) {
        dragRef.current.changed = true
      }
      commit(moveWidgetItem(list, from, to), id)
      latestRef.current.bridge?.emit({ kind: 'detent', source: 'keyboard', tone: 'detent', label: titleOf(id) })
      announce(latestRef.current.words.moved(titleOf(id), to + 1, list.length))
      return true
    },
    [announce, commit, neighborIndex, positionOf, titleOf],
  )

  const onGripKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, id: string) => {
      const drag = dragRef.current
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (drag?.id === id) {
          endDrag(false)
        } else if (!drag) {
          liftKeyboard(id)
        }
        return
      }
      if (drag?.id !== id || drag.mode !== 'keyboard') {
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        reorderingRef.current = true
        endDrag(true)
        return
      }
      if (moveByKey(id, e.key)) {
        e.preventDefault()
      }
    },
    [endDrag, liftKeyboard, moveByKey],
  )

  const onGripBlur = React.useCallback(
    (id: string) => {
      const drag = dragRef.current
      if (drag?.mode === 'keyboard' && drag.id === id && !reorderingRef.current) {
        endDrag(false)
      }
    },
    [endDrag],
  )

  const onGripPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
      if (e.isPrimary !== false && e.button === 0) {
        e.preventDefault()
        cancelPress()
        liftPointer(id, e.pointerId, e.clientX, e.clientY)
      }
    },
    [cancelPress, liftPointer],
  )

  const onPointChange = React.useCallback((id: string, on: boolean) => {
    setPointedId((prev) => {
      if (on) return id
      return prev === id ? null : prev
    })
  }, [])

  const registerCell = React.useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) {
      elsRef.current.set(id, el)
    } else {
      elsRef.current.delete(id)
    }
  }, [])

  const registerGrip = React.useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) {
      gripsRef.current.set(id, el)
    } else {
      gripsRef.current.delete(id)
    }
  }, [])

  // Clean up timers, listeners and running springs on unmount without calling setState.
  React.useEffect(
    () => () => {
      cancelPress()
      abortDragSilent()
      abortResizeSilent()
      cellsRef.current.forEach((cell) => Object.values(cell).forEach((value: MotionValue<number>) => value.stop()))
    },
    [abortDragSilent, abortResizeSilent, cancelPress],
  )

  const showSlots = editable && (liftedId !== null || resizingId !== null)
  React.useLayoutEffect(() => {
    const grid = gridRef.current
    if (!(showSlots && grid)) {
      setSlotRows(0)
      return
    }
    const raw = Math.round((grid.offsetHeight + GAP) / (rowHeight + GAP))
    setSlotRows(Math.min(MAX_SLOT_ROWS, Math.max(1, raw)))
  }, [showSlots, layoutKey, narrow, rowHeight])

  return {
    wrapRef,
    gridRef,
    narrow,
    liftedId,
    activeId: editable ? (liftedId ?? resizingId ?? pointedId) : null,
    showSlots,
    slotRows,
    columnCount: narrow ? NARROW_COLUMNS : COLUMNS,
    message,
    reduceMotion,
    crossfadeSec,
    crossfadeEase,
    cellMotion,
    registerCell,
    registerGrip,
    onPointChange,
    isTouchPress,
    startPress,
    onGripPointerDown,
    onGripKeyDown,
    onGripBlur,
    startResize,
    onResizeKeyDown,
  }
}
