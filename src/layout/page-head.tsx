// The head of a screen on a phone: its title, large, at the start; the line under it; what acts on the screen at the
// end of the title's line; and under them what belongs to the whole screen (its actions, a strip of days, a switch).
// It stands where a `TitleBar` does (`AppShell titleBar`) when the frame is narrow: a phone needs no window to move, no
// mark of the app on every screen and no breadcrumb, and the name of the place is the first thing a person reads. It
// has no line under it: on the page it is the page's own beginning, over a feed on the quiet ground it is told from
// it by its fill. It is the frame's title bar for F6 and for the skip link, and its title is the page's `h1`.
// A search for the screen opens in the row under the title (`search`, `searching`), in the room of what is there, so
// the head keeps its height and the content does not jump.
// On a wide frame keep the `TitleBar`: an app chooses between the two with `useAppShell()`.
import * as React from "react"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { FOCUS_RING_INSET } from "../lib/focus"
import { ShellContentRefContext, ShellScrollContext } from "../internal/frame"
import { useMotionAllowed } from "../internal/motion"
import { useMergedRef } from "../lib/refs"
import { watchEllipsis } from "../internal/typography"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useWords } from "../words"

/** Default scroll offset (px) at which `PageHead collapse` switches to its compact single-line bar. */
const COLLAPSE_DEFAULT_PX = 48
/** Hysteresis band (px) below the threshold before expanding back, preventing 1px finger-settle chatter. */
const COLLAPSE_HYSTERESIS_PX = 12

export type PageHeadProps = {
  /** Palette tint or finish on the phone title bar, including its collapsed form. */
  tint?: ComponentTint | undefined
  /** The name of the screen: its `h1`, 24px. */
  title: React.ReactNode
  /** App focus target on view transitions. A clipped title also takes Tab to reveal the full text. */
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
  /**
   * Collapse the large title into a compact single-line bar as the content scrolls past `collapse` px (48px when `true`).
   * Observes the enclosing `AppShell` content region automatically, or `scrollRef` when used standalone.
   */
  collapse?: boolean | number | undefined
  /** Scroll container observed by `collapse` and `stickyBar` when `PageHead` sits outside `AppShell`. */
  scrollRef?: React.RefObject<HTMLElement | null> | undefined
  /**
   * Compact data strip shown under the head once `stickySource` scrolls out of sight (or once `collapse` activates).
   * Tapping it scrolls the view back to the top.
   */
  stickyBar?: React.ReactNode
  /** Element whose bottom edge triggers `stickyBar` once scrolled under `PageHead`. */
  stickySource?: React.RefObject<HTMLElement | null> | undefined
  /** Accessible name for the tap-to-top `stickyBar` button. Absent: `words.shell.backToTop`. */
  stickyBarLabel?: string | undefined
  /** Under the title, as wide as the screen: its actions, a `DayStrip`, a `ToggleGroup fill`. */
  children?: React.ReactNode
}

