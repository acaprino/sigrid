// Edge-anchored sheet / drawer primitives: lg elevation in place of an inner border (R4), shared `BACKDROP` (the
// elevation's `drop` color at 40%, matching `Dialog`), and a 16px semibold title (R7, text sizes from the toolkit's
// tokens).
// Behaviour: Ark UI's Drawer (`@ark-ui/react/drawer`: Root, Trigger, Backdrop, Positioner, Content, Title, Description,
// CloseTrigger). The panel travels from its edge and back on the drawer movement, alongside the swipe transform.
import * as React from "react"
import { Drawer as SheetPrimitive, useDrawerContext } from "@ark-ui/react/drawer"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useWords } from "../words"
import { Button, QUIET_ICON } from "./button"
import { useMotionAllowed } from "../internal/motion"
import { useContainerExpand } from "../internal/container-expand"
import { useInteraction } from "../internal/interaction"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { BACKDROP, coverToastsFoot, inFloatingOverlay, inTitleBar, inToasts, keepToastsPressable, keepWindowOpen, leaveEscape } from "../internal/overlay"
import { useMergedRef } from "../lib/refs"
import { watchHeading } from "../internal/typography"
import { useScrollEdges } from "../internal/scroll-edges"
import { layerOrder, PresentOverlayPortal } from "../internal/portal"
import { usePortalContainer } from "../internal/portal-container"

type SheetSide = "top" | "right" | "bottom" | "left"

const SIDE_TO_SWIPE = { bottom: "down", left: "start", right: "end", top: "up" } as const satisfies Record<
  SheetSide,
  NonNullable<React.ComponentProps<typeof SheetPrimitive.Root>["swipeDirection"]>
>

const VIEWPORT_SIDE_CLASS: Record<SheetSide, string> = {
  bottom: "items-end justify-center",
  left: "items-stretch justify-start",
  right: "items-stretch justify-end",
  top: "items-start justify-center",
}

const POPUP_SIDE_CLASS: Record<SheetSide, string> = {
  // No border on the inner edge: the sheet is a raised surface and its lg shadow already draws the edge (R4).
  right: "h-full w-3/4",
  left: "h-full w-3/4",
  top: "h-auto w-full",
  bottom: "h-auto w-full",
}

/**
 * The widest a sheet at the side grows, from the `sm` width of the window up (under it, three quarters of the window):
 * `sm` 384px, a form of a few fields (the default); `md` 448px, a message being written beside the mail; `lg` 512px,
 * the width of a dialog. Steps of the scale, named with the toolkit's words for a size. A sheet at the top or the foot
 * is as wide as the window, whatever its width.
 */
export type SheetWidth = "sm" | "md" | "lg"
// Whole class names, so that Tailwind finds them in this file.
const SIDE_WIDTH_CLASS: Record<SheetWidth, string> = { sm: "@[40rem]/sheet:max-w-sm", md: "@[40rem]/sheet:max-w-md", lg: "@[40rem]/sheet:max-w-lg" }

type SheetContextValue = {
  setSide: (side: SheetSide) => void
  setInitialFocus: (next: React.RefObject<HTMLElement | null> | false | undefined) => void
  modal: boolean
  open: boolean
  surface?: React.RefObject<HTMLDivElement | null>
}

const SheetContext = React.createContext<SheetContextValue>({ setSide: () => {}, setInitialFocus: () => {}, modal: true, open: false })

/**
 * How a `SheetBar` takes the sheet's close button from the corner: calling it leaves the corner one out until the
 * function it gives back is called. Null where the sheet shows no close button (`showCloseButton={false}`) or outside
 * a `SheetContent`.
 */
const SheetCloseSlot = React.createContext<(() => () => void) | null>(null)

/** Why a sheet asks to close: the Esc key, a press outside it, or anything else (a close button, the code). */
export type SheetCloseReason = "escape" | "outside" | "other"

