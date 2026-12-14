// Park UI (MIT) popover 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/popover.ts)
// From Park's `popover` recipe comes the form: l3 corners, the lg elevation in place of a border, 16px of padding, 320px
// wide (Park's `xs`), the title 16px medium.
// Behaviour: Ark UI's Popover (`@ark-ui/react/popover`: Root, Trigger, Anchor, Positioner, Content). The parts stay as
// before (`Popover`, `PopoverTrigger` with `asChild`, `PopoverContent` with `align`/`side`/`sideOffset`, `PopoverAnchor`,
// `PopoverHeader`/`Title`/`Description`). With `animated` true (off by default, never with prefers-reduced-motion) the
// card fades and moves towards or away from its anchor. Non-modal: Esc or a click outside close it and focus returns
// to the button, which carries `data-state="open"|"closed"`.
// A card that belongs to something that is not its button (the filters under a search field, the suggestions of a
// text box) needs no `PopoverTrigger`: the app opens it (`open`, `onOpenChange`) and says what it hangs from, with
// `PopoverAnchor` around that thing or, when it is drawn elsewhere, with `anchor` on the `Popover`. The anchor is part
// of the popover: a press on it, or the focus going to it, is not «outside» and does not close the card. To leave the
// focus where the user is typing, `PopoverContent initialFocus={false}`; Esc still closes the card, and the focus
// stays in the field. `width` is the card's width on the toolkit's scale; a long card scrolls in a `ScrollArea bounded`.
import * as React from "react"
import { Popover as PopoverPrimitive, usePopoverContext } from "@ark-ui/react/popover"
import { cn } from "../lib/utils"
import { useMotionAllowed } from "../internal/motion"
import { FrameTintsContext } from "../internal/frame"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { useMergedRef } from "../lib/refs"
import { inFloatingOverlay, inToasts } from "../internal/overlay"
import { PresentOverlayPortal } from "../internal/portal"
import { SharedTriggerIdContext } from "../internal/trigger-id"
import { Tooltip } from "./tooltip"

type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"

type ContentConfig = {
  side: Side
  align: Align
  sideOffset: number
  alignOffset?: number | undefined
  collisionPadding?: number | undefined
  initialFocus?: boolean | undefined
}

type PopoverState = {
  open: boolean
  setAnchor: (el: Element | null) => void
  setConfig: (next: ContentConfig) => void
  /** The id of the popover's button, shared with its hint (`PopoverTrigger hint`). */
  triggerId: string
}

const PopoverStateContext = React.createContext<PopoverState | null>(null)

type PopoverPart = "title" | "description"

/**
 * The card's own title and description, which name and describe it (`aria-labelledby`, `aria-describedby`). Zag looks
 * for them once, a frame after opening, and the card is drawn later in its portal, so it would not find them: each says
 * it is there itself, with the id Zag gives it.
 */
type PopoverParts = {
  ids: Record<PopoverPart, string | undefined>
  /** A part is drawn with this id, or is gone (`null`). */
  name: (part: PopoverPart, id: string | null) => void
}

const PopoverPartsContext = React.createContext<PopoverParts | null>(null)

/** Tells the card that this part is drawn, with its id, while it is. */
function useNamesCard(part: PopoverPart, id: string | undefined) {
  const name = React.useContext(PopoverPartsContext)?.name
  React.useLayoutEffect(() => {
    if (!name || !id) return
    name(part, id)
    return () => name(part, null)
  }, [name, part, id])
}

function placementOf(side: Side, align: Align): `${Side}` | `${Side}-start` | `${Side}-end` {
  return align === "center" ? side : `${side}-${align}`
}

type PopoverProps = {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  modal?: boolean | undefined
  /** Return focus to the trigger when the popover closes. Enabled by default. */
  restoreFocus?: boolean | undefined
  children?: React.ReactNode
  /**
   * What the card hangs from, when it is not its button and is drawn outside the popover (a search field in a bar):
   * the element, or a `ref` to it. The card is placed against it, and a press on it or the focus going to it does not
   * close the card. For a thing drawn inside the popover, `PopoverAnchor` around it does the same.
   */
  anchor?: Element | null | React.RefObject<Element | null> | undefined
}

/** True for what happened on `anchor` or inside it. */
const within = (anchor: Element | null, target: EventTarget | null | undefined): boolean =>
  anchor !== null && target instanceof Node && anchor.contains(target)

/** True for a press inside a nested floating overlay or notification stack opened alongside the popover. */
const inNestedOverlay = (target: EventTarget | null | undefined): boolean => inToasts(target) || inFloatingOverlay(target)

