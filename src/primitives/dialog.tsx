// Modal and movable dialog primitives on a raised sheet with l3 corners and lg elevation in place of a border, 16px of
// padding (24px from 768px) and as much between its parts; the backdrop is the toolkit's one backdrop (`BACKDROP`: the
// elevation's `drop` color at 40%, the same for every overlay that dims); the close button is a compact plain icon
// button, muted at rest and ink under the pointer, like the sheet's. The title is 16px semibold (R7, text sizes from
// the toolkit's tokens) and the header aligns to the start at every width.
// Behaviour: Ark UI's Dialog (`@ark-ui/react/dialog`: Root, Trigger, Backdrop, Positioner, Content, Title, Description,
// CloseTrigger). Colors and borders are the tokens from `theme.css`.
import * as React from "react"
import { Dialog as DialogPrimitive, useDialogContext } from "@ark-ui/react/dialog"
import { Icon } from "../icons"

import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useWords } from "../words"
import { Button, QUIET_ICON } from "./button"
import { BACKDROP, TOASTS_ATTR, inFloatingOverlay, inTitleBar, inToasts, keepWindowOpen, useProxyTabFocus } from "../internal/overlay"
import { OverlayPortal, PresentOverlayPortal } from "../internal/portal"
import { usePortalContainer } from "../internal/portal-container"
import { useMotionAllowed } from "../internal/motion"
import { useContainerExpand } from "../internal/container-expand"
import { useMergedRef } from "../lib/refs"
import { watchHeading } from "../internal/typography"
import { tintAttrs, type ComponentTint } from "../internal/tint"

type FocusConfig = {
  initialFocus?: React.RefObject<HTMLElement | null> | false | undefined
  finalFocus?: (() => boolean | HTMLElement | null | void) | React.RefObject<HTMLElement | null> | false | undefined
}

const DialogOptions = React.createContext({ modal: true, setFocus: (_next: FocusConfig) => {} })

/** What a press on a movable window's header starts: the move. `null` when the window does not move. */
const DialogMove = React.createContext<((event: React.PointerEvent<HTMLElement>) => void) | null>(null)

/** What a press on the header leaves to the control under it: the window does not move from a button or a field. */
const NOT_A_HANDLE = 'button, a[href], input, select, textarea, [role="button"], [contenteditable=""], [contenteditable="true"]'

type Offset = { x: number; y: number }

/** `value` held between `min` and `max`; when the room is smaller than the window, its start edge wins. */
function hold(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max))
}

/**
 * A centred window that the person moves by its header, as a window of the system is moved by its title bar: with the
 * mouse or a pen, never a finger (on a touch screen the header scrolls the page as everywhere else). The window stays
 * whole inside the room of the dialog (the window less the title bar of the app), and goes back to the centre each time
 * it opens. It is moved with `left` and `top`, never a translation: a translated window would be the containing block
 * of what is `fixed` inside it (the date card).
 */
