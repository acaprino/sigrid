import { useEffect, useRef, type RefObject } from 'react'

/**
 * True for a press on the bar of a window (`TitleBar`). In a desktop frame the overlays open under the bar, so a
 * press on it is outside them: but the user is moving or minimizing the window, not leaving the dialog.
 */
export const inTitleBar = (target: EventTarget | null | undefined): boolean =>
  typeof (target as Element | null | undefined)?.closest === 'function' && (target as Element).closest('[data-slot="title-bar"]') !== null

/**
 * An Esc that a layer heard and declined: a sheet beside the page whose `closesOnEscape` answered false. Ark's layer
 * marks every Esc it hears as handled (`preventDefault`), the declined one too; this tells the app's commands that the
 * key is still theirs (`useCommand` on Escape), as `closesOnEscape` promises.
 */
// The standalone host entry reads the same markers without importing the layout.
const ESCAPE_LEFT = Symbol.for('sigrid.overlay.escape-left')
const BACK_ESCAPE = Symbol.for('sigrid.overlay.back')
export const leaveEscape = (event: Event): void => { Reflect.set(event, ESCAPE_LEFT, true) }
export const escapeLeft = (event: Event): boolean => Reflect.get(event, ESCAPE_LEFT) === true

// Native Back offers Escape to one overlay. The command palette's keyboard shortcuts must not also run it.
export const isBackEscape = (event: Event): boolean => Reflect.get(event, BACK_ESCAPE) === true

/** Marks the stack of notices: it lets a modal window recognize it (see `ignoreToasts`). */
export const TOASTS_ATTR = 'data-toasts'

/**
 * The one backdrop of every overlay that dims the page (the owner's decision of 2026-11-20): dialog, sheet, drawer,
 * the attachment viewer and an app's own drawer. The theme engine's `drop` colour (the ink in light, a near-black in
 * dark) at 40%: DESIGN.md `colors.backdrop`.
 */
export const BACKDROP = 'bg-drop/40'

/** The layer of notices, above interactive overlays even when a modal is open. */
export const TOASTS_LAYER = 'z-(--sigrid-z-notice)'

/**
 * The space the stack of notices takes at the bottom (its height and the 16px from below), written by `Toasts` on the
 * document root: 0px without notices. Sheets reserve it so the notices do not cover their foot.
 */
export const TOASTS_ROOM_VAR = '--toasts-room'

/**
 * What the stack of notices stands on, where it is not the frame's own foot: a sheet that covers the whole of a narrow
 * window (`SheetContent cover`) covers that foot too, so while it is open it writes `0px` here on the document root and
 * the stack comes down to the bottom of the window. Unset, the stack stands on `--bottom-bar-room`. Without this the
 * buttons at the sheet's foot rose over a bar nobody could see, and an empty band was left under the notice.
 */
export const TOASTS_FOOT_VAR = '--toasts-foot'

let covers = 0
/** One more sheet covers the frame's foot; the returned function takes it back. Writes the root only when the count leaves or reaches zero. */
export function coverToastsFoot(root: HTMLElement): () => void {
  if (covers++ === 0) root.style.setProperty(TOASTS_FOOT_VAR, '0px')
  return () => {
    if (--covers === 0) root.style.removeProperty(TOASTS_FOOT_VAR)
  }
}

/**
 * Where the stack of notices stops, from the bottom of the window, for what lies over the whole window (a sheet, a
 * centred dialog): `--toasts-room` and, while notices show, the frame's own foot under them (`--bottom-bar-room`, the
 * stack sits above it). The foot counts only with notices: `--toasts-room` times 100 is 0px without them and far more
 * than any foot with one, so the `min()` is 0px or the foot. Without notices every value below is its resting one.
 *
 * The bottom padding of a sheet, at every width: 1.5rem (the sheet's `p-6`) or the space of the notices, if greater.
 * It used to apply only below 860px: above that, the stack centered at the bottom covered the foot of the sheet on the
 * right (the controls an app puts there).
 */
export const SHEET_TOASTS_ROOM = 'pb-[max(1.5rem,calc(var(--toasts-room,0px)_+_min(var(--toasts-foot,var(--bottom-bar-room,0px)),var(--toasts-room,0px)*100)_+_0.5rem))]'

/**
 * A centred dialog (`Dialog`) while notices show: it stands centred in the window less the stack (a margin under it, as
 * tall as the stack and the frame's foot under it, see `SHEET_TOASTS_ROOM`), and its height leaves that room, so the
 * buttons at its foot stay over the notices with 1rem between them. Without notices it is where it always was.
 */
export const DIALOG_TOASTS_ROOM = 'mb-[calc(var(--toasts-room,0px)_+_min(var(--toasts-foot,var(--bottom-bar-room,0px)),var(--toasts-room,0px)*100))] max-h-[calc(100%_-_2rem_-_var(--toasts-room,0px)_-_min(var(--toasts-foot,var(--bottom-bar-room,0px)),var(--toasts-room,0px)*100))]'

