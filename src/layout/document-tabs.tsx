// The strip of open documents: a row of tabs the person opens, closes and moves between, with a `+` for a new one, as
// in a browser or an editor (`DocumentTabs`; `DocumentTab` is one of them). It stands on the toolkit's `Tabs` (Ark UI:
// one Tab stop, the arrows, Home and End) and on the arrows of a row too long for its room (`TabsList
// overflow="buttons"`): after the row come, in this order and never moving (R14), the arrow forward (there, disabled,
// when nothing overflows), a 1px divider and the `+`, all written in the tabs' own direction, so the order holds both ways.
// A tab closes with its × (out of the Tab order), a middle press or Delete. The app removes it (`onClose`) and chooses
// the tab shown next; the focus goes to the tab beside it (the next one, or the one before for the last), or to the `+`
// when none is left. `value` may be `null`: no tab is chosen when there is none.
// Two looks. `pill`: the chosen tab has the tint of a selection, as `Tabs` draws it. `attached` (in `AppShell
// frame="sheet" top="unified"`, which `auto` follows): the chosen tab is cut from the sheet below. It is the paper, with
// the sheet's 1px line on its top and its sides, its top corners `--radius-lg`, its bottom corners curving out into the
// sheet's top line (two small drawn corners, no gradient), its title in ink and semibold, and a 2px bar of the accent
// inside its top (R1). The other tabs are quiet text on the window's ground, with the same room, so nothing moves when the
// choice does. The strip lies 1px over the sheet's top line and the chosen tab covers it: the tab opens into the sheet.
// Where the strip starts at the sheet's start edge (the frame says so, `flushStart`; and outside a frame) the first tab
// has no corner there: its side drops straight into the sheet's side. Where something stands before the strip (the
// button that opens the sidebar as a drawer) it curves into the sheet's top line as the others do.
// Under glass the chosen tab is the sheet's glass and its corners are not drawn (theme.css).
// A colour the person gave to a document is an 8px dot beside its title, never a fill (R10).
// A strip under what it opens (`edge="top"`: the open drafts at the foot of a window, whose chosen tab hangs from the panel
// above it) is the same form upside down: the chosen tab keeps its bottom corners, curves out into the panel's bottom line
// and has its bar inside its foot. `surface` names the surface it is cut from (`raised` for a panel that floats), and
// `flush` the tab that drops straight into the sheet's side (`chosen` when the panel follows its tab). There the chosen
// tab pressed again is heard (`onReselect`: the app closes the panel and no tab is chosen), and a state of the document
// (changes not saved, a save that failed) is a dot after its title (`tone`), which a word elsewhere says too (R2).
import * as React from "react"
import { COLORS, COLOR_NAMES } from "../colors"
import type { HueName } from "../hues"
import { Icon } from "../icons"
import { UnifiedShellContext } from "../internal/frame"
import { motionMs, useMotionAllowed } from "../internal/motion"
import { FOCUS_RING_INSET } from "../lib/focus"
import { cn } from "../lib/utils"
import { Button } from "../primitives/button"
import { Dot, type DotProps } from "../primitives/dot"
import { Tabs, TabsList, TabsTrigger, type TabsProps } from "../primitives/tabs"
import { Tooltip } from "../primitives/tooltip"
import { useWords } from "../words"

type Look = "attached" | "pill"
type Edge = "bottom" | "top"
type Surface = "paper" | "raised"
type Flush = "first" | "chosen" | "none"

/** What the strip shares with its tabs: its look, the chosen tab, and where the focus goes when one closes. */
type Strip = {
  readonly hasPanels: boolean
  readonly look: Look
  readonly value: string | null
  /** The edge of the strip its sheet lies on. */
  readonly edge: Edge
  /** The surface the chosen tab is cut from. */
  readonly surface: Surface
  /** The tab at the sheet's start edge, which draws no start corner: the first, the chosen one, or none. */
  readonly flush: Flush
  /** The chosen tab is pressed again. */
  readonly onReselect: ((value: string) => void) | undefined
  /** A tab is about to close: the strip notes the tab that takes the focus once it has gone. */
  readonly closing: (value: string, item: HTMLElement) => void
}