type SheetProps = Omit<React.ComponentProps<typeof SheetPrimitive.Root>, "onOpenChange" | "swipeDirection"> & {
  /** `reason` is told when it closes: an app that keeps a form in the sheet may answer a press outside differently from the Esc. */
  onOpenChange?: ((open: boolean, reason: SheetCloseReason) => void) | undefined
  /** Keep the sheet open on a press outside it (for a side panel that stays while clicking the page). */
  disablePointerDismissal?: boolean | undefined
  /**
   * Asked at each Esc, with its key event: false leaves the sheet open and the key to what has the focus and to the
   * app's commands (the `Inspector` beside the page answers it so, when the focus is not in it). Absent: Esc always
   * closes the sheet. Not asked for an Esc pressed in an overlay opened above the sheet (a dialog, a menu, a select's
   * list): that one closes alone; a field of the sheet whose list is open (`Combobox`) still asks it first. Android
   * Back asks it too: when it answers false and the sheet is modal or holds the focus, Back stays with the sheet and
   * does nothing, so the page beneath does not move.
   */
  closesOnEscape?: ((event: KeyboardEvent) => boolean) | undefined
}

/**
 * A modal sheet: focus trapped, Esc and a click outside close it, page scrolling is blocked. With `modal={false}` it
 * is a side panel beside the page: no backdrop, the focus is not trapped, the page scrolls and takes clicks, and Esc
 * or a click outside still close it (`disablePointerDismissal` keeps it open on a click outside).
 * A click on the notifications (which sit above, outside the sheet) or on the window's title bar does not close it,
 * and the notifications stay pressable while a modal sheet is open.
 */
function Sheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closesOnEscape,
  disablePointerDismissal = false,
  modal = true,
  onEscapeKeyDown,
  onPointerDownOutside,
  onFocusOutside,
  onRequestDismiss,
  onSnapPointChange,
  ...props
}: SheetProps) {
  const interaction = useInteraction()
  const [inner, setInner] = React.useState(defaultOpen)
  const open = openProp ?? inner
  const [side, setSide] = React.useState<SheetSide>("right")
  const [initialFocus, setInitialFocus] = React.useState<React.RefObject<HTMLElement | null> | false | undefined>(undefined)
  const reasonRef = React.useRef<SheetCloseReason>("other")
  const surface = React.useRef<HTMLDivElement>(null)
  const dragReleased = React.useRef(false)
  const latest = React.useRef({ closesOnEscape, onOpenChange, controlled: openProp !== undefined })
  React.useLayoutEffect(() => {
    latest.current = { closesOnEscape, onOpenChange, controlled: openProp !== undefined }
  }, [closesOnEscape, onOpenChange, openProp])
  const ctx = React.useMemo(() => ({ setSide, setInitialFocus, modal, open, surface }), [modal, open])

  React.useEffect(() => {
    if (!open) return
    const doc = surface.current?.ownerDocument ?? document
    let timer: ReturnType<typeof setTimeout> | undefined
    const release = (event: Event) => {
      if (event.type === "touchend" && (event as TouchEvent).touches.length !== 0) return
      if (!surface.current?.hasAttribute("data-dragging")) return
      dragReleased.current = true
      clearTimeout(timer)
      // Zag commits the snap during the release event or its microtasks.
      timer = setTimeout(() => { dragReleased.current = false }, 0)
    }
    doc.addEventListener("pointerup", release, true)
    doc.addEventListener("touchend", release, true)
    return () => {
      clearTimeout(timer)
      dragReleased.current = false
      doc.removeEventListener("pointerup", release, true)
      doc.removeEventListener("touchend", release, true)
    }
  }, [open])

  // A modal sheet turns presses off on the page under it, the notices drawn above it included: they stay pressable
  // (Undo, an update to accept), as under a `Dialog`.
  const portal = usePortalContainer()
  React.useEffect(() => {
    if (!open || !modal) return
    const owner = portal?.ownerDocument ?? document
    return keepToastsPressable(owner, portal)
  }, [open, modal, portal])

  const handlesEscape = closesOnEscape !== undefined
  // When `closesOnEscape` is given, handle Escape in capture phase on `window` (before Zag's document capture listener)
  // so a `true` answer closes the sheet with reason `"escape"`.
  React.useEffect(() => {
    if (!open || !latest.current.closesOnEscape) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      // A child gesture uses its first Escape to cancel, even with an explicit close policy.
      if (event.target instanceof Element && event.target.closest("[data-escape-own]")) return
      // An Esc pressed in an overlay opened above the sheet (a dialog, a menu, a select's list) is that overlay's: Zag
      // gives it to the top layer, and one Esc (or one Android Back) closes one layer. The hosts carry Zag's order.
      const layer = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-sigrid-portal="overlay"]') : null
      const own = surface.current?.closest<HTMLElement>('[data-sigrid-portal="overlay"]')
      if (layer && own && layer !== own && layerOrder(layer) > layerOrder(own)) return
      if (!latest.current.closesOnEscape?.(event)) return
      event.preventDefault()
      if (!latest.current.controlled) setInner(false)
      latest.current.onOpenChange?.(false, "escape")
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [open, handlesEscape])

  const initialFocusEl =
    initialFocus === false
      ? () => false as const
      : initialFocus && typeof initialFocus === "object"
        ? () => initialFocus.current
        : undefined

  return (
    <SheetContext.Provider value={ctx}>
      <SheetPrimitive.Root
        {...props}
        // A modal sheet is a window: a menu that closes under it does not take it along. A panel is not.
        onRequestDismiss={modal ? keepWindowOpen(onRequestDismiss) : onRequestDismiss}
        open={open}
        modal={modal}
        trapFocus={modal}
        preventScroll={modal}
        restoreFocus={false}
        lazyMount
        unmountOnExit
        immediate
        closeOnEscape={closesOnEscape === undefined}
        closeOnInteractOutside={!disablePointerDismissal}
        swipeDirection={SIDE_TO_SWIPE[side]}
        {...(initialFocusEl ? { initialFocusEl } : {})}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event)
          // Asked, and the answer was no (an answer yes closed the sheet in the listener above, and marked the key
          // handled): Ark marks the key handled all the same, so the app's commands are told it is theirs.
          if (closesOnEscape !== undefined && !event.defaultPrevented && !latest.current.closesOnEscape?.(event)) leaveEscape(event)
          if (closesOnEscape === undefined && !event.defaultPrevented) {
            reasonRef.current = "escape"
            // Zag dispatches `onOpenChange` in a microtask; clear only on the next macrotask if it did not close.
            setTimeout(() => {
              if (reasonRef.current === "escape") reasonRef.current = "other"
            }, 0)
          }
        }}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event)
          const target = event.detail.originalEvent.target
          if (inToasts(target) || inTitleBar(target) || inFloatingOverlay(target)) {
            event.preventDefault()
            return
          }
          if (!disablePointerDismissal && !event.defaultPrevented) {
            reasonRef.current = "outside"
            setTimeout(() => {
              if (reasonRef.current === "outside") reasonRef.current = "other"
            }, 0)
          }
        }}
        onFocusOutside={(event) => {
          onFocusOutside?.(event)
          // A sheet beside the page stays when focus moves to the page: Tab past its last control is not a dismiss.
          if (!modal) {
            event.preventDefault()
            return
          }
          const target = event.detail.originalEvent.target
          if (inToasts(target) || inTitleBar(target) || inFloatingOverlay(target)) {
            event.preventDefault()
          }
        }}
        onSnapPointChange={(details) => {
          if (open && dragReleased.current && details.snapPoint !== null) {
            dragReleased.current = false
            interaction.emit({ kind: "detent", source: "pointer", tone: "detent", label: "sheet.snap" })
          }
          onSnapPointChange?.(details)
        }}
        onOpenChange={(details) => {
          if (details.open === open) return
          const reason = details.open ? "other" : reasonRef.current
          reasonRef.current = "other"
          if (openProp === undefined) setInner(details.open)
          onOpenChange?.(details.open, reason)
        }}
      />
    </SheetContext.Provider>
  )
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  // As a child it stays the part it is (a `Button` keeps `data-slot="button"`, and with it the theme's button chrome).
  return <SheetPrimitive.Trigger {...(props.asChild ? {} : { 'data-slot': 'sheet-trigger' })} {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.CloseTrigger>) {
  return <SheetPrimitive.CloseTrigger data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Backdrop>) {
  return <SheetPrimitive.Backdrop data-slot="sheet-overlay" className={cn("pointer-events-auto fixed inset-0", BACKDROP, className)} {...props} />
}

