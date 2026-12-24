// An expandable plus action menu (`SpeedDial`): one round trigger whose `+` icon rotates 45° into `×` (`MorphIcon`)
// while fanning 2–5 labelled pill actions vertically with staggered spring motion (`speed-dial` movement). Keeps
// primary screens uncluttered while exposing secondary creation modes on demand, with full keyboard menu navigation,
// Escape focus return, optional backdrop scrim, and inline or floating placement. Closing, the pills and the scrim
// fade together and faster than they came (the toolkit's shortest time), inert meanwhile; without motion they go at once.
// The movement is the motion chunk's `fan` (Motion's AnimatePresence and variants), drawn only with motion on.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { Button } from "../primitives/button"
import { MorphIcon } from "../primitives/morph-icon"
import { Icon, type IconName } from "../icons"
import { useWords } from "../words"
import { BACKDROP } from "../internal/overlay"
import { useMotionSettings, useMotionState } from "../internal/motion"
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
  /** A quarter circle from the end edge, with compact icon targets. A name shows on hover, on focus and under a finger that aims. */
  radial?: boolean | undefined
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

// The name of a compact target on the arc: unseen until its target is hovered, focused or aimed at, and always its name.
// It stands on the outside of the arc, clear of the other targets and of the finger.
const ARC_LABEL =
  "pointer-events-none absolute rounded-md bg-popover px-2 py-1 text-xs font-medium text-ink opacity-0 shadow-md group-hover/dial:opacity-100 group-focus-visible/dial:opacity-100 data-aimed:opacity-100"

