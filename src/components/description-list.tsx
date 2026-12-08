// The facts of one thing as names and values, in two columns: the names in the muted ink at the start, the values in
// the ink beside them, one fact a line (the details of an item in an inspector: its name, its level, its path). It is a
// `<dl>`, so a screen reader reads each name with its value. A value that is code, a path or an id is set in the
// monospace face and broken anywhere, so a long one wraps in a narrow inspector instead of widening it. Any other value
// with no place to break (an email, a long name) breaks where it must rather than run past the edge.
// With `values="end"` it is the other list of two columns: what is counted at the start, in the ink, and how much of it
// at the far edge, quieter and in tabular figures (the ingredients of a dish, the lines of a receipt).
import * as React from "react"
import { cn } from "../lib/utils"

/** One fact: its name and its value. */
export type DescriptionItem = {
  /** What the fact is («Level»). */
  name: React.ReactNode
  /** What it is worth («Recommended»). */
  value: React.ReactNode
  /** The value is code, a path or an id: the monospace face, broken anywhere, selectable by default. */
  code?: boolean | undefined
  /**
   * Override text selection on the value (`data-selectable`): `true` makes it selectable even in a desktop or native
   * `AppShell`, `false` disables selection explicitly, and omitted defaults to `true` when `code` is set.
   */
  selectable?: boolean | undefined
  /**
   * With `values="end"`: a second, quieter figure after the value, in a column of its own (the energy of an
   * ingredient after its weight, the tax after a price). Given to one fact, every fact keeps the column.
   */
  note?: React.ReactNode
}

export type DescriptionListProps = {
  /** The facts, in the order they are read. A fact may be left out with `null` or `false`. */
  items: readonly (DescriptionItem | null | false | undefined)[]
  /**
   * Where the values stand: beside their names (`start`, the default: the details of a thing), or at the far edge,
   * each under the other with its figures in columns (`end`: amounts, quantities, the lines of a receipt or a recipe).
   */
  values?: "start" | "end" | undefined
  /** Its name for screen readers, where the heading above it does not name it. */
  "aria-label"?: string | undefined
}

/** Names and values, side by side: the facts of one thing. */
function DescriptionList({ items, values = "start", "aria-label": label }: DescriptionListProps) {
  const end = values === "end"
  const notes = end && items.some((item) => item && item.note != null)
  return (
    <dl
      aria-label={label}
      data-slot="description-list"
      data-values={values}
      className={cn("grid min-w-0 text-sm", end ? "items-baseline gap-x-3 gap-y-1.5" : "grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2", end && (notes ? "grid-cols-[minmax(0,1fr)_auto_auto]" : "grid-cols-[minmax(0,1fr)_auto]"))}
    >
      {items.map((item, at) => {
        if (!item) return null
        const selectableAttr = item.selectable === false ? "false" : (item.selectable ?? item.code) ? "" : undefined
        return (
          <React.Fragment key={at}>
            <dt className={end ? "min-w-0 text-ink wrap-anywhere" : "text-ink-mute"}>{item.name}</dt>
            <dd
              {...(selectableAttr !== undefined && { "data-selectable": selectableAttr })}
              className={cn("m-0 min-w-0 wrap-anywhere", end ? (item.code ? "text-end text-xs text-ink-soft tabular-nums" : "text-end text-xs text-ink-soft font-numeric tabular-nums") : "text-ink", item.code && "font-mono text-xs break-all")}
            >
              {item.value}
            </dd>
            {notes ? <dd data-slot="description-note" className="m-0 min-w-6 text-end text-2xs text-ink-mute font-numeric tabular-nums">{item.note}</dd> : null}
          </React.Fragment>
        )
      })}
    </dl>
  )
}

export { DescriptionList }
