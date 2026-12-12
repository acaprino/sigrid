// An expandable plus action menu (`SpeedDial`): one round trigger whose `+` icon rotates 45° into `×` (`MorphIcon`)
// while fanning 2–5 labelled pill actions vertically with staggered spring motion (`speed-dial` movement). Keeps
// primary screens uncluttered while exposing secondary creation modes on demand, with full keyboard menu navigation,
// Escape focus return, optional backdrop scrim, and inline or floating placement.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Button } from "../primitives/button"
import { MorphIcon } from "../primitives/morph-icon"
import { Icon, type IconName } from "../icons"
import { useWords } from "../words"
import { BACKDROP } from "../internal/overlay"
import { useMotionAllowed, useMotionSettings } from "../internal/motion"
import { movementPlays } from "../internal/motion-registry"
import { useInteractionBridge } from "../internal/interaction"

/** One secondary action revealed by `SpeedDial`. */
export type SpeedDialItem = {
  readonly id: string
  /** Short visible action label («Write», «Voice note», «Photo»). */
  readonly label: string
  /** Sigrid semantic icon displayed beside the label. */
  readonly icon: IconName
  /** Called when the user selects this action (closes the dial automatically). */
  readonly onSelect: () => void
  readonly disabled?: boolean | undefined
  readonly tone?: "default" | "destructive" | undefined
}

