// Park UI (MIT) segment-group 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/segment-group.ts)
// From Park's `segment-group` recipe comes the form (its md size): a quiet gray group with l3 corners and a hairline
// ring inside its edge, no padding, items 40px tall with 14px medium text and 14px of side padding, and the chosen item
// as a raised sheet with l3 corners (Park's indicator, here with its xs elevation, as in the approved preview).
// With `animated` the background of the pressed item is one pill that slides from the old choice to the new one
// (`Highlight` in `motion-impl`, `MOTION.slide`). The group only chooses: it shows no panels.
// Behaviour: Ark UI's ToggleGroup (`@ark-ui/react/toggle-group`, with `multiple` so the root carries `role="group"`
// and items carry `aria-pressed`, kept single-choice here so the already pressed button never turns off, with a single
// tab stop and arrow navigation; written from the right, Left goes to the next item).
// The group is as wide as its items, wherever it is put (in a pile that stretches its parts, too); with `fill` it is as
// wide as its place and its items share it equally, as two halves of a switch on a phone, so neither grows when pressed.
import * as React from "react"
import { ToggleGroup as ToggleGroupPrimitive } from "@ark-ui/react/toggle-group"
import { cn } from "../lib/utils"
import { resendKey } from "../lib/keys"
import { FOCUS_RING } from "../lib/focus"
import { useMotion } from "../internal/motion"
import { steadyLabel } from "../internal/steady-label"

type Impl = NonNullable<ReturnType<typeof useMotion>>
/** For the items: the pressed value and, with animations on, the Motion chunk and the id of this group's pill. */
const GroupContext = React.createContext<{ value: string; motion: Impl | null; id: string; fill: boolean } | null>(null)

export type ToggleGroupProps<Value extends string> = {
  /** The pressed value. */
  value: Value
  onValueChange: (value: Value) => void
  /** Name of the group for screen readers. */
  "aria-label": string
  className?: string | undefined
  children?: React.ReactNode
  /** The background of the pressed item slides to the new choice (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** As wide as its place, the items sharing it equally (a switch across a phone). Absent: as wide as its items. */
  fill?: boolean | undefined
}

/** Single-choice group: a single tab stop, arrows to move, Space/Enter to choose. */
function ToggleGroup<Value extends string>({ value, onValueChange, className, children, animated, fill = false, ...props }: ToggleGroupProps<Value>) {
  const motion = useMotion(animated)
  const id = React.useId()
  const group = React.useMemo(() => ({ value, motion, id, fill }), [value, motion, id, fill])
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
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      multiple
      onKeyDownCapture={mirrored}
      value={[value]}
      onValueChange={(details) => {
        // A click on the already pressed item would turn it off: in a single-choice group that one stays.
        const chosen = details.value.find((v) => v !== value)
        if (chosen !== undefined) onValueChange(chosen as Value)
      }}
      className={cn("isolate inline-flex items-center rounded-lg bg-paper-2 inset-ring inset-ring-line", TRACK_BOLD, fill ? "w-full" : "w-fit", className)}
      {...props}
    >
      <GroupContext.Provider value={group}>{children}</GroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

// Under a theme with bold tabs (`ThemeDef.tabs: 'bold'`, `data-tabs="bold"` on the root; the owner, 2026-11-24), an
// exception to R7 scoped to that attribute. The group is a track: its hairline and one half spacing step around and
// between items. Its control-sized corners and its inset also set the corners and height of the items. The
// ground is the ink at 3% over what it lies on, a field a little apart from the
// sheet (lighter in dark, darker in light), in place of the lanes' surface. The chosen
// item is weight 700 with the accent as text at 16% for its fill and at 55% for its border, and no shadow (R4: a
// border or a shadow). With `animated` the fill and the border are the sliding pill's, not the item's.
const TRACK_BOLD = "[[data-tabs=bold]_&]:gap-(--segment-inset) [[data-tabs=bold]_&]:bg-ink/3 [[data-tabs=bold]_&]:p-(--segment-inset)"
const ITEM_BOLD =
  "[[data-tabs=bold]_&]:rounded-(--segment-item-radius) [[data-tabs=bold]_&]:border [[data-tabs=bold]_&]:border-transparent [[data-tabs=bold]_&]:data-[state=on]:font-bold [[data-tabs=bold]_&]:data-[state=on]:shadow-none"
const ITEM_BOLD_PRESSED =
  "[[data-tabs=bold]_&]:data-[state=on]:border-accent/55 [[data-tabs=bold]_&]:data-[state=on]:bg-accent/16 [[data-tabs=bold]_&]:data-[state=on]:hover:bg-accent/16"
const PILL_BOLD = "[[data-tabs=bold]_&]:-inset-px [[data-tabs=bold]_&]:border [[data-tabs=bold]_&]:border-accent/55 [[data-tabs=bold]_&]:bg-accent/16 [[data-tabs=bold]_&]:shadow-none"

const ITEM = cn(
  // Park's segment item, md: 40px, 14px medium text; the chosen one is a raised sheet with the xs elevation.
  "relative inline-flex h-(--segment-size) min-w-(--segment-size) items-center justify-center gap-2 rounded-lg px-(--pad-md) text-sm font-medium text-ink-mute touch-area hover:text-ink active:bg-ink/6 active:text-ink data-[state=on]:hover:bg-raised data-[state=on]:active:bg-raised pointer-coarse:min-w-[max(var(--segment-size),var(--touch-target))]",
  FOCUS_RING,
  "data-[state=on]:bg-raised data-[state=on]:text-ink data-[state=on]:shadow-xs",
  "data-[state=on]:before:pointer-events-none data-[state=on]:before:absolute data-[state=on]:before:inset-x-2 data-[state=on]:before:bottom-0 data-[state=on]:before:h-0.5 data-[state=on]:before:rounded-full data-[state=on]:before:bg-accent forced-colors:before:hidden",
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
  // In a group that fills its place, the items share it: equal halves, with the side padding of a narrow item.
  if (group?.fill) className = cn("flex-1 px-2", className)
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