function useMovable(panel: React.RefObject<HTMLDivElement | null>, open: boolean, movable: boolean) {
  const [offset, setOffset] = React.useState<Offset | null>(null)
  const current = React.useRef<Offset | null>(null)
  current.current = offset
  React.useLayoutEffect(() => {
    if (!open) setOffset(null)
  }, [open])
  // A window made smaller pulls a moved dialog back in.
  React.useEffect(() => {
    if (!movable || !open || offset === null) return
    const view = panel.current?.ownerDocument.defaultView
    if (!view) return
    const keepInside = () => {
      const el = panel.current
      const room = el?.parentElement?.getBoundingClientRect()
      const now = current.current
      if (!el || !room || !now) return
      const rect = el.getBoundingClientRect()
      const dx = hold(0, room.left - rect.left, Math.max(room.left - rect.left, room.right - rect.right))
      const dy = hold(0, room.top - rect.top, Math.max(room.top - rect.top, room.bottom - rect.bottom))
      if (dx !== 0 || dy !== 0) setOffset({ x: now.x + dx, y: now.y + dy })
    }
    view.addEventListener("resize", keepInside)
    return () => view.removeEventListener("resize", keepInside)
  }, [movable, open, offset, panel])
  const start = React.useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const el = panel.current
      const room = el?.parentElement?.getBoundingClientRect()
      if (!el || !room || event.button !== 0 || event.pointerType === "touch") return
      if (event.target instanceof Element && event.target.closest(NOT_A_HANDLE)) return
      const handle = event.currentTarget
      const rect = el.getBoundingClientRect()
      const from = { x: event.clientX, y: event.clientY, offset: current.current ?? { x: 0, y: 0 } }
      // How far the window may go each way before an edge of it leaves the room.
      const left = room.left - rect.left
      const right = Math.max(left, room.right - rect.right)
      const up = room.top - rect.top
      const down = Math.max(up, room.bottom - rect.bottom)
      // No text is selected and no focus moves while the window is carried.
      event.preventDefault()
      handle.setPointerCapture?.(event.pointerId)
      const move = (next: PointerEvent) => {
        if (next.pointerId !== event.pointerId) return
        setOffset({
          x: from.offset.x + hold(next.clientX - from.x, left, right),
          y: from.offset.y + hold(next.clientY - from.y, up, down),
        })
      }
      const end = (next: PointerEvent) => {
        if (next.pointerId !== event.pointerId) return
        handle.removeEventListener("pointermove", move)
        handle.removeEventListener("pointerup", end)
        handle.removeEventListener("pointercancel", end)
        handle.removeEventListener("lostpointercapture", end)
      }
      handle.addEventListener("pointermove", move)
      handle.addEventListener("pointerup", end)
      handle.addEventListener("pointercancel", end)
      handle.addEventListener("lostpointercapture", end)
    },
    [panel],
  )
  return { offset, start: movable ? start : null }
}

type RootProps = Omit<React.ComponentProps<typeof DialogPrimitive.Root>, "onOpenChange"> & {
  onOpenChange?: ((open: boolean) => void) | undefined
}

