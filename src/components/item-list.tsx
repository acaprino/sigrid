// A list of things to read and act on (messages, files, records): the content of the «list and detail» layout. Each
// row has a title and, if the app has them, a second line under it, something before the title (an avatar, an icon), a
// short fact at the end (a date, a size) and whatever else the caller adds there (a `Count`, a label).
// It speaks the one language of every list of the toolkit:
// - the row the user chose has the selection tint, stronger text and a short accent bar at its start (R1), and under
//   the pointer a row takes a share of that tint;
// - a row not read yet has a dot in the theme's spot colour (the accent itself, in a theme with no second colour) before its title and the title in semibold (R2: unread is one of the
//   accent's places); the dot's slot stays when empty, so the titles line up;
// - a row is one line as tall as the density's row, or two lines; with a finger it is at least 44px.
// With `animated` the share of the tint under the pointer is one background for the whole list, which follows the
// pointer from row to row (`HoverFollow`); the chosen row keeps its own tint over it, and the keyboard's focus ring
// is the row's own, as without it.
// The second line is a sentence (`description`), or short facts side by side (`facts`: a label with its dot, a project,
// the day, a count of steps), which wrap rather than cut.
// A row is a button, or a link with `href`, so nothing in it is a control: a button cannot hold a button. A thing one
// both ticks and opens (a task, a file to clean) carries its one control beside the button (`control`, at the start or
// the end): the list item is then the row, with the tint, the bar and the hover, and the control and the button are
// two tab stops with their own names; a press on the control is the control's and never opens the row.
// The rows of a navigation are `NavItem`: those are places, these are things.
// A row only to read (`plain`: what a dictation has caught so far, as it arrives) is the same row without the button:
// no press, no hover, no focus, not chosen; its words and facts are drawn the same. A row given nothing to do when
// pressed (no `onClick`, no `href`) is read the same way, never a button that does nothing: it keeps its chosen look
// (`current`), its control and its actions.
import * as React from "react"
import { clsx } from "clsx"
import { cn } from "../lib/utils"
import { FOCUS_RING, FOCUS_RING_INSET } from "../lib/focus"
import { GROUP_LABEL, ROW_CHOSEN, ROW_HOVER, ROW_HOVER_FOLLOWED } from "../lib/rows"
import { ChevronRight } from "../internal/chrome-glyphs"
import { usePinchCancel } from "../internal/gesture-target"
import { useReveal } from "../internal/reveal"
import { trackSurface } from "../internal/surfaces"
import { Count } from "../primitives/count"
import { motionCurve, motionMs, moveMs, onMotionChange, useMotionState } from "../internal/motion"
import { MOTION_TIMING, rubberBand as rubber } from "../internal/motion-registry"
import { STAGGER_CLEAR_MS } from "../internal/stagger"
import { useInteraction } from "../internal/interaction"
import { useWords } from "../words"
import { Dot } from "../primitives/dot"
import { HoverFollow } from "../primitives/hover-follow"
import { Icon, type IconName } from "../icons"

/** Horizontal travel (px) before a row swipe arms its action. */
export const SWIPE_ROW_THRESHOLD_PX = 80
/** Release hysteresis (px) so crossing the swipe threshold does not chatter. */
const SWIPE_ROW_HYSTERESIS_PX = 12
/** Minimum horizontal travel (px) before locking a pointer drag against vertical scroll. */
const SWIPE_ROW_SLOP_PX = 8
/** Default pause (ms, at pace 1) an exiting row holds its empty slot before collapsing. */
export const DEFAULT_EXIT_HOLD_MS = MOTION_TIMING.gap.row

export type ItemListProps = {
  /** Name of the list for screen readers («Messages»). */
  "aria-label": string
  /**
   * One hover background follows the pointer from row to row, added rows fade down 4px, and removed keyed rows run a
   * three-stage exit (leave -> hold empty slot -> smooth collapse so siblings glide up). A key restored during
   * its exit resumes from the visible row and gap. Off by default, never with prefers-reduced-motion.
   */
  animated?: boolean | undefined
  /**
   * How long (ms, scaled by motion pace) a removed row holds its empty space after fading out so the eye registers
   * what left before the rows below rise. Default `280`; pass `0` to collapse right after fade. Ignored when motion is off.
   */
  exitHoldMs?: number | undefined
  /**
   * The words of the rows start on the line of what is around the list (a heading, a field, a paragraph), and the
   * fill of a row under the pointer or chosen reaches 12px past them at each side: for a list set straight in a page
   * or a column, as on a phone. Absent: the rows are as wide as the list and their words 12px inside it, as in a
   * sidebar or a card, whose edge the fill must not cross.
   */
  flush?: boolean | undefined
  /**
   * A hairline between one row and the next: for rows of more than one line (a title over its facts, a control under
   * them), where the gap between two rows is no wider than the gaps inside one and the eye cannot tell where a row
   * ends. The line is as wide as the rows (to the fill's edge in a `flush` list) and is the list's only mark: no line
   * before the first row or after the last, none in a list under a row (`below`) unless that list asks for it too.
   * Absent: the rows are 2px apart with no line, as a list of one-line rows needs, unless the list is the rows of an
   * `ItemGroup` with a `variant`, whose rows are always divided.
   */
  divided?: boolean | undefined
  /**
   * How the current row (`ItemRow current`) is marked: `fill` (selection tint + start accent bar, base default) or
   * `ink` (title in accent ink with no background wash, automatic under `kinetic`). Omit to follow the active theme.
   */
  currentMark?: "fill" | "ink" | undefined
  className?: string | undefined
  children?: React.ReactNode
}

/** True for the rows of a list whose hover is the one background that follows the pointer: they leave the fill to it. */
const FollowedContext = React.createContext(false)

/** True inside the rows of an `ItemGroup` with a `variant`: the list there is divided unless it says otherwise. */
const GroupedRowsContext = React.createContext(false)

/** True inside a frozen exiting snapshot so `ItemRow` renders a `<div>` inside `<li data-slot="item-exit">`. */
const ExitingRowContext = React.createContext(false)

type SwipeExitHandoff = { direction: "left" | "right"; offsetPx: number; ts: number }
type ExitDirectionApi = {
  mark: (direction: "left" | "right", offsetPx: number) => void
}
const ExitDirectionContext = React.createContext<ExitDirectionApi | null>(null)

type KeyedChild = { key: string; element: React.ReactElement }
type StagedEntry = {
  key: string
  element: React.ReactElement
  status: "present" | "exiting"
  direction: "left" | "right" | "none"
  offsetPx: number
}
type ExitSnapshot = ReturnType<typeof measureRow>

function measureRow(row: HTMLElement, inner = row) {
  const view = row.ownerDocument.defaultView
  const box = view?.getComputedStyle(row)
  const content = inner === row ? box : view?.getComputedStyle(inner)
  return {
    height: `${row.getBoundingClientRect().height}px`,
    marginBlockEnd: box?.marginBlockEnd || "0px",
    opacity: content?.opacity || "1",
    translate: content?.translate || "none",
  }
}

function collectKeyedChildren(children: React.ReactNode): KeyedChild[] | null {
  const out: KeyedChild[] = []
  let hasUnkeyed = false
  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (child === null || child === undefined || typeof child === "boolean") return
      if (React.isValidElement(child)) {
        if (child.type === React.Fragment) {
          walk((child.props as { children?: React.ReactNode }).children)
          return
        }
        if (child.key === null) {
          hasUnkeyed = true
          return
        }
        out.push({ key: String(child.key), element: child })
      } else {
        hasUnkeyed = true
      }
    })
  }
  walk(children)
  if (hasUnkeyed) return null
  return out
}

