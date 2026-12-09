// Gesture, physics, resize, keyboard and lifecycle controller hook for WidgetGrid.
// Adapted from Kokonut UI Widget Grid 3.0.0 (MIT, https://kokonutui.com/r/bento-grid.json), credited in THIRD_PARTY.md.
import * as React from 'react'
import { useInteractionBridge } from '../internal/interaction'
import { motionCurve, motionFeel, motionSettings, moveMs, onMotionChange, useMotionAllowed } from '../internal/motion'
import { effectPlays } from '../internal/motion-registry'
import {
  COLUMNS,
  GAP,
  GridEngine,
  LONG_PRESS_MS,
  MAX_SLOT_ROWS,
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

function useGridMotion(animated?: boolean) {
  const moving = useMotionAllowed(animated)
  const snapshot = React.useSyncExternalStore(
    onMotionChange,
    () => {
      const ms = moving ? moveMs('reorder') : 0
      const { ease, pace } = motionFeel()
      return `${ms}|${ease}|${pace}`
    },
    () => '0|fluent|1',
  )
  const [msStr, , paceStr] = snapshot.split('|')
  const durationMs = Number(msStr) || 0
  const pace = Number(paceStr) || 1
  return { durationMs, pace, ease: motionCurve('move') }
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
  const { durationMs, pace, ease: crossfadeEase } = useGridMotion(animated)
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
  const engineRef = React.useRef<GridEngine | null>(null)
  if (!engineRef.current) {
    engineRef.current = new GridEngine()
  }
  const engine = engineRef.current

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
    for (const [id, el] of engine.els) {
      next.set(id, {
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
      })
    }
    rectsRef.current = next
    return next
  }, [engine])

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
    const b = engine.body(drag.id)
    b.ox = p.x - drag.grabX - rect.x
    b.oy = p.y - drag.grabY - rect.y
    engine.write(drag.id, b)
    engine.kick()
  }, [engine, toGrid])

  /** FLIP: start every moved cell where it was drawn, then spring it home. */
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
        const b = engine.body(id)
        const moved = Math.abs(p.x - n.x) > 0.5 || Math.abs(p.y - n.y) > 0.5 || p.w !== n.w
        b.ox += p.x - n.x
        b.oy += p.y - n.y
        b.sx = (p.w * b.sx) / n.w
        b.sy = (p.h * b.sy) / n.h
        if (moved && id !== movedId && staggerOn) {
          // Nearer neighbours leave first, so the shuffle ripples outward.
          const dist = Math.hypot(n.x + n.w / 2 - cx, n.y + n.h / 2 - cy)
          b.hold = Math.min(0.1, dist * 0.000_16)
        }
        engine.write(id, b)
      }
      engine.kick()
    },
    [engine],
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
    dragRef.current = null
    engine.resetBody(drag.id)
  }, [engine])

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
    engine.pace = pace
    engine.reduced = reduceMotion
    if (reduceMotion && !prevReducedRef.current) {
      engine.snapAll()
    }
    prevReducedRef.current = reduceMotion
  }, [engine, pace, reduceMotion])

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

    engine.prune(activeIds)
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
  }, [syncedItems, layoutKey, narrow, editable, engine, measure, flip, placeDragged, cancelPress, abortDragSilent, abortResizeSilent])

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
      const b = engine.body(drag.id)
      if (drag.mode === 'pointer' && !cancel) {
        // Carry some of the throw into the settle spring on deliberate drops.
        b.vx = b.pvx * 400
        b.vy = b.pvy * 400
      } else {
        b.vx = 0
        b.vy = 0
      }
      b.pinned = false
      b.liftTarget = 0
      dragRef.current = null
      if (cancel && drag.changed) {
        commit(drag.snapshot, drag.id)
      }
      engine.kick()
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
    [announce, commit, engine, positionOf, titleOf],
  )

  const liftPointer = React.useCallback(
    (id: string, pointerId: number, clientX: number, clientY: number) => {
      const rect = rectsRef.current.get(id)
      if (!rect || dragRef.current || resizeRef.current) {
        return
      }
      const abort = new AbortController()
      const { signal } = abort
      const b = engine.body(id)
      const p = toGrid(clientX, clientY)
      dragRef.current = {
        id,
        mode: 'pointer',
        pointerId,
        grabX: p.x - (rect.x + b.ox),
        grabY: p.y - (rect.y + b.oy),
        lastX: clientX,
        lastY: clientY,
        lastT: performance.now(),
        skipId: null,
        snapshot: itemsRef.current,
        changed: false,
        abort,
      }
      Object.assign(b, { pinned: true, hold: 0, vx: 0, vy: 0, pvx: 0, pvy: 0 })
      b.liftTarget = 1
      engine.kick()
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
          const dt = Math.max(1, now - drag.lastT)
          const body = engine.body(drag.id)
          body.pvx += ((e.clientX - drag.lastX) / dt - body.pvx) * 0.35
          body.pvy += ((e.clientY - drag.lastY) / dt - body.pvy) * 0.35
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
    [announce, endDrag, engine, hitTest, placeDragged, positionOf, titleOf, toGrid],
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
      }
      engine.body(id).liftTarget = 1
      engine.kick()
      setLiftedId(id)
      const { position, total } = positionOf(id)
      announce(latestRef.current.words.liftedKeyboard(titleOf(id), position, total))
    },
    [announce, engine, positionOf, titleOf],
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

  const registerCell = React.useCallback(
    (id: string, el: HTMLLIElement | null) => {
      if (el) {
        engine.els.set(id, el)
      } else {
        engine.els.delete(id)
      }
    },
    [engine],
  )

  const registerGrip = React.useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) {
      gripsRef.current.set(id, el)
    } else {
      gripsRef.current.delete(id)
    }
  }, [])

  // Clean up timers, listeners and the rAF loop on unmount without calling setState.
  React.useEffect(
    () => () => {
      cancelPress()
      abortDragSilent()
      abortResizeSilent()
      engine.stop()
    },
    [abortDragSilent, abortResizeSilent, cancelPress, engine],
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
