// Modal dialog and right-side drawer sheet composed from `primitives/dialog` and `primitives/sheet` (Ark UI),
// with controlled focus return (`onCloseAutoFocus`, `restoreFocusTo`) and the toolkit's motion preference.
import type * as React from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  Dialog as DialogRoot,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogWidth,
} from '../primitives/dialog'
import { restoreFocus, SHEET_TOASTS_ROOM } from '../internal/overlay'
import { cn } from '../lib/utils'
import { usePortalContainer } from '../internal/portal-container'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '../primitives/sheet'

export type DialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Accessible title of the window. */
  title: string
  description?: string
  children?: React.ReactNode
  /** Actions at the bottom (usually a primary `Button` and a `ghost` one). */
  footer?: React.ReactNode
  /**
   * Where focus goes when it closes: the window opens from state, not from a `Trigger` that would get focus back, and
   * without this focus ends up on the `body`. `restoreFocusTo` is the element that opened it; `onCloseAutoFocus` speaks
   * first and can decide for itself (`event.preventDefault()`, then move focus wherever it wants). Both are optional.
   */
  restoreFocusTo?: RefObject<HTMLElement | null> | undefined
  onCloseAutoFocus?: ((event: Event) => void) | undefined
  /**
   * The form opens in a side panel on the right, like a details sheet.
   * Without it, it is a window in the center of the page: the short confirmations.
   */
  drawer?: boolean | undefined
  /**
   * How wide the centred window grows on a wide screen: `md` (a name, a confirmation; the default), `lg` (a form of
   * several fields) or `xl` (a list or a table to choose from). Not used by a `drawer`, which has its own width.
   */
  width?: DialogWidth | undefined
  animated?: boolean | undefined
}

/**
 * Focus on close, decided the way Radix does it. Base UI calls `finalFocus` while it unmounts the panel, when the rest
 * of the page is still `aria-hidden` (an effect removes it later): a handler that looks for a button by role would not
 * find it. So Base UI is told not to move anything (`false`) and the decision is made one turn later
 * (`setTimeout` 0, like Radix's `FocusScope`), with the page visible again: first the caller's handler, with a
 * cancelable event; if it does not cancel, `restoreFocusTo` (`restoreFocus`); if that is missing, the element that had
 * focus on open, if it is still there and is not the `body`. Once per close, and never if the window was reopened.
 * `then` runs after that: what a choice in the window does, which may move the focus on (the command palette).
 */
export function useCloseFocus(open: boolean, onCloseAutoFocus: DialogProps['onCloseAutoFocus'], restoreFocusTo: DialogProps['restoreFocusTo'], then?: () => void) {
  const owner = usePortalContainer()?.ownerDocument ?? (typeof document === 'undefined' ? null : document)
  const state = useRef({ open: false, session: 0, handled: -1, before: null as Element | null })
  const s = state.current
  // In render, not in an effect: Base UI's effects (the children's, so they run first) have already moved focus inside.
  if (open && !s.open) {
    s.session += 1
    s.before = owner?.activeElement ?? null
  }
  s.open = open
  const latest = useRef({ onCloseAutoFocus, restoreFocusTo, then })
  latest.current = { onCloseAutoFocus, restoreFocusTo, then }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current)
  }, [])
  return useCallback((): boolean => {
    const session = state.current.session
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      const now = state.current
      if (now.open || now.handled === session || now.session !== session) return
      now.handled = session
      const event = new Event('closeautofocus', { cancelable: true })
      restoreFocus(latest.current.onCloseAutoFocus, latest.current.restoreFocusTo)(event)
      const before = now.before
      if (!event.defaultPrevented && before?.isConnected && before !== before.ownerDocument.body && 'focus' in before) (before as HTMLElement).focus()
      latest.current.then?.()
    }, 0)
    return false
  }, [])
}

/**
 * Whether there is more of a scrolling box above and below what is seen: the hairlines of a window whose message is
 * longer than it, under its title and over its buttons, show that the text goes on.
 */