function Popover({ open: openProp, defaultOpen = false, onOpenChange, modal = false, restoreFocus = true, anchor: given, children }: PopoverProps) {
  const [inner, setInner] = React.useState(defaultOpen)
  const [wrapped, setAnchor] = React.useState<Element | null>(null)
  const [config, setConfig] = React.useState<ContentConfig>({ side: "bottom", align: "center", sideOffset: 4 })
  const open = openProp ?? inner

  const anchorNow = React.useCallback((): Element | null => {
    if (given !== undefined && given !== null) return "current" in given ? given.current : given
    return wrapped
  }, [given, wrapped])

  const positioning = React.useMemo(() => {
    const hasAnchor = given !== undefined && given !== null ? true : wrapped !== null
    return {
      placement: placementOf(config.side, config.align),
      gutter: config.sideOffset,
      ...(config.alignOffset !== undefined ? { offset: { crossAxis: config.alignOffset } } : {}),
      ...(config.collisionPadding !== undefined ? { overflowPadding: config.collisionPadding } : {}),
      ...(hasAnchor
        ? {
            getAnchorElement: () => {
              const element = anchorNow()
              // Keep the anchor's scroll ancestors when it is outside Ark's trigger or positioner.
              return element ? { contextElement: element, getBoundingClientRect: () => element.getBoundingClientRect() } : null
            },
          }
        : {}),
    }
  }, [config.side, config.align, config.sideOffset, config.alignOffset, config.collisionPadding, given, wrapped, anchorNow])

  const setConfigStable = React.useCallback((next: ContentConfig) => {
    setConfig((prev) =>
      prev.side === next.side &&
      prev.align === next.align &&
      prev.sideOffset === next.sideOffset &&
      prev.alignOffset === next.alignOffset &&
      prev.collisionPadding === next.collisionPadding &&
      prev.initialFocus === next.initialFocus
        ? prev
        : next,
    )
  }, [])

  const triggerId = `popover-trigger-${React.useId()}`
  const state = React.useMemo(() => ({ open, setAnchor, setConfig: setConfigStable, triggerId }), [open, setConfigStable, triggerId])

  const close = React.useCallback(() => {
    if (openProp === undefined) setInner(false)
    onOpenChange?.(false)
  }, [openProp, onOpenChange])

  // When `initialFocus={false}` focus stays in the anchor (e.g. a search box outside the popover): Esc on the page
  // still closes the card without closing an outer dialog/sheet or interrupting IME composition.
  React.useEffect(() => {
    if (!open || config.initialFocus !== false) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, config.initialFocus, close])

  return (
    <PopoverStateContext.Provider value={state}>
      <PopoverPrimitive.Root
        ids={{ trigger: triggerId }}
        open={open}
        modal={modal}
        autoFocus={config.initialFocus !== false}
        restoreFocus={restoreFocus}
        lazyMount
        unmountOnExit
        positioning={positioning}
        onInteractOutside={(event) => {
          const target = event.detail.originalEvent.target
          if (within(anchorNow(), target) || inNestedOverlay(target)) {
            event.preventDefault()
          }
        }}
        onOpenChange={(details) => {
          if (openProp === undefined) setInner(details.open)
          onOpenChange?.(details.open)
        }}
      >
        {children}
      </PopoverPrimitive.Root>
    </PopoverStateContext.Provider>
  )
}

type PopoverTriggerProps = React.ComponentProps<typeof PopoverPrimitive.Trigger> & {
  /**
   * The hint of an icon-only button that opens the popover (a `Tooltip` with this label). Give it here, never as a
   * `Tooltip` around the trigger: both would write their own id on the button and the popover would lose it.
   */
  hint?: string | undefined
  /** The hint fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

function PopoverTrigger({ asChild, children, hint, animated, ...props }: PopoverTriggerProps) {
  const ctx = React.useContext(PopoverStateContext)
  const trigger = (
    // As a child it stays the part it is (a `Button` keeps `data-slot="button"`, and with it the theme's button chrome).
    <PopoverPrimitive.Trigger {...(asChild ? {} : { 'data-slot': 'popover-trigger' })} asChild={asChild} {...props}>
      {children}
    </PopoverPrimitive.Trigger>
  )
  // A hint inside the button (a `ToolbarButton` that shows an icon alone) takes the popover's id for the button too. The
  // provider is the outermost element: a trigger with `asChild` hands its attributes to the element it wraps, which
  // a provider would drop.
  return (
    <SharedTriggerIdContext.Provider value={ctx?.triggerId}>
      {hint === undefined ? (
        trigger
      ) : (
        <Tooltip label={hint} animated={animated} triggerId={ctx?.triggerId}>
          {trigger}
        </Tooltip>
      )}
    </SharedTriggerIdContext.Provider>
  )
}

type PopoverContentProps = React.ComponentProps<"div"> & {
  align?: Align | undefined
  alignOffset?: number | undefined
  side?: Side | undefined
  sideOffset?: number | undefined
  collisionPadding?: number | undefined
  /** Set `false` to leave focus where the user is typing (for a card hanging from a search field). */
  initialFocus?: boolean | undefined
  /**
   * Animate the card opening and closing. Inherits the provider preference and respects reduced motion.
   */
  animated?: boolean | undefined
  /** How wide the card is: absent, 320px; `sm` 384px, `md` 448px, `lg` 512px, `xl` 576px, and never wider than the room the window leaves. */
  width?: PopoverWidth | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
}