/**
 * The bottom padding of a foot that stays in sight at the end of a region of the frame (`Panel`'s): 0.5rem, or the
 * space of the notices and 0.5rem while they show. The region ends above the frame's own foot, where the stack starts
 * from, so `--bottom-bar-room` is not counted again.
 * shortcut: a panel that does not reach the foot of the frame also makes the room while notices show; measure the
 * distance to the stack if a screen needs such a panel to stay still.
 */
export const FOOT_TOASTS_ROOM = 'pb-[max(0.5rem,calc(var(--toasts-room,0px)_+_0.5rem))]'

/**
 * The space kept at the bottom of the window (a tab bar on the phone, with the safe area; the actions and the footer
 * of the frame above it): the stack of notices sits that much higher (`Toasts`), and a page that fits outside a frame
 * leaves it (`--fit-height`). `AppShell` writes it on the root where it is the whole screen; an app with a bar of its
 * own, outside the frame, sets it itself (`0px` or unset without a bar).
 */
export const BOTTOM_BAR_ROOM_VAR = '--bottom-bar-room'

/**
 * True for a press (or a focus) on the stack of notices. A modal window or sheet that hears it as «outside» stays open:
 * the user is undoing the last action, not leaving it. The one check behind `ignoreToasts` and the `Dialog` and `Sheet`
 * of the toolkit.
 */
export const inToasts = (target: EventTarget | null | undefined): boolean => target instanceof Element && target.closest(`[${TOASTS_ATTR}]`) !== null

/**
 * The stack of notices a modal window stands under: the one of the host it is portaled in (`portal`), else the one at
 * the top of `owner`'s body, else any in the document (an app's own stack, marked with `TOASTS_ATTR`). Null without one.
 */
export function findToasts(owner: Document, portal?: HTMLElement | undefined): HTMLElement | null {
  return (
    (portal
      ? portal.querySelector<HTMLElement>(`[data-sigrid-portal="notice"] [${TOASTS_ATTR}]`)
      : owner.body?.querySelector<HTMLElement>(`:scope > [data-sigrid-portal="notice"] [${TOASTS_ATTR}]`))
    ?? owner.querySelector<HTMLElement>(`[data-sigrid-portal="notice"] [${TOASTS_ATTR}]`)
    ?? owner.querySelector<HTMLElement>(`[${TOASTS_ATTR}]`)
  )
}

/**
 * Keeps the stack of notices pressable under a modal layer, which turns presses off on the whole page: the returned
 * function puts its own value back. `Dialog` asks Ark for it (`persistentElements`); Ark's drawer has no such prop, so
 * `Sheet` calls this. Without it a notice drawn above a sheet let every press through to the sheet under it. The stack
 * is the one in the page when the layer opens. An app's own stack is also a live region (`role="status"`, `aria-live`
 * or `data-live-announcer`): a modal layer hides everything else outside itself from assistive technology.
 */
export function keepToastsPressable(owner: Document, portal?: HTMLElement | undefined): () => void {
  const stack = findToasts(owner, portal)
  if (!stack) return () => {}
  const before = stack.style.pointerEvents
  stack.style.pointerEvents = 'auto'
  return () => {
    stack.style.pointerEvents = before
  }
}

/**
 * True for a press (or focus) inside a portaled floating overlay, including a hoverable tooltip.
 * A dialog, sheet or popover that hears it as «outside» (e.g. before the child layer has finished registering) stays open.
 * The positioners of the pickers count too: on a phone their dim surface closes the picker, not the window under it.
 */
export const inFloatingOverlay = (target: EventTarget | null | undefined): boolean =>
  target instanceof Element &&
  target.closest(
    '[data-picker-surface], [data-slot="context-menu"], [data-slot="popover-content"], [data-slot="date-field-content"], [data-slot="tooltip-content"], [data-slot="date-field-positioner"], [data-slot="select-positioner"], [data-slot="searchable-select-positioner"], [data-slot="color-picker-positioner"], [data-slot="emoji-picker-positioner"], [data-slot="pill-bar-menu"]',
  ) !== null

/**
 * For the `onInteractOutside` of a modal window: a click on a notice (or focus arriving there) does not close it.
 * The notice sits outside the window but the window was not «left»: the user is just undoing the last action.
 * The caller's handler, if there is one, speaks first and can decide.
 */
export function ignoreToasts<E extends Event>(next?: (event: E) => void) {
  return (event: E) => {
    next?.(event)
    if (!event.defaultPrevented && inToasts(event.target)) event.preventDefault()
  }
}

/** What Ark tells a layer when a layer under it closes: the one that closes is `targetLayer`. */
type LayerDismissRequest = { detail?: { targetLayer?: HTMLElement | undefined } | undefined; defaultPrevented: boolean; preventDefault(): void }

/**
 * For the `onRequestDismiss` of a modal window. Ark closes every layer opened after the one that closes, by their order
 * alone: a window opened by the same click that closes a menu, a popover or a list (the menu goes when the click lands
 * outside it, the window opens on that click) would close with them. A modal window is not a part of those: it stays.
 * A window opened from another window still closes with it. The caller's handler, if there is one, speaks first.
 */
