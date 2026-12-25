// Segmented choice group on Ark UI (`@ark-ui/react/toggle-group`): a quiet gray track with l3 corners and a hairline
// ring inside its edge, items with 14px medium text and side padding, and the chosen item as a raised sheet with xs
// elevation. The track holds its items half a spacing step inside its edge, with concentric corners, so the raised sheet lies in the track and never reaches
// over its hairline; the sheet is the one mark of the choice (owner, 2026-12-06: no second mark under it). In a row of
// a form (`FieldRow`, inline) the items take the narrower side padding of a field, so the group stays on the row's line.
// With `animated` the background of the pressed item is one pill that slides from the old choice to the new one
// (`Highlight` in `motion-impl`, `MOTION.slide`). The group only chooses: it shows no panels.
// Behaviour: Ark UI's ToggleGroup (`@ark-ui/react/toggle-group`, with `multiple` so the root carries `role="group"`
// and items carry `aria-pressed`, kept single-choice here so the already pressed button never turns off, with a single
// tab stop and arrow navigation; written from the right, Left goes to the next item).
// The group is as wide as its items, wherever it is put (in a pile that stretches its parts, too); with `fill` it is as
// wide as its place and its items share it equally, as two halves of a switch on a phone, so neither grows when pressed.
// A label stays on one line, and the group is never wider than its place: where its items do not fit (a narrow panel,
// a phone), the track scrolls sideways, faded at the edge where it goes on (`data-scroll-shade="x"`), and keeps the
// chosen item in sight; a `fill` group stacks its items one under the other instead, so every choice stays seen. The
// group says which it does in `data-fit` (`scroll` or `stack`), absent while its items fit in one row.
import * as React from "react"
import { ToggleGroup as ToggleGroupPrimitive } from "@ark-ui/react/toggle-group"
import { cn } from "../lib/utils"
import { useFieldRow } from "../internal/field-group"
import { resendKey } from "../lib/keys"
import { FOCUS_RING } from "../lib/focus"
import { useMotion } from "../internal/motion"
import { steadyLabel } from "../internal/steady-label"

type Impl = NonNullable<ReturnType<typeof useMotion>>
/** For the items: the pressed value and, with animations on, the Motion chunk and the id of this group's pill. */
const GroupContext = React.createContext<{ value: string; motion: Impl | null; id: string; fill: boolean; compact: boolean } | null>(null)

export type ToggleGroupProps<Value extends string> = {
  /** The pressed value. */
  value: Value
  onValueChange: (value: Value) => void
  /** Name of the group for screen readers. */
  "aria-label": string
  /**
   * The id a `FieldRow` gives its control. Ark makes it the id of its parts (the group's own is `toggle-group:<id>`), so
   * the row's label does not name the group: `aria-label` does. Its help or error reach it by `aria-describedby`.
   */
  id?: string | undefined
  /** The ids of the texts that describe the group (a `FieldRow`'s help or error). */
  "aria-describedby"?: string | undefined
  className?: string | undefined
  children?: React.ReactNode
  /** The background of the pressed item slides to the new choice (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** As wide as its place, the items sharing it equally (a switch across a phone). Absent: as wide as its items. */
  fill?: boolean | undefined
}

/** How the group fits its place: in one row (`null`), scrolling sideways, or stacked (a `fill` group). */
type Fit = "scroll" | "stack" | null

/**
 * Whether the items fit the track in one row, measured after every drawing and whenever the track or an item changes
 * size. A stacked group is laid out in one row for the measure and back again before anything is drawn, so it goes
 * back to a row as soon as its place is wide enough.
 */
function useFit(track: React.RefObject<HTMLDivElement | null>, fill: boolean): Fit {
  const [fit, setFit] = React.useState<Fit>(null)
  const measure = React.useCallback(() => {
    const el = track.current
    if (!el) return
    const stacked = el.getAttribute("data-fit") === "stack"
    if (stacked) el.removeAttribute("data-fit")
    const over = el.scrollWidth > el.clientWidth + 1
    if (stacked) el.setAttribute("data-fit", "stack")
    setFit(over ? (fill ? "stack" : "scroll") : null)
  }, [track, fill])
  React.useLayoutEffect(() => {
    measure()
  })
  React.useEffect(() => {
    const el = track.current
    if (!el || typeof ResizeObserver === "undefined") return
    const resize = new ResizeObserver(() => measure())
    resize.observe(el)
    for (const item of Array.from(el.children)) resize.observe(item)
    return () => resize.disconnect()
  }, [track, measure])
  return fit
}

/**
 * Scrolls the track alone (never the page around it) so the item is in sight, with room beside it for the faded edge
 * where it can have it. Measured on the screen, where `scrollLeft` grows toward the right whichever way it is written.
 */