function Dialog({ open: openProp, defaultOpen = false, modal = true, onOpenChange, onInteractOutside, onRequestDismiss, ...props }: RootProps) {
  const [inner, setInner] = React.useState(defaultOpen)
  const open = openProp ?? inner
  const [focusConfig, setFocusConfig] = React.useState<FocusConfig>({})
  const wasOpen = React.useRef(open)

  const setFocusStable = React.useCallback((next: FocusConfig) => {
    setFocusConfig((prev) =>
      prev.initialFocus === next.initialFocus && prev.finalFocus === next.finalFocus ? prev : next,
    )
  }, [])
  const options = React.useMemo(() => ({ modal, setFocus: setFocusStable }), [modal, setFocusStable])

  const { finalFocus } = focusConfig
  // When a caller provides a custom `finalFocus` handler (such as `components/Dialog`'s `useCloseFocus`),
  // run it when the dialog transitions from open to closed.
  React.useEffect(() => {
    const prev = wasOpen.current
    wasOpen.current = open
    if (prev && !open && typeof finalFocus === "function") {
      finalFocus()
    }
  }, [open, finalFocus])

  const portal = usePortalContainer()
  const owner = portal?.ownerDocument ?? (typeof document === "undefined" ? null : document)
  // A window opened by state has no trigger to give the focus back to. In render, before the focus moves into the
  // window: the element that had it is what opened it.
  const shown = React.useRef(open)
  const opener = React.useRef<HTMLElement | null>(null)
  if (open !== shown.current) {
    shown.current = open
    if (open) {
      const focused = owner?.activeElement
      opener.current = focused instanceof HTMLElement && focused !== owner?.body ? focused : null
    }
  }

  const disableRestore = typeof focusConfig.finalFocus === "function" || focusConfig.finalFocus === false
  // `null` leaves the choice to Ark: the trigger.
  const finalFocusEl = disableRestore
    ? undefined
    : focusConfig.finalFocus && typeof focusConfig.finalFocus === "object"
      ? () => (focusConfig.finalFocus && typeof focusConfig.finalFocus === "object" ? focusConfig.finalFocus.current : null)
      : () => (opener.current?.isConnected ? opener.current : null)
  const initialFocusEl =
    focusConfig.initialFocus === false
      ? () => false as const
      : focusConfig.initialFocus && typeof focusConfig.initialFocus === "object"
        ? () => (focusConfig.initialFocus && typeof focusConfig.initialFocus === "object" ? focusConfig.initialFocus.current : null)
        : undefined

  const persistentElements = React.useMemo(() => {
    if (!open || !owner) return undefined
    const find = () =>
      (portal
        ? portal.querySelector<HTMLElement>(`[data-sigrid-portal="notice"] [${TOASTS_ATTR}]`)
        : owner.body?.querySelector<HTMLElement>(`:scope > [data-sigrid-portal="notice"] [${TOASTS_ATTR}]`))
      ?? owner.querySelector<HTMLElement>(`[data-sigrid-portal="notice"] [${TOASTS_ATTR}]`)
      ?? owner.querySelector<HTMLElement>(`[${TOASTS_ATTR}]`)
    return find() ? [find] : undefined
  }, [open, owner, portal])

  return (
    <DialogOptions.Provider value={options}>
      <DialogPrimitive.Root
        {...props}
        open={open}
        modal={modal}
        lazyMount
        unmountOnExit
        immediate
        restoreFocus={!disableRestore}
        persistentElements={persistentElements}
        {...(initialFocusEl ? { initialFocusEl } : {})}
        {...(finalFocusEl ? { finalFocusEl } : {})}
        onRequestDismiss={keepWindowOpen(onRequestDismiss)}
        onInteractOutside={(event) => {
          onInteractOutside?.(event)
          const target = event.detail.originalEvent.target
          // A click on a notification (undoing), the title bar (moving/minimizing), or a portaled list/menu does not leave the dialog.
          if (inToasts(target) || inTitleBar(target) || inFloatingOverlay(target)) {
            event.preventDefault()
          }
        }}
        onOpenChange={(details) => {
          if (openProp === undefined) setInner(details.open)
          onOpenChange?.(details.open)
        }}
      />
    </DialogOptions.Provider>
  )
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  // As a child it stays the part it is (a `Button` keeps `data-slot="button"`, and with it the theme's button chrome).
  return <DialogPrimitive.Trigger {...(props.asChild ? {} : { 'data-slot': 'dialog-trigger' })} {...props} />
}

function DialogPortal({ children, container }: { children: React.ReactNode; container?: HTMLElement | null | undefined }) {
  return <OverlayPortal container={container}>{children}</OverlayPortal>
}

function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.CloseTrigger>) {
  return <DialogPrimitive.CloseTrigger data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Backdrop>) {
  const motion = useMotionAllowed()
  const { modal } = React.useContext(DialogOptions)
  return modal ? (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      data-surface-motion={motion ? "dialog" : undefined}
      className={cn("pointer-events-auto fixed inset-0", BACKDROP, className)}
      {...props}
    />
  ) : null
}

const TABBABLE =
  'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

/** Immediate initial focus when the panel mounts so a key pressed right away lands inside the dialog. */
function focusFirst(el: HTMLDivElement | null) {
  if (!el || el.contains(el.ownerDocument.activeElement)) return
  const first = Array.from(el.querySelectorAll<HTMLElement>(TABBABLE)).find((c) => !c.closest("[hidden], [inert]"))
  ;(first ?? el).focus({ preventScroll: first === undefined })
}

/**
 * The keyboard of a non-modal window (`Dialog modal={false}`), the toolkit's one contract for a non-modal overlay in a
 * portal (`proxyTabFocus`, as the date field's card and `Popover`): Tab reads the window as if it stood right after
 * what opened it (its `DialogTrigger`, or the element that had the focus when it opened), so Tab from its last stop
 * goes on to the page after that element and Shift+Tab from its first goes back to it; the window stays open beside the
 * page while the focus is there (a click outside does not close it either), and Esc still closes it, wherever the focus
 * is. A modal window gives the focus back through Ark (`finalFocusEl`, in `Dialog`): here, when it closes while the focus is in it (Esc, its close
 * button, a `DialogClose`), the focus goes back to `finalFocus` (a ref) or to what opened it; a `finalFocus` function
 * decides by itself (the root calls it) and `false` leaves the focus alone. A focus the person took elsewhere stays there.
 */