/** The widths of a card above its own 320px: steps of the scale, named with the toolkit's words for a size (as `SheetWidth`). */
type PopoverWidth = "sm" | "md" | "lg" | "xl"
// Whole class names, so that Tailwind finds them in this file.
const WIDTH_CLASS: Record<PopoverWidth, string> = {
  sm: "w-sm",
  md: "w-md",
  lg: "w-lg",
  xl: "w-xl",
}

function PopoverContent({
  className,
  style,
  align = "center",
  alignOffset,
  side = "bottom",
  sideOffset = 4,
  collisionPadding,
  initialFocus,
  animated,
  width,
  tint,
  ref,
  ...props
}: PopoverContentProps) {
  const state = React.useContext(PopoverStateContext)
  const setConfig = state?.setConfig
  React.useLayoutEffect(() => {
    setConfig?.({ side, align, sideOffset, alignOffset, collisionPadding, initialFocus })
  }, [setConfig, side, align, sideOffset, alignOffset, collisionPadding, initialFocus])

  const popover = usePopoverContext()
  const frameTints = React.useContext(FrameTintsContext)
  const open = popover.open
  const motion = useMotionAllowed(animated)
  // The title and the description drawn in the card name and describe it (`PopoverTitle`, `PopoverDescription`).
  const [named, setNamed] = React.useState<Partial<Record<PopoverPart, string>>>({})
  const name = React.useCallback((part: PopoverPart, id: string | null) => {
    setNamed((was) => (was[part] === (id ?? undefined) ? was : { ...was, [part]: id ?? undefined }))
  }, [])
  const titleId = popover.getTitleProps().id
  const descriptionId = popover.getDescriptionProps().id
  const parts = React.useMemo<PopoverParts>(() => ({ ids: { title: titleId, description: descriptionId }, name }), [titleId, descriptionId, name])
  return (
    <PresentOverlayPortal>
      <PopoverPrimitive.Positioner data-slot="popover-positioner" className="outline-none">
        <PopoverPartsContext.Provider value={parts}>
          <PopoverPrimitive.Content
            data-slot="popover-content"
            ref={ref}
            data-surface-motion={motion ? "popup" : undefined}
            data-anchor-side={motion ? side : undefined}
            className={cn(
              "w-80 max-w-[var(--available-width,calc(100%-1rem))] max-h-(--available-height) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-hidden",
              width && WIDTH_CLASS[width],
              className,
            )}
            // A name given by the app (`aria-label`, `aria-labelledby`) stays the card's.
            aria-labelledby={props["aria-label"] ? undefined : named.title}
            aria-describedby={named.description}
            {...props}
            {...tintAttrs(tint ?? frameTints?.menu, { region: "menu", style })}
            inert={!open || props.inert}
          />
        </PopoverPartsContext.Provider>
      </PopoverPrimitive.Positioner>
    </PresentOverlayPortal>
  )
}

/** A reference other than the button for the card's position. */
function PopoverAnchor({ ref, ...props }: React.ComponentProps<"div">) {
  const setAnchor = React.useContext(PopoverStateContext)?.setAnchor
  const refs = useMergedRef(setAnchor, ref)
  return <div data-slot="popover-anchor" ref={refs} {...props} />
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="popover-header" className={cn("flex flex-col gap-2 text-sm", className)} {...props} />
}

/** The card's title: it names the card for screen readers (`aria-labelledby` on the card). */
function PopoverTitle({ className, id, ...props }: React.ComponentProps<typeof PopoverPrimitive.Title>) {
  const parts = React.useContext(PopoverPartsContext)
  const own = id ?? parts?.ids.title
  useNamesCard("title", own)
  return <PopoverPrimitive.Title data-slot="popover-title" className={cn("type-headline", className)} {...props} {...(own ? { id: own } : {})} />
}

/** The card's description: inside a `PopoverContent` it describes the card (`aria-describedby`); elsewhere a plain line. */
function PopoverDescription({ className, id, ...props }: React.ComponentProps<"p">) {
  const parts = React.useContext(PopoverPartsContext)
  const own = id ?? parts?.ids.description
  useNamesCard("description", own)
  return <p data-slot="popover-description" id={own} className={cn("text-muted-foreground", className)} {...props} />
}

export type { PopoverWidth }
export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor, PopoverHeader, PopoverTitle, PopoverDescription }