export function keepWindowOpen<E extends LayerDismissRequest>(next?: (event: E) => void) {
  return (event: E) => {
    next?.(event)
    const closing = event.detail?.targetLayer
    if (!event.defaultPrevented && closing && !closing.closest('[role="dialog"], [role="alertdialog"]')) event.preventDefault()
  }
}

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex], [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls], details > summary:first-of-type'

/** A native radio is a Tab stop only as the checked one of its group (or the first, when none is). */
function radioStop(el: HTMLElement): boolean {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return true
  if (el.checked) return true
  const group = Array.from((el.form ?? el.ownerDocument).querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(el.name)}"]`)).filter((radio) => radio.form === el.form && !radio.disabled)
  const checked = group.find((radio) => radio.checked)
  return checked ? checked === el : group[0] === el
}

/** The elements Tab stops on inside `root`, in the page's order (the toolkit sets no positive `tabindex`). */
export function tabStops(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.closest('[inert], [hidden]') &&
      el.getClientRects().length > 0 &&
      el.ownerDocument.defaultView?.getComputedStyle(el).visibility !== 'hidden' &&
      radioStop(el),
  )
}

/** The first Tab stop after `trigger` in the page's order that is not inside the overlay `content`, or null. */
function stopAfter(content: HTMLElement, trigger: HTMLElement): HTMLElement | null {
  return (
    tabStops(trigger.ownerDocument.body).find(
      (el) => !content.contains(el) && !trigger.contains(el) && (trigger.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ) ?? null
  )
}

/**
 * The one keyboard contract of a non-modal overlay drawn in a portal (at the end of the page, far from what opened it):
 * the date field's card, a non-modal dialog, and Ark's `Popover`, which does the same by itself (Zag's `proxyTabFocus`).
 * While it is open, Tab reads it as if it stood right after its trigger:
 * - Tab on the trigger goes into the overlay, to its first Tab stop;
 * - Tab on its last Tab stop goes on to what follows the trigger on the page (never to the end of the document and
 *   round to «Skip to the content»); Shift+Tab on that element comes back to the overlay's last Tab stop;
 * - Shift+Tab on its first Tab stop goes back to the trigger.
 * Whether leaving it closes it is the overlay's pattern, given by `leave`: the date card closes (`leave` closes it, also on
 * a touch screen, where Zag does not hear the focus go outside), a non-modal dialog stays open beside the page (no `leave`).
 * Esc, heard by the overlay itself, closes it and gives the focus back to the trigger. Inside a modal window its focus
 * trap, which heard the Tab first, decides instead.
 * The listener is on the document, in the capture phase as Zag's, and leaves alone a Tab that was already handled.
 */
export function proxyTabFocus(content: () => HTMLElement | null, trigger: () => HTMLElement | null, leave?: () => void): () => void {
  const doc = content()?.ownerDocument ?? trigger()?.ownerDocument ?? (typeof document === 'undefined' ? null : document)
  if (!doc) return () => {}
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    const box = content()
    const opener = trigger()
    if (!box || !opener?.isConnected) return
    const stops = tabStops(box)
    const first = stops[0]
    const last = stops[stops.length - 1]
    const active = doc.activeElement
    // Focus on the overlay itself (parked there while a view changes) counts as its edge when it has no stop to go to.
    const atBox = active === box || (stops.length === 0 && box.contains(active))
    let next: HTMLElement | null | undefined
    let out = false
    if (event.shiftKey) {
      if (active === first || atBox) next = opener
      else if (last && active !== null && active === stopAfter(box, opener)) next = last
    } else if (active === opener) next = first
    else if ((last && active === last) || (atBox && stops.length === 0)) {
      next = stopAfter(box, opener)
      out = true
    }
    if (!next) return
    event.preventDefault()
    next.focus()
    if (out) leave?.()
  }
  doc.addEventListener('keydown', onKeyDown, true)
  return () => doc.removeEventListener('keydown', onKeyDown, true)
}

/**
 * `proxyTabFocus` while `open`: the overlay's element, its trigger and `leave` are read at each key, so all may come
 * later.
 */
export function useProxyTabFocus(open: boolean, content: () => HTMLElement | null, trigger: () => HTMLElement | null, leave?: () => void): void {
  const latest = useRef({ content, trigger, leave })
  latest.current = { content, trigger, leave }
  useEffect(() => {
    if (!open) return
    return proxyTabFocus(() => latest.current.content(), () => latest.current.trigger(), () => latest.current.leave?.())
  }, [open])
}

/**
 * For the `onCloseAutoFocus` of a window opened from state (without a `Trigger` that can take focus back): first the
 * caller's handler, which can decide (`preventDefault`); otherwise, focus goes to `restoreFocusTo`. Without either of
 * the two, the window's own return of focus remains (`SheetContent`: the element that had it before opening).
 */
export function restoreFocus<E extends Event>(next?: (event: E) => void, restoreFocusTo?: RefObject<HTMLElement | null> | undefined) {
  return (event: E) => {
    next?.(event)
    const target = restoreFocusTo?.current
    if (!event.defaultPrevented && target) {
      event.preventDefault()
      target.focus()
    }
  }
}