type ExitPhase = "leave" | "hold" | "collapse"

/**
 * Frozen snapshot of a removed row: holds exact measured height while fading/sliding out (`leave`), keeps the empty
 * gap readable (`hold`), then smoothly collapses height + flex gap (`collapse`) before unmounting.
 */
function ExitingItem({
  entry,
  holdMs,
  onDone,
}: {
  entry: StagedEntry
  holdMs: number
  onDone: (entry: StagedEntry) => void
}) {
  const { element, direction, offsetPx } = entry
  const ref = React.useRef<HTMLLIElement | null>(null)
  const [phase, setPhase] = React.useState<ExitPhase>("leave")
  const [height, setHeight] = React.useState<number | undefined>(undefined)

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const h = el.getBoundingClientRect().height
    if (h > 0) setHeight(h)
  }, [])

  React.useLayoutEffect(() => {
    // The row leaves in the time of `row-exit` and the gap closes in the time of `row-close` (the registry's, 0 for one the person turned off); the place stays empty in between only where the gap is seen closing.
    const leaveDuration = moveMs("row-exit")
    const collapseDuration = moveMs("row-close")
    const holdDuration = holdMs > 0 && collapseDuration > 0 ? motionMs(holdMs) : 0
    let t2: ReturnType<typeof setTimeout> | null = null
    let t3: ReturnType<typeof setTimeout> | null = null
    const t1 = setTimeout(() => {
      if (holdDuration > 0) {
        setPhase("hold")
        t2 = setTimeout(() => {
          setPhase("collapse")
          t3 = setTimeout(() => onDone(entry), collapseDuration)
        }, holdDuration)
      } else {
        setPhase("collapse")
        t3 = setTimeout(() => onDone(entry), collapseDuration)
      }
    }, leaveDuration)
    return () => {
      clearTimeout(t1)
      if (t2 !== null) clearTimeout(t2)
      if (t3 !== null) clearTimeout(t3)
    }
  }, [entry, holdMs, onDone])

  const style: React.CSSProperties & Record<string, string | number | undefined> = {
    height: phase === "collapse" ? 0 : height,
    ...(offsetPx !== 0 ? { "--item-exit-from": `${offsetPx}px` } : {}),
  }

  return (
    <li ref={ref} data-slot="item-exit" data-phase={phase} data-direction={direction} aria-hidden="true" inert style={style}>
      <div data-slot="item-exit-inner">
        <ExitingRowContext.Provider value={true}>{element}</ExitingRowContext.Provider>
      </div>
    </li>
  )
}

type ItemListRowsProps = {
  list: HTMLUListElement | null
  entries: readonly StagedEntry[] | null
  exitHoldMs: number
  finishExit: (entry: StagedEntry) => void
  children?: React.ReactNode
}

/**
 * An Undo replaces the inert snapshot with the live item in one commit. Sample the old geometry before React removes
 * it, then use it to start the live item's motion without wrapping or remounting that item at the end.
 */
class ItemListRows extends React.Component<ItemListRowsProps, never, Map<string, ExitSnapshot> | null> {
  private restoring = new Map<string, { row: HTMLElement; stop: () => void }>()

  getSnapshotBeforeUpdate(previous: ItemListRowsProps): Map<string, ExitSnapshot> | null {
    const { entries, list } = this.props
    if (!list || !entries || !previous.entries) return null
    const snapshot = new Map<string, ExitSnapshot>()
    const liveKeys = new Set(entries.filter((entry) => entry.status === "present").map((entry) => entry.key))
    previous.entries.forEach((entry, index) => {
      if (entry.status !== "exiting" || !liveKeys.has(entry.key)) return
      const row = list.children[index]
      if (row instanceof HTMLElement && row.dataset.slot === "item-exit" && row.firstElementChild instanceof HTMLElement) {
        snapshot.set(entry.key, measureRow(row, row.firstElementChild))
      }
    })
    return snapshot.size > 0 ? snapshot : null
  }

  componentDidUpdate(_previous: ItemListRowsProps, _state: never, snapshot: Map<string, ExitSnapshot> | null) {
    if (!snapshot && this.restoring.size === 0) return
    const { list, entries } = this.props
    const live = new Map<string, HTMLElement>()
    entries?.forEach((entry, index) => {
      const row = list?.children[index]
      if (entry.status === "present" && row instanceof HTMLElement) live.set(entry.key, row)
    })
    for (const [key, { row, stop }] of this.restoring) if (live.get(key) !== row) stop()
    for (const [key, from] of snapshot ?? []) {
      const row = live.get(key)
      if (row) this.restore(key, row, from)
    }
  }

  componentWillUnmount() {
    for (const { stop } of this.restoring.values()) stop()
  }

  private restore(key: string, row: HTMLElement, from: ExitSnapshot) {
    row.setAttribute("data-restoring", "")
    const to = measureRow(row)
    const duration = moveMs("row-restore")
    if (duration === 0 || typeof row.animate !== "function") {
      row.removeAttribute("data-restoring")
      return
    }

    const easing = `cubic-bezier(${motionCurve("move").join(",")})`
    const animation = row.animate([from, to], { duration, easing, fill: "both" })
    const stop = () => {
      if (this.restoring.get(key)?.stop !== stop) return
      this.restoring.delete(key)
      unsubscribe()
      animation.onfinish = null
      animation.oncancel = null
      animation.cancel()
      row.removeAttribute("data-restoring")
    }
    const unsubscribe = onMotionChange(() => {
      if (moveMs("row-restore") === 0) stop()
    })
    this.restoring.set(key, { row, stop })
    animation.onfinish = stop
    animation.oncancel = stop
  }

  render() {
    const { children, entries, exitHoldMs, finishExit } = this.props
    return entries === null ? children : entries.map((entry) =>
      entry.status === "present" ? entry.element : (
        <ExitingItem key={entry.key} entry={entry} holdMs={exitHoldMs} onDone={finishExit} />
      ),
    )
  }
}