type SheetContentProps = React.ComponentProps<typeof SheetPrimitive.Content> & {
  className?: string | undefined
  side?: SheetSide | undefined
  /** At the side (`left`, `right`): the widest it grows, `sm` 384px (the default), `md` 448px, `lg` 512px. Ignored at the top or the foot. */
  width?: SheetWidth | undefined
  /**
   * On a narrow window the sheet covers it all (a message being read, a file being looked at): it is then that
   * window's page, on the page's ground; from the `sm` width up it is a raised surface at the side, as wide as
   * `width` or the caller's own `max-w-*`.
   */
  cover?: boolean | undefined
  showCloseButton?: boolean | undefined
  /** Element to focus right away when the sheet mounts. */
  initialFocus?: React.RefObject<HTMLElement | null> | false | undefined
  /**
   * On closing, before the focus moves: `event.preventDefault()` says that the caller has already taken care of the
   * focus, and the sheet no longer touches it.
   */
  onCloseAutoFocus?: ((event: Event) => void) | undefined
  /** Animate opening and closing at the configured edge. Inherits the provider preference and respects reduced motion. */
  animated?: boolean | undefined
  /**
   * Opt-in shared-element expansion (`screen-expand`): pass the tapped card or button element and the sheet grows
   * directly from that element's visible geometry on Sigrid's calm spring.
   */
  origin?: HTMLElement | null | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
}

