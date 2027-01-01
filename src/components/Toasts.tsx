// SmoothUI (MIT) toast 4.0.0 — adapted for @acaprino/sigrid (https://smoothui.dev/r/base-nova/toast.json)
//
// From SmoothUI the surface of a notice is left: the dark card (the ink, with the paper as its text, as in the approved
// preview), with the text, the action and the close button on one row, the quick choices on a second one, styled on
// Sigrid's tokens (l3 corners, lg elevation, 16px side padding, semibold action and outline keys). Everything it does
// rests on Ark UI's Toast (`@ark-ui/react/toast`): a
// toaster store, the `Toaster` region and one toast machine per notice (its time, its leaving). What Ark gives and what
// stays ours:
// - Ark: the region (Alt+T moves focus to it, Ark's own key; in an `AppShell` F6 reaches it in the round of the frame), the life of a notice (its timer, the "dismissing" phase that keeps it in
//   the DOM while it leaves, `removeDelay`), the root and title parts, and the region as a branch of Ark's dismissable
//   layers (a click on a notice is not "outside" an Ark popover).
// - Ours: the list is the caller's (`items`); an effect carries it into the store (adds the new ones, closes the removed
//   ones). The column: at most `COLUMN_MAX` notices one above the other, all readable, the newest at the bottom; one
//   more pushes the oldest out from the top (Ark's `max` would keep the new one waiting instead) and the others move
//   up one place. Ark's own layouts are not used (`overlap` off): its places follow its own list, which still holds a
//   notice while it leaves, so the others would wait for it to be gone before closing the gap.
// - the region is `role="status"` and announces added notices and text updates such as a failure on an existing Undo;
//   a notice is not a `status`
//   with `tabIndex=0` of its own: no extra Tab stop per notice;
// - the time is Ark's, but it starts over: while the pointer is on the column or focus is inside it no notice counts
//   down (`duration` Infinity), and when it is left each one is rearmed from the start; a notice with a `deadline` is the
//   exception: its limit is set outside the page, so its time is the clock's and neither waits nor starts over;
// - a timed notice draws its time as a bar along its foot and, in its last five seconds, as a number beside the close
//   button, whose room is kept from the start; held, the bar waits whole and the number is not drawn;
// - a notice with `details` lists them under its text while the mouse rests on the column, or from its arrow;
// - a pile (`stack-*`) opens when the mouse has rested on it for `STACK_REST_MS`, not when it only crosses it, or from
//   its count: a button above the pile's upper edge, out of every notice, so a notice is as tall in front as in the
//   open list. A front notice covered by one that arrives stays drawn until the new one is in;
// - Esc does not close a notice on its own: only `durationMs` (which calls `onDismiss`), a notice past `COLUMN_MAX` or the caller.
// - the column floats in the layer of the overlays (`OverlayPortal`), not inside the page: a modal window hides the page
//   from assistive technology and leaves a live region of that layer alone, so a notice told while it is open is read.
// Motion: with `animated` the notices move with the list transition (`NOTICES` in `motion-impl`); without it, or with
// prefers-reduced-motion, the same places are plain styles and nothing moves.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefCallback } from 'react'
import { Toast, Toaster, createToaster, useToastContext } from '@ark-ui/react/toast'
import { Button } from '../primitives/button'
import { isBackEscape, TOASTS_ATTR, TOASTS_LAYER, TOASTS_ROOM_VAR } from '../internal/overlay'
import { OverlayPortal } from '../internal/portal'
import { useNoticePortalContainer } from '../internal/portal-container'
import { usePinchCancel } from '../internal/gesture-target'
import { moveMs, useMotion, useMotionFeel, useMotionSettings } from '../internal/motion'
import { rubberBand } from '../internal/motion-registry'
import { WritingDirectionProvider } from '../internal/direction'
import { cn } from '../lib/utils'
import { KEY_CAP } from '../primitives/kbd'
import { useWords } from '../words'
import { Icon } from '../icons'
import { FOCUS_RING } from '../lib/focus'

/** An extra action on a notice (a quick choice after a gesture): `pressed` marks it as already chosen. */
export type ToastAction = { id: string; label: string; ariaLabel?: string | undefined; pressed?: boolean | undefined; onClick: () => void }

export type ToastItem = {
  id: string
  text: string
  /** «Undo». `hint` is the key that does the same thing right now (for example «Z»): it is shown next to the button. */
  undo?: { label?: string; hint?: string | undefined; onClick: () => void }
  /** Quick choices, on a second row: groups of buttons (each group has a name for screen readers). */
  actions?: { label: string; items: ToastAction[] }[] | undefined
  /**
   * `error`: something failed and the user has to know. It never counts down (`durationMs` does not apply to it), it
   * shows no seconds, and newer notices push the others out before it: it stays until it is closed (the «×», with
   * `onDismiss`) or the caller removes it. A mark before the text says what it is (Sigrid's `error` icon, the one look
   * of a failure), and screen readers hear «Error». A failure the page shows until its cause is gone is a `Note`
   * with `tone="error"`, not a toast.
   */
  kind?: 'error' | undefined
  /**
   * The moment the notice ends by itself, in milliseconds as `Date.now()` gives them: for what something outside the
   * page closes at a fixed time, such as an «Undo» that a server honours for five seconds. The seconds shown count down
   * to that moment and `onDismiss` is called when it comes. Unlike `durationMs`, this time is not the column's to
   * give: it does not wait while the pointer or focus holds the column, and it never starts over, because the limit
   * would pass all the same and the number would no longer be true. It needs `onDismiss` and does not apply to an
   * `error`. A notice without it keeps the column's `durationMs`.
   */
  deadline?: number | undefined
  /**
   * What the notice stands for, one line each: the subjects of the forty messages one «Archived: 40 messages» speaks
   * of. They are listed under its text while the mouse rests on the notice, or from the arrow beside its buttons
   * (keyboard, touch and screen readers): `DETAILS_ROWS` of them show, the others scroll. The notice is still one, and
   * its «Undo» takes them all back. A line with an `undo` of its own has a button that takes back that one alone: the
   * caller then gives the notice without it.
   */
  details?: readonly ToastDetail[] | undefined
}

/** A line of a notice's `details`: its words, or the words with an «Undo» for that one thing (`id` names it among the others). */
export type ToastDetail = string | { id: string; text: string; undo?: { label?: string; onClick: () => void } | undefined }

