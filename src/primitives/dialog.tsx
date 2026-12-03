// Park UI (MIT) dialog 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/dialog.ts)
// From Park's `dialog` recipe comes the form: the window on the raised sheet with l3 corners and the lg elevation in
// place of a border, 16px of padding (24px from 768px) and as much between its parts; the backdrop is the toolkit's one
// backdrop (`BACKDROP`: the elevation's `drop` color at 40%, the same for every overlay that dims); the close button is a
// 36px plain icon button (Park's sm), muted at rest and the ink under the pointer, like the sheet's. The title is 16px
// semibold (Park's is 18px: R7, text sizes from the toolkit's tokens) and the header is aligned to the start at every width.
// Behaviour: Ark UI's Dialog (`@ark-ui/react/dialog`: Root, Trigger, Backdrop, Positioner, Content, Title, Description,
// CloseTrigger). Colors and borders are the tokens from `theme.css`.
import * as React from "react"
import { Dialog as DialogPrimitive, useDialogContext } from "@ark-ui/react/dialog"
import { Icon } from "../icons"

import { cn } from "../lib/utils"
import { useWords } from "../words"
import { Button, QUIET_ICON } from "./button"
import { BACKDROP, TOASTS_ATTR, inFloatingOverlay, inTitleBar, inToasts, keepWindowOpen } from "../internal/overlay"
import { OverlayPortal, PresentOverlayPortal } from "../internal/portal"
import { useMotionAllowed } from "../internal/motion"
import { useMergedRef } from "../lib/refs"

type FocusConfig = {
  initialFocus?: React.RefObject<HTMLElement | null> | false | undefined
  finalFocus?: (() => boolean | HTMLElement | null | void) | React.RefObject<HTMLElement | null> | false | undefined
}

const DialogOptions = React.createContext({ modal: true, setFocus: (_next: FocusConfig) => {} })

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

  // When a caller provides a custom `finalFocus` handler (such as `components/Dialog`'s `useCloseFocus`),
  // run it when the dialog transitions from open to closed.
  React.useEffect(() => {
    const prev = wasOpen.current
    wasOpen.current = open
    if (prev && !open && typeof focusConfig.finalFocus === "function") {
      focusConfig.finalFocus()
    }
  }, [open, focusConfig.finalFocus])

  const disableRestore = typeof focusConfig.finalFocus === "function" || focusConfig.finalFocus === false
  const finalFocusEl =
    focusConfig.finalFocus && typeof focusConfig.finalFocus === "object"
      ? () => (focusConfig.finalFocus && typeof focusConfig.finalFocus === "object" ? focusConfig.finalFocus.current : null)
      : undefined
  const initialFocusEl =
    focusConfig.initialFocus === false
      ? () => false as const
      : focusConfig.initialFocus && typeof focusConfig.initialFocus === "object"
        ? () => (focusConfig.initialFocus && typeof focusConfig.initialFocus === "object" ? focusConfig.initialFocus.current : null)
        : undefined

  const persistentElements = React.useMemo(
    () =>
      open && typeof document !== "undefined" && document.querySelector(`[${TOASTS_ATTR}]`)
        ? [() => document.querySelector<HTMLElement>(`[${TOASTS_ATTR}]`)]
        : undefined,
    [open],
  )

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
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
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
 * The widest a centred dialog grows, from the `sm` width of the window up (under it, the window less a margin):
 * `md` 512px, a name or a confirmation (the default); `lg` 672px, a form of several fields; `xl` 896px, a list or a
 * table to choose from. Steps of the scale, named with the toolkit's words for a size.
 */
export type DialogWidth = "md" | "lg" | "xl"
// Whole class names, so that Tailwind finds them in this file.
const WIDTH_CLASS: Record<DialogWidth, string> = { md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" }

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ref,
  animated,
  width = "md",
  initialFocus,
  finalFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  /** Animate the window and backdrop together. Inherits the provider preference and respects reduced motion. */
  animated?: boolean | undefined
  /** How wide the window grows on a wide screen: `md` by default (see `DialogWidth`). */
  width?: DialogWidth | undefined
  initialFocus?: FocusConfig["initialFocus"]
  finalFocus?: FocusConfig["finalFocus"]
}) {
  const { setFocus } = React.useContext(DialogOptions)
  React.useLayoutEffect(() => {
    setFocus({ initialFocus, finalFocus })
  }, [setFocus, initialFocus, finalFocus])

  const words = useWords()
  const { open } = useDialogContext()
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
          className={cn(
            // Centred without a translation: a translated window would be the containing block of what is `fixed` inside it (the date card), and its scrolling would clip it.
            "pointer-events-auto relative grid h-fit max-h-[calc(100%-2rem)] w-full max-w-[calc(100%-2rem)] gap-6 overflow-y-auto overscroll-contain rounded-lg bg-overlay p-4 text-sm shadow-lg outline-none md:p-6",
            WIDTH_CLASS[width],
            className,
          )}
          {...props}
          inert={!open || props.inert}
        >
          {children}
          {showCloseButton && (
            <DialogPrimitive.CloseTrigger asChild data-slot="dialog-close">
              <Button
                variant="ghost"
                size="icon-sm"
                className={cn("absolute top-3 end-3", QUIET_ICON)}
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

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5 text-start", className)}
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
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-base font-semibold", className)}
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
