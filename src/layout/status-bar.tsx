// The status bar of a desktop program: facts about the session in cells, each divided from the next by a hairline, in
// the foot of the window (`AppShell`'s `footer`). A cell is plain text; one that is a control takes a button as its
// child. It fills the footer from edge to edge and takes its height.
// - `tone="danger"` is the one cell that must not be missed (the live environment): the solid red, as the delete
//   button, so at most one in a bar. `success` and `warning` are the status colours as text, never the only signal.
// - `mono` sets figures a person compares (a version, a time) in the monospace with tabular digits.
// - `end` sends the cell, and those after it, to the end of the bar.
import * as React from "react"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { cn } from "../lib/utils"

export type StatusBarProps = React.ComponentProps<"div"> & {
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
}

/** The bar clips above and below (it scrolls sideways): a control of a cell draws its focus ring inside itself. */
const CELL_RING_INSIDE = "[&_button]:focus-visible:-outline-offset-2 [&_button]:focus-visible:[--sigrid-focus-offset:-2px] [&_a]:focus-visible:-outline-offset-2 [&_a]:focus-visible:[--sigrid-focus-offset:-2px]"

function StatusBar({ tint, className, style, ...props }: StatusBarProps) {
  return <div data-slot="status-bar" data-scroll-x="" data-scroll-shade="x" className={cn("-mx-4 flex min-w-0 flex-1 items-stretch self-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", CELL_RING_INSIDE, className)} {...props} {...tintAttrs(tint, { region: "statusBar", style })} />
}

export type StatusCellProps = React.ComponentProps<"div"> & {
  /** `danger`: the solid red (one in a bar). `success`, `warning`: the status colour as text. Absent: the muted ink of the bar. */
  tone?: "neutral" | "success" | "warning" | "danger" | undefined
  /** Monospace with tabular digits, for a version or a time. */
  mono?: boolean | undefined
  /** This cell and those after it sit at the end of the bar. */
  end?: boolean | undefined
}

const TONE = {
  neutral: "",
  success: "font-medium text-success",
  warning: "font-medium text-warning",
  danger: "bg-destructive font-semibold text-destructive-foreground",
} as const

function StatusCell({ tone = "neutral", mono = false, end = false, className, ...props }: StatusCellProps) {
  return (
    <div
      data-slot="status-cell"
      data-tone={tone}
      className={cn("flex shrink-0 items-center gap-2 border-e border-line px-3 whitespace-nowrap last:border-e-0", end && "ms-auto border-s", mono && "font-mono tabular-nums", TONE[tone], className)}
      {...props}
    />
  )
}

export { StatusBar, StatusCell }