function useScrollEdges(open: boolean) {
  const [edges, setEdges] = useState({ above: false, below: false })
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    if (!open || !box) return
    const read = () => {
      const above = box.scrollTop > 0
      const below = box.scrollTop + box.clientHeight < box.scrollHeight - 1
      setEdges((was) => (was.above === above && was.below === below ? was : { above, below }))
    }
    read()
    box.addEventListener('scroll', read, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    observer?.observe(box)
    for (const child of Array.from(box.children)) observer?.observe(child)
    return () => {
      box.removeEventListener('scroll', read)
      observer?.disconnect()
    }
  }, [open, box])
  return { edges, ref: setBox }
}

/**
 * Modal window on a raised surface: a name to change, a profile, confirmations. Built like a window of the system: the
 * title stays at the top with the close button, and the person moves the window by it with the mouse; the buttons stay
 * at the foot; only what is between them, the description and the content, scrolls when it is longer than the window.
 */
export function Dialog({ open, onOpenChange, title, description, children, footer, restoreFocusTo, onCloseAutoFocus, drawer = false, width, animated }: DialogProps) {
  const finalFocus = useCloseFocus(open, onCloseAutoFocus, restoreFocusTo)
  // Keep the last open content during close animations when callers clear title/children/footer as `open` turns false.
  const snapshot = useRef({ title, description, children, footer })
  if (open) snapshot.current = { title, description, children, footer }
  const shown = open ? { title, description, children, footer } : snapshot.current
  const { edges, ref: scroll } = useScrollEdges(open && !drawer)
  // The sheet gives focus back by itself to whoever had it before it opened.
  if (drawer) return (
    <Sheet open={open} onOpenChange={(next) => onOpenChange(next)}>
      <SheetContent side="right" cover animated={animated} className={cn('gap-5 overflow-hidden p-6 sm:max-w-xl', SHEET_TOASTS_ROOM)} onCloseAutoFocus={restoreFocus(onCloseAutoFocus, restoreFocusTo)}>
        <SheetHeader className="shrink-0 p-0 pe-6">
          <SheetTitle>{shown.title}</SheetTitle>
          {shown.description ? <SheetDescription>{shown.description}</SheetDescription> : null}
        </SheetHeader>
        {/* The room of a focus ring drawn outside its control (2px, offset 2px): a scrolling box would cut it off at its edges. */}
        <div className="relative -m-1 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1">{shown.children}</div>
        {shown.footer ? <SheetFooter className="shrink-0 flex-row flex-wrap justify-end p-0">{shown.footer}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  )
  const hasBody = Boolean(shown.description) || (shown.children !== undefined && shown.children !== null && shown.children !== false)
  return (
    <DialogRoot open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent animated={animated} width={width} finalFocus={finalFocus} movable className="flex flex-col gap-0 overflow-hidden p-0 md:p-0">
        {/* The title bar: room at the end for the close button, which stays in its corner however long the message. */}
        <DialogHeader className={cn('shrink-0 border-b px-4 pt-4 pe-12 md:px-6 md:pt-6 md:pe-14', edges.above ? 'border-line' : 'border-transparent', 'pb-3')}>
          <DialogTitle>{shown.title}</DialogTitle>
        </DialogHeader>
        {hasBody ? (
          <div
            ref={scroll}
            data-slot="dialog-body"
            className={cn(
              // The room of a focus ring drawn outside its control (2px, offset 2px) at the foot of the scrolling box.
              'flex min-h-0 flex-auto flex-col gap-6 overflow-y-auto overscroll-contain px-4 pb-1 md:px-6',
              // 24px from the title to the content, 12px to the description that goes with it; fixed, so nothing moves as it scrolls.
              shown.description ? 'pt-0' : 'pt-3',
              shown.footer ? null : 'pb-4 md:pb-6',
            )}
          >
            {shown.description ? <DialogDescription>{shown.description}</DialogDescription> : null}
            {shown.children}
          </div>
        ) : null}
        {shown.footer ? (
          <DialogFooter className={cn('shrink-0 border-t px-4 pb-4 md:px-6 md:pb-6', edges.below ? 'border-line' : 'border-transparent', 'pt-5')}>
            {shown.footer}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </DialogRoot>
  )
}