function ItemList({ animated, exitHoldMs = DEFAULT_EXIT_HOLD_MS, flush = false, divided: dividedProp, currentMark, className, children, ...props }: ItemListProps) {
  // The rows of a grouped `ItemGroup` are divided; a list under one of its rows (`below`) is not, unless it asks.
  const grouped = React.useContext(GroupedRowsContext)
  const divided = dividedProp ?? grouped
  // The same answer `HoverFollow` gets: the rows give up their own hover fill only while it draws the shared one.
  const { motion, allowed } = useMotionState(animated)
  const followed = motion !== null
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  // Only rows added after the first paint come in (the stylesheet: `theme.css`), so the mark waits for it.
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => setShown(true), [])

  const lastSwipeRef = React.useRef<SwipeExitHandoff | null>(null)
  const exitDirection = React.useMemo<ExitDirectionApi>(
    () => ({
      mark: (direction, offsetPx) => {
        lastSwipeRef.current = { direction, offsetPx, ts: Date.now() }
      },
    }),
    [],
  )

  const keyed = allowed ? collectKeyedChildren(children) : null
  const entriesRef = React.useRef<StagedEntry[]>([])
  const [, forceTick] = React.useReducer((n: number) => n + 1, 0)

  const finishExit = React.useCallback((exiting: StagedEntry) => {
    const before = entriesRef.current
    const after = before.filter((entry) => entry !== exiting)
    if (after.length !== before.length) {
      entriesRef.current = after
      forceTick()
    }
  }, [])

  const nextEntries: StagedEntry[] = []
  let consumedSwipe: SwipeExitHandoff | null = null
  if (keyed !== null) {
    const prev = entriesRef.current
    const nextMap = new Map(keyed.map((k) => [k.key, k.element]))
    const placed = new Set<string>()
    let nextIdx = 0

    // Walk previous order so exiting items stay pinned in their exact slot between surviving neighbors.
    for (const entry of prev) {
      const live = nextMap.get(entry.key)
      if (live !== undefined) {
        // Flush any brand-new keys that precede this live key in the new order.
        while (nextIdx < keyed.length && keyed[nextIdx]!.key !== entry.key) {
          const incoming = keyed[nextIdx]!
          if (!placed.has(incoming.key)) {
            placed.add(incoming.key)
            nextEntries.push({ key: incoming.key, element: incoming.element, status: "present", direction: "none", offsetPx: 0 })
          }
          nextIdx += 1
        }
        if (nextIdx < keyed.length && keyed[nextIdx]!.key === entry.key) nextIdx += 1
        if (!placed.has(entry.key)) {
          placed.add(entry.key)
          nextEntries.push({ key: entry.key, element: live, status: "present", direction: "none", offsetPx: 0 })
        }
      } else if (entry.status === "present") {
        // Newly removed key: capture swipe direction if just swiped and enter 3-stage exit.
        const swipe: SwipeExitHandoff | null = consumedSwipe === null ? lastSwipeRef.current : null
        if (swipe) consumedSwipe = swipe
        const recentSwipe = swipe && Date.now() - swipe.ts <= 250 ? swipe : null
        nextEntries.push({
          key: entry.key,
          element: entry.element,
          status: "exiting",
          direction: recentSwipe?.direction ?? "none",
          offsetPx: recentSwipe?.offsetPx ?? 0,
        })
      } else {
        // Already mid-exit: keep until `finishExit` unmounts it.
        nextEntries.push(entry)
      }
    }
    while (nextIdx < keyed.length) {
      const incoming = keyed[nextIdx]!
      if (!placed.has(incoming.key)) {
        placed.add(incoming.key)
        nextEntries.push({ key: incoming.key, element: incoming.element, status: "present", direction: "none", offsetPx: 0 })
      }
      nextIdx += 1
    }
  }
  React.useLayoutEffect(() => {
    entriesRef.current = nextEntries
    if (lastSwipeRef.current === consumedSwipe) lastSwipeRef.current = null
  })

  // Rows that arrive together after a gesture come one after the other (the registry's stagger: the first few, never on load):
  // each gets its number (`--i`) before the first paint, and loses it once it is in, so it delays nothing later.
  const seen = React.useRef<Set<string> | null>(null)
  React.useLayoutEffect(() => {
    if (!allowed || list === null) {
      seen.current = null
      return
    }
    const before = seen.current
    const entries = entriesRef.current
    seen.current = new Set(entries.map((entry) => entry.key))
    if (before === null) return
    let n = 0
    entries.forEach((entry, index) => {
      if (entry.status !== "present" || before.has(entry.key)) return
      const row = list.children[index]
      if (!(row instanceof HTMLElement) || n >= MOTION_TIMING.stagger.max) return
      row.style.setProperty("--i", String(n))
      n += 1
      window.setTimeout(() => row.style.removeProperty("--i"), STAGGER_CLEAR_MS)
    })
  })

  // The line of a divided list is the stylesheet's (`theme.css`, `[data-divided]`): it is for the rows alone, and the
  // background that follows the pointer is a list item too.
  return (
    <ul ref={setList} role="list" data-slot="item-list" data-entering={(allowed && shown) || undefined} {...props} data-flush={flush || undefined} data-divided={divided || undefined} data-current-mark={currentMark} className={cn("flex flex-col", !divided && "gap-0.5", flush && "-mx-3", className)}>
      <ExitDirectionContext.Provider value={exitDirection}>
        <GroupedRowsContext.Provider value={false}>
        <FollowedContext.Provider value={followed}>
          <ItemListRows list={list} entries={keyed === null ? null : nextEntries} exitHoldMs={exitHoldMs} finishExit={finishExit}>
            {children}
          </ItemListRows>
        </FollowedContext.Provider>
        </GroupedRowsContext.Provider>
      </ExitDirectionContext.Provider>
      {followed ? <HoverFollow container={list} rows='[data-slot="item-row"]:not([data-plain])' as="li" animated={animated} /> : null}
    </ul>
  )
}

/** A short fact of a row, in the line under its title. */
export type ItemFact = {
  /** The words of the fact («@home», «Kitchen renovation», «1/3»). */
  text: React.ReactNode
  /** A colour the person gave to it (a label's, a project's), one of the palette's: an 8px dot before the words (R10). */
  color?: string | undefined
  /**
   * `strong`: the medium weight, for the fact that matters most (a priority). `accent`: semibold in the accent, for one
   * of the accent's places only (today, R2); on the chosen row it is the row's own ink, as every fact there.
   */
  tone?: "strong" | "accent" | undefined
  /** Tabular figures: a count, a time. */
  numeric?: boolean | undefined
  /**
   * With it the fact is a control of its own (a label that filters the list, a count that opens the parts): a small
   * button under the row's button, after the facts that are only read, so a press on it does not open the row. Not on a
   * `plain` row, which has no controls.
   */
  onClick?: (() => void) | undefined
  /** The name of that control for screen readers («Filter by @home»), when its words alone do not say what it does. */
  label?: string | undefined
}

/**
 * The second line of a row as a ledger: the same things at the same places on every row of the list, so the eye
 * runs down a column instead of reading each line (a day and a project, an amount and an account, a time and a room).
 * One line, never wrapped: what does not fit is cut with an ellipsis.
 */
export type ItemLedger = {
  /**
   * The first column, 72px wide on every row, in tabular figures: a day, a time, an amount. Without one the column
   * stays, with a dash, so `text` starts at the same place on every row.
   */
  start?: React.ReactNode
  /** The second column, which takes the room left and is cut where it ends: where the thing belongs (a project). */
  text?: React.ReactNode
  /** A colour the person gave to `text` (a project's), one of the palette's: an 8px dot before it (R10). */
  color?: string | undefined
  /** One small mark at the end of the line, only read: an icon that says a state of the thing (it repeats). */
  end?: React.ReactNode
}

/** One action revealed by swiping a list row horizontally. */
export type ItemSwipeAction = {
  /** Short verb shown in the revealed rail and emitted on the interaction bridge («Delete», «Archive»). */
  label: string
  /** Icon name from Sigrid's icon set (`delete`, `archive`, `check`…). */
  icon: IconName
  /** Visual tone of the revealed rail: `destructive`, `accent`, or `neutral` (default). */
  tone?: "destructive" | "accent" | "neutral" | undefined
  /** Called once when the swipe crosses the threshold and is released. */
  onAction: () => void
}

/** Optional horizontal swipe actions on a row (`start`: swipe toward end; `end`: swipe toward start). */
export type ItemRowSwipe = {
  /** Action revealed at the start edge when dragging toward the end (left-to-right in LTR). */
  start?: ItemSwipeAction | undefined
  /** Action revealed at the end edge when dragging toward the start (right-to-left in LTR, e.g. Delete). */
  end?: ItemSwipeAction | undefined
}

