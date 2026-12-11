// Two panes in the content region: a column of fixed width at the start with the list the thing is chosen from, and
// beside it the thing chosen, read or worked on in the room that is left (a mail client's messages and the message, a
// file browser's tree and the file). The frame's inspector is for the details or the form of what is selected, in
// 300px; this is for when the thing chosen is the work itself and needs the width.
// - Each pane scrolls by itself; a hairline at the column's inner edge parts them (R4: a line, not a box).
// - It measures its own width, as the frame does, never the screen's: with less room than the column and as much
//   again for the other pane (`step`, by default twice the column), one pane is on screen at a time, the one `show`
//   names. The other stays in the page, hidden, so the way back finds the list as it was left. The app is told when
//   the form changes (`onPanesChange`): with one pane it shows its own way back to the list (a «back» button in the bar).
// - A change of pane in the one-pane form uses page motion when enabled. Each pane keeps its scroll and last focus.
// - Without a way to measure (a server, a test) it has its two panes, as the frame is the wide one.
// The column's widths are steps of the scale: `sm` 240px, `md` 320px, `lg` 360px (a column of messages with a line of
// each under the sender).
import * as React from "react"
import { useMotionAllowed } from "../internal/motion"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"

// Whole class names, so that Tailwind finds them in this file.
const WIDTH = { sm: "w-60", md: "w-80", lg: "w-90" } as const
const PX: Record<keyof typeof WIDTH, number> = { sm: 240, md: 320, lg: 360 }
export type ContentSplitProps = {
  /** The column at the start: the list the thing is chosen from. */
  aside: React.ReactNode
  /** The column's name for screen readers («Messages», «Files»): it is a region of its own. */
  asideLabel: string
  /** The column's width: `sm` 240px, `md` 320px (the default), `lg` 360px. */
  width?: keyof typeof WIDTH | undefined
  /** The pane on screen when only one fits: the column (`aside`, the default) or the thing chosen (`main`). */
  show?: "aside" | "main" | undefined
  /** The width of the split, in px, under which one pane shows at a time. Absent: twice the column's width. 0: always two. */
  step?: number | undefined
  /** The form changed: 2 panes side by side, or 1 at a time. Told once at first, when the split has measured itself. */
  onPanesChange?: ((panes: 1 | 2) => void) | undefined
  /** The other pane: the thing chosen, in the room that is left. */
  children?: React.ReactNode
}

type SplitPaneName = NonNullable<ContentSplitProps["show"]>

/** A column of fixed width with a list, and the thing chosen beside it; one at a time where the two do not fit. */
function ContentSplit({ aside, asideLabel, width = "md", show = "aside", step, onPanesChange, children }: ContentSplitProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const asideRef = React.useRef<HTMLDivElement>(null)
  const mainRef = React.useRef<HTMLDivElement>(null)
  const motionAllowed = useMotionAllowed()
  const [panes, setPanes] = React.useState<1 | 2>(2)
  const [view, setView] = React.useState<{ panes: 1 | 2; show: SplitPaneName; from?: "start" | "end" }>({ panes: 2, show })
  const scroll = React.useRef<Partial<Record<SplitPaneName, { top: number; left: number }>>>({})
  const focus = React.useRef<Partial<Record<SplitPaneName, HTMLElement>>>({})
  const restore = React.useRef<{ shown: SplitPaneName; focus: boolean; scroll: boolean } | null>(null)
  const below = step ?? PX[width] * 2
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    const read = (measured: number) => {
      // A split not laid out yet measures nothing: the two panes stay.
      if (measured <= 0) return
      setPanes(measured < below ? 1 : 2)
    }
    read(el.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) read(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [below])

  React.useLayoutEffect(() => {
    const pane = { aside: asideRef.current, main: mainRef.current }
    if (panes !== view.panes || (panes === 1 && show !== view.show)) {
      // Take the snapshot while the old pane still has a layout box and owns the focus.
      const other = show === "aside" ? "main" : "aside"
      const hiding = panes === 2 ? null : pane[other]
      if (hiding) scroll.current[other] = { top: hiding.scrollTop, left: hiding.scrollLeft }
      if (view.panes === 1 || hiding) {
        restore.current = {
          shown: panes === 2 ? (view.show === "aside" ? "main" : "aside") : show,
          focus: hiding?.contains(hiding.ownerDocument.activeElement) ?? false,
          scroll: view.panes === 1,
        }
      }
      const switched = panes === 1 && view.panes === 1
      setView({ panes, show, ...(switched && motionAllowed ? { from: show === "main" ? "end" : "start" } : {}) })
      return
    }

    const pending = restore.current
    restore.current = null
    if (!pending) return
    const shown = pane[pending.shown]
    if (!shown) return
    const position = pending.scroll ? scroll.current[pending.shown] : undefined
    if (position) {
      shown.scrollTop = position.top
      shown.scrollLeft = position.left
    }
    if (!pending.focus || shown.contains(shown.ownerDocument.activeElement)) return
    const preferred = focus.current[pending.shown]
    if (preferred && shown.contains(preferred)) preferred.focus({ preventScroll: true })
    if (!shown.contains(shown.ownerDocument.activeElement)) shown.focus({ preventScroll: true })
  }, [panes, show, view, motionAllowed])

  // The app hears of the form after it is drawn, and only when it changes.
  const told = React.useRef<1 | 2 | null>(null)
  React.useEffect(() => {
    if (told.current === view.panes) return
    told.current = view.panes
    onPanesChange?.(view.panes)
  }, [view.panes, onPanesChange])
  const one = view.panes === 1
  const from = one && motionAllowed ? view.from : undefined
  return (
    <div ref={root} data-slot="content-split" data-panes={view.panes} data-show={one ? view.show : undefined} className={cn("flex h-full min-h-0 min-w-0", one && "overflow-x-clip")}>
      <div
        ref={asideRef}
        role="region"
        aria-label={asideLabel}
        data-slot="content-split-aside"
        data-reveal={view.show === "aside" && from ? "page" : undefined}
        data-from={view.show === "aside" ? from : undefined}
        hidden={one && view.show !== "aside"}
        tabIndex={-1}
        onFocusCapture={(event) => {
          if (event.currentTarget.contains(event.target)) focus.current.aside = event.target
        }}
        className={cn("relative min-h-0 overflow-y-auto overscroll-contain", FOCUS_TARGET, one ? "min-w-0 flex-1" : cn(WIDTH[width], "shrink-0 border-e border-line"))}
      >
        {aside}
      </div>
      <div
        ref={mainRef}
        data-slot="content-split-main"
        data-reveal={view.show === "main" && from ? "page" : undefined}
        data-from={view.show === "main" ? from : undefined}
        hidden={one && view.show !== "main"}
        tabIndex={-1}
        onFocusCapture={(event) => {
          if (event.currentTarget.contains(event.target)) focus.current.main = event.target
        }}
        className={cn("relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain", FOCUS_TARGET)}
      >
        {children}
      </div>
    </div>
  )
}

export { ContentSplit }