export type SpeedDialProps = {
  /** Two to five secondary actions revealed when the plus trigger opens (ADHD cap of five). */
  items: readonly SpeedDialItem[]
  /** Controlled open state. */
  open?: boolean | undefined
  /** Initial open state when uncontrolled. Default `false`. */
  defaultOpen?: boolean | undefined
  /** Called when the dial opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined
  /** Accessible name of the trigger while closed. Absent: the toolkit's word («Quick actions»). */
  label?: string | undefined
  /** Accessible name of the trigger while open. Absent: the toolkit's word («Close actions»). */
  closeLabel?: string | undefined
  /** Direction items fan out relative to the trigger: `up` (default) or `down`. */
  direction?: "up" | "down" | undefined
  /** `inline` (default, anchored within its container) or `floating` (pinned to bottom-end over a screen). */
  placement?: "inline" | "floating" | undefined
  /** Dim the surface behind the open dial. Defaults to `true` when `placement="floating"`, `false` when `inline`. */
  backdrop?: boolean | undefined
  /** Trigger button variant: `default` (primary accent, counts under R3) or `outline` (neutral, when another solid primary exists). */
  variant?: "default" | "outline" | undefined
  /** Motion override for icon morph and staggered item fan-out. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

/** Expandable `+` → `×` quick-action menu that fans out labelled pill actions with staggered spring motion. */
function SpeedDial({
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  closeLabel,
  direction = "up",
  placement = "inline",
  backdrop,
  variant = "default",
  animated,
  className,
}: SpeedDialProps) {
  const words = useWords().speedDial
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const motionSettings = useMotionSettings()
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen)
  const open = openProp ?? innerOpen
  const showBackdrop = backdrop ?? placement === "floating"
  const dialMotion = motionAllowed && movementPlays("speed-dial", motionSettings)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const menuId = React.useId()

  const setOpen = React.useCallback(
    (next: boolean, source: "pointer" | "keyboard" | "program" = "pointer") => {
      if (next === open) return
      if (openProp === undefined) setInnerOpen(next)
      onOpenChange?.(next)
      bridge?.emit({
        kind: "commit",
        source,
        tone: "toggle",
        label: next ? (label ?? words.open) : (closeLabel ?? words.close),
      })
    },
    [bridge, closeLabel, label, onOpenChange, open, openProp, words.close, words.open],
  )

  React.useEffect(() => {
    if (!open) return
    const doc = rootRef.current?.ownerDocument ?? document
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setOpen(false, "pointer")
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        setOpen(false, "keyboard")
        triggerRef.current?.focus({ preventScroll: true })
      }
    }
    doc.addEventListener("pointerdown", onPointerDown)
    doc.addEventListener("keydown", onKeyDown, true)
    return () => {
      doc.removeEventListener("pointerdown", onPointerDown)
      doc.removeEventListener("keydown", onKeyDown, true)
    }
  }, [open, setOpen])

  const focusItem = (index: number) => {
    const enabled = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0)
    if (enabled.length === 0) return
    const clamped = enabled[((index % enabled.length) + enabled.length) % enabled.length]!
    itemRefs.current[clamped]?.focus()
  }

  const ordered = direction === "up" ? [...items].reverse() : items

  return (
    <>
      {open && showBackdrop ? (
        <div
          aria-hidden="true"
          data-slot="speed-dial-backdrop"
          data-motion={dialMotion ? "" : undefined}
          className={cn(placement === "floating" ? "fixed inset-0 z-40" : "absolute inset-0 z-20 rounded-[inherit]", BACKDROP)}
          onClick={() => setOpen(false, "pointer")}
        />
      ) : null}
      <div
        ref={rootRef}
        data-slot="speed-dial"
        data-state={open ? "open" : "closed"}
        data-direction={direction}
        data-placement={placement}
        data-motion={dialMotion ? "" : undefined}
        className={cn(
          "relative inline-flex flex-col items-end",
          placement === "floating" ? "fixed end-4 bottom-4 z-50" : "z-30",
          className,
        )}
      >
        {open ? (
          <div
            id={menuId}
            role="menu"
            aria-label={label ?? words.open}
            data-slot="speed-dial-menu"
            className={cn(
              "absolute end-0 flex flex-col items-end gap-2",
              direction === "up" ? "bottom-full mb-3" : "top-full mt-3",
            )}
            onKeyDown={(event) => {
              const enabledIndices = ordered.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0)
              if (enabledIndices.length === 0) return
              const currentIndex = itemRefs.current.findIndex((el) => el === event.currentTarget.ownerDocument.activeElement)
              const pos = enabledIndices.indexOf(currentIndex)
              if (event.key === "ArrowDown") {
                event.preventDefault()
                itemRefs.current[enabledIndices[(pos + 1) % enabledIndices.length]!]?.focus()
              } else if (event.key === "ArrowUp") {
                event.preventDefault()
                itemRefs.current[enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]!]?.focus()
              } else if (event.key === "Home") {
                event.preventDefault()
                itemRefs.current[enabledIndices[0]!]?.focus()
              } else if (event.key === "End") {
                event.preventDefault()
                itemRefs.current[enabledIndices[enabledIndices.length - 1]!]?.focus()
              }
            }}
          >
            {ordered.map((item, index) => {
              // Items closest to the trigger arrive first when fanning upward.
              const staggerOrder = direction === "up" ? ordered.length - 1 - index : index
              return (
                <button
                  key={item.id}
                  ref={(node) => { itemRefs.current[index] = node }}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  data-slot="speed-dial-item"
                  data-tone={item.tone === "destructive" ? "destructive" : undefined}
                  style={{ "--i": staggerOrder } as React.CSSProperties}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center gap-2.5 rounded-full bg-raised px-4 text-sm font-medium whitespace-nowrap text-ink shadow-md hover:bg-paper-2 active:bg-ink/8 disabled:pointer-events-none disabled:opacity-50 touch-area",
                    item.tone === "destructive" && "text-destructive hover:bg-destructive-soft",
                    FOCUS_RING,
                  )}
                  onClick={(event) => {
                    if (item.disabled) return
                    setOpen(false, event.detail === 0 ? "keyboard" : "pointer")
                    bridge?.emit({
                      kind: "commit",
                      source: event.detail === 0 ? "keyboard" : "pointer",
                      tone: item.tone === "destructive" ? "delete" : "commit",
                      label: item.label,
                    })
                    item.onSelect()
                  }}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        ) : null}

        <Button
          ref={triggerRef}
          variant={variant}
          size="icon"
          shape="pill"
          animated={animated}
          aria-label={open ? (closeLabel ?? words.close) : (label ?? words.open)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={open ? menuId : undefined}
          data-slot="speed-dial-trigger"
          className="size-12 rounded-full shadow-md [&_svg]:size-5"
          onClick={(event) => setOpen(!open, event.detail === 0 ? "keyboard" : "pointer")}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault()
              if (!open) {
                setOpen(true, "keyboard")
                requestAnimationFrame(() => focusItem(direction === "up" ? ordered.length - 1 : 0))
              } else {
                focusItem(direction === "up" ? ordered.length - 1 : 0)
              }
            }
          }}
        >
          <MorphIcon name="plus" active={open} animated={animated} />
        </Button>
      </div>
    </>
  )
}

export { SpeedDial }