/** What a row carries when it is taken up and dropped on another place of the app (a mail on a composer, a task on a project). */
export type ItemRowDrag = {
  /**
   * What it carries, by type: `{ "application/x-mail": "[12,13]" }`. The place it is dropped on reads it with
   * `getData`. Use a type of the app's own: editors and other targets that do not know it leave it alone.
   */
  data: Readonly<Record<string, string>>
  /** What the place may do with it: `move` (the default), `copy` (attach it, the thing stays) or `link`. */
  effect?: "copy" | "move" | "link" | undefined
  /** When it carries more than the row («3 emails»: the rows ticked, taken with this one): a small badge says so in place of the row's picture. */
  label?: string | undefined
}

/** A structured numeric figure for `ItemRow meta`: prominent bold value with an optional small muted total or unit. */
export type ItemFigure = {
  /** Primary figure (e.g. "620", "1,480"). */
  value: React.ReactNode
  /** Optional muted total or unit beside the value (e.g. "/ 739", "kcal"). */
  total?: React.ReactNode
  /** Mutes the primary value when nothing has been recorded yet (e.g. "0"). */
  empty?: boolean | undefined
}

function isItemFigure(meta: React.ReactNode | ItemFigure): meta is ItemFigure {
  return typeof meta === "object" && meta !== null && !React.isValidElement(meta) && !Array.isArray(meta) && "value" in meta
}

export type ItemRowProps = {
  /** What the thing is: one line, cut with an ellipsis. */
  title: React.ReactNode
  /** The title takes up to two lines before it is cut: a list on a narrow screen, where a long name would lose its end. */
  wrapTitle?: boolean | undefined
  /** Keep a second line of detail on a narrow row, for example beside a decision button. */
  wrapDescription?: boolean | undefined
  /** A second line under the title: who, where, the first words. */
  description?: React.ReactNode
  /**
   * The second line as a ledger (`ItemLedger`): a first column of fixed width, then what takes the room, then one
   * mark at the end. For a list read down its columns, where every row is the same height: use it in place of
   * `facts`, which wrap and give each row its own shape.
   */
  ledger?: ItemLedger | undefined
  /** Short facts under the title (and under `description`), 8px apart, wrapping to a new line rather than cut. */
  facts?: readonly ItemFact[] | undefined
  /** Before the title: an avatar, an icon. Not a control: the row is itself a button or a link. */
  leading?: React.ReactNode
  /** A short fact at the end of the row, in tabular figures: a date, a size, or a structured `ItemFigure` (bold value + muted total). */
  meta?: React.ReactNode | ItemFigure
  /** After the fact, before the built-in chevron on rows that open: a `Count` or label. Keep controls in `actions`. */
  end?: React.ReactNode
  /**
   * One control beside the row's button (a `Checkbox` with its own `aria-label`, «Complete «Pay the rent»»): the list
   * item holds the two side by side, inside the row's tint. Two tab stops; a press on the control does not open the row.
   */
  control?: React.ReactNode
  /** Where the control is: at the `start` of the row (the default: a box to tick) or at its `end`. */
  controlSide?: "start" | "end" | undefined
  /**
   * What is done to the thing, beside the row's button and outside it, at the end of the row: a menu («…»), a button or
   * two. Every row of a list has them at the same place (R14), so a row with fewer keeps the same controls and turns
   * off what does not apply. A press on one does not open the row, and a swipe does not start from them. A `plain` row
   * keeps them too: a thing that cannot be opened (an event not yet begun) still has what is done to it («Join»).
   */
  actions?: React.ReactNode
  /**
   * Under the row, in the same list item: the parts of the thing that are rows themselves (the steps of a task, the
   * files of a folder, as an `ItemList` of their own). They are not swiped with the row and are not part of its button.
   */
  below?: React.ReactNode
  /** This row is the one shown in the detail. */
  current?: boolean | undefined
  /** The thing is done (a task ticked): its title is struck through and muted. The control says the same to a screen reader. */
  done?: boolean | undefined
  /** Not read yet: a dot in the accent and a stronger title. Absent: the list has no such state and keeps no slot for it. */
  unread?: boolean | undefined
  /**
   * What the dot of `unread` says to screen readers, before the title, when it means something else than «not read
   * yet» (the next meal, what is due): «Next». Absent: the toolkit's word («Unread»).
   */
  unreadLabel?: string | undefined
  /**
   * Only to read: the row is a plain list item, not a button or a link (what a dictation has caught, shown as it arrives).
   * No hover, no focus, never chosen: `href`, `onClick`, `disabled`, `control`, `current`, `swipe`, `drag` and `below` are not
   * used. Only `actions` stay, after the words: the row is not a control, what is done to the thing is.
   */
  plain?: boolean | undefined
  /**
   * Optional horizontal swipe actions (`start` and/or `end`). Tracks the pointer 1:1 to 80px, applies rubber-band
   * resistance past the threshold with a tactile detent, and hands off into the list's 3-stage exit when removed.
   */
  swipe?: ItemRowSwipe | undefined
  /**
   * The row can be taken and dropped elsewhere (the browser's own drag: a mouse takes it, a finger does not, and a swipe
   * then answers only to a finger). The place it lands on decides what happens (`onDrop`, reading `drag.data`); the row
   * stays where it is. Reorder a list with `ReorderList`, and move cards between lanes with `Board`: this is for a row that
   * leaves the list for another part of the app. A drag is for a mouse: the app keeps the same thing in an action or a menu.
   */
  drag?: ItemRowDrag | undefined
  /** With it the row is a link. */
  href?: string | undefined
  /** What a press on the row does. Without it and without `href` the row is only read: no button, no tab stop. */
  onClick?: React.MouseEventHandler<HTMLElement> | undefined
  disabled?: boolean | undefined
  className?: string | undefined
} & ItemRowData

/**
 * What tells a row from the others for the app's own code: `data-*` attributes, put on the row's list item (a task's id,
 * for a sound, a test, bringing the focus back to it). They style nothing.
 */
export type ItemRowData = { [name: `data-${string}`]: string | undefined }

/** The `data-*` attributes among the props of a row. */
function dataOf(props: Record<string, unknown>): Record<string, string> {
  const data: Record<string, string> = {}
  for (const [name, value] of Object.entries(props)) if (name.startsWith("data-") && typeof value === "string") data[name] = value
  return data
}

/** A fact that is a control keeps the line of the facts and takes a taller press with a finger. */
const FACT_CONTROL = cn(
  "relative inline-flex min-w-0 cursor-default items-center gap-1 rounded-sm text-ink-mute hover:text-ink active:text-ink after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] pointer-coarse:after:-inset-y-3",
  FOCUS_RING,
)

const ROW_SHAPE = "relative flex min-h-(--row-height) w-full cursor-default items-center gap-3 rounded-md px-3 py-2 text-start text-sm text-ink-soft pointer-coarse:min-h-11"
const ROW_STATES = cn(ROW_CHOSEN, "disabled:pointer-events-none disabled:opacity-50", FOCUS_RING_INSET)
// The one look of a row of things, shared with `Tree` (`lib/rows.ts`).
const ROW = cn(ROW_SHAPE, ROW_HOVER, ROW_STATES)
// In a list whose hover background follows the pointer, the fill under the pointer is that background's.
const ROW_FOLLOWED = cn(ROW_SHAPE, ROW_HOVER_FOLLOWED, ROW_STATES)