function keepInSight(track: HTMLElement, item: HTMLElement) {
  const box = track.getBoundingClientRect()
  const at = item.getBoundingClientRect()
  const room = Math.max(0, Math.min(28, (box.width - at.width) / 2))
  const by = at.left < box.left + room ? at.left - box.left - room : at.right > box.right - room ? at.right - box.right + room : 0
  if (by !== 0) track.scrollLeft += by
}

/** Single-choice group: a single tab stop (Tab enters on the chosen item), arrows to move, Space/Enter to choose. */
function ToggleGroup<Value extends string>({ value, onValueChange, className, children, animated, fill = false, ...props }: ToggleGroupProps<Value>) {
  const motion = useMotion(animated)
  const id = React.useId()
  const row = useFieldRow()
  const track = React.useRef<HTMLDivElement>(null)
  const fit = useFit(track, fill)
  // The chosen item is in sight, whichever way it was chosen (the arrows, the app): the track alone scrolls to it.
  React.useLayoutEffect(() => {
    const el = track.current
    if (fit !== "scroll" || !el) return
    const chosen = el.querySelector<HTMLElement>(':scope > [data-slot="toggle-group-item"][data-state="on"]')
    if (chosen) keepInSight(el, chosen)
  }, [fit, value])
  // With every item disabled the group has nothing to move to: out of the Tab order, or it is a stop with no ring.
  const [reachable, setReachable] = React.useState(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read after every render: an item's `disabled` changes with no prop of the group
  React.useLayoutEffect(() => {
    const el = track.current
    if (el) setReachable(el.querySelector(':scope > [data-slot="toggle-group-item"]:not(:disabled)') !== null)
  })
  // In an inline row of a form the group sits beside the label, on the same line as the other rows' values.
  const compact = row?.inRow === true && row.layout === "inline" && !fill
  const group = React.useMemo(() => ({ value, motion, id, fill, compact }), [value, motion, id, fill, compact])
  // shortcut: Ark's ToggleGroup (zag's toggle-group 1.45.0) reads its arrows as from the left whatever its `dir`, so
  // where it is written from the right Left and Right are sent again from the item, swapped. Limit of the shim: the key
  // pressed is stopped in the capture phase and the one sent again is untrusted, with the key and the four modifiers
  // only (`resendKey`: no `code`, `repeat` or `location`); a listener above the group hears the swapped key, not the
  // one pressed. Upgrade: when Ark reads them in its `dir`, test/direction.test.tsx sees them turned twice; then this goes.
  const swapping = React.useRef(false)
  const mirrored = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (swapping.current || event.currentTarget.dir !== "rtl" || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return
    event.preventDefault()
    event.stopPropagation()
    swapping.current = true
    try {
      resendKey(event.target, event.key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft", event)
    } finally {
      swapping.current = false
    }
  }
  // Ark enters on the first item. The group is single-choice, so Tab enters on the chosen one, as a radio group does:
  // stopped in the capture phase, before Ark moves the focus itself. With none to enter on, Ark's own way holds.
  const enter = (event: React.FocusEvent<HTMLDivElement>) => {
    const root = event.currentTarget
    if (event.target !== root || !root.matches(":focus-visible")) return
    const chosen = root.querySelector<HTMLElement>(':scope > [data-slot="toggle-group-item"][data-state="on"]:not(:disabled)')
    if (!chosen) return
    event.stopPropagation()
    chosen.focus({ preventScroll: true })
  }
  return (
    <ToggleGroupPrimitive.Root
      ref={track}
      data-slot="toggle-group"
      data-fit={fit ?? undefined}
      {...(fit === "scroll" ? { "data-scroll-shade": "x" } : {})}
      multiple
      // Stacked, the items are one under the other: the arrows that move between them are Up and Down.
      orientation={fit === "stack" ? "vertical" : "horizontal"}
      onKeyDownCapture={mirrored}
      onFocusCapture={enter}
      value={[value]}
      onValueChange={(details) => {
        // A click on the already pressed item would turn it off: in a single-choice group that one stays.
        const chosen = details.value.find((v) => v !== value)
        if (chosen !== undefined) onValueChange(chosen as Value)
      }}
      className={cn(
        "isolate inline-flex max-w-full min-w-0 items-center gap-(--segment-inset) rounded-lg bg-paper-2 p-(--segment-inset) inset-ring inset-ring-ink/8",
        // Too narrow for its items: a row that scrolls sideways, or (with `fill`) the items one under the other.
        "data-[fit=scroll]:overflow-x-auto data-[fit=scroll]:overscroll-x-contain data-[fit=scroll]:[scrollbar-width:none] data-[fit=stack]:flex-col data-[fit=stack]:items-stretch",
        TRACK_BOLD,
        fill ? "w-full" : "w-fit",
        className
      )}
      {...(reachable ? {} : { tabIndex: -1 })}
      {...props}
    >
      <GroupContext.Provider value={group}>{children}</GroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

// Under a theme with bold tabs (`ThemeDef.tabs: 'bold'`, `data-tabs="bold"` on the root; the owner, 2026-11-24), an
// exception to R7 scoped to that attribute. The track has the corners of a control (theme.css). The
// ground is the ink at 3% over what it lies on, a field a little apart from the
// sheet (lighter in dark, darker in light), in place of the lanes' surface. The chosen
// item is weight 700 with the accent as text at 16% for its fill and at 55% for its border, and no shadow (R4: a
// border or a shadow). With `animated` the fill and the border are the sliding pill's, not the item's.
const TRACK_BOLD = "[[data-tabs=bold]_&]:bg-ink/3"
const ITEM_BOLD =
  "[[data-tabs=bold]_&]:border [[data-tabs=bold]_&]:border-transparent [[data-tabs=bold]_&]:data-[state=on]:font-bold [[data-tabs=bold]_&]:data-[state=on]:shadow-none"
const ITEM_BOLD_PRESSED =
  "[[data-tabs=bold]_&]:data-[state=on]:border-accent/55 [[data-tabs=bold]_&]:data-[state=on]:bg-accent/16 [[data-tabs=bold]_&]:data-[state=on]:hover:bg-accent/16"
const PILL_BOLD = "[[data-tabs=bold]_&]:-inset-px [[data-tabs=bold]_&]:border [[data-tabs=bold]_&]:border-accent/55 [[data-tabs=bold]_&]:bg-accent/16 [[data-tabs=bold]_&]:shadow-none"

const ITEM = cn(
  // Segment item: as tall as a control less the track's inset, 14px medium text; the chosen one is a raised
  // sheet with the xs elevation, its corners concentric with the track's.
  // The label stays on one line and the item never shrinks under it: a group too narrow for its items scrolls or stacks.
  "relative inline-flex h-(--segment-size) min-w-(--segment-size) shrink-0 items-center justify-center gap-2 rounded-(--segment-item-radius) px-(--pad-md) text-sm font-medium whitespace-nowrap text-ink-mute touch-area hover:text-ink active:bg-ink/6 active:text-ink data-[state=on]:hover:bg-raised data-[state=on]:active:bg-raised pointer-coarse:min-h-[max(var(--segment-size),var(--touch-control))] pointer-coarse:min-w-[max(var(--segment-size),var(--touch-target))]",
  FOCUS_RING,
  // The ring of an item that is not the chosen one comes over the chosen sheet beside it, as a tab's does. The chosen
  // item gets no stacking context: it hosts the sliding pill.
  "not-data-[state=on]:focus-visible:z-10",
  // In a track that scrolls, the ring is drawn inside the item, where the track's edge does not cut it.
  "[[data-fit=scroll]>&]:focus-visible:-outline-offset-2",
  "data-[state=on]:bg-raised data-[state=on]:text-ink data-[state=on]:shadow-xs",
  "disabled:pointer-events-none disabled:opacity-50"
)

export type ToggleGroupItemProps = {
  value: string
  children?: React.ReactNode
  className?: string | undefined
  disabled?: boolean | undefined
  /** With animations on: the classes of the sliding pill (background, corners), in place of the pressed item's own background. */
  highlightClassName?: string | undefined
}

function ToggleGroupItem({ className, children, highlightClassName, ...props }: ToggleGroupItemProps) {
  const group = React.useContext(GroupContext)
  const motion = group?.motion ?? null
  // In a group that fills its place, the items share it: equal halves, with the side padding of a narrow item, never
  // narrower than their label (the group stacks them where they do not fit), and each as tall as an item once stacked,
  // or as a row with a finger: there the 44px area of one would lie over the item above and take its presses.
  if (group?.fill) className = cn("min-w-fit flex-1 px-2 pointer-coarse:min-w-fit [[data-fit=stack]>&]:flex-none [[data-fit=stack]>&]:pointer-coarse:min-h-(--touch-target)", className)
  // In a row of a form: the side padding of a field, so the group fits beside the row's label.
  else if (group?.compact) className = cn("px-(--pad-sm)", className)
  if (motion && group) {
    // The group owns the stacking context so the moving pill stays under every label it crosses.
    return (
      <ToggleGroupPrimitive.Item data-slot="toggle-group-item" className={cn(ITEM, ITEM_BOLD, className, "data-[state=on]:bg-transparent data-[state=on]:shadow-none data-[state=on]:hover:bg-transparent")} {...props}>
        {group.value === props.value ? <motion.Highlight id={group.id} className={cn("pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-raised shadow-xs", PILL_BOLD, highlightClassName)} /> : null}
        {steadyLabel(children)}
      </ToggleGroupPrimitive.Item>
    )
  }
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(ITEM, ITEM_BOLD, ITEM_BOLD_PRESSED, className)}
      {...props}
    >
      {/* As wide pressed as not: a two-state switch stays where it is in both states. */}
      {steadyLabel(children)}
    </ToggleGroupPrimitive.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