const StripContext = React.createContext<Strip | null>(null)

/** The value of a colour of the palette named by its tint (`amber`): the palette's names are the tints' names. */
const BY_NAME: Readonly<Record<string, string>> = Object.fromEntries(COLORS.map((color) => [COLOR_NAMES[color].toLowerCase(), color]))

const tabsOf = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>('[data-slot="document-tab"]') ?? [])
const triggerOf = (item: HTMLElement | undefined) => item?.querySelector<HTMLButtonElement>('[data-slot="tabs-trigger"]') ?? null
const enabled = (item: HTMLElement) => triggerOf(item)?.disabled === false

export type DocumentTabsProps = {
  /** The name of the strip for screen readers. Absent: the words' («Open tabs»). */
  "aria-label"?: string | undefined
  /** The chosen tab; `null` (or absent) when none is, as when the last one has closed. */
  value: string | null | undefined
  onValueChange: (value: string) => void
  /** The `+` after the strip, for a new tab. Absent: no `+` and no divider. */
  onAdd?: (() => void) | undefined
  /** The name of the `+`. Absent: the words' («New tab»). */
  addLabel?: string | undefined
  /** The key that does what the `+` does, shown in its tip. */
  addShortcut?: string | undefined
  /**
   * The chosen tab is pressed again (a click, Enter or Space): for a strip whose tab opens and closes what it shows, the
   * app then sets `value` to `null`. Absent: nothing happens.
   */
  onReselect?: ((value: string) => void) | undefined
  /** `automatic` (the default): the arrows choose as they move. `manual`: they only move, Enter or Space chooses. */
  activation?: TabsProps<string>["activation"]
  /** The ids of the tabs and of their panels by value, for an app that draws the panels itself (as `Tabs`). */
  ids?: TabsProps<string>["ids"]
  /** `auto` (the default): `attached` inside `AppShell frame="sheet" top="unified"`, `pill` elsewhere. */
  appearance?: "auto" | "attached" | "pill" | undefined
  /**
   * Attached, the edge of the strip its sheet lies on: `bottom` (the default) for a strip over its sheet, `top` for a
   * strip under what it opens (at the foot of a window, the chosen tab hangs from the panel above it).
   */
  edge?: Edge | undefined
  /** Attached, the surface the chosen tab is cut from: `paper` (the default, a sheet) or `raised` (a panel that floats). */
  surface?: Surface | undefined
  /**
   * Attached, the tab that stands at the sheet's start edge and drops straight into its side, with no corner there:
   * `first` (the strip starts where its sheet does), `chosen` (the sheet follows its tab: a panel that opens from the
   * tab shown) or `none`. Absent: what the frame says, `first` outside one.
   */
  flush?: Flush | undefined
  /** The tint slides to the new tab (`pill`), the buttons go down a little when pressed (off by default). */
  animated?: boolean | undefined
  className?: string | undefined
  /** The tabs: `DocumentTab`s. */
  children?: React.ReactNode
}

const TAB_KEY_HOLD_MS = 280
const TAB_COLLAPSE_MS = 200

type TabEntry =
  | { key: string; status: "present"; element: React.ReactElement }
  | { key: string; status: "hold" | "collapse"; width: number }

function collectTabChildren(children: React.ReactNode): { key: string; element: React.ReactElement }[] | null {
  const out: { key: string; element: React.ReactElement }[] = []
  let invalid = false
  const walk = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (child === null || child === undefined || typeof child === "boolean") return
      if (React.isValidElement<{ value?: string; children?: React.ReactNode }>(child)) {
        if (child.type === React.Fragment) {
          walk(child.props.children)
          return
        }
        const id = child.props.value ?? (child.key !== null ? String(child.key) : null)
        if (!id) {
          invalid = true
          return
        }
        out.push({ key: id, element: child })
      } else {
        invalid = true
      }
    })
  }
  walk(children)
  return invalid ? null : out
}