/** Expandable `+` → `×` quick-action menu that fans out labelled pill actions with staggered spring motion. */
function SpeedDial({
  radial = false,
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
  const { allowed, motion } = useMotionState(animated)
  const motionSettings = useMotionSettings()
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen)
  const open = openProp ?? innerOpen
  const showBackdrop = backdrop ?? placement === "floating"
  const dialMotion = allowed && movementPlays("speed-dial", motionSettings)
  // The chunk is taken only while closed: an open menu is never drawn again in another element.
  const [kit, setKit] = React.useState(dialMotion ? motion : null)
  if (!open && kit !== (dialMotion ? motion : null)) setKit(dialMotion ? motion : null)
  const fan = kit?.fan(direction === "up")
  const Layer = (kit?.m.div ?? "div") as "div"
  const Pill = (kit?.m.button ?? "button") as "button"
  const rootRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const menuId = React.useId()
  const gesture = React.useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null)
  const [aim, setAim] = React.useState(-1)
  const skipClick = React.useRef(false)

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
        if (gesture.current) {
          gesture.current = null
          skipClick.current = true
          setAim(-1)
        }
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

  const arc = radial && items.length >= 2 && items.length <= 5
  const ordered = direction === "up" ? [...items].reverse() : items

  const enabledIndices = ordered.map((item, i) => (item.disabled ? -1 : i)).filter(i => i >= 0)
  function closeOnExit(event: React.FocusEvent<HTMLButtonElement>) {
    if (open && event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) setOpen(false, "keyboard")
  }

  function focusItem() {
    const first = direction === "up" ? enabledIndices[enabledIndices.length - 1] : enabledIndices[0]
    if (first !== undefined) itemRefs.current[first]?.focus()
  }

  function select(item: SpeedDialItem, source: "pointer" | "keyboard") {
    if (item.disabled) return
    setOpen(false, source)
    triggerRef.current?.focus({ preventScroll: true })
    bridge?.emit({ kind: "commit", source, tone: item.tone === "destructive" ? "delete" : "commit", label: item.label })
    item.onSelect()
  }

  function directionAt(event: React.PointerEvent<HTMLButtonElement>) {
    const start = gesture.current
    if (!start || event.pointerId !== start.pointer) return -1
    const dx = (start.x - event.clientX) * (getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1)
    const dy = (start.y - event.clientY) * (direction === "up" ? 1 : -1)
    if (Math.hypot(dx, dy) < 32) return -1
    const position = Math.round(Math.atan2(dy, dx) * 2 / Math.PI * (ordered.length - 1))
    const index = direction === "up" ? ordered.length - 1 - position : position
    return ordered[index] && !ordered[index]?.disabled ? index : -1
  }

  // With the chunk, what closes leaves through Motion's presence (inert meanwhile); without it, at once.
  function present(shown: boolean, key: string, draw: (leaving: boolean) => React.ReactNode) {
    if (!kit) return shown ? draw(false) : null
    return <kit.Presence>{shown ? <kit.Leaving key={key}>{draw}</kit.Leaving> : null}</kit.Presence>
  }

  return (
    <>
      {present(open && showBackdrop, "scrim", (leaving) => (
        <Layer
          aria-hidden="true"
          data-slot="speed-dial-backdrop"
          data-motion={dialMotion ? "" : undefined}
          className={cn(placement === "floating" ? "fixed inset-0 z-40" : "absolute inset-0 z-20 rounded-[inherit]", BACKDROP)}
          onClick={leaving ? undefined : () => setOpen(false, "pointer")}
          {...fan?.scrim as React.HTMLAttributes<HTMLDivElement>}
        />
      ))}
      <div
        ref={rootRef}
        data-slot="speed-dial"
        data-state={open ? "open" : "closed"}
        data-direction={direction}
        data-radial={arc || undefined}
        data-placement={placement}
        data-motion={dialMotion ? "" : undefined}
        className={cn(
          "relative inline-flex flex-col items-end",
          placement === "floating" ? "fixed end-4 bottom-4 z-50" : "z-30",
          className,
        )}
      >
        {present(open, "menu", (leaving) => (
          <Layer
            id={menuId}
            role="menu"
            aria-label={label ?? words.open}
            data-slot="speed-dial-menu"
            inert={leaving}
            {...fan?.group as React.HTMLAttributes<HTMLDivElement>}
            className={cn(
              "absolute end-0 flex flex-col items-end gap-2",
              arc && "pointer-events-none size-12",
              arc ? "bottom-0" : direction === "up" ? "bottom-full mb-3" : "top-full mt-3",
            )}
            onKeyDown={(event) => {
              if (event.key === "Tab") {
                triggerRef.current?.focus({ preventScroll: true })
                setOpen(false, "keyboard")
                return
              }
              const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
              const forward = (direction === "down") !== rtl ? "ArrowRight" : "ArrowLeft"
              if (enabledIndices.length === 0) return
              const currentIndex = itemRefs.current.findIndex((el) => el === event.currentTarget.ownerDocument.activeElement)
              const pos = enabledIndices.indexOf(currentIndex)
              if (event.key === "ArrowDown" || (arc && event.key === forward)) {
                event.preventDefault()
                itemRefs.current[enabledIndices[(pos + 1) % enabledIndices.length]!]?.focus()
              } else if (event.key === "ArrowUp" || (arc && event.key === (forward === "ArrowRight" ? "ArrowLeft" : "ArrowRight"))) {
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
              const angle = Math.PI / 2 * staggerOrder / Math.max(1, ordered.length - 1)
              const radius = Math.max(80, 34 * (ordered.length - 1))
              const offset: React.CSSProperties = arc ? {
                insetInlineEnd: radius * Math.cos(angle), [direction === "up" ? "bottom" : "top"]: radius * Math.sin(angle),
              } : {}
              return (
                <Pill
                  key={item.id}
                  ref={(node) => { itemRefs.current[index] = node }}
                  type="button"
                  role="menuitem"
                  onBlur={closeOnExit}
                  tabIndex={-1}
                  disabled={item.disabled}
                  data-slot="speed-dial-item"
                  data-tone={item.tone === "destructive" ? "destructive" : undefined}
                  style={offset}
                  {...fan?.item(item.disabled ? 0.5 : 1) as React.ButtonHTMLAttributes<HTMLButtonElement>}
                  className={cn(
                    // Moving, a pill settles at its own opacity (`fan(…).item`): 0.5 for a disabled one, as here.
                    "inline-flex h-10 shrink-0 items-center gap-3 rounded-full bg-raised px-4 text-sm font-medium whitespace-nowrap text-ink shadow-md hover:bg-paper-2 active:bg-ink/8 disabled:pointer-events-none disabled:opacity-50 touch-area",
                    arc && "group/dial pointer-events-auto absolute size-12 justify-center px-0",
                    arc && aim === index && "bg-selected text-selected-ink outline-2 outline-ring",
                    item.tone === "destructive" && "text-destructive hover:bg-destructive-soft",
                    FOCUS_RING,
                  )}
                  onClick={event => select(item, event.detail === 0 ? "keyboard" : "pointer")}
                >
                  <Icon name={item.icon} />
                  <span
                    data-slot="speed-dial-label"
                    data-aimed={aim === index || undefined}
                    className={arc ? cn(ARC_LABEL, staggerOrder <= (ordered.length - 1) / 2 ? "end-full me-2" : cn("end-0", direction === "up" ? "bottom-full mb-1" : "top-full mt-1")) : undefined}
                  >
                    {item.label}
                  </span>
                </Pill>
              )
            })}
          </Layer>
        ))}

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
          onBlur={closeOnExit}
          className={cn("size-12 rounded-full shadow-md [&_svg]:size-5", arc && "touch-none")}
          onPointerDown={event => {
            if (!event.isPrimary && gesture.current) {
              gesture.current = null
              setAim(-1)
              skipClick.current = true
              setOpen(false)
              return
            }
            if (!arc || !event.isPrimary || event.button !== 0) return
            skipClick.current = false
            gesture.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={event => {
            const start = gesture.current
            if (!start || start.pointer !== event.pointerId) return
            if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 12) return
            if (!start.moved) setOpen(true)
            start.moved = true
            setAim(directionAt(event))
          }}
          onPointerUp={event => {
            if (gesture.current?.pointer !== event.pointerId) return
            if (gesture.current.moved) {
              skipClick.current = true
              const item = ordered[directionAt(event)]
              if (item) select(item, "pointer")
              else setOpen(false)
            }
            gesture.current = null
            setAim(-1)
          }}
          onPointerCancel={event => {
            if (gesture.current?.pointer === event.pointerId && gesture.current.moved) setOpen(false)
          }}
          onLostPointerCapture={event => {
            if (gesture.current?.pointer !== event.pointerId) return
            gesture.current = null
            setAim(-1)
          }}
          onClick={event => {
            if (event.detail !== 0 && skipClick.current) { skipClick.current = false; return }
            setOpen(!open, event.detail === 0 ? "keyboard" : "pointer")
            if (!open && event.detail === 0) requestAnimationFrame(focusItem)
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault()
              if (!open) {
                setOpen(true, "keyboard")
                requestAnimationFrame(focusItem)
              } else {
                focusItem()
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