// A row with a control: the list item is the row. It has the row's height and hover, and the chosen look of
// `ROW_CHOSEN` (the tint, its ink, the accent bar at its start), said here by `data-current`: what is current is the
// button inside, which says it with `aria-current`. The button takes the rest of the width with its own focus ring; the
// 12px between the control and the words are the button's, so a press there opens the row.
const ROW_BOX_SHAPE = "relative flex min-h-(--row-height) w-full cursor-default items-stretch rounded-md text-sm text-ink-soft pointer-coarse:min-h-11"
const ROW_BOX_CHOSEN =
  "data-current:bg-selected data-current:text-selected-ink data-current:before:absolute data-current:before:top-1/2 data-current:before:start-0 data-current:before:h-4 data-current:before:w-0.75 data-current:before:-translate-y-1/2 data-current:before:rounded-full data-current:before:bg-accent-mark data-current:before:content-['']"
const ROW_BOX = cn(ROW_BOX_SHAPE, ROW_HOVER, ROW_BOX_CHOSEN)
const ROW_BOX_FOLLOWED = cn(ROW_BOX_SHAPE, ROW_HOVER_FOLLOWED, ROW_BOX_CHOSEN)
const ROW_BODY = "flex min-w-0 flex-1 cursor-default items-center gap-3 rounded-md px-3 py-2 text-start"
const ROW_BUTTON = cn(ROW_BODY, "disabled:pointer-events-none disabled:opacity-50", FOCUS_RING_INSET)
// A row with nothing to do when pressed: the row's shape and its chosen look, without the hover of what can be pressed
// (the ring is for the focus it keeps when its press goes away while the keys are on it).
const ROW_READ = cn(ROW_SHAPE, ROW_CHOSEN, FOCUS_RING_INSET)
const ROW_BOX_READ = cn(ROW_BOX_SHAPE, ROW_BOX_CHOSEN, FOCUS_RING_INSET)

function swipeRailTone(tone: ItemSwipeAction["tone"], armed: boolean): string {
  if (tone === "destructive") return armed ? "bg-destructive text-destructive-foreground" : "bg-destructive-soft text-destructive"
  if (tone === "accent") return armed ? "bg-primary text-primary-foreground" : "bg-selected text-accent"
  return armed ? "bg-ink/12 text-ink" : "bg-ink/6 text-ink-soft"
}

function SwipeableShell({
  swipe,
  disabled,
  touchOnly = false,
  children,
}: {
  swipe: ItemRowSwipe
  disabled?: boolean | undefined
  touchOnly?: boolean | undefined
  children: React.ReactNode
}) {
  const interaction = useInteraction()
  const exitDirection = React.useContext(ExitDirectionContext)
  const [offset, setOffset] = React.useState(0)
  const [dragging, setDragging] = React.useState(false)
  const [armed, setArmed] = React.useState<"start" | "end" | null>(null)
  const dragRef = React.useRef<{
    pointerId: number
    startX: number
    startY: number
    locked: boolean
    aborted: boolean
    rtl: boolean
    armed: "start" | "end" | null
    offset: number
  } | null>(null)
  const watchPinch = usePinchCancel()
  const suppressClickRef = React.useRef(false)

  const rubberBand = (abs: number): number => rubber(abs, SWIPE_ROW_THRESHOLD_PX, 140)

  const onPointerDown: React.PointerEventHandler<HTMLDivElement> = (event) => {
    if (disabled || event.button !== 0 || event.isPrimary === false) return
    // A row that a mouse drags elsewhere (onto a sidebar, to reorder) leaves the swipe to the finger.
    if (touchOnly && event.pointerType !== "touch") return
    const target = event.target as Element | null
    // Let a nested checkbox/button control keep its own pointer gesture without dragging the row.
    if (target?.closest('[data-slot="item-row-control"], [data-slot="item-row-actions"], [data-slot="item-row-fact-controls"]')) return
    const rtl = typeof getComputedStyle === "function" && getComputedStyle(event.currentTarget).direction === "rtl"
    watchPinch(event, () => {
      dragRef.current = null
      setDragging(false)
      setArmed(null)
      setOffset(0)
    })
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      locked: false,
      aborted: false,
      rtl,
      armed: null,
      offset: 0,
    }
  }

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    const state = dragRef.current
    if (!state || state.aborted || state.pointerId !== event.pointerId) return
    const rawDx = event.clientX - state.startX
    const rawDy = event.clientY - state.startY
    if (!state.locked) {
      if (Math.abs(rawDy) > SWIPE_ROW_SLOP_PX && Math.abs(rawDy) > Math.abs(rawDx)) {
        state.aborted = true
        return
      }
      if (Math.abs(rawDx) < SWIPE_ROW_SLOP_PX) return
      state.locked = true
      setDragging(true)
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Synthetic pointer events in jsdom do not hold an active pointer id.
      }
    }
    const towardEnd = state.rtl ? rawDx < 0 : rawDx > 0
    const side: "start" | "end" = towardEnd ? "start" : "end"
    const action = swipe[side]
    const sign = rawDx >= 0 ? 1 : -1
    const abs = Math.abs(rawDx)
    const nextOffset = action ? sign * rubberBand(abs) : sign * Math.min(16, abs * 0.12)
    state.offset = nextOffset
    setOffset(nextOffset)
    if (action) {
      const nextArmed: "start" | "end" | null =
        abs >= SWIPE_ROW_THRESHOLD_PX
          ? side
          : state.armed === side && abs >= SWIPE_ROW_THRESHOLD_PX - SWIPE_ROW_HYSTERESIS_PX
            ? side
            : null
      if (nextArmed !== state.armed) {
        state.armed = nextArmed
        setArmed(nextArmed)
        if (nextArmed !== null) {
          interaction.emit({ kind: "detent", source: "pointer", tone: "detent", label: action.label })
        }
      }
    } else if (state.armed !== null) {
      state.armed = null
      setArmed(null)
    }
  }

  const finish = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const state = dragRef.current
    if (!state || state.pointerId !== event.pointerId) return
    dragRef.current = null
    if (state.locked) {
      try {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      } catch {
        // Ignore release errors on synthetic events.
      }
      suppressClickRef.current = true
      setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }
    const committedSide = !cancelled && !disabled ? state.armed : null
    const committedAction = committedSide ? swipe[committedSide] : undefined
    const committedOffset = state.offset
    setDragging(false)
    setArmed(null)
    setOffset(0)
    if (committedAction) {
      const dir: "left" | "right" = committedOffset < 0 ? "left" : "right"
      exitDirection?.mark(dir, Math.round(committedOffset))
      interaction.emit({
        kind: "commit",
        source: "pointer",
        tone: committedAction.tone === "destructive" ? "delete" : "commit",
        label: committedAction.label,
      })
      committedAction.onAction()
    }
  }

  const activeSide: "start" | "end" | null =
    offset === 0 ? null : (dragRef.current?.rtl ? offset < 0 : offset > 0) ? "start" : "end"
  const activeAction = activeSide ? swipe[activeSide] : undefined
  const isArmed = activeSide !== null && armed === activeSide

  return (
    <div
      data-slot="item-row-swipe"
      className="relative min-w-0 overflow-hidden rounded-md touch-pan-y touch-pinch-zoom select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finish(e, false)}
      onPointerCancel={(e) => finish(e, true)}
      onLostPointerCapture={(e) => finish(e, true)}
      onClickCapture={(e) => {
        if (suppressClickRef.current) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
    >
      {activeAction ? (
        <div
          aria-hidden="true"
          data-slot="item-row-swipe-rail"
          data-side={activeSide}
          data-armed={isArmed || undefined}
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center gap-2 rounded-md px-4 text-xs font-medium",
            activeSide === "start" ? "justify-start" : "justify-end",
            swipeRailTone(activeAction.tone, isArmed),
          )}
        >
          <span data-slot="item-row-swipe-icon" className="inline-flex items-center">
            <Icon name={activeAction.icon} className="size-4" />
          </span>
          <span>{activeAction.label}</span>
        </div>
      ) : null}
      <div
        data-slot="item-row-swipe-fg"
        data-dragging={dragging || undefined}
        style={offset !== 0 ? { translate: `${offset}px 0` } : undefined}
        className="relative rounded-md bg-paper"
      >
        {children}
      </div>
    </div>
  )
}