/** A strip of open documents: the tabs, the arrow forward when they overflow, a divider and the `+`. */
function DocumentTabs({
  "aria-label": label,
  value,
  onValueChange,
  onAdd,
  addLabel,
  addShortcut,
  onReselect,
  activation,
  ids,
  appearance = "auto",
  edge = "bottom",
  surface = "paper",
  flush: flushGiven,
  animated,
  className,
  children,
}: DocumentTabsProps) {
  const words = useWords().documentTabs
  const unified = React.useContext(UnifiedShellContext)
  const look: Look = appearance === "auto" ? (unified?.attachedTabs ? "attached" : "pill") : appearance
  const flush: Flush = flushGiven ?? (unified?.flushStart !== false ? "first" : "none")
  const top = edge === "top"
  const motionAllowed = useMotionAllowed(animated)
  const root = React.useRef<HTMLDivElement>(null)
  const add = React.useRef<HTMLButtonElement>(null)
  const pending = React.useRef<{ readonly closed: string; readonly next: string | null } | null>(null)
  const pointerInside = React.useRef(false)
  const closingWidths = React.useRef(new Map<string, number>())
  const entriesRef = React.useRef<TabEntry[]>([])
  const timersRef = React.useRef(new Set<ReturnType<typeof setTimeout>>())
  const [, forceTick] = React.useReducer((n: number) => n + 1, 0)
  const chosen = value ?? null

  React.useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach(clearTimeout)
      timers.clear()
    }
  }, [])

  const schedule = React.useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id)
      fn()
    }, ms)
    timersRef.current.add(id)
  }, [])

  const collapseSpacers = React.useCallback(
    (keys?: Set<string>) => {
      let changed = false
      const collapsing: string[] = []
      entriesRef.current = entriesRef.current.map((entry) => {
        if (entry.status === "hold" && (!keys || keys.has(entry.key))) {
          changed = true
          collapsing.push(entry.key)
          return { ...entry, status: "collapse" as const }
        }
        return entry
      })
      if (!changed) return
      forceTick()
      const removeSet = new Set(collapsing)
      schedule(() => {
        const before = entriesRef.current
        const after = before.filter((e) => !(e.status === "collapse" && removeSet.has(e.key)))
        if (after.length !== before.length) {
          entriesRef.current = after
          forceTick()
        }
      }, motionMs(TAB_COLLAPSE_MS))
    },
    [schedule],
  )

  const closing = React.useCallback((closed: string, item: HTMLElement) => {
    if (motionAllowed) {
      const w = Math.round(item.getBoundingClientRect().width)
      closingWidths.current.set(closed, w > 0 ? w : 120)
    }
    const items = tabsOf(root.current)
    const at = items.indexOf(item)
    const next = items.slice(at + 1).find(enabled) ?? items.slice(0, Math.max(at, 0)).reverse().find(enabled)
    const want = { closed, next: next?.getAttribute("data-value") ?? null }
    pending.current = want
    // An app that does not close the tab now (it asks first) leaves the focus where it is.
    setTimeout(() => {
      if (pending.current === want) pending.current = null
    }, 0)
  }, [motionAllowed])

  // Track closed tabs with width-holding spacers while the pointer stays on the strip (ADHD rapid-close stability).
  const keyed = motionAllowed ? collectTabChildren(children) : null
  const newlyHeld: string[] = []
  let renderedTabs: React.ReactNode = children
  if (!motionAllowed || keyed === null) {
    entriesRef.current = []
  } else {
    const prev = entriesRef.current
    const nextMap = new Map(keyed.map((k) => [k.key, k.element]))
    const nextEntries: TabEntry[] = []
    const placed = new Set<string>()
    let nextIdx = 0
    for (const entry of prev) {
      const live = nextMap.get(entry.key)
      if (live !== undefined) {
        while (nextIdx < keyed.length && keyed[nextIdx]!.key !== entry.key) {
          const incoming = keyed[nextIdx]!
          if (!placed.has(incoming.key)) {
            placed.add(incoming.key)
            nextEntries.push({ key: incoming.key, status: "present", element: incoming.element })
          }
          nextIdx += 1
        }
        if (nextIdx < keyed.length && keyed[nextIdx]!.key === entry.key) nextIdx += 1
        if (!placed.has(entry.key)) {
          placed.add(entry.key)
          nextEntries.push({ key: entry.key, status: "present", element: live })
        }
      } else if (entry.status === "present") {
        const w = closingWidths.current.get(entry.key)
        closingWidths.current.delete(entry.key)
        if (w !== undefined && w > 0) {
          nextEntries.push({ key: entry.key, status: "hold", width: w })
          newlyHeld.push(entry.key)
        }
      } else {
        nextEntries.push(entry)
      }
    }
    while (nextIdx < keyed.length) {
      const incoming = keyed[nextIdx]!
      if (!placed.has(incoming.key)) {
        placed.add(incoming.key)
        nextEntries.push({ key: incoming.key, status: "present", element: incoming.element })
      }
      nextIdx += 1
    }
    entriesRef.current = nextEntries
    renderedTabs = nextEntries.map((entry) =>
      entry.status === "present" ? (
        entry.element
      ) : (
        <span
          key={`__tab_exit__${entry.key}`}
          data-slot="document-tab-spacer"
          data-phase={entry.status}
          data-moving={motionAllowed || undefined}
          aria-hidden="true"
          inert
          style={{ width: entry.status === "collapse" ? 0 : entry.width }}
          className="pointer-events-none inline-block shrink-0 overflow-hidden"
        />
      ),
    )
  }

  // If closed without the pointer hovering (keyboard Delete), release the spacer automatically after a brief hold.
  React.useEffect(() => {
    if (newlyHeld.length === 0 || pointerInside.current) return
    const batch = new Set(newlyHeld)
    schedule(() => collapseSpacers(batch), motionMs(TAB_KEY_HOLD_MS))
  })

  // Once the tab has gone: the focus to the tab beside it, else the chosen one, else the first, else the `+`.
  React.useLayoutEffect(() => {
    const want = pending.current
    if (!want) return
    const items = tabsOf(root.current)
    const of = (v: string | null) => items.find((item) => item.getAttribute("data-value") === v)
    if (of(want.closed)) return
    pending.current = null
    const target = triggerOf(of(want.next)) ?? triggerOf(items.find((item) => item.hasAttribute("data-selected"))) ?? triggerOf(items.find(enabled)) ?? add.current
    target?.focus()
  })

  // When `value` is null or matches no enabled tab, keep the strip reachable by Tab and F6 via the first enabled tab.
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const triggers = Array.from(el.querySelectorAll<HTMLElement>('[data-slot="tabs-trigger"]:not(:disabled):not([aria-disabled="true"])'))
    if (triggers.length > 0 && !triggers.some((t) => t.tabIndex === 0)) {
      triggers[0]!.tabIndex = 0
    }
  })

  const strip = React.useMemo<Strip>(() => ({ hasPanels: !!ids?.content, look, value: chosen, edge, surface, flush, onReselect, closing }), [ids?.content, look, chosen, edge, surface, flush, onReselect, closing])
  const addName = addLabel ?? words.newTab
  return (
    <div
      ref={root}
      data-slot="document-tabs"
      data-appearance={look}
      {...(look === "attached" ? { "data-edge": edge, "data-surface": surface } : {})}
      onPointerEnter={() => {
        pointerInside.current = true
      }}
      onPointerLeave={() => {
        pointerInside.current = false
        collapseSpacers()
      }}
      // Attached, the strip lies over the sheet's line by 1px, above it: the chosen tab covers that line.
      className={cn("flex min-w-0", look === "attached" && "relative z-10", look === "attached" && (top ? "-mt-px" : "-mb-px"), className)}
    >
      {/* The divider and the `+` are inside the tabs' root, so they follow the same direction of writing as the tabs
          and their arrow: the order tabs, arrow, divider, `+` holds whichever way the row is written. Attached, the tabs
          never slide a tint, whatever the page's `MotionProvider` says: the chosen tab is the sheet's paper and its bar. */}
      <Tabs
        value={chosen ?? ""}
        onValueChange={onValueChange}
        activation={activation}
        ids={ids}
        animated={look === "pill" ? animated : false}
        className={cn("min-w-0 flex-row gap-0", look === "attached" && top ? "items-start" : "items-end")}
      >
        <StripContext.Provider value={strip}>
          {/* Attached, the tabs reach the row's foot (its head, under their sheet): the 1px they lie over the sheet's line stays inside the row, which would cut it.
              And the row keeps `--radius-lg` of room at its end: the last tab's end corner reaches `--radius-lg` less 1px
              past it, and inside that room it adds nothing to what the row scrolls, at every radius, so the arrow
              forward stays disabled while the tabs fit. The start needs the same room only where the first tab draws its
              start corner (the strip does not start at the sheet's start edge). */}
          <TabsList
            aria-label={label ?? words.tabs}
            overflow="buttons"
            // Between two tabs lies the room of a corner: the chosen tab's curve into the sheet's line never covers the
            // cross of the tab beside it.
            className={look === "attached" ? cn("gap-(--radius-lg)", top ? "mt-0 pt-px" : "mb-0 pb-px", "pe-(--radius-lg)", flush !== "first" && "ps-(--radius-lg)") : undefined}
          >
            {renderedTabs}
          </TabsList>
        </StripContext.Provider>
        {onAdd ? (
          <>
            <span aria-hidden="true" data-slot="document-tabs-divider" className="mx-1 h-4 w-px shrink-0 self-center bg-ink/15" />
            <Tooltip label={addName} shortcut={addShortcut} animated={animated}>
              <Button ref={add} data-slot="document-tabs-add" variant="ghost" size="icon-sm" aria-label={addName} animated={animated} className="self-center" onClick={onAdd}>
                <Icon name="plus" />
              </Button>
            </Tooltip>
          </>
        ) : null}
      </Tabs>
    </div>
  )
}