function SheetContent({
  className,
  style,
  children,
  side = "right",
  width = "sm",
  cover = false,
  showCloseButton = true,
  initialFocus,
  onCloseAutoFocus,
  animated,
  origin,
  tint,
  ref,
  ...props
}: SheetContentProps) {
  const { setSide, setInitialFocus, modal, open, surface } = React.useContext(SheetContext)
  const { open: showing, snapPoints } = useDrawerContext()
  const words = useWords()
  // A `SheetBar` in the sheet draws the close button at the end of its line: the corner then leaves it out.
  const [closeInBar, setCloseInBar] = React.useState(false)
  const takeClose = React.useCallback(() => {
    setCloseInBar(true)
    return () => setCloseInBar(false)
  }, [])
  React.useLayoutEffect(() => setSide(side), [setSide, side])
  // While it covers the whole of a narrow window it covers the frame's foot too: the notices stand on the window's
  // bottom, not on a bar that is out of sight (`--toasts-foot`). From 40rem up it is at the side and the bar shows.
  React.useLayoutEffect(() => {
    const view = typeof window === "undefined" ? undefined : window
    if (!cover || !modal || !open || !showing || !view?.matchMedia) return
    const narrow = view.matchMedia('(width < 40rem)')
    let release: (() => void) | undefined
    const read = () => {
      release?.()
      release = narrow.matches ? coverToastsFoot(view.document.documentElement) : undefined
    }
    read()
    narrow.addEventListener('change', read)
    return () => {
      narrow.removeEventListener('change', read)
      release?.()
    }
  }, [cover, modal, open, showing])
  React.useLayoutEffect(() => setInitialFocus(initialFocus), [setInitialFocus, initialFocus])
  const motion = useMotionAllowed(animated) ? "drawer" : undefined
  const latest = React.useRef({ onCloseAutoFocus, initialFocus, open })
  const popup = React.useRef<HTMLDivElement | null>(null)
  const before = React.useRef<Element | null>(null)
  const entered = React.useRef<Element | null>(null)
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const activeAtRender = open && typeof document !== "undefined" ? document.activeElement : null
  React.useLayoutEffect(() => {
    // Child autofocus may run during the commit. Keep the outside control captured before that focus moved.
    if (open && !latest.current.open && activeAtRender?.isConnected && !popup.current?.contains(activeAtRender) && activeAtRender !== activeAtRender.ownerDocument.body) {
      before.current = activeAtRender
    }
    latest.current = { onCloseAutoFocus, initialFocus, open }
  }, [onCloseAutoFocus, initialFocus, open, activeAtRender])

  React.useEffect(() => {
    return () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current)
    }
  }, [])

  const focusOnOpen = React.useCallback((el: HTMLDivElement | null) => {
    if (!el || entered.current === el) return
    entered.current = el
    const active = el.ownerDocument.activeElement
    if (!el.contains(active) && active !== el.ownerDocument.body) before.current = active
    const initial = latest.current.initialFocus
    if (initial && typeof initial === "object") initial.current?.focus()
  }, [])

  const register = React.useCallback(
    (el: HTMLDivElement | null) => {
      const prev = popup.current
      popup.current = el
      if (!el) {
        if (prev) {
          if (closeTimer.current !== null) clearTimeout(closeTimer.current)
          closeTimer.current = setTimeout(() => {
            closeTimer.current = null
            if (latest.current.open || prev.isConnected) return
            const target = before.current
            before.current = null
            const event = new Event("closeAutoFocus", { cancelable: true })
            latest.current.onCloseAutoFocus?.(event)
            if (!event.defaultPrevented && target instanceof HTMLElement && target.isConnected) {
              target.focus({ preventScroll: true })
            }
          }, 0)
        }
        return
      }
      if (latest.current.open) focusOnOpen(el)
    },
    [focusOnOpen],
  )
  // An interrupted exit keeps the same element, so the ref alone cannot observe that it has reopened.
  React.useLayoutEffect(() => {
    if (showing && open) focusOnOpen(popup.current)
    else entered.current = null
  }, [showing, open, focusOnOpen])
  const popupRef = useMergedRef(register, ref, surface)
  const expandedOrigin = useContainerExpand(popup, origin, showing && open, animated)

  return (
    <PresentOverlayPortal>
      {modal ? <SheetOverlay data-surface-motion={motion} /> : null}
      {/* Non-modal: the viewport still places the sheet, but only the sheet takes the pointer. */}
      <SheetPrimitive.Positioner
        data-slot="sheet-viewport"
        data-modal={modal ? undefined : "false"}
        className={cn("@container/sheet fixed inset-0 flex", !modal && "pointer-events-none", VIEWPORT_SIDE_CLASS[side])}
      >
        <SheetPrimitive.Content
          ref={popupRef}
          data-slot="sheet-content"
          data-surface-motion={motion}
          data-expand-origin={expandedOrigin ? "" : undefined}
          data-side={side}
          data-cover={cover ? "" : undefined}
          className={cn(
            // A sheet floats over the page: the overlay surface (DESIGN.md L3), told from the page and from popovers above it.
            // One that covers the whole of a narrow window is that window's page, on the page's ground, and an overlay from `sm` up.
            "pointer-events-auto relative flex flex-col gap-4 overscroll-contain bg-overlay shadow-lg outline-none data-dragging:select-none",
            POPUP_SIDE_CLASS[side],
            side === "bottom" && "gap-0",
            (side === "left" || side === "right") && SIDE_WIDTH_CLASS[width],
            // After the side's own width, which it replaces.
            cover && "w-full bg-paper @[40rem]/sheet:bg-overlay",
            className,
          )}
          {...props}
          {...tintAttrs(tint, { surface: "raised", style })}
          inert={!showing || props.inert}
        >
          {/* A sheet at the foot is pulled down to close: a real Zag Grabber with touch-action:none lets the thumb
              pull smoothly even when body content is scrolled, while leaving both top corners clear for the close button. */}
          {side === "bottom" ? (
            <SheetPrimitive.Grabber
              data-slot="sheet-handle"
              className="mx-14 flex h-10 shrink-0 cursor-grab items-start justify-center pt-2 pointer-coarse:h-12 active:cursor-grabbing"
            >
              <SheetPrimitive.GrabberIndicator
                aria-hidden="true"
                data-slot="sheet-handle-bar"
                className="h-1 w-9 rounded-full bg-ink/25"
              />
            </SheetPrimitive.Grabber>
          ) : null}
          <SheetCloseSlot.Provider value={showCloseButton ? takeClose : null}>
            {side === "bottom" ? (
              <div data-slot="sheet-body" className={cn("flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain scroll-py-1", snapPoints.length > 1 && "grow")}>{children}</div>
            ) : children}
          </SheetCloseSlot.Provider>
          {showCloseButton && !closeInBar && (
            <SheetPrimitive.CloseTrigger asChild data-slot="sheet-close">
              <Button
                variant="ghost"
                size="icon-sm"
                className={cn("absolute top-3 end-3 z-20", QUIET_ICON)}
              >
                <Icon name="close" />
                <span className="sr-only">{words.common.close}</span>
              </Button>
            </SheetPrimitive.CloseTrigger>
          )}
        </SheetPrimitive.Content>
      </SheetPrimitive.Positioner>
    </PresentOverlayPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-2 p-4", className)} {...props} />
}

