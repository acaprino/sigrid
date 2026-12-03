// Park UI (MIT) menu 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/menu.ts)
// From Park's `menu` recipe comes the form (md): the card with l3 corners and the md elevation in place of a border,
// 4px of padding and 2px between items; items 40px tall with l2 corners and a quiet fill on the highlighted one.
// Behaviour: Ark UI's Menu (`@ark-ui/react/menu`: Root, Trigger, Positioner, Content, Item, CheckboxItem,
// RadioItemGroup, RadioItem, ItemGroup, Separator, TriggerItem). The parts stay as before (`DropdownMenuTrigger`,
// `DropdownMenuItem`…) with the same props (`asChild`, `onSelect`, `variant`, `inset`, `align`, `sideOffset`).
// With `animated` true (off by default, never with prefers-reduced-motion) the card enters with a short fade.
// Enter, Space and down arrow on the button open the menu with focus on the first item, arrows do not wrap by default,
// Esc closes and returns focus to the button, type-ahead comes from Ark UI, and the button carries `data-state="open"|"closed"`.
import * as React from "react"
import { Menu } from "@ark-ui/react/menu"
import { Check as CheckIcon, ChevronRight as ChevronRightIcon, Circle as CircleIcon } from "../internal/sigrid-icons"
import { cn } from "../lib/utils"
import { KEY_CAP } from "./kbd"
import { GROUP_LABEL, LIST_CARD, LIST_ROW, ROW_POPUP_OPEN } from "../lib/rows"
import { useEntrance } from "../internal/motion"
import { useMergedRef } from "../lib/refs"
import { OverlayPortal, PresentOverlayPortal } from "../internal/portal"
import { SharedTriggerIdContext } from "../internal/trigger-id"
import { Tooltip } from "./tooltip"

type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"
type VirtualAnchor = { getBoundingClientRect: () => DOMRect | { x: number; y: number; width: number; height: number; top: number; left: number; right: number; bottom: number } }
type Anchor = Element | VirtualAnchor | null | undefined

type ContentConfig = {
  side: Side
  align: Align
  sideOffset: number
  alignOffset?: number | undefined
  collisionPadding?: number | undefined
  anchor?: Anchor
  finalFocus?: React.RefObject<HTMLElement | null> | undefined
}

type MenuContextValue = {
  setConfig: (next: ContentConfig) => void
  registerSelect: (value: string, fn: (() => void) | undefined) => () => void
  setContentEl?: ((el: HTMLDivElement | null) => void) | undefined
  close?: (() => void) | undefined
  /** The id of the menu's button, shared with its hint (`DropdownMenuTrigger hint`). */
  triggerId?: string | undefined
}

const MenuStateContext = React.createContext<MenuContextValue | null>(null)

function placementOf(side: Side, align: Align): `${Side}` | `${Side}-start` | `${Side}-end` {
  return align === "center" ? side : `${side}-${align}`
}

type DropdownMenuProps = {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  loopFocus?: boolean | undefined
  // Kept for caller compatibility; Ark UI menus are non-modal by default.
  modal?: boolean | undefined
  children?: React.ReactNode
}

const FOCUSABLE_OUTSIDE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable=""], [contenteditable="true"]'

