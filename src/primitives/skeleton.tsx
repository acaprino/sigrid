// A place kept for content that is on its way: `Skeleton` is one still shape of the size of what it stands for (a line
// of text, a picture, a badge, a button), and `Loading` holds the shapes of one area (a list, a card, a panel) and says
// once to screen readers what is loading. The page keeps its shape, so nothing jumps when the content lands.
// - Nothing moves: no sheen and no pulse (a sheen is a gradient, and nothing in the toolkit loops). The shapes are a
//   quiet share of the ink on the ground they lie on, in both schemes.
// - Never for a moment: `Loading` shows its shapes only after the toolkit's wait (`MOTION_TIMING.busy.showAfter`, the
//   one a waiting `Button` says so after), so content that comes at once never flashes a skeleton. It keeps the room of
//   its shapes meanwhile. `immediate` shows them at once, where the app already knows the wait is long.
// - A shape is hidden from screen readers; `Loading` is a status named by its `label` («Loading the runs»), said when
//   the shapes appear. The app puts the content in its place when it arrives, and the status goes with it.
// - Not for one action under way (a `Button loading`), nor for how far a task is (`Progress`), nor for what will never
//   come (an `Empty` with a first step).
import * as React from "react"

import { MOTION_TIMING } from "../internal/motion-registry"
import { cn } from "../lib/utils"
import { useWords } from "../words"

export type SkeletonProps = {
  /** The width of what it stands for: px, or any CSS length. Never wider than its place. Default: the whole width. */
  width?: number | string | undefined
  /** Its height: px, or any CSS length. Default 12, the weight of a line of text; a `round` one is as tall as it is wide. */
  height?: number | string | undefined
  /** `bar` (the default): text, a badge, a button, a picture. `round`: an avatar, a dot. */
  shape?: "bar" | "round" | undefined
  /**
   * It stands for a line of text: the shape sits in the middle of a box as tall as a line of the text around it, so a
   * row is as tall with the shape as it will be with the words.
   */
  line?: boolean | undefined
}

/** One still shape of the size of the content it stands for. Hidden from screen readers: `Loading` says what loads. */
function Skeleton({ width = "100%", height, shape = "bar", line = false }: SkeletonProps) {
  const round = shape === "round"
  const tall = height ?? (round ? width : 12)
  const drawn = (wide: number | string) => (
    <span aria-hidden="true" data-slot="skeleton" data-shape={shape} className={cn("block max-w-full shrink-0 bg-ink/10", round ? "rounded-full" : "rounded-sm")} style={{ width: wide, height: tall }} />
  )
  if (!line) return drawn(width)
  return (
    <span aria-hidden="true" data-slot="skeleton-line" className="flex max-w-full items-center" style={{ width, height: "1lh" }}>
      {drawn("100%")}
    </span>
  )
}

export type LoadingProps = {
  /** What is loading, for screen readers («Loading the runs»). Default: the word `loading.label`. */
  label?: string | undefined
  /** Show the shapes at once, without the wait that spares a load that ends at once. */
  immediate?: boolean | undefined
  /** The shapes, laid out as the content will be (the same `Column`, `Cluster` or `Grid`). */
  children?: React.ReactNode
  className?: string | undefined
}

/** The shapes of one area that is loading: a status that says so once, and shows them only if the wait lasts. */
function Loading({ label, immediate = false, children, className }: LoadingProps) {
  const words = useWords().loading
  const [shown, setShown] = React.useState(immediate)
  React.useEffect(() => {
    if (immediate) {
      setShown(true)
      return
    }
    const timer = setTimeout(() => setShown(true), MOTION_TIMING.busy.showAfter)
    return () => clearTimeout(timer)
  }, [immediate])
  return (
    // Not drawn yet, it keeps its room, so the page has its shape from the start.
    <div role="status" aria-busy="true" data-slot="loading" data-shown={shown || undefined} className={cn(!shown && "invisible", className)}>
      {shown ? <span className="sr-only">{label ?? words.label}</span> : null}
      {children}
    </div>
  )
}

export { Loading, Skeleton }