/** The height of a line of a `SheetBar`: a small field's (`--control-sm`, 44px with a finger, as `Select size="sm"`). */
const BAR_LINE = "flex min-h-(--control-sm) items-center pointer-coarse:min-h-11"

type SheetBarProps = React.ComponentProps<"div"> & {
  /** The sheet's own few tools, at the end of the first line before the close button: they never wrap under the rest. */
  end?: React.ReactNode | undefined
}

/**
 * The first line of a sheet's header, in a `SheetHeader`, with the sheet's close button at its end. What the sheet is
 * about stands at the start (its title, a state to choose, a few facts) and wraps among itself; `end` and the close
 * button stay on the first line, whatever wraps under it. Every part is centred on one line as tall as a small field
 * (`--control-sm`, 44px with a finger), so a title, a quiet `Select size="sm"`, a button and the cross share one middle.
 * With a bar the close button is the bar's and the corner one is left out: that one stands 12px from the sheet's
 * edges, higher than the header's line and past its end in a sheet padded as `Dialog`'s drawer is (24px). The cross
 * stands on the content's end line (`Button edge="end"`), in the column of the rows' chevrons; a quiet select first in
 * the bar takes `edge="start"` to stand on the start line. The cross does not take the focus when the sheet opens
 * (`data-no-autofocus`): as when it stood in the corner after the content, the first control of the sheet does. With
 * `showCloseButton={false}` on the `SheetContent` the bar draws no close button.
 */
