// The head of a screen on a phone: its title, large, at the start; the line under it; what acts on the screen at the
// end of the title's line; and under them what belongs to the whole screen (its actions, a strip of days, a switch).
// It stands where a `TitleBar` does (`AppShell titleBar`) when the frame is narrow: a phone needs no window to move, no
// mark of the app on every screen and no breadcrumb, and the name of the place is the first thing a person reads. It
// has no line under it: on the page it is the page's own beginning, over a feed on the quiet ground it is told from
// it by its fill. It is the frame's title bar for F6 and for the skip link, and its title is the page's `h1`.
// A search for the screen opens in the row under the title (`search`, `searching`), in the room of what is there, so
// the head keeps its height and the content does not jump.
// On a wide frame keep the `TitleBar`: an app chooses between the two with `useAppShell()`.
import type * as React from "react"

export type PageHeadProps = {
  /** The name of the screen: its `h1`, 24px. */
  title: React.ReactNode
  /** Ref to the title heading (sets `tabIndex={-1}` so the app can move focus to it on view transitions). */
  titleRef?: React.Ref<HTMLHeadingElement> | undefined
  /** The level of the title's heading: 1, or 2 for a frame drawn inside a page that has its own first heading. */
  level?: 1 | 2 | undefined
  /** The quiet line under the title: the dates, a count, where this is. */
  description?: React.ReactNode
  /** Before the title: the way back (a ghost icon `Button` named by where it returns). */
  start?: React.ReactNode
  /** At the end of the title's line: one or two actions on the screen (close, add, the menu). */
  end?: React.ReactNode
  /**
   * A search field for the screen (a quiet `SearchField`), which opens in the row under the title: while `searching`
   * it is shown in place of `children`, in the same room. The row is as tall as the taller of the two whichever is
   * shown, so the head keeps its height and what is under it does not move when the search opens or closes.
   */
  search?: React.ReactNode
  /**
   * The search is open: `search` is shown in the row under the title, and `children` keep their room, out of sight
   * and out of reach. The app keeps this state, with the button that opens the search (in `end`) pressed while it is on.
   */
  searching?: boolean | undefined
  /** Under the title, as wide as the screen: its actions, a `DayStrip`, a `ToggleGroup fill`. */
  children?: React.ReactNode
}

/** The head of a screen on a phone: a large title and what belongs to the whole screen under it. */
function PageHead({ title, titleRef, level = 1, description, start, end, search, searching = false, children }: PageHeadProps) {
  const Title = `h${level}` as "h1" | "h2"
  return (
    <header data-slot="title-bar" data-head="page" className="flex shrink-0 flex-col gap-3 bg-paper px-4 pt-3 pb-3 text-ink">
      <div className={description != null ? "flex min-w-0 items-start gap-2" : "flex min-w-0 items-center gap-2"}>
        {start ? <div data-slot="page-head-start" className="-ms-2 flex min-h-8 shrink-0 items-center">{start}</div> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <Title ref={titleRef} tabIndex={titleRef ? -1 : undefined} data-slot="page-head-title" className="m-0 truncate text-2xl leading-8 font-heading [font-weight:max(var(--font-heading-weight,500),600)] tracking-tight text-ink">{title}</Title>
          {description != null ? <p data-slot="page-head-description" className="m-0 text-xs text-ink-mute">{description}</p> : null}
        </div>
        {/* At least as tall as the title's line, growing with 44px touch buttons so actions never spill outside the head. */}
        {end ? <div data-slot="page-head-end" className="flex min-h-8 shrink-0 items-center gap-1">{end}</div> : null}
      </div>
      {search == null ? children : (
        // Both in one cell of a grid: the cell is as tall as the taller, and the one not shown keeps its room.
        <div data-slot="page-head-row" data-searching={searching || undefined} className="grid min-w-0 items-center">
          <div data-slot="page-head-under" inert={searching} className={searching ? "invisible col-start-1 row-start-1 min-w-0" : "col-start-1 row-start-1 min-w-0"}>{children}</div>
          <div data-slot="page-head-search" inert={!searching} className={searching ? "col-start-1 row-start-1 min-w-0" : "invisible col-start-1 row-start-1 min-w-0"}>{search}</div>
        </div>
      )}
    </header>
  )
}

export { PageHead }