function useNonModalFocus(
  active: boolean,
  panel: React.RefObject<HTMLDivElement | null>,
  triggerId: string | undefined,
  finalFocus: FocusConfig["finalFocus"],
) {
  const opener = React.useRef<HTMLElement | null>(null)
  const inside = React.useRef(false)
  const wasActive = React.useRef(false)
  const doc = panel.current?.ownerDocument ?? (typeof document === "undefined" ? null : document)
  // In render, before Ark moves the focus into the window: the element that had it is what opened it.
  if (active && !wasActive.current) {
    const focused = doc?.activeElement
    opener.current = focused instanceof HTMLElement && focused !== focused.ownerDocument.body ? focused : null
  }
  const trigger = React.useCallback((): HTMLElement | null => {
    const own = triggerId ? (panel.current?.ownerDocument ?? doc)?.getElementById(triggerId) : null
    return own ?? (opener.current?.isConnected ? opener.current : null)
  }, [triggerId, panel, doc])
  useProxyTabFocus(active, () => panel.current, trigger)
  // Where the focus is: a focus that went from the window to the page leaves it there when the window closes.
  React.useEffect(() => {
    if (!active || !doc) return
    // The window may already hold the focus it was given on opening (`focusFirst`, at its mount).
    inside.current = panel.current?.contains(doc.activeElement) === true
    const onFocusIn = (event: FocusEvent) => {
      inside.current = event.target instanceof Node && panel.current?.contains(event.target) === true
    }
    doc.addEventListener("focusin", onFocusIn, true)
    return () => doc.removeEventListener("focusin", onFocusIn, true)
  }, [active, doc, panel])
  React.useLayoutEffect(() => {
    const was = wasActive.current
    wasActive.current = active
    if (!was || active || !inside.current) return
    inside.current = false
    if (typeof finalFocus === "function" || finalFocus === false) return
    const focused = doc?.activeElement
    if (focused && focused !== focused.ownerDocument.body && !panel.current?.contains(focused)) return
    const target = finalFocus?.current ?? trigger()
    target?.focus({ preventScroll: true })
  }, [active, doc, finalFocus, panel, trigger])
}

/**
 * The widest a centred dialog grows, from the `sm` width of the window up (under it, the window less a margin):
 * `md` 512px, a name or a confirmation (the default); `lg` 672px, a form of several fields; `xl` 896px, a list or a
 * table to choose from. Steps of the scale, named with the toolkit's words for a size.
 */