export type DocumentTabProps = {
  value: string
  /** An `Icon` before the title. */
  icon?: React.ReactNode
  /** A colour the person gave to the document, one of the palette's by its name (`amber`) or its value: an 8px dot (R10). */
  color?: HueName | (typeof COLORS)[number] | undefined
  /** `false`: no × and no closing by Delete or a middle press, even with `onClose` (a tab kept open). */
  closable?: boolean | undefined
  /** The person closes the tab: the app removes it and chooses the tab shown next. Absent: the tab cannot close. */
  onClose?: (() => void) | undefined
  /** The name of the ×. Absent: the words', from the title («Close Trip»). */
  closeLabel?: string | undefined
  /** The × is there and cannot be pressed now (the document is being saved), nor Delete or a middle press: it keeps its place (R14). */
  closeDisabled?: boolean | undefined
  /**
   * A state of the document, as an 8px dot after its title: `accent` for changes not saved yet, `danger` for a save that
   * failed. A dot is never the only sign (R2): the tab's name or what it shows says it in words.
   */
  tone?: DotProps["tone"]
  disabled?: boolean | undefined
  className?: string | undefined
  /** The title. */
  children: React.ReactNode
} & Omit<React.ComponentPropsWithoutRef<"button">, "value" | "disabled" | "className" | "children" | "type" | "role" | "color">

