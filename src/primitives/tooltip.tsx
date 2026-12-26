// Compact hover and focus hint: a solid ink card with l2 corners, sm elevation, 12px semibold text and 12px by 4px of
// padding.
// Behaviour: Ark UI's Tooltip (`@ark-ui/react/tooltip`: Root, Trigger with `asChild`, Positioner, Content). Adapted to
// icon-only buttons: the text is the button's accessible name (`label`, the same as its `aria-label`), not free
// content; initial hover waits `MOTION_TIMING.tooltip.open` (`TOOLTIP_DELAY_MS`), with `MOTION_TIMING.tooltip.close` as the close and warm-handoff grace window. With `animated` true (off by default, never with
// prefers-reduced-motion) the card fades in a few pixels from its button using the tooltip timing.
// The pointer can cross from the trigger onto the hint during the close delay, unless another control lies under it:
// there the hint closes. Esc closes the hint before its containing overlay, and the card is `aria-hidden` so a screen
// reader hears the trigger's name once.
import * as React from "react"
import { ark } from "@ark-ui/react/factory"
import { Tooltip as TooltipPrimitive, useTooltip } from "@ark-ui/react/tooltip"
import { cn } from "../lib/utils"
import { KEY_CAP, KEY_CAP_IN_TEXT } from "./kbd"
import { useEntrance } from "../internal/motion"
import { MOTION_TIMING } from "../internal/motion-registry"
import { PresentOverlayPortal } from "../internal/portal"
import { isBackEscape } from "../internal/overlay"
import { SharedTriggerIdContext } from "../internal/trigger-id"
import { CONTROL } from "../internal/typography"

/** The delay before the hint appears, on pointer hover. On focus (Tab) it appears right away. */
export const TOOLTIP_DELAY_MS = MOTION_TIMING.tooltip.open

const ESCAPE_SCOPE = ':is([role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"])[data-state="open"]'
const HINT_TRIGGER = '[data-scope="tooltip"][data-part="trigger"]'

export type TooltipProps = {
  /** The hint text: the button's accessible name, in English. */
  label: string
  /** Immediate feedback announced separately by the control. An empty `label` leaves only this feedback. */
  feedback?: string | undefined
  /** Optional leading icon rendered beside the hint or feedback text (e.g. info icon for disabled-reason pills). */
  icon?: React.ReactNode
  /** The key that does the same («Ctrl K»): plain text after the name, never a boxed key (R5). */
  shortcut?: string | undefined
  /** The button (a single element): it receives the hint's handlers via Ark's `asChild`, without an extra node. */
  children: React.ReactElement
  /** Where it sits, if there is room. Default below. */
  side?: "top" | "right" | "bottom" | "left" | undefined
  /** Distance from the button in px. */
  sideOffset?: number | undefined
  /** Hover delay in ms. Default `TOOLTIP_DELAY_MS`. */
  delay?: number | undefined
  /** The card fades in quickly (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /**
   * The button's id, when another part owns the same button (the trigger of a menu or a popover): both find it by
   * this id. Without it each would write its own id on the button and one of them would lose it. A menu's or a
   * popover's `hint` passes it, and a tooltip inside the button of a menu or a popover takes it by itself (a
   * `ToolbarButton` that opens a menu); an app does not need it.
   */
  triggerId?: string | undefined
  className?: string | undefined
}

/**
 * The hint of an icon-only button: it repeats its name on pointer hover and on focus.
 * The button stays the same as before (same `aria-label`, same Tab), without `title`.
 */