function DropdownMenu({ open: openProp, defaultOpen = false, onOpenChange, loopFocus = false, children }: DropdownMenuProps) {
  const [inner, setInner] = React.useState(defaultOpen)
  const open = openProp ?? inner
  const [config, setConfig] = React.useState<ContentConfig>({ side: "bottom", align: "center", sideOffset: 4 })
  const handlers = React.useRef(new Map<string, () => void>())
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const dismissedToOutsideFocus = React.useRef(false)
  const triggerId = `menu-trigger-${React.useId()}`

  const setConfigStable = React.useCallback((next: ContentConfig) => {
    setConfig((prev) =>
      prev.side === next.side &&
      prev.align === next.align &&
      prev.sideOffset === next.sideOffset &&
      prev.alignOffset === next.alignOffset &&
      prev.collisionPadding === next.collisionPadding &&
      prev.anchor === next.anchor &&
      prev.finalFocus === next.finalFocus
        ? prev
        : next,
    )
  }, [])

  const registerSelect = React.useCallback((value: string, fn: (() => void) | undefined) => {
    if (!fn) return () => {}
    handlers.current.set(value, fn)
    return () => {
      if (handlers.current.get(value) === fn) handlers.current.delete(value)
    }
  }, [])

  const positioning = React.useMemo(() => {
    const anchor = config.anchor
    return {
      placement: placementOf(config.side, config.align),
      gutter: config.sideOffset,
      ...(config.alignOffset !== undefined ? { offset: { crossAxis: config.alignOffset } } : {}),
      ...(config.collisionPadding !== undefined ? { overflowPadding: config.collisionPadding } : {}),
      ...(anchor
        ? {
            getAnchorRect: () => {
              const rect = anchor.getBoundingClientRect()
              return { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
            },
          }
        : {}),
    }
  }, [config.side, config.align, config.sideOffset, config.alignOffset, config.collisionPadding, config.anchor])

  const setContentEl = React.useCallback((el: HTMLDivElement | null) => {
    contentRef.current = el
  }, [])
  const restoreFocus = React.useCallback(() => {
    const skipOutside = dismissedToOutsideFocus.current
    dismissedToOutsideFocus.current = false
    const target = config.finalFocus?.current
    const menuEl = contentRef.current
    if (!skipOutside && target) {
      queueMicrotask(() => {
        if (!target.isConnected) return
        const active = target.ownerDocument.activeElement
        const stillHere = active === null || active === target.ownerDocument.body || active === target.ownerDocument.documentElement || (menuEl !== null && menuEl.contains(active))
        if (stillHere) target.focus()
      })
    }
  }, [config.finalFocus])
  const close = React.useCallback(() => {
    if (openProp === undefined) setInner(false)
    onOpenChange?.(false)
    restoreFocus()
  }, [openProp, onOpenChange, restoreFocus])
  const state = React.useMemo(() => ({ setConfig: setConfigStable, registerSelect, setContentEl, close, triggerId }), [setConfigStable, registerSelect, setContentEl, close, triggerId])

  return (
    <MenuStateContext.Provider value={state}>
      <Menu.Root
        ids={{ trigger: triggerId }}
        open={open}
        loopFocus={loopFocus}
        lazyMount
        unmountOnExit
        immediate
        positioning={positioning}
        onPointerDownOutside={(event) => {
          const target = event.detail.originalEvent.target
          dismissedToOutsideFocus.current = target instanceof Element && target.closest(FOCUSABLE_OUTSIDE) !== null
        }}
        onSelect={(details) => {
          handlers.current.get(details.value)?.()
        }}
        onOpenChange={(details) => {
          if (openProp === undefined) setInner(details.open)
          onOpenChange?.(details.open)
          if (!details.open) restoreFocus()
        }}
      >
        {children}
      </Menu.Root>
    </MenuStateContext.Provider>
  )
}

function DropdownMenuPortal({ children, container }: { children: React.ReactNode; container?: HTMLElement | null | undefined }) {
  return <OverlayPortal container={container}>{children}</OverlayPortal>
}

type DropdownMenuTriggerProps = React.ComponentProps<typeof Menu.Trigger> & {
  /**
   * The hint of an icon-only button that opens the menu (a `Tooltip` with this label). Give it here, never as a
   * `Tooltip` around the trigger: both would write their own id on the button, and the menu would lose its name and
   * the button to give the focus back to.
   */
  hint?: string | undefined
  /** The key that opens the menu, after the hint. */
  hintShortcut?: string | undefined
  /** The hint fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

function DropdownMenuTrigger({ asChild, children, hint, hintShortcut, animated, ...props }: DropdownMenuTriggerProps) {
  const ctx = React.useContext(MenuStateContext)
  const trigger = (
    <Menu.Trigger data-slot="dropdown-menu-trigger" asChild={asChild} {...props}>
      {children}
    </Menu.Trigger>
  )
  // A hint inside the button (a `ToolbarButton` that shows an icon alone) takes the menu's id for the button too. The
  // provider is the outermost element: a trigger with `asChild` hands its attributes to the element it wraps, which
  // a provider would drop.
  return (
    <SharedTriggerIdContext.Provider value={ctx?.triggerId}>
      {hint === undefined ? (
        trigger
      ) : (
        <Tooltip label={hint} shortcut={hintShortcut} animated={animated} triggerId={ctx?.triggerId}>
          {trigger}
        </Tooltip>
      )}
    </SharedTriggerIdContext.Provider>
  )
}

/**
 * The card of a menu and of a submenu: the list's card (`LIST_CARD`) with l3 corners (Park's menu). It is at least
 * 160px wide when there is room, and a menu taller than the space on its side scrolls.
 */
const CARD = cn(LIST_CARD, "max-h-(--available-height) min-w-[min(--spacing(40),var(--available-width,100vw))] origin-(--transform-origin) overflow-x-hidden rounded-lg outline-hidden")

/** A short entrance of the card (a fade, a few pixels from the side of its button), only with `animated`. */
function useEnter(animated: boolean | undefined) {
  return useEntrance<HTMLElement>(animated, (motion, el) => motion.enterPopup(el))
}

type DropdownMenuContentProps = React.ComponentProps<"div"> & {
  align?: Align | undefined
  alignOffset?: number | undefined
  side?: Side | undefined
  sideOffset?: number | undefined
  collisionPadding?: number | undefined
  anchor?: Anchor
  /** Element to restore focus to when a triggerless menu (such as `ContextMenu`) closes. */
  finalFocus?: React.RefObject<HTMLElement | null> | undefined
  /** The card enters with a short fade (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/**
 * Zag's `focusMenu` schedules a `requestAnimationFrame` on open without cancelling it on close. If the menu closes
 * before that frame runs (while Presence still keeps the node mounted), the stale frame steals focus into the closing
 * popup right before unmount and drops focus to `document.body`. Bounce focus back to where it came from.
 */
function rejectClosingFocus(event: React.FocusEvent<HTMLDivElement>): boolean {
  if (event.currentTarget.dataset.state !== "closed") return false
  const previous = event.relatedTarget
  if (previous instanceof HTMLElement && previous.isConnected && !event.currentTarget.contains(previous)) {
    previous.focus({ preventScroll: true })
  } else if (event.target instanceof HTMLElement) {
    event.target.blur()
  }
  return true
}

function DropdownMenuContent({
  className,
  align = "center",
  alignOffset,
  side = "bottom",
  sideOffset = 4,
  collisionPadding,
  anchor,
  finalFocus,
  animated,
  ref,
  ...props
}: DropdownMenuContentProps) {
  const ctx = React.useContext(MenuStateContext)
  const setConfig = ctx?.setConfig
  const setContentEl = ctx?.setContentEl
  React.useLayoutEffect(() => {
    setConfig?.({ side, align, sideOffset, alignOffset, collisionPadding, anchor, finalFocus })
  }, [setConfig, side, align, sideOffset, alignOffset, collisionPadding, anchor, finalFocus])

  const localRef = React.useRef<HTMLDivElement | null>(null)
  const enter = useEnter(animated)
  const refs = useMergedRef<HTMLDivElement>(localRef, setContentEl, enter, ref)

  // Triggerless menus (such as `ContextMenu`) carry `aria-label` without a rendered trigger element; remove Ark's
  // dangling `aria-labelledby` IDREF so screen readers and a11y audits see a clean label.
  React.useLayoutEffect(() => {
    const el = localRef.current
    if (!el || !props["aria-label"]) return
    const labelledBy = el.getAttribute("aria-labelledby")
    if (labelledBy && !el.ownerDocument.getElementById(labelledBy)) {
      el.removeAttribute("aria-labelledby")
    }
  })
  return (
    <PresentOverlayPortal>
      <Menu.Positioner data-slot="dropdown-menu-positioner" className="outline-none">
        <Menu.Content
          data-slot="dropdown-menu-content"
          data-picker-surface=""
          ref={refs}
          className={cn(CARD, className)}
          {...props}
          onFocus={(event) => {
            if (rejectClosingFocus(event)) return
            props.onFocus?.(event)
          }}
          onKeyDown={(event) => {
            props.onKeyDown?.(event)
            if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
              event.preventDefault()
              ctx?.close?.()
            }
          }}
        />
      </Menu.Positioner>
    </PresentOverlayPortal>
  )
}

function DropdownMenuGroup({ ...props }: React.ComponentProps<typeof Menu.ItemGroup>) {
  return <Menu.ItemGroup data-slot="dropdown-menu-group" {...props} />
}

/** A row of the menu: the row of every list (`LIST_ROW`) with l2 corners, Park's menu item. */
const ITEM = cn(
  LIST_ROW,
  "rounded-md outline-hidden focus-visible:bg-selected/60 focus-visible:text-ink data-[inset]:ps-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
)

type DropdownMenuItemProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  value?: string | undefined
  disabled?: boolean | undefined
  closeOnSelect?: boolean | undefined
  inset?: boolean | undefined
  variant?: "default" | "destructive" | undefined
  /** The item was chosen (click, Enter or Space); then the menu closes. */
  onSelect?: ((event?: React.MouseEvent<HTMLElement>) => void) | undefined
}

function DropdownMenuItem({ className, value: valueProp, disabled, closeOnSelect, inset, variant = "default", onSelect, onClick, ...props }: DropdownMenuItemProps) {
  const autoId = React.useId()
  const value = valueProp ?? autoId
  const ctx = React.useContext(MenuStateContext)
  const onSelectRef = React.useRef(onSelect)
  onSelectRef.current = onSelect

  // Register for keyboard selection (`Menu.Root onSelect`) and guard against double firing on click.
  const firedByClick = React.useRef(false)
  React.useEffect(() => {
    if (!ctx) return
    return ctx.registerSelect(value, () => {
      if (firedByClick.current) {
        firedByClick.current = false
        return
      }
      onSelectRef.current?.()
    })
  }, [ctx, value])

  return (
    <Menu.Item
      value={value}
      disabled={disabled}
      closeOnSelect={closeOnSelect}
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        ITEM,
        "[&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10 data-[variant=destructive]:data-highlighted:text-destructive data-[variant=destructive]:active:bg-destructive/16 data-[variant=destructive]:active:text-destructive data-[variant=destructive]:focus-visible:bg-destructive/10 data-[variant=destructive]:focus-visible:text-destructive data-[variant=destructive]:*:[svg]:text-destructive!",
        className,
      )}
      onClick={(event) => {
        if (disabled) return
        onClick?.(event)
        if (onSelectRef.current) {
          firedByClick.current = true
          onSelectRef.current(event)
          // Ark tells `Menu.Root onSelect` of the same choice from a microtask that may be queued after this one: the
          // guard lasts until the next task, after every microtask of the click, so the choice runs once.
          setTimeout(() => {
            firedByClick.current = false
          }, 0)
        }
      }}
      {...props}
    />
  )
}