/** The head of a screen on a phone: a large title and what belongs to the whole screen under it. */
function PageHead({
  tint,
  title,
  titleRef,
  level = 1,
  description,
  start,
  end,
  search,
  searching = false,
  collapse,
  scrollRef,
  stickyBar,
  stickySource,
  stickyBarLabel,
  children,
}: PageHeadProps) {
  const Title = `h${level}` as "h1" | "h2"
  const headingRef = useMergedRef<HTMLHeadingElement>(titleRef, watchEllipsis)
  const words = useWords()
  const motion = useMotionAllowed()
  const shellContentRef = React.useContext(ShellContentRefContext)
  const scrollShellToTop = React.useContext(ShellScrollContext)
  const headRef = React.useRef<HTMLElement | null>(null)
  const [collapsed, setCollapsed] = React.useState(false)
  const [stickyShown, setStickyShown] = React.useState(false)

  const collapsePx = collapse === true ? COLLAPSE_DEFAULT_PX : typeof collapse === "number" && collapse > 0 ? collapse : 0
  const trackScroll = collapsePx > 0 || stickyBar != null

  React.useEffect(() => {
    if (!trackScroll) {
      setCollapsed(false)
      setStickyShown(false)
      return
    }
    const targetRef = scrollRef ?? shellContentRef
    const root = targetRef?.current
    if (!root) return
    let frame: number | null = null
    let lastScrollTop = root.scrollTop

    const measure = () => {
      frame = null
      if (collapsePx > 0) {
        setCollapsed((prev) => {
          if (!prev && lastScrollTop >= collapsePx) return true
          if (prev && lastScrollTop < Math.max(0, collapsePx - COLLAPSE_HYSTERESIS_PX)) return false
          return prev
        })
      }
      if (stickyBar != null) {
        const source = stickySource?.current
        const head = headRef.current
        if (source && head) {
          setStickyShown(source.getBoundingClientRect().bottom < head.getBoundingClientRect().bottom + 8)
        } else {
          setStickyShown(lastScrollTop >= (collapsePx || COLLAPSE_DEFAULT_PX))
        }
      }
    }

    const onScroll = (event: Event) => {
      const el = event.target instanceof HTMLElement ? event.target : root
      lastScrollTop = el.scrollTop
      if (frame === null) frame = requestAnimationFrame(measure)
    }

    measure()
    root.addEventListener("scroll", onScroll, { capture: true, passive: true })
    window.addEventListener("resize", measure)
    return () => {
      root.removeEventListener("scroll", onScroll, { capture: true })
      window.removeEventListener("resize", measure)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [trackScroll, collapsePx, scrollRef, shellContentRef, stickyBar, stickySource])

  const handleBackToTop = React.useCallback(() => {
    const behavior: ScrollBehavior = motion ? "smooth" : "instant"
    if (scrollRef?.current) {
      if (typeof scrollRef.current.scrollTo === "function") scrollRef.current.scrollTo({ top: 0, behavior })
      else scrollRef.current.scrollTop = 0
      return
    }
    scrollShellToTop?.()
  }, [motion, scrollRef, scrollShellToTop])

  const isCollapsed = collapsePx > 0 && collapsed
  const showSticky = stickyBar != null && stickyShown

  return (
    <header
      ref={headRef}
      data-slot="title-bar"
      data-head="page"
      {...tintAttrs(tint, { region: "titleBar" })}
      data-collapsed={isCollapsed ? "" : undefined}
      className={cn(
        "flex shrink-0 flex-col gap-3 bg-paper px-4 pt-3 pb-3 text-ink",
        isCollapsed && "gap-2 border-b border-line py-2",
      )}
    >
      <div className={description != null && !isCollapsed ? "flex min-w-0 items-start gap-2" : "flex min-w-0 items-center gap-2"}>
        {start ? <div data-slot="page-head-start" className="-ms-2 flex min-h-8 shrink-0 items-center">{start}</div> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          <Title
            ref={headingRef}
            tabIndex={titleRef ? -1 : undefined}
            data-slot="page-head-title"
            className={cn(
              // Give tall glyphs room inside the ellipsis clip while preserving the title row height.
              "mx-0 -my-0.5 w-fit max-w-full truncate py-0.5 text-ink",
              isCollapsed ? "type-headline" : "type-title",
              titleRef && FOCUS_TARGET,
            )}
          >
            {title}
          </Title>
          {description != null && !isCollapsed ? <p data-slot="page-head-description" className="m-0 text-xs text-ink-mute">{description}</p> : null}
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
      {showSticky ? (
        <button
          type="button"
          data-slot="page-head-sticky"
          aria-label={stickyBarLabel ?? words.shell.backToTop ?? "Back to top"}
          onClick={handleBackToTop}
          className={cn(
            "flex min-h-9 w-full min-w-0 items-center gap-2 border-t border-line pt-2 text-start text-xs text-ink touch-area",
            FOCUS_RING_INSET,
          )}
        >
          <span className="min-w-0 flex-1" aria-hidden="true">
            {stickyBar}
          </span>
        </button>
      ) : null}
    </header>
  )
}

export { PageHead }