export type ToastsProps = {
  /** The notices, oldest first. The column shows the `max` newest: one more pushes the oldest out (and calls `onDismiss`). */
  items: ToastItem[]
  /** How many the column holds, up to `COLUMN_MAX` (ten, R12 of the toolkit's rules, 2026-11-20). */
  max?: number | undefined
  /** `column` shows the notices in a list. `stack-up` peeks above, `stack-down` peeks below, and `stack-flat` uses full-width edges. Rest the pointer on the pile, or press the count above it, to show the list. */
  variant?: 'column' | 'stack-up' | 'stack-down' | 'stack-flat' | undefined
  /** In the page flow instead of fixed at the bottom: for documentation and previews. */
  inline?: boolean
  /**
   * After how many milliseconds a notice calls `onDismiss`. Without it (or without `onDismiss`) the notices stay until the
   * caller removes them, as before. With the pointer on the column or focus inside it the time is suspended; when it is
   * left the time starts over.
   */
  durationMs?: number | undefined
  /** Called once per notice when `durationMs` runs out, or when newer notices push it out of the column: the caller removes it from `items`. */
  onDismiss?: ((id: string) => void) | undefined
  /** The column moves: a notice enters and leaves, the others slide into place (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

type Motion = ReturnType<typeof useMotion>
type Variant = NonNullable<ToastsProps['variant']>

/**
 * The focus ring inside a notice: the toast's own text colour, since the accent of the ring would not reach 3:1 on the
 * dark surface (R8 asks for 3:1 first; the paper on the ink is far above it).
 */
const ON_TOAST_FOCUS = 'focus-visible:outline-paper'
const TOAST_GHOST = 'text-paper hover:bg-paper/15 hover:text-paper active:bg-paper/25 active:text-paper'
const TOAST_ACTION_LABEL = 'h-auto min-h-(--control-xs) max-w-full whitespace-normal wrap-anywhere'
/**
 * The count of a pile, above its upper edge at the end side: the notice's own surface and shadow, solid under the
 * pointer as well (it stands over the page, not on a notice). The strip under it joins it to the pile, so the pointer
 * going from one to the other never leaves the pile.
 */
const STACK_HANDLE = "pointer-events-auto absolute end-0 bottom-0 flex after:absolute after:inset-x-0 after:top-full after:h-1 after:content-['']"
const STACK_TOGGLE = 'bg-ink text-paper shadow-lg hover:bg-[color-mix(in_oklab,var(--color-ink)_85%,var(--color-paper))] hover:text-paper active:bg-[color-mix(in_oklab,var(--color-ink)_75%,var(--color-paper))] active:text-paper aria-expanded:bg-ink aria-expanded:text-paper'

/** Horizontal travel (px) before a toast swipe commits dismissal. */
const TOAST_SWIPE_THRESHOLD_PX = 72
const TOAST_SWIPE_SLOP_PX = 8

/** Over every notice of the column, whose own layers go up to `COLUMN_MAX`. */
const STACK_HANDLE_STYLE = { zIndex: 11 } as const

/** The most notices the column holds (R12 of the toolkit's rules, 2026-11-20: ten): one more pushes the oldest out from the top. */
const COLUMN_MAX = 10
/** The space between two notices of the column, in px. */
const GAP = 8
/** The two visible edges represent the older notices while the stack is collapsed. */
const STACK_LAYERS = 2
/** How long a mouse rests on a pile before it opens, in ms: a pointer that only crosses it on its way never opens it. */
const STACK_REST_MS = 150
/** The room between the pile's upper edge and its count, in px. */
const HANDLE_GAP = 4
/** The lines of `details` a notice shows at once (five, the most a glance takes in): the others scroll. */
const DETAILS_ROWS = 'max-h-[calc(5*var(--control-xs)+1rem)]'
/** The seconds of a notice are shown from this many down: before, its bar alone tells the time. */
const LAST_SECONDS = 5

/** The place of a notice in the column: 0 is the newest, at the bottom; `y` is how far up it sits, in px (negative). */
type Spot = { index: number; y: number; covered: boolean }

/** The count of a pile's older notices, the button that opens and closes it: above the pile's upper edge, `y` px up. */
type Disclosure = { older: number; expanded: boolean; y: number; toggle: () => void; ref: RefCallback<HTMLButtonElement> }

type ColumnState = {
  items: Map<string, ToastItem>
  spots: Map<string, Spot>
  /** The notices pushed out by newer ones (they leave from the top, not downwards). */
  pushed: Set<string>
  /** The pointer is on the column, or focus is inside it: no notice counts down. */
  paused: boolean
  /** The mouse has rested on the column: a notice lists its `details`. */
  rested: boolean
  armed: boolean
  durationMs: number | undefined
  motion: Motion
  disclosure: Disclosure | undefined
  /** True once the notices that were there at mount are in: from then on a new one enters animated. */
  settled: { current: boolean }
  /** The notices already shown: one of them drawn again (the column redrawn when Motion arrives) does not enter again. */
  shown: { current: Set<string> }
  close: ((id: string) => void) | undefined
  measured: (id: string, height: number | null) => void
  /** True once every notice shown has a measured height: their places are then the real ones. */
  sized: boolean
}

const ColumnContext = createContext<ColumnState | null>(null)

const toastRooms = new WeakMap<HTMLElement, Map<symbol, number>>()
function syncToastRoom(target: HTMLElement, token: symbol, room: number | null) {
  let entries = toastRooms.get(target)
  if (room === null) {
    entries?.delete(token)
  } else {
    if (!entries) {
      entries = new Map()
      toastRooms.set(target, entries)
    }
    entries.set(token, room)
  }
  if (!entries || entries.size === 0) {
    toastRooms.delete(target)
    target.style.removeProperty(TOASTS_ROOM_VAR)
    return
  }
  let maxRoom = 0
  for (const value of entries.values()) if (value > maxRoom) maxRoom = value
  // No notice, no property: what reads it falls back to 0px, and a property written on the root is a change to every
  // element of the page (so an app that shows no notice yet pays nothing for the stack at its start).
  const next = maxRoom > 0 ? `${maxRoom}px` : ''
  if (target.style.getPropertyValue(TOASTS_ROOM_VAR) === next) return
  if (next) target.style.setProperty(TOASTS_ROOM_VAR, next)
  else target.style.removeProperty(TOASTS_ROOM_VAR)
}

// What Ark writes on the region to place it (fixed, at the bottom, above everything) and to lay its notices out: here
// the place is given by classes (phone, desktop, `inline`) and the column by `Spot`.
const NO_ARK_PLACEMENT: CSSProperties = {
  position: undefined,
  zIndex: undefined,
  display: undefined,
  flexDirection: undefined,
  alignItems: undefined,
  pointerEvents: undefined,
  top: undefined,
  bottom: undefined,
  insetInlineStart: undefined,
  insetInlineEnd: undefined,
  ...({ '--gap': undefined, '--first-height': undefined, '--viewport-offset-left': undefined, '--viewport-offset-right': undefined, '--viewport-offset-top': undefined, '--viewport-offset-bottom': undefined } as CSSProperties),
}

/** What is left to a `deadline`, never below zero: in milliseconds, and in the whole seconds a notice shows. */
const msTo = (deadline: number) => Math.max(0, deadline - Date.now())
const secondsTo = (deadline: number) => Math.ceil(msTo(deadline) / 1000)

/** A notice of the column: Ark's toast root (without its `status` role and Tab stop), in its place. */
function Notice({ id }: { id: string }) {
  const column = useContext(ColumnContext)!
  const words = useWords()
  const toast = useToastContext()
  // What it showed last: a notice that leaves is no longer in `items`, but it stays in the DOM while it goes.
  const current = column.items.get(id)
  const kept = useRef(current)
  if (current) kept.current = current
  const item = kept.current
  const spot = column.spots.get(id)
  const last = useRef<Spot>(spot ?? { index: 0, y: 0, covered: false })
  // Covered by a notice that arrived on it, not by the pile closing: it stays drawn until the new one is in, so the
  // two never fade through each other and let the page show.
  const late = useRef(false)
  if (spot) {
    if (spot.covered !== last.current.covered) late.current = spot.covered && last.current.index === 0 && spot.index > 0
    last.current = spot
  }
  const [enter] = useState(() => column.settled.current && !column.shown.current.has(id))
  // Until the column knows the height of its notices, one that does not enter is put in its place, it does not glide
  // there: the heights are measured after the notices mount (later still if the styles arrive late), and what was
  // already on the page must not move when the page (or Motion) arrives.
  const [placed, setPlaced] = useState(false)
  useEffect(() => {
    if (column.sized) setPlaced(true)
  }, [column.sized])
  // Remembered until the caller drops it from its items (the column forgets it then), not until this card unmounts:
  // the column redrawn by Motion unmounts every card and mounts it again a moment later.
  useEffect(() => void column.shown.current.add(id), [column.shown, id])
  const why = useRef<'closed' | 'pushed'>('closed')
  const gone = !spot || !toast.visible
  if (gone && column.pushed.has(id)) why.current = 'pushed'
  const leaving = gone ? why.current : false
  const { index, y, covered } = last.current

  const { armed, durationMs, paused, motion, measured } = column
  // How much is left, in whole seconds: it is shown next to the close button in the last `LAST_SECONDS`, while the
  // time runs. Before, the bar alone tells it. While the column is held (pointer or focus) the time goes back to the
  // whole, like the real timer (which starts over when it is left): the bar is drawn whole and still, with no number.
  // A `deadline` is the notice's own time, kept outside the page: the seconds are read from the clock, so holding the
  // column neither stops them nor gives them back, and the bar runs from the moment the notice is drawn to that limit.
  const deadline = column.close && item?.kind !== 'error' ? item?.deadline : undefined
  const columnSeconds = armed && durationMs && item?.kind !== 'error' ? Math.ceil(durationMs / 1000) : 0
  const [left, setLeft] = useState(() => (deadline === undefined ? columnSeconds : secondsTo(deadline)))
  const [deadlineMs, setDeadlineMs] = useState(() => (deadline === undefined ? 0 : msTo(deadline)))
  const [barCycle, setBarCycle] = useState(0)
  const wasPaused = useRef(paused)
  useEffect(() => {
    if (deadline !== undefined) {
      setDeadlineMs(msTo(deadline))
      const read = () => setLeft(secondsTo(deadline))
      read()
      // Four readings a second: the number changes within a quarter of a second of the clock, whenever the notice was drawn.
      const tick = setInterval(read, 250)
      return () => clearInterval(tick)
    }
    // Held, the bar starts over and waits whole; left, it runs from there.
    if (!wasPaused.current && paused) setBarCycle((c) => c + 1)
    wasPaused.current = paused
    setLeft(columnSeconds)
    if (columnSeconds === 0 || paused) return
    const tick = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(tick)
  }, [columnSeconds, paused, deadline])
  // Whether the notice shows a time at all, the column's or its own.
  const timed = deadline !== undefined || columnSeconds > 0
  const barMs = deadline === undefined ? durationMs : deadlineMs
  const counting = timed && left > 0 && left <= LAST_SECONDS && (deadline !== undefined || !paused)

  // Horizontal swipe-to-dismiss when `onDismiss` is provided: tracks 1:1 to 72px with rubber-band past threshold.
  const [swipeX, setSwipeX] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const drag = useRef<{ id: number; startX: number; startY: number; locked: boolean; aborted: boolean; x: number } | null>(null)
  const canSwipe = Boolean(column.close) && leaving === false && !covered
  // The lines it stands for: listed while the mouse rests on the column, or as its arrow was last pressed.
  const [detailsPinned, setDetailsPinned] = useState<boolean | undefined>()
  const details = item?.details ?? []
  const detailsOpen = details.length > 0 && !covered && leaving === false && (detailsPinned ?? column.rested)
  const watchPinch = usePinchCancel()
  const cancelSwipe = () => {
    drag.current = null
    setSwiping(false)
    setSwipeX(0)
  }
  const swipeHandlers = canSwipe
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
          if (e.button !== 0 || e.isPrimary === false) return
          if ((e.target as Element | null)?.closest('button, a')) return
          watchPinch(e, cancelSwipe)
          drag.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, locked: false, aborted: false, x: 0 }
        },
        onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
          const s = drag.current
          if (!s || s.aborted || s.id !== e.pointerId) return
          const dx = e.clientX - s.startX
          const dy = e.clientY - s.startY
          if (!s.locked) {
            if (Math.abs(dy) > TOAST_SWIPE_SLOP_PX && Math.abs(dy) > Math.abs(dx)) {
              s.aborted = true
              return
            }
            if (Math.abs(dx) < TOAST_SWIPE_SLOP_PX) return
            s.locked = true
            setSwiping(true)
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              // Synthetic jsdom pointer events have no active pointer capture.
            }
          }
          const abs = Math.abs(dx)
          const clamped = rubberBand(abs, TOAST_SWIPE_THRESHOLD_PX, 160)
          const next = (dx >= 0 ? 1 : -1) * clamped
          s.x = next
          setSwipeX(next)
        },
        onPointerUp: (e: ReactPointerEvent<HTMLDivElement>) => {
          const s = drag.current
          if (!s || s.id !== e.pointerId) return
          drag.current = null
          if (s.locked) {
            try {
              if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
            } catch {
              // Ignore synthetic release errors.
            }
          }
          const dismissNow = Math.abs(s.x) >= TOAST_SWIPE_THRESHOLD_PX
          setSwiping(false)
          setSwipeX(0)
          if (dismissNow) column.close?.(id)
        },
        onPointerCancel: (e: ReactPointerEvent<HTMLDivElement>) => {
          const s = drag.current
          if (!s || s.id !== e.pointerId) return
          cancelSwipe()
        },
        onLostPointerCapture: (e: ReactPointerEvent<HTMLDivElement>) => {
          if (drag.current?.id === e.pointerId) cancelSwipe()
        },
      }
    : {}

  // Its height, for the places of the ones above it.
  const card = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const active = drag.current
    if (canSwipe || !active) return
    drag.current = null
    if (card.current?.hasPointerCapture?.(active.id)) card.current.releasePointerCapture(active.id)
    setSwiping(false)
    setSwipeX(0)
  }, [canSwipe])
  useLayoutEffect(() => {
    if (card.current) measured(id, card.current.offsetHeight)
  })
  useLayoutEffect(() => {
    const el = card.current
    const observer = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measured(id, el.offsetHeight)) : null
    if (el) observer?.observe(el)
    return () => {
      observer?.disconnect()
      measured(id, null)
    }
  }, [id, measured])

  if (!item) return null
  const out = leaving !== false
  const disclosure = out || index !== 0 ? undefined : column.disclosure
  const releasePointerFocus = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (column.disclosure && event.detail > 0) event.currentTarget.blur()
  }
  const ark = toast.getRootProps() as Record<string, unknown>
  const root = {
    // Ark's root, without `role="status"`, `aria-atomic`, `tabIndex=0` and its Esc handler: the notice is a piece of the
    // `status` region, not a region to reach with the Tab key, and Esc does not close it.
    id: ark['id'] as string,
    'data-scope': 'toast',
    'data-part': 'root',
    'data-state': toast.visible ? 'open' : 'closed',
    'data-index': index,
    'data-toast-id': id,
    // A notice that is leaving stays in the DOM for the animation: it must not be clickable (a double click on «Undo»
    // would run the inverse twice). `inert` removes pointer, keyboard and screen reader.
    inert: leaving !== false,
    'data-swiping': swiping ? '' : undefined,
    className: cn(
      'absolute inset-x-0 bottom-0 flex flex-col gap-2 rounded-lg bg-ink py-2 pe-2 ps-4 text-sm text-paper shadow-lg',
      // An exposed notice stays clickable when a modal turns the pointer off on the body.
      covered ? 'pointer-events-none' : 'pointer-events-auto',
      timed && 'overflow-hidden',
      canSwipe && 'touch-pan-y touch-pinch-zoom',
    ),
    ...swipeHandlers,
  }
  const swipeStyle: CSSProperties =
    swipeX !== 0
      ? { translate: `${swipeX}px 0`, opacity: Math.max(0.45, 1 - Math.abs(swipeX) / 220) }
      : {}
  const style: CSSProperties = { zIndex: COLUMN_MAX - index, ...swipeStyle }
  const body = (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 grow basis-32 items-center gap-3">
          {item.kind === 'error' ? (
            // The mark of an error: Sigrid's `error` icon, the circle with an X that marks a failure everywhere (a `Note`,
            // a progress, a step), in the toast's own text colour (no red on the inverted surface), and the word for
            // screen readers, read before the text.
            <>
              <span data-slot="toast-error" className="-ms-1 flex shrink-0">
                <Icon name="error" />
              </span>
              <span className="sr-only">{words.common.error}:</span>
            </>
          ) : null}
          <Toast.Title asChild>
            <span className="min-w-0 wrap-anywhere">{item.text}</span>
          </Toast.Title>
        </div>
        {item.undo || column.close || details.length > 0 ? (
          <div inert={covered} aria-hidden={covered || undefined} className="ms-auto flex max-w-full flex-wrap items-center justify-end gap-2">
            {item.undo ? (
              <Button
                variant="ghost"
                size="xs"
                className={cn('font-semibold', TOAST_GHOST, ON_TOAST_FOCUS, TOAST_ACTION_LABEL)}
                disabled={out}
                // The key is announced to screen readers as the button's shortcut, not as part of its name.
                aria-keyshortcuts={item.undo.hint}
                onClick={out ? undefined : (event) => {
                  releasePointerFocus(event)
                  item.undo?.onClick()
                }}
              >
                {item.undo.label ?? words.common.undo}
                {item.undo.hint ? (
                  // A key hint (R5): plain 12px text in the toast's own colour, only with a fine pointer and never on a phone
                  // (narrow with a finger first, as `ON_PHONE_HIDDEN`), even one that also has a pen: there is no key to press.
                  // The two conditions are written as where it shows, so no rule has to win over another. The cap of `Kbd`
                  // under a theme with boxed keys, its hairline in the toast's text colour (the hint is inside a button).
                  <kbd aria-hidden="true" data-slot="toast-hint" className={cn("hidden font-sans text-2xs leading-none font-medium pointer-fine:inline md:any-pointer-fine:inline", KEY_CAP)}>
                    {item.undo.hint}
                  </kbd>
                ) : null}
              </Button>
            ) : null}
            {details.length > 0 ? (
              <Button
                variant="ghost"
                size="icon-xs"
                data-toast-details-toggle=""
                aria-label={words.common.noticeDetails ?? words.common.notices}
                aria-expanded={detailsOpen}
                className={cn(TOAST_GHOST, ON_TOAST_FOCUS)}
                disabled={out}
                onClick={(event) => {
                  setDetailsPinned(!detailsOpen)
                  // As the other buttons of a notice: focus left by the pointer would hold the column's time.
                  if (event.detail > 0) event.currentTarget.blur()
                }}
              >
                <Icon name={detailsOpen ? 'chevronUp' : 'chevronDown'} aria-hidden="true" />
              </Button>
            ) : null}
            {column.close ? (
              <>
                {timed ? (
                  // For those who can see: how much is left, in the last seconds. Its room is kept from the start, so
                  // the buttons beside it never move. Screen readers do not hear it count down every second.
                  <span aria-hidden="true" data-slot="toast-timer" className="w-5 text-end text-xs text-paper tabular-nums">
                    {counting ? left : null}
                  </span>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={words.common.closeNotice(item.text)}
                  className={cn(TOAST_GHOST, ON_TOAST_FOCUS)}
                  disabled={out}
                  onClick={out ? undefined : (event) => {
                    releasePointerFocus(event)
                    column.close?.(id)
                  }}
                >
                  {/* The cross of the app's icon pack, as every other close of the toolkit: never a typed character. */}
                  <Icon name="close" aria-hidden="true" className="size-3.5" />
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      {detailsOpen ? (
        <ul data-slot="toast-details" className={cn('flex flex-col gap-1 overflow-y-auto overscroll-contain pb-1 text-xs text-paper', DETAILS_ROWS)}>
          {details.map((line, at) => {
            const text = typeof line === 'string' ? line : line.text
            const undo = typeof line === 'string' ? undefined : line.undo
            return (
              // A line of plain words is named by its place: the caller wrote them in its order, and two may say the same.
              <li key={typeof line === 'string' ? at : line.id} className="flex min-h-(--control-xs) shrink-0 items-center gap-2">
                <span className="min-w-0 grow truncate">{text}</span>
                {undo ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    aria-label={`${undo.label ?? words.common.undo}: ${text}`}
                    className={cn('shrink-0', TOAST_GHOST, ON_TOAST_FOCUS)}
                    disabled={out}
                    onClick={out ? undefined : (event) => {
                      releasePointerFocus(event)
                      undo.onClick()
                    }}
                  >
                    {undo.label ?? words.common.undo}
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
      {item.actions?.length ? (
        <div inert={covered} aria-hidden={covered || undefined} data-slot="toast-actions" className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-1">
          {item.actions.map((group) => (
            <div key={group.label} role="group" aria-label={group.label} className="flex max-w-full flex-wrap items-center gap-1 pointer-coarse:gap-2">
              {group.items.map((action) => (
                <Button
                  key={action.id}
                  variant="ghost"
                  size="xs"
                  aria-label={action.ariaLabel}
                  aria-pressed={action.pressed === true}
                  disabled={out}
                  onClick={
                    out
                      ? undefined
                      : (e) => {
                          action.onClick()
                          // A click with the pointer leaves focus on the button, and focus inside the column stops its
                          // time: the notices would never go away. From the keyboard (`detail` 0) focus stays, for the
                          // next choice.
                          if (e.detail > 0) e.currentTarget.blur()
                        }
                  }
                  className={cn('border border-paper/40', TOAST_GHOST, ON_TOAST_FOCUS, TOAST_ACTION_LABEL, action.pressed && 'bg-paper text-ink hover:bg-paper hover:text-ink active:bg-paper/90 active:text-ink')}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          ))}
        </div>
      ) : null}
      {/* The bar of a `deadline` keeps running under a held column, whose `data-paused` stops the others. */}
      {timed && barMs ? (
        <span
          key={deadline ?? barCycle}
          aria-hidden="true"
          data-slot="toast-progress"
          data-paused={(deadline === undefined && paused) || undefined}
          style={{ '--toast-duration': `${barMs}ms`, ...(deadline === undefined ? {} : { animationPlayState: 'running' }) } as CSSProperties}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-paper/35"
        />
      ) : null}
    </>
  )
  // The count of the older notices, the button that opens and closes the pile: above the pile's upper edge, out of
  // every notice, so a notice is as tall in front as in the open list and its buttons never give way to it. Written
  // before the front notice: Tab reaches it first, as the eye does.
  const toggle = disclosure ? (
    <Button
      ref={disclosure.ref}
      variant="ghost"
      size="xs"
      data-toast-stack-toggle=""
      aria-label={`${words.common.olderNotices ?? words.common.notices} (${disclosure.older})`}
      aria-expanded={disclosure.expanded}
      className={STACK_TOGGLE}
      onClick={(event) => {
        disclosure.toggle()
        if (disclosure.expanded) releasePointerFocus(event)
      }}
    >
      {disclosure.expanded ? <Icon name="chevronDown" /> : (
        <>
          <Icon name="layers" />
          <span aria-hidden="true">+{disclosure.older}</span>
        </>
      )}
    </Button>
  ) : null
  if (motion) {
    // The place above this one: where a pushed-out notice goes.
    const beyond = y - ((card.current?.offsetHeight ?? 0) + GAP)
    return (
      <>
        {disclosure ? <motion.NoticeStackHandle y={disclosure.y} style={STACK_HANDLE_STYLE} className={STACK_HANDLE}>{toggle}</motion.NoticeStackHandle> : null}
        <motion.NoticeCard {...root} ref={card} style={style} y={y} stack={column.disclosure !== undefined} covered={covered} late={late.current} enter={enter} still={!enter && !placed} leaving={leaving} beyond={beyond}>
          {body}
        </motion.NoticeCard>
      </>
    )
  }
  // Without animations a notice that leaves is gone at once, and the others are simply in their places.
  return (
    <>
      {disclosure ? <div style={{ ...STACK_HANDLE_STYLE, transform: `translateY(${disclosure.y}px)` }} className={STACK_HANDLE}>{toggle}</div> : null}
      <div {...root} ref={card} hidden={out} style={{ ...style, transform: y === 0 ? undefined : `translateY(${y}px)`, opacity: covered ? 0 : style.opacity }}>
        {body}
      </div>
    </>
  )
}

function Column({ items, max, variant, inline, durationMs, onDismiss, motion }: { items: ToastItem[]; max: number; variant: Variant; inline: boolean; durationMs: number | undefined; onDismiss: ((id: string) => void) | undefined; motion: Motion }) {
  const words = useWords()
  // Ark's toaster store, one per column. `pause` and `resume` are the region's (pointer or focus inside): Ark would resume
  // each notice with the time it had left, here the time starts over and is driven by `paused` below.
  const [store] = useState(() => ({ ...createToaster({ placement: 'bottom-end', overlap: false, max: Number.MAX_SAFE_INTEGER, gap: GAP, hotkey: ['altKey', 'KeyT'], removeDelay: 0 }), pause() {}, resume() {} }))
  // The latest `onDismiss`, without making it a dependency: a caller that passes a new one on every render
  // must not make the timer restart.
  const dismiss = useRef(onDismiss)
  useEffect(() => {
    dismiss.current = onDismiss
  })

  // The notices that are still in `items` but no longer in the column: their time ran out, or newer ones pushed them out.
  // They are not shown again (and do not expire a second time) until the caller removes them and gives them back.
  const [gone, setGone] = useState<ReadonlySet<string>>(() => new Set())
  const alive = items.filter((t) => !gone.has(t.id))
  // Over `max`, the oldest go: the plain notices first, an error only when nothing else is left to push out.
  // Keep the newest notice out of the plain-first eviction pass so a fresh notice is never dropped on arrival by a full stack of errors.
  const excess = Math.max(0, alive.length - max)
  const dropped = new Set<string>()
  const evictable = alive.slice(0, Math.max(0, alive.length - 1))
  for (const t of evictable) if (dropped.size < excess && t.kind !== 'error') dropped.add(t.id)
  for (const t of alive) if (dropped.size < excess) dropped.add(t.id)
  const shown = alive.filter((t) => !dropped.has(t.id))
  const over = alive.filter((t) => dropped.has(t.id))
  const pushedOut = useRef(new Set<string>())
  for (const t of over) pushedOut.current.add(t.id)
  // A caller that keeps the list short itself (the client holds three) removes the oldest as it adds a new one: for the
  // column that is the same thing, the oldest pushed out from the top, not a notice closed.
  const before = useRef<string[]>([])
  const now = shown.map((t) => t.id)
  const arrived = now.filter((id) => !before.current.includes(id)).length
  const pushed = new Set(pushedOut.current)
  if (arrived > 0 && before.current.length === max) for (const id of before.current.slice(0, arrived)) if (!now.includes(id)) pushed.add(id)
  const nowKey = JSON.stringify(now)
  useEffect(() => {
    before.current = JSON.parse(nowKey) as string[]
  }, [nowKey])
  const overKey = JSON.stringify(over.map((t) => t.id))
  const itemsKey = JSON.stringify(items.map((t) => t.id))
  useEffect(() => {
    const ids = JSON.parse(overKey) as string[]
    if (ids.length === 0) return
    setGone((prev) => new Set([...prev, ...ids]))
    for (const id of ids) dismiss.current?.(id)
  }, [overKey])
  useEffect(() => {
    const present = new Set(JSON.parse(itemsKey) as string[])
    for (const id of [...pushedOut.current]) if (!present.has(id)) pushedOut.current.delete(id)
    setGone((prev) => ([...prev].every((id) => present.has(id)) ? prev : new Set([...prev].filter((id) => present.has(id)))))
  }, [itemsKey])

  // No notice counts down while a mouse is on the column or focus is inside it (a finger does not hover: its tap
  // would hold the column until the next tap elsewhere).
  const region = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  // The mouse has rested on the pile: only then it opens. The time is held from the first moment, as before.
  const [rested, setRested] = useState(false)
  useEffect(() => {
    if (!hover) {
      setRested(false)
      return
    }
    const timer = setTimeout(() => setRested(true), STACK_REST_MS)
    return () => clearTimeout(timer)
  }, [hover])
  // The height of the pile's count and the room under it: the pile asks the page for that much more.
  const [handleRoom, setHandleRoom] = useState(0)
  const [focusedNotice, setFocusedNotice] = useState<string | null>(null)
  const [openOverride, setOpenOverride] = useState<boolean | undefined>()
  const disclosureButton = useRef<HTMLButtonElement>(null)
  const restoreDisclosureFocus = useRef(false)
  const registerDisclosure = useCallback<RefCallback<HTMLButtonElement>>((button) => {
    if (!button) return
    disclosureButton.current = button
    setHandleRoom(button.offsetHeight + HANDLE_GAP)
    if (restoreDisclosureFocus.current && button.ownerDocument.activeElement === button.ownerDocument.body) {
      button.focus({ preventScroll: true })
    }
    restoreDisclosureFocus.current = false
    return () => {
      restoreDisclosureFocus.current = button.ownerDocument.activeElement === button
      disclosureButton.current = null
    }
  }, [])
  const releaseFocus = useCallback(() => {
    setFocusedNotice(null)
    setOpenOverride((open) => open === true ? undefined : open)
  }, [])
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (typeof document === 'undefined') return
    const onVisibility = () => setHidden(document.hidden)
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  const frontId = shown[shown.length - 1]?.id
  const stacked = variant !== 'column'
  const hasOlder = stacked && shown.length > 1
  const focusedNoticeIsShown = shown.some((t) => t.id === focusedNotice)
  const focusInOlder = focusedNoticeIsShown && focusedNotice !== frontId
  const expanded = hasOlder && (focusInOlder || (openOverride ?? (hover && rested)))
  const paused = hover || focusedNotice !== null || hidden || expanded
  useEffect(() => {
    if (!hasOlder) setOpenOverride(undefined)
  }, [hasOlder])
  useLayoutEffect(() => {
    const el = region.current
    if (!el) return
    // Let the new front card receive disclosure focus. A single remaining card leaves focus on the region.
    if (!hasOlder && restoreDisclosureFocus.current) {
      restoreDisclosureFocus.current = false
      if (frontId !== undefined && el.ownerDocument.activeElement === el.ownerDocument.body) el.focus({ preventScroll: true })
    }
    if (focusedNotice === null || restoreDisclosureFocus.current) return
    const active = el.ownerDocument.activeElement
    if (!focusedNoticeIsShown && frontId !== undefined && (active === el.ownerDocument.body || el.contains(active))) {
      // Dismissing a focused notice leaves the next disclosure, or the region (always, in a column), within keyboard reach.
      if (hasOlder && !disclosureButton.current) restoreDisclosureFocus.current = true
      else (disclosureButton.current ?? el).focus()
    }
    if (!restoreDisclosureFocus.current && (el === el.ownerDocument.activeElement || !el.contains(el.ownerDocument.activeElement))) releaseFocus()
  }, [frontId, hasOlder, focusedNotice, focusedNoticeIsShown, releaseFocus])
  useEffect(() => {
    const view = region.current?.ownerDocument.defaultView
    if (!expanded || !view) return
    const onEscape = (event: KeyboardEvent) => {
      const el = region.current
      if (!el || event.key !== 'Escape' || event.defaultPrevented || event.isComposing || isBackEscape(event)) return
      event.preventDefault()
      if (el.contains(el.ownerDocument.activeElement)) {
        disclosureButton.current?.focus({ preventScroll: true })
      }
      setOpenOverride(false)
    }
    // While focus is elsewhere, a dialog or focused control gets Escape before a hovered stack.
    const onFocusedEscape = (event: KeyboardEvent) => {
      const el = region.current
      if (el?.contains(el.ownerDocument.activeElement)) onEscape(event)
    }
    view.addEventListener('keydown', onFocusedEscape, true)
    view.addEventListener('keydown', onEscape)
    return () => {
      view.removeEventListener('keydown', onFocusedEscape, true)
      view.removeEventListener('keydown', onEscape)
    }
  }, [expanded])

  // The heights of the notices, read by each one: the places of the ones above and the room of the column need them.
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map())
  const measured = useCallback((id: string, height: number | null) => {
    setHeights((prev) => {
      if (height === null ? !prev.has(id) : prev.get(id) === height) return prev
      const next = new Map(prev)
      if (height === null) next.delete(id)
      else next.set(id, height)
      return next
    })
    // A notice that goes away with focus inside it (its «Undo» pressed from the keyboard) does not always say so with a
    // `blur`: the column would stay held, and the others would never count down.
    if (height === null) queueMicrotask(() => {
      const el = region.current
      if (el && !restoreDisclosureFocus.current && (el === el.ownerDocument.activeElement || !el.contains(el.ownerDocument.activeElement))) releaseFocus()
    })
  }, [releaseFocus])

  // Keep the front notice still while expanding toward the space above it. A downward stack reserves its peeking edges below.
  const layers = hasOlder ? Math.min(shown.length - 1, STACK_LAYERS) : 0
  const peek = layers * GAP
  const foot = variant === 'stack-down' ? peek : 0
  const collapsed = hasOlder && !expanded
  const spots = new Map<string, Spot>()
  let height = 0
  ;[...shown].reverse().forEach((t, index) => {
    const covered = collapsed && index > 0
    spots.set(t.id, { index, y: -(covered ? 0 : height) - foot, covered })
    height += (heights.get(t.id) ?? 0) + GAP
  })
  // As tall as its notices and the gaps between them: the pointer crossing a gap is still on the column.
  const fullHeight = shown.length === 0 ? 0 : height - GAP + foot
  const compactHeight = hasOlder && frontId !== undefined ? (heights.get(frontId) ?? 0) + peek : fullHeight
  const tall = collapsed ? compactHeight : fullHeight

  const armed = durationMs !== undefined && durationMs > 0 && onDismiss !== undefined
  const leaveMs = motion ? moveMs('toast') : 0
  // What the store holds: the id of each notice given to it and still wanted, with the time it was last given.
  const made = useRef(new Map<string, string>())
  const settled = useRef(false)
  const shownOnce = useRef(new Set<string>())
  useEffect(() => {
    for (const id of shownOnce.current) if (!items.some((item) => item.id === id)) shownOnce.current.delete(id)
  })
  const later = useRef(new Set<ReturnType<typeof setTimeout>>())
  // An error has no time of its own: it never counts down.
  // A `deadline` is a time of the notice's own: the column neither holds it nor gives it back (it needs `onDismiss`, as `durationMs` does).
  const deadlines = onDismiss ? shown.flatMap((t) => (t.kind !== 'error' && t.deadline !== undefined ? [[t.id, t.deadline] as const] : [])) : []
  const wanted = { ids: shown.map((t) => t.id), errors: shown.filter((t) => t.kind === 'error').map((t) => t.id), deadlines, duration: armed && !paused && durationMs !== undefined ? durationMs : Infinity, leaveMs }
  const latest = useRef(wanted)
  const wantedKey = JSON.stringify([wanted.ids, wanted.errors, wanted.deadlines, wanted.duration === Infinity ? null : wanted.duration, wanted.leaveMs])
  useLayoutEffect(() => {
    latest.current = wanted
    let live = true
    // In a microtask: Ark's store renders each change at once (`flushSync`), which React refuses inside an effect.
    queueMicrotask(() => {
      if (!live) return
      const { ids, errors, duration: timed, leaveMs } = latest.current
      const limits = new Map(latest.current.deadlines)
      const want = new Set(ids)
      for (const id of [...made.current.keys()]) {
        if (want.has(id)) continue
        made.current.delete(id)
        if (leaveMs === 0) {
          store.remove(id)
          continue
        }
        store.dismiss(id)
        // Ark drops a "dismiss" that reaches a notice in the instant its time is being rearmed: it must not stay forever.
        const timer = setTimeout(() => {
          later.current.delete(timer)
          if (!made.current.has(id) && store.isVisible(id)) store.remove(id)
        }, leaveMs + 100)
        later.current.add(timer)
      }
      for (const id of ids) {
        const limit = limits.get(id)
        // Ark counts from the moment it is told: a limit is given as what is left to it now, and named by the limit
        // itself, so the column held or left does not arm it again. Never 0, which would read as no time given.
        const duration = errors.includes(id) ? Infinity : limit === undefined ? timed : Math.max(1, limit - Date.now())
        const time = limit === undefined ? `${duration}/${leaveMs}` : `until ${limit}/${leaveMs}`
        if (made.current.get(id) === time) continue
        if (made.current.has(id)) store.update(id, { duration, removeDelay: leaveMs })
        else {
          // The same id given back while the old notice is still leaving: the old one goes at once, this is a new one.
          if (store.isVisible(id)) store.remove(id)
          store.create({
            id,
            duration,
            removeDelay: leaveMs,
            // Ark closes a notice when its time runs out, or when this column closes it: only the first case is an `onDismiss`.
            onStatusChange: (change) => {
              if (change.status !== 'dismissing' || change.src !== 'timer' || !made.current.has(id)) return
              made.current.delete(id)
              setGone((prev) => new Set([...prev, id]))
              dismiss.current?.(id)
            },
          })
        }
        made.current.set(id, time)
      }
      settled.current = true
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey, store])
  useEffect(() => {
    const timers = later.current
    return () => timers.forEach(clearTimeout)
  }, [])

  // Sheets reserve the stack's resting footprint on the notice container (or page root), never leaking out of portals.
  const noticeContainer = useNoticePortalContainer()
  const [roomToken] = useState(() => Symbol('toasts-room'))
  const handle = hasOlder ? handleRoom : 0
  const room = compactHeight > 0 ? Math.ceil(compactHeight + handle) + 16 : 0
  useLayoutEffect(() => {
    if (inline) return
    const target = noticeContainer ?? region.current?.ownerDocument.documentElement ?? (typeof document === 'undefined' ? null : document.documentElement)
    if (!target) return
    syncToastRoom(target, roomToken, room)
    return () => syncToastRoom(target, roomToken, null)
  }, [inline, noticeContainer, room, roomToken])

  const byId = useMemo(() => new Map(items.map((t) => [t.id, t])), [items])
  const state: ColumnState = {
    items: byId, spots, pushed, paused, rested: hover && rested, armed, durationMs, motion, settled, shown: shownOnce,
    disclosure: hasOlder ? { older: shown.length - 1, expanded, y: -(tall + HANDLE_GAP), toggle: () => setOpenOverride(!expanded), ref: registerDisclosure } : undefined,
    close: onDismiss ? (id) => dismiss.current?.(id) : undefined,
    measured,
    sized: shown.every((t) => (heights.get(t.id) ?? 0) > 0),
  }
  const inlineFrame = inline && stacked
  const column = (
    <Toaster
      ref={region}
      toaster={store}
      role="status"
      aria-label={words.common.notices}
      aria-relevant="additions text"
      data-paused={paused || undefined}
      data-toast-stack={stacked ? variant : undefined}
      data-toast-layers={collapsed ? layers : undefined}
      {...{ [TOASTS_ATTR]: '' }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'touch' || (stacked && e.buttons !== 0)) return
        setHover(true)
        setOpenOverride((open) => open === false ? undefined : open)
      }}
      onPointerLeave={() => {
        setHover(false)
        setOpenOverride((open) => open === false ? undefined : open)
      }}
      onFocus={(e) => {
        // Focus on a control of a notice holds the time. Focus on the region itself does not: a click on the text of a
        // notice lands there (the region can take focus, for Alt+T and F6), and the column would stay held after the pointer left.
        // The pile's count stands for the front notice: focus on it holds the time and opens nothing.
        if (e.target !== e.currentTarget) setFocusedNotice(e.target.closest('[data-toast-id]')?.getAttribute('data-toast-id') ?? (e.target.closest('[data-toast-stack-toggle]') ? frontId ?? null : null))
        // Ark remembers what had focus before the region, to give focus back to it when the region is left. It takes
        // for it whatever focus came from, a button of another notice included, and then pulls focus back into the
        // column from wherever the user went. Its handler runs after this one, on the same event: without a
        // `relatedTarget` it remembers nothing, and focus simply goes where the user sends it.
        ;(e as { relatedTarget: EventTarget | null }).relatedTarget = null
      }}
      onBlur={(e) => {
        // Focus moving from one control to another of the column does not restart the time.
        if (!e.currentTarget.contains(e.relatedTarget)) releaseFocus()
        else if (e.relatedTarget === e.currentTarget) setFocusedNotice(null)
      }}
      style={{ ...NO_ARK_PLACEMENT, height: tall, '--toast-stack-step': `${GAP}px`, '--toast-stack-peek': `${peek}px` } as CSSProperties}
      className={cn(
        'pointer-events-auto max-w-96 rounded-lg',
        FOCUS_RING,
        // Not a control: in forced colours its resting outline would draw a line at the foot of a page without notices.
        'outline-none',
        inlineFrame && 'absolute inset-x-0 bottom-0 mx-auto w-full',
        inline && !inlineFrame && 'relative mx-auto my-4 w-full',
        !inline && 'relative w-full',
      )}
    >
      {(toast) => <Notice id={toast.id ?? ''} />}
    </Toaster>
  )
  // The column floats in the layer of the overlays, not inside the page: a modal window hides everything outside it
  // from assistive technology (Ark's `aria-hidden` on the page), but leaves a live region of that layer alone, so a
  // notice told while a dialog is open is still read. In flow (`inline`) it stays where it is written.
  const inPage = inlineFrame ? (
    // Previews reserve the expanded height so hovering never moves the front notice away from the pointer.
    <div className="relative my-4 w-full" style={{ height: Math.max(tall, fullHeight) + handle }}>{column}</div>
  ) : column
  const floating = inline ? null : (
    // Centred above the bottom bar on narrow screens, at the bottom right from md up. Reverse flow anchors the newest
    // notice at the foot and lets a column or a stack taller than the window scroll toward the older ones.
    <div className={cn(
      'pointer-events-none fixed bottom-[var(--toasts-foot,var(--bottom-bar-room,0px))] left-1/2 @container/notices flex max-h-[calc(100%-var(--toasts-foot,var(--bottom-bar-room,0px)))] w-full max-w-[26rem] -translate-x-1/2 flex-col md:right-0 md:left-auto md:translate-x-0',
      TOASTS_LAYER,
    )}>
      <div className={cn('flex min-h-0 flex-col-reverse overflow-x-hidden overflow-y-auto', !collapsed && 'overscroll-contain')}>
        {/* As wide as the frame (`cqw`), never as the scroller, which a classic scrollbar makes narrower: a text that
            wrapped for the bar would change the heights, the heights would take the bar away, and so on without an end.
            The bar takes the padding at the end. Clip the covered cards inside the scroller so its height follows the
            front card while collapsed. A pile keeps room over it for its count. */}
        <div className={cn('w-[100cqw] shrink-0 px-4 pb-4', stacked ? 'pt-[calc(1rem+0.25rem+var(--control-xs)+var(--safe-area-inset-top,0px))]' : 'pt-[calc(1rem+var(--safe-area-inset-top,0px))]', collapsed && 'overflow-clip')}>
          {column}
        </div>
      </div>
    </div>
  )
  const placed = inline ? inPage : <OverlayPortal kind="notice">{floating}</OverlayPortal>
  return <ColumnContext.Provider value={state}>{motion ? <motion.Notices>{placed}</motion.Notices> : placed}</ColumnContext.Provider>
}

/**
 * The notices: a column at the bottom right (in the middle on the phone), read by screen readers without interrupting.
 * At most `max` (ten by default). The optional stack variants keep the newest in front until the pointer rests on the
 * pile or its count is pressed.
 * With `durationMs` and `onDismiss` each timed notice shows a bar for its time, the seconds in its last five, and a «×»
 * to close it at once.
 */
export function Toasts({ items, max = COLUMN_MAX, variant = 'column', inline = false, durationMs, onDismiss, animated }: ToastsProps) {
  const motion = useMotion(animated)
  useMotionFeel()
  useMotionSettings(!!motion)
  // Notices can be rendered inside or beside AppShell and use the outer window's layer and direction.
  return (
    <WritingDirectionProvider>
      <Column items={items} max={Math.max(1, Math.min(max, COLUMN_MAX))} variant={variant} inline={inline} durationMs={durationMs} onDismiss={onDismiss} motion={motion} />
    </WritingDirectionProvider>
  )
}