/** The text of a title, for the name of its ×. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ""
}

// Drawn only where glass is drawn (the gate of theme.css): there the chosen tab is a thin layer, and a corner over it
// would be a second one, with a seam. With less transparency asked, or forced colours, the corners are drawn.
const NOT_UNDER_GLASS = "[@media(forced-colors:none)_and_(prefers-reduced-transparency:no-preference)]:[[data-material=glass]_&]:hidden"

/**
 * A bottom corner of the chosen tab, curving out from its side into the sheet's top line: a square `--radius-lg` wide
 * against the tab's inner edge, whose 1px line is the tab's side at its top and the sheet's line at its foot, the paper
 * between the curve and the tab. Drawn mirrored where the row of tabs is written from the right (read from the `dir`
 * attributes around it, as the icons are: an app's build may lower `:dir()` to `:lang()`).
 */
function Fillet({ side, flush, edge, surface }: { side: "start" | "end"; flush: boolean; edge: Edge; surface: Surface }) {
  const start = side === "start"
  const top = edge === "top"
  return (
    <span
      aria-hidden="true"
      data-slot="document-tab-fillet"
      data-side={side}
      // The first tab of a strip flush with the sheet's start edge has no start corner: its side is the sheet's side.
      // A `surface="raised"` tab floats on its own opaque panel and never paints `--glass-sheet`, so it keeps its fillets under glass.
      className={cn("pointer-events-none absolute size-(--radius-lg)", top ? "top-0" : "bottom-0", start ? "end-full" : "start-full", start && flush && "group-first/document-tab:hidden", surface !== "raised" && NOT_UNDER_GLASS)}
    >
      {/* Under its sheet the same corner is drawn upside down: it curves out into the sheet's bottom line. */}
      <svg viewBox="0 0 16 16" preserveAspectRatio="none" className={cn("block size-full [&:is([dir=rtl]_*):not([dir=ltr]_*)]:-scale-x-100", top && "-scale-y-100")}>
        {/* The line is 2px on the curve: the paper drawn after it covers its inner half. */}
        <path d={start ? "M16 0A16 16 0 0 1 0 16" : "M0 0A16 16 0 0 0 16 16"} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" className="stroke-line" />
        <path d={start ? "M16 0A16 16 0 0 1 0 16H16Z" : "M0 0A16 16 0 0 0 16 16H0Z"} className={surface === "raised" ? "fill-raised" : "fill-paper"} />
      </svg>
    </span>
  )
}