export type DialogWidth = "md" | "lg" | "xl"
// Whole class names, so that Tailwind finds them in this file.
const WIDTH_CLASS: Record<DialogWidth, string> = { md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ref,
  animated,
  width = "md",
  initialFocus,
  finalFocus,
  movable = false,
  origin,
  tint,
  style,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  /** Palette tint and optional glass, blur or frosted finish on the dialog window. */
  tint?: ComponentTint | undefined
  /**
   * The person moves the window by its `DialogHeader` with the mouse or a pen, as a window of the system by its title
   * bar. It stays whole inside the room of the dialog and opens at the centre again.
   */
  movable?: boolean | undefined
  /** Animate the window and backdrop together. Inherits the provider preference and respects reduced motion. */
  animated?: boolean | undefined
  /**
   * Opt-in shared-element expansion (`screen-expand`): pass the tapped card or button element and the dialog grows
   * directly from that element's visible geometry on Sigrid's calm spring.
   */
  origin?: HTMLElement | null | undefined
  /** How wide the window grows on a wide screen: `md` by default (see `DialogWidth`). */
  width?: DialogWidth | undefined
  initialFocus?: FocusConfig["initialFocus"]
  finalFocus?: FocusConfig["finalFocus"]
}) {
  const { setFocus, modal } = React.useContext(DialogOptions)
  React.useLayoutEffect(() => {
    setFocus({ initialFocus, finalFocus })
  }, [setFocus, initialFocus, finalFocus])

  const words = useWords()
  const dialog = useDialogContext()
  const { open } = dialog
  const motion = useMotionAllowed(animated)
  const isPalette = "data-slot" in props && props["data-slot"] === "command-palette"
  const surfaceMotion = isPalette ? "palette" : "dialog"
  const autoFocus = initialFocus === undefined
  // Only for a dialog that has just opened: Ark composes the content's ref again at a render, so the same element
  // comes back here while the person types in it, or while it closes after the focus went back to its opener.
  const focused = React.useRef<Element | null>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const first = React.useCallback(
    (el: HTMLDivElement | null) => {
      if (!open || !el || focused.current === el) return
      focused.current = el
      if (autoFocus) focusFirst(el)
    },
    [autoFocus, open],
  )
  React.useLayoutEffect(() => {
    if (open) first(panel.current)
    else focused.current = null
  }, [open, first])
  const popupRef = useMergedRef(panel, first, ref)
  const { offset, start } = useMovable(panel, open, movable)
  const expandedOrigin = useContainerExpand(panel, origin, open, animated)
  useNonModalFocus(!modal && open, panel, dialog.getTriggerProps().id, finalFocus)
  return (
    <PresentOverlayPortal>
      <DialogOverlay data-surface-motion={motion ? surfaceMotion : undefined} />
      <DialogPrimitive.Positioner
        data-slot="dialog-positioner"
        className="pointer-events-none fixed inset-0 flex items-center justify-center"
      >
        <DialogPrimitive.Content
          ref={popupRef}
          data-slot="dialog-content"
          data-surface-motion={motion ? surfaceMotion : undefined}
          data-expand-origin={expandedOrigin ? "" : undefined}
          className={cn(
            // Centred without a translation: a translated window would be the containing block of what is `fixed` inside it (the date card), and its scrolling would clip it.
            "pointer-events-auto relative grid h-fit max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] gap-6 overflow-y-auto overscroll-contain rounded-lg bg-overlay p-4 text-sm shadow-lg outline-none md:p-6",
            WIDTH_CLASS[width],
            className,
          )}
          {...props}
          data-moved={offset ? "" : undefined}
          {...tintAttrs(tint, { surface: "raised", style: offset ? { ...style, left: offset.x, top: offset.y } : style })}
          inert={!open || props.inert}
        >
          <DialogMove.Provider value={start}>{children}</DialogMove.Provider>
          {showCloseButton && (
            <DialogPrimitive.CloseTrigger asChild data-slot="dialog-close">
              <Button
                variant="ghost"
                size="icon-sm"
                // Centred on the title's 20px line and with its glyph on the content's end line, at every density and
                // with a finger, from the surface's own padding.
                // design-check-ignore-next-line dimension-value: 0.625rem is half of the title's 20px line
                className={cn("absolute top-[calc(var(--surface-pad,1rem)_+_0.625rem_-_var(--control-sm)/2)] end-[calc(var(--surface-pad,1rem)_-_(var(--control-sm)_-_var(--glyph-size,1rem))/2)]", QUIET_ICON)}
              >
                <Icon name="close" />
                <span className="sr-only">{words.common.close}</span>
              </Button>
            </DialogPrimitive.CloseTrigger>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Positioner>
    </PresentOverlayPortal>
  )
}

/** The title of the window, and with `DialogContent movable` the bar the person moves it by. */
function DialogHeader({ className, onPointerDown, ...props }: React.ComponentProps<"div">) {
  const move = React.useContext(DialogMove)
  return (
    <div
      data-slot="dialog-header"
      data-movable={move ? "" : undefined}
      className={cn("flex flex-col gap-2 text-start", className)}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (!event.defaultPrevented) move?.(event)
      }}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  )
}

function DialogTitle({
  ref,
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      ref={useMergedRef<HTMLHeadingElement>(ref, watchHeading)}
      data-slot="dialog-title"
      className={cn("type-headline", FOCUS_TARGET, className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