type DropdownMenuCheckboxItemProps = Omit<React.ComponentProps<typeof Menu.CheckboxItem>, "value"> & {
  value?: string | undefined
}

function DropdownMenuCheckboxItem({ className, value: valueProp, children, ...props }: DropdownMenuCheckboxItemProps) {
  const autoId = React.useId()
  return (
    <Menu.CheckboxItem
      value={valueProp ?? autoId}
      data-slot="dropdown-menu-checkbox-item"
      className={cn(ITEM, "pe-2 ps-8", className)}
      {...props}
    >
      <span className="pointer-events-none absolute start-2 flex size-4 items-center justify-center">
        <Menu.ItemIndicator data-slot="dropdown-menu-indicator">
          <CheckIcon className="size-4" />
        </Menu.ItemIndicator>
      </span>
      <Menu.ItemText>{children}</Menu.ItemText>
    </Menu.CheckboxItem>
  )
}

/**
 * The value an empty choice («No filter», `""`) has inside Ark, which takes `""` for no value at all: the arrows would
 * stop on it and Enter would choose nothing. The app never sees it.
 */
const EMPTY_CHOICE = "sigrid-empty-choice"
const inside = (value: string | undefined) => (value === "" ? EMPTY_CHOICE : value)
const outside = (value: string) => (value === EMPTY_CHOICE ? "" : value)