/** One open document in a `DocumentTabs`: its title, an icon and a dot if given, and its × when it can close. */
function DocumentTab({ value, icon, color, closable, onClose, closeLabel, closeDisabled, tone, disabled, className, children, onClick, onClickCapture, onKeyDown, onKeyDownCapture, ...rest }: DocumentTabProps) {
  const strip = React.useContext(StripContext)
  const words = useWords().documentTabs
  const item = React.useRef<HTMLSpanElement>(null)
  const attached = strip?.look === "attached"
  const top = strip?.edge === "top"
  const raised = strip?.surface === "raised"
  const selected = strip !== null && strip.value === value
  const canClose = closable !== false && onClose !== undefined
  const reselects = selected && strip.onReselect !== undefined
  const dot = color === undefined ? undefined : (BY_NAME[color] ?? color)
  const close = (byButton: boolean) => {
    if (!canClose || disabled || closeDisabled) return
    const el = item.current
    // The focus moves on from the tab that had it, or after its × was pressed; a middle press elsewhere leaves it be.
    if (el && strip && (byButton || el.contains(document.activeElement))) strip.closing(value, el)
    onClose?.()
  }
  return (
    <span
      ref={item}
      data-slot="document-tab"
      data-value={value}
      {...(selected ? { "data-selected": "" } : {})}
      onMouseDown={(event) => {
        if (event.button === 1 && canClose) event.preventDefault()
      }}
      onAuxClick={(event) => {
        if (event.button !== 1 || !canClose) return
        event.preventDefault()
        close(false)
      }}
      className={cn(
        "group/document-tab relative inline-flex items-center",
        // Every tab has the room of the chosen one's line, so nothing moves when the choice does.
        attached && "border-s border-e border-transparent",
        attached && (top ? "-mt-px rounded-b-lg border-b" : "-mb-px rounded-t-lg border-t"),
        attached && selected && "z-10 border-line font-semibold text-ink",
        attached && selected && (raised ? "bg-raised" : "bg-paper"),
        className
      )}
    >
      {attached && selected ? <span aria-hidden="true" data-slot="document-tab-accent" className={cn("pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-place-mark", top ? "bottom-0" : "top-0")} /> : null}
      <TabsTrigger
        standalone={!strip?.hasPanels && !rest["aria-controls"]}
        value={value}
        disabled={disabled}
        // The caller's own attributes and handlers on the tab (`aria-expanded` for a tab that opens a panel, a `title`).
        {...rest}
        // A press on the chosen tab is no choice, and the strip hears it apart (`onReselect`), before Ark does: Ark acts on
        // a press a moment later, and would then choose the tab again if the app has meanwhile left none chosen.
        onClickCapture={(event) => {
          onClickCapture?.(event)
          if (!reselects || event.defaultPrevented) return
          event.preventDefault()
          event.stopPropagation()
          onClick?.(event)
          strip.onReselect?.(value)
        }}
        onKeyDownCapture={(event) => {
          onKeyDownCapture?.(event)
          if (!reselects || event.defaultPrevented || (event.key !== "Enter" && event.key !== " ") || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.stopPropagation()
          onKeyDown?.(event)
          strip.onReselect?.(value)
        }}
        onClick={onClick}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented) return
          if (event.key !== "Delete" || event.altKey || event.shiftKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
          if (!canClose) return
          event.preventDefault()
          close(true)
        }}
        // An attached tab meets the strip's clipping edge, so its focus ring is inset.
        // Its chosen surface is the item's: the tab itself takes no tint.
        // design-check-ignore-next-line dimension-value: room for the icon-xs close button (`--control-xs`) plus its 4px edge inset and 4px gap
        className={cn("max-w-56", canClose && "pe-[calc(var(--control-xs)_+_0.5rem)] pointer-coarse:pe-12", attached && "data-[selected]:bg-transparent data-[selected]:text-ink", attached && FOCUS_RING_INSET)}
      >
        {dot ? <Dot color={dot} /> : null}
        {icon}
        {/* A title too long for its tab is cut with an ellipsis, and the tab is as wide chosen (semibold) as not: the title
            carries its text a second time, semibold, in a row of no height under it (as `steadyLabel`, which cannot be cut). */}
        {typeof children === "string" || typeof children === "number" ? (
          <span
            data-slot="steady-label"
            data-label={children}
            className="grid min-w-0 after:invisible after:h-0 after:min-w-0 after:overflow-hidden after:font-semibold after:whitespace-nowrap after:content-[attr(data-label)]"
          >
            <span className="truncate">{children}</span>
          </span>
        ) : (
          <span className="min-w-0 truncate">{children}</span>
        )}
        {tone ? <Dot tone={tone} /> : null}
      </TabsTrigger>
      {canClose ? (
        <Button
          variant="ghost"
          size="icon-xs"
          tabIndex={-1}
          aria-label={closeLabel ?? words.close(textOf(children))}
          disabled={disabled || closeDisabled}
          className={cn("absolute end-1 top-1/2 z-20 -translate-y-1/2", attached && FOCUS_RING_INSET)}
          onClick={() => close(true)}
        >
          <Icon name="close" className="size-3.5" />
        </Button>
      ) : null}
      {attached && selected ? (
        <>
{strip.flush === "chosen" ? null : <Fillet side="start" flush={strip.flush === "first"} edge={strip.edge} surface={strip.surface} />}
          <Fillet side="end" flush={false} edge={strip.edge} surface={strip.surface} />
        </>
      ) : null}
    </span>
  )
}

export { DocumentTab, DocumentTabs }