function SheetBar({ className, children, end, ...props }: SheetBarProps) {
  const take = React.useContext(SheetCloseSlot)
  const words = useWords()
  React.useLayoutEffect(() => take?.(), [take])
  return (
    <div data-slot="sheet-bar" className={cn("flex min-w-0 items-start gap-2", className)} {...props}>
      <div data-slot="sheet-bar-start" className={cn(BAR_LINE, "min-w-0 flex-1 flex-wrap gap-x-2 gap-y-1")}>
        {children}
      </div>
      {end || take ? (
        <div data-slot="sheet-bar-end" className={cn(BAR_LINE, "shrink-0 gap-2")}>
          {end}
          {take ? (
            // No `data-slot` on the trigger: it would replace the button's own (`button`), which `edge` needs.
            <SheetPrimitive.CloseTrigger asChild>
              <Button variant="ghost" size="icon-sm" edge="end" data-no-autofocus="" className={QUIET_ICON}>
                <Icon name="close" />
                <span className="sr-only">{words.common.close}</span>
              </Button>
            </SheetPrimitive.CloseTrigger>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

type SheetBodyProps = React.ComponentProps<"div"> & { className?: string | undefined }

/**
 * The part of a side sheet that scrolls, between a `SheetHeader` and a `SheetFooter` that stay still: an item's details,
 * a form longer than the window. It takes the room they leave. Where the content goes on above or below what is seen,
 * a hairline marks that edge, as the centred `Dialog` does under its title and over its buttons: the content is seen to
 * pass under the head and the foot, and is never cut off in the open. The hairlines are as wide as the content, so they
 * line up with the rows' own. It scrolls up and down only, and it keeps 16px of room on each side of the content, so
 * that what stands on a row's line there (a button with `edge`, its press fill, its focus ring drawn outside it, 2px at
 * an offset of 2px, its 44px touch area) is drawn whole and is not a sideways scroll. In a plain `SheetContent`, which
 * has no padding of its own, that room is the content's margin: the content starts on the line of the `SheetHeader`'s
 * title. In a sheet that is padded itself by at least that much and says so with `data-padded` (as `Dialog`'s drawer
 * does), the room is taken inside the sheet's padding and the content keeps the sheet's own line. Above and below it
 * keeps the room of that ring.
 * Its `ref` and its props are the scrolling element's: to bring a section into view, scroll it, not the sheet.
 */
function SheetBody({ className, ref, ...props }: SheetBodyProps) {
  const { edges, ref: measure } = useScrollEdges(true)
  const merged = useMergedRef(measure, ref)
  return (
    <div
      data-slot="sheet-scroll-frame"
      className={cn(
        // The frame does not scroll: its hairlines stay on its edges, over the content that passes under them.
        // Only a sheet that is padded has room to give: in a plain one the pull would set the content on the sheet's edges.
        "relative -my-1 flex min-h-0 flex-1 flex-col [:where([data-slot=sheet-content][data-padded])_&]:-mx-4",
        "before:pointer-events-none before:absolute before:inset-x-4 before:top-0 before:z-10 before:h-px before:bg-line [[data-motion]_&]:motion-safe:before:transition-opacity [[data-motion]_&]:motion-safe:before:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:before:ease-(--motion-ease-move)",
        "after:pointer-events-none after:absolute after:inset-x-4 after:bottom-0 after:z-10 after:h-px after:bg-line [[data-motion]_&]:motion-safe:after:transition-opacity [[data-motion]_&]:motion-safe:after:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:after:ease-(--motion-ease-move)",
        edges.above ? "before:opacity-100" : "before:opacity-0",
        edges.below ? "after:opacity-100" : "after:opacity-0",
      )}
    >
      <div
        ref={merged}
        data-slot="sheet-scroll"
        data-more-above={edges.above ? "" : undefined}
        data-more-below={edges.below ? "" : undefined}
        className={cn("relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-py-1 px-4 py-1", className)}
        {...props}
      />
    </div>
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn("mt-auto flex flex-col gap-2 p-4", className)} {...props} />
}

function SheetTitle({ ref, className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title ref={useMergedRef<HTMLHeadingElement>(ref, watchHeading)} data-slot="sheet-title" className={cn("type-headline text-foreground", FOCUS_TARGET, className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description data-slot="sheet-description" className={cn("text-sm text-muted-foreground", className)} {...props} />
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetBar, SheetBody, SheetFooter, SheetTitle, SheetDescription }
