// A single horizontal scrolling row of toggleable pill chips, for quick picks (places, tags, filters) on a phone
// card or inside a sheet. Chips stay on one line so the next chip peeks at the edge; pressed chips fill in the
// primary colour, and an optional 8px colour dot marks user-coloured items (R10). Marks itself with `data-scroll-x`
// so a parent horizontal page swipe yields to scrolling the strip. A chip is as tall as a control at every density. Its
// states are two opaque steps of ink over its own surface; those of a pressed chip are in styles/theme/components.css.
import * as React from "react"

import { FOCUS_RING } from "../lib/focus"
import { cn } from "../lib/utils"
import { useMotionAllowed } from "../internal/motion"
import { useStagger } from "../internal/stagger"
import { Dot } from "../primitives/dot"

export type ChipStripItem = {
  value: string
  /** Visible text of the chip. */
  label: React.ReactNode
  /** Optional user colour shown as an 8px dot before the label (R10). */
  color?: string | undefined
  /** Whether the chip is currently selected. */
  pressed: boolean
  disabled?: boolean | undefined
}

export type ChipStripProps = {
  /** Name of the choice group for screen readers. */
  "aria-label": string
  /** Choices in the order they appear. */
  items: readonly ChipStripItem[]
  /** Called with the item's value when pressed. */
  onToggle: (value: string) => void
  /** Surface behind the strip: `card` uses crisp paper chips on a tinted card; `sheet` uses quiet fills on white. */
  surface?: "card" | "sheet" | undefined
  /** Wrap chips onto multiple rows instead of scrolling horizontally (e.g. category/profile pill tabs). */
  wrap?: boolean | undefined
  /** Enables tactile press scale and post-mount chip entry. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

/** Horizontally scrolling strip of toggleable pill chips. */
function ChipStrip({ "aria-label": label, items, onToggle, surface = "card", wrap = false, animated, className }: ChipStripProps) {
  const allowed = useMotionAllowed(animated)
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => setShown(true), [])
  const [strip, setStrip] = React.useState<HTMLDivElement | null>(null)
  useStagger(strip, allowed, ':scope > [data-slot="chip-strip-item"]')
  return (
    <div
      ref={setStrip}
      role="group"
      aria-label={label}
      data-slot="chip-strip"
      data-surface={surface}
      data-wrap={wrap ? "" : undefined}
      data-scroll-x={wrap ? undefined : ""}
      data-scroll-shade={wrap ? undefined : "x"}
      data-entering={(allowed && shown) || undefined}
      // `-m-1 p-1`: the room of the chips' focus rings inside the box that scrolls, at no cost to the layout around it,
      // so the first chip starts on the content's own line (as `DayStrip` does).
      className={cn("relative flex gap-2", wrap ? "flex-wrap p-0" : "-m-1 overflow-x-auto overscroll-x-contain p-1 scroll-px-1", className)}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          disabled={item.disabled}
          aria-pressed={item.pressed}
          onClick={() => onToggle(item.value)}
          data-slot="chip-strip-item"
          className={cn(
            "inline-flex min-h-(--control-md) shrink-0 items-center gap-1.5 rounded-full px-(--pad-sm) text-xs font-medium whitespace-nowrap touch-area disabled:pointer-events-none disabled:opacity-50",
            FOCUS_RING,
            item.pressed
              ? "bg-primary text-primary-foreground"
              : surface === "sheet"
                ? "bg-paper-2 text-ink hover:bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-paper-2))] active:bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-paper-2))]"
                : "bg-raised text-ink hover:bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-raised))] active:bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-raised))]",
          )}
        >
          {item.color ? <Dot color={item.color} /> : null}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}

export { ChipStrip }