function Tooltip({ label, feedback, icon, shortcut, children, side = "bottom", sideOffset = 6, delay = TOOLTIP_DELAY_MS, animated, triggerId: given, className }: TooltipProps) {
  const shared = React.useContext(SharedTriggerIdContext)
  const triggerId = given ?? shared
  const enter = useEntrance<HTMLDivElement>(animated, (motion, el) => {
    if (!el.hasAttribute("data-instant")) motion.enterTooltip(el)
  })
  const positioning = React.useMemo(
    () => ({ placement: side, gutter: sideOffset, overflowPadding: 8 }),
    [side, sideOffset],
  )
  const trigger = React.useRef<HTMLButtonElement>(null)
  const tooltip = useTooltip({
    ...(triggerId !== undefined ? { ids: { trigger: triggerId } } : {}),
    disabled: !label && feedback === undefined,
    openDelay: delay,
    closeDelay: MOTION_TIMING.tooltip.close,
    interactive: true,
    closeOnClick: true,
    closeOnEscape: false,
    positioning,
  })
  const { open, setOpen } = tooltip
  const { "aria-describedby": _hintDescription, onBlur: closeOnBlur, ...triggerProps } = tooltip.getTriggerProps()
  // Focus moved by a key handler (the arrows of a toolbar) queues this hint's close before the next hint's open, and
  // that close leaves the next hint a stale close of its own (zag-js 1.45 to 1.49). The next hint's open closes this
  // one, as the pointer's does; this one closes itself only if no hint took over.
  const handOver = (event: React.FocusEvent<HTMLButtonElement>) => {
    const button = event.currentTarget
    if (!open || !(event.relatedTarget instanceof Element) || !event.relatedTarget.closest(HINT_TRIGGER)) {
      closeOnBlur?.(event)
      return
    }
    button.ownerDocument.defaultView?.setTimeout(() => {
      if (button.ownerDocument.activeElement !== button) setOpen(false)
    })
  }
  // A hint can lie over another control: the next button of a column, a row of a list. A pointer that comes onto the
  // hint there is after that control, so the hint gives way.
  const giveWay = (event: React.PointerEvent<HTMLElement>) => {
    const hint = event.currentTarget
    // jsdom has no `elementsFromPoint`.
    const under = hint.ownerDocument.elementsFromPoint?.(event.clientX, event.clientY).find((el) => !hint.contains(el))
    const control = under?.closest(CONTROL)
    if (control && !control.contains(trigger.current)) setOpen(false)
  }
  const previousFeedback = React.useRef<string | undefined>(undefined)

  React.useLayoutEffect(() => {
    if (feedback === previousFeedback.current) return
    previousFeedback.current = feedback
    setOpen(feedback !== undefined)
  }, [feedback, setOpen])

  React.useLayoutEffect(() => {
    const button = trigger.current
    const view = button?.ownerDocument.defaultView
    if (!open || !button || !view) return

    // Ark's dialog and menu handlers capture Escape on the document before React's handlers on the trigger.
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || isBackEscape(event)) return
      const focusedOverlay = button.ownerDocument.activeElement?.closest(ESCAPE_SCOPE)
      if (focusedOverlay && !focusedOverlay.contains(button)) return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
    view.addEventListener("keydown", dismiss, true)
    return () => view.removeEventListener("keydown", dismiss, true)
  }, [open, setOpen])

  return (
    <TooltipPrimitive.RootProvider value={tooltip} lazyMount unmountOnExit>
      <ark.button ref={trigger} asChild {...triggerProps} onBlur={handOver}>
        {children}
      </ark.button>
      <PresentOverlayPortal kind="hint">
        <TooltipPrimitive.Positioner data-slot="tooltip-positioner" className="pointer-events-none outline-none">
          <TooltipPrimitive.Content
            data-slot="tooltip-content"
            aria-hidden="true"
            ref={enter}
            onPointerMove={giveWay}
            className={cn(
              // Zag writes `--x` once the hint has its place. Until then the hint lies in the window's corner, where a
              // pointer at rest would enter it and close it by leaving: Zag's own inline `pointer-events: auto` waits.
              "[:not([style*='--x:'])>&]:pointer-events-none! inline-flex max-w-[min(--spacing(80),var(--available-width,100%))] items-center gap-2 rounded-md bg-ink px-3 py-1 text-xs leading-4 font-medium text-paper shadow-sm wrap-anywhere outline-none select-none",
              className,
            )}
          >
            {icon ? <span aria-hidden="true" data-slot="tooltip-icon" className="inline-flex shrink-0 [&_svg]:size-3.5">{icon}</span> : null}
            <span>{feedback ?? label}</span>
            {shortcut && feedback === undefined ? (
              <span data-slot="tooltip-shortcut" className={cn("ms-0.5 font-medium opacity-80", KEY_CAP, KEY_CAP_IN_TEXT)}>
                {shortcut}
              </span>
            ) : null}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Positioner>
      </PresentOverlayPortal>
    </TooltipPrimitive.RootProvider>
  )
}

export { Tooltip }