function DropdownMenuRadioGroup({ onValueChange, value, ...props }: Omit<React.ComponentProps<typeof Menu.RadioItemGroup>, "onValueChange"> & { onValueChange?: ((value: string) => void) | undefined }) {
  return (
    <Menu.RadioItemGroup
      data-slot="dropdown-menu-radio-group"
      {...(value !== undefined ? { value: inside(value) } : {})}
      onValueChange={onValueChange ? (details) => onValueChange(outside(details.value)) : undefined}
      {...props}
    />
  )
}

function DropdownMenuRadioItem({ className, children, value, ...props }: React.ComponentProps<typeof Menu.RadioItem>) {
  return (
    <Menu.RadioItem data-slot="dropdown-menu-radio-item" value={inside(value) ?? value} className={cn(ITEM, "pe-2 ps-8", className)} {...props}>
      <span className="pointer-events-none absolute start-2 flex size-4 items-center justify-center">
        <Menu.ItemIndicator data-slot="dropdown-menu-indicator">
          <CircleIcon className="size-2 fill-current" />
        </Menu.ItemIndicator>
      </span>
      <Menu.ItemText>{children}</Menu.ItemText>
    </Menu.RadioItem>
  )
}

/**
 * The heading of a group of items ("Move to…"): plain text, as before.
 */