/**
 * The start of a drag of a row: what it carries, what the place may do with it, and, for several things, a badge in place of
 * the row's picture. The badge is made for the browser to take its picture during `dragstart` and taken away right after.
 * It stops here, so a row inside a row (`below`) that is taken does not also take the one around it.
 */
function carry(event: React.DragEvent<HTMLElement>, drag: ItemRowDrag): void {
  event.stopPropagation()
  const transfer = event.dataTransfer
  for (const [type, value] of Object.entries(drag.data)) transfer.setData(type, value)
  transfer.effectAllowed = drag.effect ?? "move"
  if (!drag.label || typeof transfer.setDragImage !== "function") return
  const doc = event.currentTarget.ownerDocument
  const badge = doc.createElement("div")
  badge.setAttribute("aria-hidden", "true")
  badge.className = "pointer-events-none fixed -top-full start-0 w-max rounded-md bg-raised px-3 py-2 text-sm font-medium text-ink shadow-md"
  badge.textContent = drag.label
  doc.body.append(badge)
  transfer.setDragImage(badge, 12, 12)
  setTimeout(() => badge.remove(), 0)
}

function ItemRow({ title, wrapTitle = false, wrapDescription = false, description, ledger, facts, leading, meta, end, control, controlSide = "start", actions, below, current: chosen = false, done = false, unread, unreadLabel, plain = false, swipe, drag, href, onClick, disabled, className, ...rest }: ItemRowProps) {
  const data = dataOf(rest)
  // The facts that are controls leave the row's button: a button holds no button.
  let read: readonly ItemFact[] | undefined
  let pressed: ItemFact[] = []
  if (plain) {
    read = facts
  } else if (facts && facts.length > 0) {
    const readList: ItemFact[] = []
    for (const fact of facts) {
      if (fact.onClick) pressed.push(fact)
      else readList.push(fact)
    }
    read = readList
  }
  const words = useWords()
  const followed = React.useContext(FollowedContext)
  const exiting = React.useContext(ExitingRowContext)
  const current = chosen && !plain
  const hasSwipe = !plain && !exiting && Boolean(swipe?.start || swipe?.end)
  // Nothing to do when pressed: the row is read, not a button. A disabled row stays a button, which says it is off; a
  // row that is swiped or dragged keeps the button its gestures start from.
  const reads = !plain && onClick === undefined && href === undefined && !disabled && !hasSwipe && drag === undefined
  // A row whose press goes away while the keys are on it (its action done) keeps the focus, read now: taken away with
  // its button, the focus would fall to the page.
  const handed = React.useRef(false)
  const keep = React.useCallback((node: HTMLElement | null) => {
    if (!node) return
    return () => {
      if (node.contains(node.ownerDocument.activeElement)) handed.current = true
    }
  }, [])
  const readRef = React.useRef<HTMLElement | null>(null)
  const readAt = React.useCallback((node: HTMLElement | null) => {
    readRef.current = node
  }, [])
  React.useLayoutEffect(() => {
    if (!handed.current) return
    handed.current = false
    const node = readRef.current
    if (!reads || !node || node.ownerDocument.activeElement !== node.ownerDocument.body) return
    node.tabIndex = -1
    node.addEventListener("blur", () => node.removeAttribute("tabindex"), { once: true })
    node.focus({ preventScroll: true })
  })
  // On the chosen row the muted ink would not keep its contrast on the tint: the row's own ink, a step quieter.
  const quiet = current ? "opacity-80" : "text-ink-mute"
  const body = (
    <>
      {unread === undefined ? null : (
        <span data-slot="item-row-unread" className="flex size-2 shrink-0 items-center justify-center">
          {unread ? (
            <>
              <span aria-hidden="true" className="size-2 rounded-full bg-spot-mark" />
              <span className="sr-only">{unreadLabel ?? words.list.unread}, </span>
            </>
          ) : null}
        </span>
      )}
      {leading ? <span data-slot="item-row-leading" className="flex shrink-0 items-center [&_svg:not([class*='size-'])]:size-4">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col">
        {/* A title or a line of words that is cut where the row ends shows the whole of it under the pointer. */}
        <span data-slot="item-row-title" data-done={done ? "" : undefined} title={typeof title === "string" ? title : undefined} className={clsx(wrapTitle ? "line-clamp-2" : "truncate", (unread || current) && "font-semibold", unread && !current && !done && "text-ink", done && "line-through", done && quiet)}>
          {title}
        </span>
        {description ? (
          <span data-slot="item-row-description" title={typeof description === "string" ? description : undefined} className={clsx(wrapDescription ? "line-clamp-2" : "truncate", "text-xs", quiet)}>
            {description}
          </span>
        ) : null}
        {ledger ? (
          <span data-slot="item-row-ledger" className={clsx("flex min-w-0 items-center text-xs", quiet)}>
            <span data-slot="item-row-ledger-start" className="w-18 shrink-0 truncate pe-2 tabular-nums">
              {ledger.start ?? <span aria-hidden="true">—</span>}
            </span>
            <span data-slot="item-row-ledger-text" className="flex min-w-0 flex-1 items-center gap-2">
              {ledger.color ? <Dot color={ledger.color} /> : null}
              <span className="truncate">{ledger.text}</span>
            </span>
            {ledger.end ? (
              <span data-slot="item-row-ledger-end" className="ms-2 flex shrink-0 items-center [&_svg:not([class*='size-'])]:size-3.5">
                {ledger.end}
              </span>
            ) : null}
          </span>
        ) : null}
        {read && read.length > 0 ? (
          <span data-slot="item-row-facts" className={clsx("flex min-w-0 flex-wrap items-center gap-x-2 text-xs", quiet)}>
            {read.map((fact, at) => (
              <span
                // The facts are a row's own, in their order: their place is what tells them apart.
                key={at}
                data-slot="item-row-fact"
                className={clsx(
                  "inline-flex min-w-0 items-center gap-1",
                  fact.numeric && "font-numeric",
                  fact.tone === "strong" && "font-medium",
                  fact.tone === "accent" && !current && "font-semibold text-spot-ink",
                )}
              >
                {fact.color ? <Dot color={fact.color} /> : null}
                <span className="truncate">{fact.text}</span>
              </span>
            ))}
          </span>
        ) : null}
      </span>
      {meta != null && meta !== false ? (
        isItemFigure(meta) ? (
          <span data-slot="item-row-figure" className="shrink-0 whitespace-nowrap font-numeric">
            <span data-slot="item-row-figure-value" data-empty={meta.empty ? "" : undefined} className={clsx("text-sm font-semibold", meta.empty ? "text-ink-mute" : "text-ink")}>
              {meta.value}
            </span>
            {meta.total != null ? (
              <span data-slot="item-row-figure-total" className={clsx("ms-1 text-2xs", quiet)}>
                {meta.total}
              </span>
            ) : null}
          </span>
        ) : (
          <span data-slot="item-row-meta" className={clsx("shrink-0 text-2xs font-numeric", quiet)}>
            {meta}
          </span>
        )
      ) : null}
      {end}
      {!plain && (href !== undefined || onClick) ? (
        <ChevronRight aria-hidden="true" data-slot="item-row-chevron" className={clsx("pointer-events-none size-3.5 shrink-0 rtl:rotate-180", quiet, disabled && "invisible")} />
      ) : null}
    </>
  )
  const hasControl = control !== undefined && control !== null && control !== false
  const hasActions = actions !== undefined && actions !== null && actions !== false
  const hasBelow = !plain && below !== undefined && below !== null && below !== false
  // Under the row and in line with its title: past the box of a control at the start, else at the row's own 12px.
  const under = hasBelow ? (
    <div data-slot="item-row-below" className={hasControl && controlSide === "start" ? "ps-9" : "ps-3"}>
      {below}
    </div>
  ) : null
  // The actions close the row, after a control at its end: each keeps its own size, a step in from the row's edge (a row
  // that is a button has its own 12px before them; a `plain` one has the list item's).
  const acts = hasActions ? (
    <span data-slot="item-row-actions" className={clsx("flex shrink-0 items-center gap-1", !plain && "pe-2")}>
      {actions}
    </span>
  ) : null
  // Taken up by the list item, so the row's button, its control and its actions are carried together.
  const carried = drag && !plain && !exiting ? { draggable: true, onDragStart: (event: React.DragEvent<HTMLElement>) => carry(event, drag) } : undefined
  const wrap = (inner: React.ReactNode) => {
    if (exiting)
      return (
        <div data-slot="item-row-snapshot">
          {inner}
          {under}
        </div>
      )
    if (hasSwipe && swipe) {
      return (
        <li {...data} {...carried}>
          <SwipeableShell swipe={swipe} disabled={disabled} touchOnly={drag !== undefined}>
            {inner}
          </SwipeableShell>
          {under}
        </li>
      )
    }
    return (
      <li {...data} {...carried}>
        {inner}
        {under}
      </li>
    )
  }

  if (plain) {
    if (exiting) {
      return (
        <div data-slot="item-row" data-plain="" className={cn(ROW_SHAPE, className)}>
          {body}
          {acts}
        </div>
      )
    }
    return (
      <li {...data} data-slot="item-row" data-plain="" className={cn(ROW_SHAPE, className)}>
        {body}
        {acts}
      </li>
    )
  }
  const currentAttr = current ? ("true" as const) : undefined
  if (hasControl || hasActions || pressed.length > 0) {
    const start = controlSide === "start"
    const pressable = reads ? (
      <span data-slot="item-row-body" aria-current={currentAttr} className={ROW_BODY}>
        {body}
      </span>
    ) : href !== undefined && !disabled ? (
        <a ref={keep} data-slot="item-row-button" aria-current={currentAttr} href={href} onClick={onClick} className={ROW_BUTTON}>
          {body}
        </a>
      ) : (
        <button ref={keep} data-slot="item-row-button" type="button" aria-current={currentAttr} disabled={disabled} onClick={onClick} className={ROW_BUTTON}>
          {body}
        </button>
      )
    // The control keeps the row's 12px from its edge.
    const held = hasControl ? (
      <span data-slot="item-row-control" className={cn("flex shrink-0 items-center", start ? "ps-3" : "pe-3")}>
        {control}
      </span>
    ) : null
    // With facts that are controls the button and their line are one column: the line sits under the button, in line
    // with the title (the button's own 12px, and past what leads it there is nothing to line up with).
    const main =
      pressed.length > 0 ? (
        <span data-slot="item-row-main" className="flex min-w-0 flex-1 flex-col">
          {pressable}
          <span data-slot="item-row-fact-controls" className="flex min-w-0 flex-wrap items-center gap-x-2 px-3 pb-2 text-xs">
            {pressed.map((fact, at) => (
              <button key={at} type="button" data-slot="item-row-fact" aria-label={fact.label} disabled={disabled} onClick={fact.onClick} className={cn(FACT_CONTROL, fact.numeric && "tabular-nums", fact.tone === "strong" && "font-medium")}>
                {fact.color ? <Dot color={fact.color} /> : null}
                <span className="truncate">{fact.text}</span>
              </button>
            ))}
          </span>
        </span>
      ) : (
        pressable
      )
    const parts = (
      <>
        {start ? held : null}
        {main}
        {start ? null : held}
        {acts}
      </>
    )
    const box = {
      ref: reads ? readAt : undefined,
      "data-slot": "item-row",
      "data-control": hasControl ? controlSide : undefined,
      "data-current": current ? "" : undefined,
      "data-plain": reads ? "" : undefined,
      className: cn(reads ? ROW_BOX_READ : followed ? ROW_BOX_FOLLOWED : ROW_BOX, className),
    }
    if (exiting || hasSwipe || hasBelow) return wrap(<div {...box}>{parts}</div>)
    return (
      <li {...data} {...carried} {...box}>
        {parts}
      </li>
    )
  }
  if (reads) {
    return wrap(
      <div ref={readAt} data-slot="item-row" data-plain="" aria-current={currentAttr} className={cn(ROW_READ, className)}>
        {body}
      </div>,
    )
  }
  const shared = { ref: keep, "data-slot": "item-row", "aria-current": currentAttr, className: cn(followed ? ROW_FOLLOWED : ROW, className) }
  return wrap(
    href !== undefined && !disabled ? (
      <a {...shared} href={href} onClick={onClick}>
        {body}
      </a>
    ) : (
      <button {...shared} type="button" disabled={disabled} onClick={onClick}>
        {body}
      </button>
    ),
  )
}

export type SwipeRowProps = {
  /** The action a swipe toward the end of the line does (left to right in LTR): the answer the list is for («Done»). */
  start?: ItemSwipeAction | undefined
  /** The action a swipe toward the start of the line does (right to left in LTR): «Postpone», «Archive», «Delete». */
  end?: ItemSwipeAction | undefined
  /** Only a finger swipes: for a row a mouse drags elsewhere (onto a sidebar, to reorder). Off by default. */
  touchOnly?: boolean | undefined
  /** No swipe for now: the row is drawn as it is. */
  disabled?: boolean | undefined
  /** The row: whatever the app lays out in it. */
  children?: React.ReactNode
}

/**
 * The swipe of an `ItemRow` around a row of the app's own: for a row that holds more than `ItemRow` has slots for (a
 * menu, parts that open) and must answer the same gesture as the lists beside it. The row follows the pointer one to
 * one up to 80px and gives less beyond; past the mark the strip behind it fills, and letting go there does the action
 * (`onAction`); let go before, the row goes back and nothing is done. A side with no action only gives a little.
 * The swipe is a shortcut, never the only way: the app keeps a control for each action (a checkbox, a menu), since the
 * strip is not read by a screen reader. Inside an `ItemList` a row the swipe removes leaves to the side it was thrown.
 * With neither action the children are drawn as they are.
 */
function SwipeRow({ start, end, touchOnly, disabled, children }: SwipeRowProps) {
  if (!start && !end) return <>{children}</>
  return (
    <SwipeableShell swipe={{ start, end }} touchOnly={touchOnly} disabled={disabled}>
      {children}
    </SwipeableShell>
  )
}

export type ItemGroupProps = Omit<React.HTMLAttributes<HTMLElement>, "className" | "style" | "title" | "children"> & {
  /** The name of the group («Today», «Kitchen renovation»): its heading, and the name of the region for a screen reader. */
  title: string
  /** The level of its heading: 2 (the default) for a group of the page, 3 for a group inside a part. */
  level?: 2 | 3 | 4 | undefined
  /**
   * The heading stays at the top of what scrolls while the rows of its group pass under it, and the heading of the
   * next group pushes it away: in a long list the reader always sees which group the rows in sight belong to. It
   * stands on the page's own fill, so the rows do not show through. For a list set in the page, whose scrolling is
   * the page's; not in a card or a sidebar, whose fill is another.
   */
  sticky?: boolean | undefined
  /**
   * The heading reads as a title (18px, in the ink), with the count quiet at the end of its line, and not as the small
   * label of a sidebar's group: for the groups of a list that is the page itself, where the heading is what the eye
   * steers by while the rows scroll. Without an icon it keeps no slot for one, so the title starts where the rows do.
   */
  prominent?: boolean | undefined
  /** Optional leading mark (a `Dot` or `Icon`) before the group title. Omit so the title starts directly on the row content's edge (0px). */
  icon?: React.ReactNode
  /** How many things it holds, beside the name (a `Count`); nothing is drawn without it. */
  count?: number | string | undefined
  /** What is done to the whole group (a menu), at the end of its heading and outside the button that folds it. */
  actions?: React.ReactNode
  /** The heading folds and unfolds the group. */
  collapsible?: boolean | undefined
  /** A group that folds: open at first (the default) or folded, when the group keeps its own state. */
  defaultOpen?: boolean | undefined
  /** Open or folded, when the app keeps it. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /** The arrow turns and the rows glide when the reader folds or unfolds the group. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /**
   * The group's icon and title start on the line of what is around the group (matching `ItemList flush`), and when
   * `collapsible` the hover/focus fill of its heading reaches 12px past that line at each side. Absent: the heading is
   * inset 12px inside the group, as in a sidebar or a card.
   */
  flush?: boolean | undefined
  /**
   * The rows as one block, divided by hairlines, as `FieldGroup` lays out its fields: `raised` sets them in one raised
   * card under the heading (the rows of a project or a day in a list that is the page, the way a list read at a glance
   * groups them: one card for each group, never one for each row); `quiet` keeps them flush, a hairline between rows
   * and one under the last, for a group that is already inside a card, a sheet, a dialog or an inspector. The `ItemList`
   * inside is divided by itself (unless it says `divided={false}`). Absent: the rows stand on the page as they are.
   */
  variant?: "raised" | "quiet" | undefined
  /** The rows of the group: an `ItemList`. Not drawn while the group is folded. */
  children?: React.ReactNode
}

/**
 * A group of rows in a list of things: the rows of one day, of one project, of one sender. Its heading is the small
 * label over a group (the same as a group of the sidebar), with the colour or icon of the group before the name, the
 * count after it, and the group's actions at the end, outside the button. With `collapsible` the heading folds and
 * unfolds the rows (a button with `aria-expanded` that names them), and the arrow turns where motion is on. The
 * attributes and handlers the app gives (a `data-*`, the handlers of a drop) go on the group's own element.
 */
function ItemGroup({ title, level = 2, icon, count, actions, sticky = false, prominent = false, collapsible = false, defaultOpen = true, open: held, onOpenChange, animated, flush = false, variant, children, ...rest }: ItemGroupProps) {
  const rowsRef = React.useRef<HTMLDivElement>(null)
  const raised = variant === "raised"
  React.useEffect(() => {
    const el = rowsRef.current
    if (!el || !raised) return
    return trackSurface(el)
  }, [raised])
  const { motion, allowed } = useMotionState(collapsible ? animated : false)
  const [own, setOwn] = React.useState(defaultOpen)
  const shown = !collapsible || (held ?? own)
  const reveal = useReveal(shown)
  const headingId = React.useId()
  const bodyId = React.useId()
  const Heading = `h${level}` as "h2" | "h3" | "h4"
  const toggle = (event: React.MouseEvent) => {
    if (event.detail > 0) reveal.pressed()
    if (held === undefined) setOwn(!shown)
    onOpenChange?.(!shown)
  }
  const arrow = <Icon name="chevron" className="size-3.5" />
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  const name = (
    <>
      {hasIcon ? (
        <span aria-hidden="true" data-slot="item-group-icon" className="inline-flex size-4 shrink-0 items-center justify-center">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 truncate">{title}</span>
      {count === undefined ? null : prominent ? <span data-slot="item-group-count" className="ms-auto ps-2 text-xs font-normal text-ink-mute"><Count value={count} animated={animated} showZero className="text-xs" /></span> : <Count value={count} animated={animated} />}
    </>
  )
  return (
    <section {...rest} aria-labelledby={headingId} data-slot="item-group" data-open={shown ? "" : undefined} data-flush={flush || undefined} data-variant={variant} className="flex min-w-0 flex-col gap-0.5">
      <div data-slot="item-group-heading" data-sticky={sticky || undefined} data-prominent={prominent || undefined} className={cn("flex min-h-(--control-xs) items-center gap-1 text-ink-mute pointer-coarse:min-h-11", sticky && "sticky top-0 z-10 bg-paper")}>
        <Heading id={headingId} className={cn("flex min-w-0 flex-1", prominent ? "type-subheading text-ink" : GROUP_LABEL)}>
          {collapsible ? (
            <button type="button" aria-expanded={shown} aria-controls={bodyId} onClick={toggle} className={cn("flex min-h-(--control-xs) min-w-0 flex-1 cursor-default items-center gap-2 rounded-md text-start hover:text-ink active:bg-ink/6 active:text-ink pointer-coarse:min-h-11", flush ? "-mx-3 px-3" : raised ? "px-4" : "px-3", FOCUS_RING_INSET)}>
              {name}
              {motion ? (
                <motion.Turn key={reveal.changes} open={shown}>
                  {arrow}
                </motion.Turn>
              ) : (
                <span aria-hidden="true" className={cn("inline-flex", shown && "rotate-90")}>
                  {arrow}
                </span>
              )}
            </button>
          ) : (
            <span className={cn("flex min-w-0 flex-1 items-center gap-2", !flush && (raised ? "px-4" : "px-3"))}>{name}</span>
          )}
        </Heading>
        {actions === undefined || actions === null || actions === false ? null : (
          <span data-slot="item-group-actions" className={cn("flex shrink-0 items-center gap-1", !flush && raised ? "pe-3" : "pe-2")}>
            {actions}
          </span>
        )}
      </div>
      <div ref={rowsRef} id={bodyId} data-slot="item-group-rows" data-variant={variant} hidden={!shown} inert={!shown} {...(allowed && reveal.attrs)} className={variant === undefined ? undefined : cn("min-w-0", raised ? "rounded-lg bg-raised p-1 shadow-xs" : "border-b border-line")}>
        <GroupedRowsContext.Provider value={variant !== undefined}>{children}</GroupedRowsContext.Provider>
      </div>
    </section>
  )
}

export { ItemGroup, ItemList, ItemRow, SwipeRow }