function DropdownMenuLabel({ className, inset, ...props }: React.ComponentProps<"div"> & { inset?: boolean | undefined }) {
  return (
    <div
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn("flex h-(--row-height) items-center px-2 text-ink-mute data-[inset]:ps-8", GROUP_LABEL, className)}
      {...props}
    />
  )
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator data-slot="dropdown-menu-separator" className={cn("-mx-1 my-0.5 h-px bg-border", className)} {...props} />
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      // A key hint (R5): plain 12px muted text, hidden on a phone (narrow and with a finger).
      className={cn("ms-auto ps-4 text-2xs leading-none font-medium text-ink-mute max-md:pointer-coarse:hidden", KEY_CAP, className)}
      {...props}
    />
  )
}

type DropdownMenuSubProps = {
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  children?: React.ReactNode
}

function DropdownMenuSub({ open, defaultOpen, onOpenChange, children }: DropdownMenuSubProps) {
  const handlers = React.useRef(new Map<string, () => void>())
  const [gutter, setGutter] = React.useState(2)
  const registerSelect = React.useCallback((value: string, fn: (() => void) | undefined) => {
    if (!fn) return () => {}
    handlers.current.set(value, fn)
    return () => {
      if (handlers.current.get(value) === fn) handlers.current.delete(value)
    }
  }, [])
  const setConfig = React.useCallback((next: ContentConfig) => {
    setGutter((prev) => (prev === next.sideOffset ? prev : next.sideOffset))
  }, [])
  const positioning = React.useMemo(() => ({ placement: placementOf("right", "start"), gutter }), [gutter])
  const state = React.useMemo(() => ({ setConfig, registerSelect }), [setConfig, registerSelect])
  return (
    <MenuStateContext.Provider value={state}>
      <Menu.Root
        {...(open !== undefined ? { open } : {})}
        {...(defaultOpen !== undefined ? { defaultOpen } : {})}
        lazyMount
        unmountOnExit
        onSelect={(details) => handlers.current.get(details.value)?.()}
        onOpenChange={onOpenChange ? (details) => onOpenChange(details.open) : undefined}
        positioning={positioning}
      >
        {children}
      </Menu.Root>
    </MenuStateContext.Provider>
  )
}

function DropdownMenuSubTrigger({
  className,
  inset,
  disabled,
  children,
  ...props
}: React.ComponentProps<"div"> & { inset?: boolean | undefined; disabled?: boolean | undefined }) {
  return (
    <Menu.TriggerItem
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      data-disabled={disabled ? "" : undefined}
      aria-disabled={disabled ? true : undefined}
      className={cn(
        ITEM,
        ROW_POPUP_OPEN,
        "[&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ms-auto size-4" />
    </Menu.TriggerItem>
  )
}

function DropdownMenuSubContent({
  className,
  sideOffset = 2,
  ...props
}: React.ComponentProps<"div"> & { sideOffset?: number | undefined }) {
  const ctx = React.useContext(MenuStateContext)
  const setConfig = ctx?.setConfig
  React.useLayoutEffect(() => {
    setConfig?.({ side: "right", align: "start", sideOffset })
  }, [setConfig, sideOffset])
  return (
    <PresentOverlayPortal>
      <Menu.Positioner data-slot="dropdown-menu-sub-positioner" className="outline-none">
        <Menu.Content
          data-slot="dropdown-menu-sub-content"
          data-picker-surface=""
          className={cn(CARD, className)}
          {...props}
          onFocus={(event) => {
            if (rejectClosingFocus(event)) return
            props.onFocus?.(event)
          }}
        />
      </Menu.Positioner>
    </PresentOverlayPortal>
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
