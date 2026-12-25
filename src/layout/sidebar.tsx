// The sidebar of an app: its navigation as groups of rows (`NavItem`), on the theme's sidebar surface and inks
// (`sidebar-*`). It puts together pieces the toolkit already has, so an app does not assemble them by hand:
// - shrunk to a rail (`collapsed`) each row shows its icon alone, with its name as a hint beside it and still as its
//   name for screen readers; the button at the foot shrinks and widens it (`onCollapsedChange`), in the row of what
//   `footer` holds (at the end of the account's row, never on a row of its own under it), or, with
//   `toggle="head"`, the button at the end of the header's row (the name of the list, its count and the button on one
//   row; on the rail the button alone, at the top), or, with `toggle="head-start"`, the button first, at a start offset
//   that is the same on the rail and in the column, then a hairline and the header (the rail keeps the button alone);
//   inside an `AppShell frame="sheet"` that draws the one top row (`UnifiedShellContext`) the sidebar has no button
//   and no head of its own: the frame's button shrinks it and the sidebar follows the frame's `collapsed`;
//   with `collapseOnBlur` the widened sidebar shrinks back by itself when the focus or a press goes outside it;
// - groups (`SidebarGroup`): a heading with its icon (R6) and, if `collapsible`, an arrow that turns as the group opens;
//   the rows a user reaches most are simply the first group («Favorites»);
// - a search box at the top (`search`) hides, as the user types, the rows whose name does not hold the text, and the
//   groups left with no row; with nothing left it says so;
// - below 860px (the `md` of theme.css, where the sidebar stops being a column) it is a drawer from the left, a `Sheet`
//   the app opens from its own button (`open`, `onOpenChange`); choosing a row closes it.
// Inside an `AppShell` the steps are the frame's (`app-shell.tsx`): a rail the width forces has no button to widen it.
// What sits above the groups (the app's name, a menu that changes workspace) and below them (the account) is the app's:
// `header` and `footer`. A rail shows the optional `railHeader` and keeps compact footer controls. A
// `SidebarAccount` is its avatar there, and a `SidebarRow` may keep a single control (`SidebarEdgeContext`).
// A labelled group can instead collapse to a searchable popover. Its trigger keeps the current place in its name.
// Hover, press and selection on rows change at once without a gliding background (`NavItem`, nav-list.tsx);
// `animated` governs the drawer slide, sidebar width slide, group reveal and turning arrows.
import * as React from "react"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"
import { rowActionAttrs, GROUP_LABEL } from "../lib/rows"
import { COARSE, NARROW, useMedia } from "../internal/media"
import { moveMs, useMotion, useMotionAllowed, useMotionState } from "../internal/motion"
import { useReveal } from "../internal/reveal"
import { useWords } from "../words"
import { SIDEBAR_TOGGLE, SIDEBAR_TOGGLE_INSET, ShellResizeContext, UnifiedShellContext, useShellEffectiveMax } from "../internal/frame"
import { ResizeHandle, useResizableWidth } from "../internal/resize-handle"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { AppShellContext } from "./app-shell"
import { COUNT_PILL, COUNT_PILL_ON_SIDEBAR, NAV_ROW_ON_SIDEBAR, NavContext, NavItem, ToneContext, type NavItemProps } from "./nav-list"
import { SIDEBAR_GHOST_CLASS, SidebarEdgeContext } from "./sidebar-row"
import { SearchField } from "../components/search-field"
import { Sheet, SheetContent, SheetTitle } from "../primitives/sheet"
import { Tooltip } from "../primitives/tooltip"
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover"

const SIDEBAR_DEFAULT_WIDTH = 256
const SIDEBAR_MIN_WIDTH = 180
const SIDEBAR_MAX_WIDTH = 420
const SHELL_MIN_CONTENT = 240

/** Keeps `ToolbarBrand` names, breadcrumb pages and separators legible on dark or solid sidebars (`sidebar-*` tokens). */
export const SIDEBAR_BRAND_INK_CLASS =
  "[&_[data-slot=toolbar-brand-name]]:text-sidebar-ink [&_[data-slot=toolbar-brand-page]]:text-sidebar-mute [&_[data-slot=toolbar-brand-page][aria-current=page]]:text-sidebar-ink [&_[data-slot=toolbar-brand]>svg]:text-sidebar-mute"

/** Aligns a direct `ToolbarBrand` to the column's `--row-pad` axis and maps brand text onto `sidebar-*` tokens. */
export const SIDEBAR_HEADER_CLASS = cn(
  "[&>[data-slot=toolbar-brand]]:px-(--row-pad) [&>[data-slot=toolbar-brand]]:py-1",
  SIDEBAR_BRAND_INK_CLASS,
)

/** Calm, contrast-safe inset search styling on `sidebar-paper` across both light (`tenue`) and dark/solid (`piena`/`scura`) sidebars. */
export const SIDEBAR_SEARCH_CLASS =
  "shrink-0 [&_input]:bg-sidebar-ink/7 [&_input]:text-sidebar-ink [&_input]:placeholder:text-sidebar-mute [&_input]:not-aria-invalid:hover:border-sidebar-ink/18 [&_input]:focus:bg-sidebar-ink/11 [&_input]:focus-visible:border-sidebar-accent [&_input]:focus-visible:outline-sidebar-accent [&_[data-slot=search-field-clear]]:text-sidebar-mute [&_[data-slot=search-field-clear]]:hover:bg-sidebar-ink/10 [&_[data-slot=search-field-clear]]:hover:text-sidebar-ink [&_svg]:text-sidebar-mute"

export type SidebarProps = {
  /** Name of the navigation for screen readers («Main»); also the title of the drawer. */
  "aria-label": string
  /** Shrunk to a rail of icons. On a narrow window (the drawer) it is always wide. */
  collapsed?: boolean | undefined
  /** With it, a button at the foot shrinks and widens the sidebar. */
  onCollapsedChange?: ((collapsed: boolean) => void) | undefined
  /**
   * Where that button is. `foot` (the default): at the foot, under the groups, at the end of the row of what `footer`
   * holds (a `SidebarAccount`), alone there only with no `footer`. `head`: at the end of the header's
   * row, beside `header` (a `SidebarRow` with the name of the list and its `Count`); with no `header` the row holds the
   * button alone; on the rail it is at the top, centred. `head-start`: the button first in that row, at one fixed offset
   * from the start (so it does not move when the sidebar shrinks), then a hairline and `header`; on the rail the button
   * alone, at the same place. Where there is no button (no `onCollapsedChange`, the drawer, a rail the frame's width
   * forces, a frame that draws the top row itself) it changes nothing.
   */
  toggle?: "foot" | "head" | "head-start" | undefined
  /**
   * The widened sidebar shrinks back to its rail by itself when it loses focus: the focus moves out of it (into a menu
   * it opened it stays) or the pointer goes down outside it (the frame's own button over it excepted). It asks through
   * `onCollapsedChange`, or the frame's where the frame draws the one top row. Off by default; where the sidebar is a
   * drawer or already a rail it changes nothing.
   */
  collapseOnBlur?: boolean | undefined
  /**
   * Where the sidebar is a drawer, the drawer is open: inside an `AppShell` under 620px of frame, alone under 860px of
   * screen. Where it is a column or a rail, it is always there and this is not read.
   */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /** Allow dragging the inner edge (or using arrow keys on it) to resize the expanded sidebar column. Default `true`. */
  resizable?: boolean | undefined
  /** Controlled width of the expanded sidebar column in px; `null` uses `defaultWidth`. */
  width?: number | null | undefined
  /** Initial width of the expanded sidebar column in px, or `"auto"` to fit its content between `minWidth` and `maxWidth`. Restored on double click. Default 256. */
  defaultWidth?: number | "auto" | undefined
  /** Minimum width of the expanded sidebar column in px. Default 180. */
  minWidth?: number | undefined
  /** Maximum width of the expanded sidebar column in px. Default 420. */
  maxWidth?: number | undefined
  /** Called once when a drag finishes, on keyboard resize, or with `null` on double-click reset. */
  onWidthChange?: ((width: number | null) => void) | undefined
  /** Optional `localStorage` key where the sidebar keeps its resized width when uncontrolled. */
  storageKey?: string | undefined
  /** Above the groups: a `SidebarRow`, `ToolbarBrand` or `WorkspaceSwitcher` sharing the column's 0px icon axis. On the rail it is not shown. */
  header?: React.ReactNode
  /** Compact header on a rail, e.g. the same WorkspaceSwitcher as in header. */
  railHeader?: React.ReactNode
  /**
   * Below the groups: the account (a `SidebarAccount`), a link to the settings (`SidebarRow`). On the rail it keeps only
   * a direct `SidebarAccount` (including one in a menu trigger) as its avatar and the compact control of a `SidebarRow`.
   */
  footer?: React.ReactNode
  /** Filter rows as the user types. "adaptive" also puts a search trigger on the rail. */
  search?: boolean | "adaptive" | undefined
  /**
   * The drawer slides in, the sidebar panel eases and group arrows turn (off by default, never with
   * prefers-reduced-motion). Row hover and selection change at once without a gliding mark.
   */
  animated?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  children?: React.ReactNode
}

const SidebarContext = React.createContext<{ rail: boolean; query: string; animated: boolean | undefined }>({ rail: false, query: "", animated: undefined })

// The shell replaces its docked sidebar with a separate drawer. Keep their place in the same list.
type SidebarPosition = React.RefObject<{ filter: string; top: number; height: number }>
export const SidebarMemory = React.createContext<SidebarPosition | null>(null)

export function useSidebarFilter(enabled: boolean, drawerOpen?: boolean) {
  const shared = React.useContext(SidebarMemory)
  const local = React.useRef({ filter: "", top: 0, height: 0 })
  const memory = shared ?? (drawerOpen === undefined ? local : null)
  const [typed, setTyped] = React.useState(() => memory?.current.filter ?? "")
  const change = (value: string) => {
    if (memory) memory.current = { filter: value, top: 0, height: 0 }
    setTyped(value)
  }
  React.useLayoutEffect(() => {
    // A standalone drawer starts a fresh search on each opening.
    if (!memory && !drawerOpen) setTyped("")
    else if (memory && drawerOpen) setTyped(memory.current.filter)
  }, [drawerOpen, memory])
  return [enabled ? typed : "", change, memory] as const
}

function resolveTouchFocus(list: HTMLElement | null): HTMLElement | null {
  return (
    list?.querySelector<HTMLElement>('[aria-current="page"]:not([hidden] *)') ??
    list?.querySelector<HTMLElement>('[data-slot="nav-item"]:not([hidden] *, :disabled, [aria-disabled="true"])') ??
    null
  )
}

/** Internal shared navigation body for `Sidebar` and `Drawer`: contexts, empty search notice and item selection. */
export type SidebarNavProps = {
  "aria-label": string
  memory: SidebarPosition | null
  rail: boolean
  query: string
  animated: boolean | undefined
  navSlot: string
  emptySlot: string
  results?: boolean
  touchFocusRef?: React.RefObject<HTMLElement | null> | undefined
  onItemSelect?: (() => void) | undefined
  children?: React.ReactNode
}

export function SidebarNav({ "aria-label": label, memory, rail, query, animated, navSlot, emptySlot, results = false, touchFocusRef, onItemSelect, children }: SidebarNavProps) {
  const words = useWords()
  const nav = React.useRef<HTMLElement>(null)
  const resultQuery = results ? query : ""
  React.useLayoutEffect(() => {
    const list = nav.current
    if (!list || (!memory && !results)) return
    // Keep an intentionally scrolled-away selection offscreen. Only scroll this list, never the outer page.
    const { top, height } = memory?.current ?? { top: 0, height: 0 }
    const current = list.querySelector<HTMLElement>('[aria-current="page"]:not([hidden] *)')
    let next = top
    if (current && !resultQuery) {
      const box = current.getBoundingClientRect()
      const start = list.scrollTop + box.top - list.getBoundingClientRect().top
      if (results) {
        next = Math.max(0, start - (list.clientHeight - box.height) / 2)
      } else if (!height || (start >= top && start < top + height)) {
        next = Math.max(top, start + box.height - list.clientHeight)
      }
    }
    if (list.scrollTop !== next) list.scrollTop = next
  }, [memory, rail, results, resultQuery])
  const [navEl, setNavEl] = React.useState<HTMLElement | null>(null)
  const setNav = React.useCallback((el: HTMLElement | null) => {
    nav.current = el
    if (touchFocusRef) touchFocusRef.current = resolveTouchFocus(el)
    setNavEl(el)
  }, [touchFocusRef])
  // Nothing left to show: read from the page after the rows have hidden themselves, so it holds for any row, however
  // deep the app nests it.
  const [none, setNone] = React.useState(false)
  React.useLayoutEffect(() => {
    if (touchFocusRef) touchFocusRef.current = resolveTouchFocus(nav.current)
    setNone(query !== "" && nav.current !== null && nav.current.querySelector('[data-slot="nav-item-row"]:not([hidden])') === null)
  }, [query, children, navEl, touchFocusRef])
  const context = React.useMemo(() => ({ rail, query, animated }), [rail, query, animated])
  const motion = useMotion(animated)
  const rows = React.useMemo(() => ({ rail, query, results, onItemSelect, Turn: motion?.Turn }), [rail, query, results, motion, onItemSelect])
  return (
    <nav
      ref={setNav}
      aria-label={label}
      data-slot={navSlot}
      onScroll={memory && !rail ? (event) => {
        memory.current.top = event.currentTarget.scrollTop
        memory.current.height = event.currentTarget.clientHeight
      } : undefined}
      // A row cut by the edge while the list scrolls fades out there (the toolkit's scroll shade): "there is more",
      // not a row drawn in half. That fade already says the list goes on, so the list draws no scrollbar of its own (a
      // bar beside the rows is noise in the app's chrome): the wheel, a finger, the keys and focus still scroll it.
      data-scroll-shade=""
      className={cn(
        "relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-held [scrollbar-width:none]",
        results ? "max-h-80 flex-auto" : rail ? "-mx-2 px-2" : "-mx-(--sidebar-pad) px-(--sidebar-pad)",
      )}
    >
      <SidebarContext.Provider value={context}>
        <NavContext.Provider value={rows}>
          <ToneContext.Provider value={results ? "page" : "sidebar"}>{children}</ToneContext.Provider>
        </NavContext.Provider>
      </SidebarContext.Provider>
      {none ? (
        <p data-slot={emptySlot} role="status" className={cn("px-(--row-pad) py-2", results ? "text-ink-mute" : "text-sidebar-mute")}>
          {words.sidebar.empty}
        </p>
      ) : null}
    </nav>
  )
}

// Search and folded collections use the same keyboard, focus and selection behaviour. Only the global search
// writes through to the column's saved filter. A collection has its own temporary query.
function RailPanel({ label, current, icon, value, onValueChange, onSelect, animated, children }: {
  label: string
  current?: string | undefined
  icon: React.ReactNode
  value?: string
  onValueChange?: (text: string) => void
  onSelect: () => void
  animated?: boolean | undefined
  children: React.ReactNode
}) {
  const words = useWords()
  const [open, setOpen] = React.useState(false)
  const [local, setLocal] = React.useState("")
  const text = value ?? local
  const hint = current ? `${label} · ${current}` : label
  const show = (next: boolean) => {
    setOpen(next)
    if (!next) setLocal("")
  }
  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild hint={hint} animated={animated}>
        <button type="button" aria-label={hint} data-slot={value === undefined ? "sidebar-group-trigger" : "sidebar-search-trigger"}
          data-current={current ? "" : undefined}
          className={cn(NAV_ROW_ON_SIDEBAR, FOCUS_RING_INSET, "justify-center px-0 data-[state=open]:bg-sidebar-selected/70 data-[state=open]:text-sidebar-selected-ink", current && GROUP_CURRENT)}>
          <span aria-hidden="true" className="inline-flex size-4 items-center justify-center">{icon}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={label} animated={animated} side="right" align="start" className="flex flex-col gap-2 p-2 [--search-pad:var(--row-pad)]"
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
          const input = event.target instanceof HTMLInputElement
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && !(input && event.key === "Enter")) return
          const panel = event.currentTarget
          const matches = Array.from(panel.querySelectorAll<HTMLElement>('[data-slot="nav-item"]:not([hidden] *, :disabled, [aria-disabled=true])'))
          const index = matches.indexOf(event.target as HTMLElement)
          if (!input && index < 0) return
          event.preventDefault()
          const first = (!text.trim() && matches.find(row => row.getAttribute("aria-current") === "page")) || matches[0]
          if (event.key === "Enter") first?.click()
          else if (event.key === "ArrowDown") (input ? first : matches[index + 1])?.focus()
          else if (index <= 0) panel.querySelector("input")?.focus()
          else matches[index - 1]?.focus()
        }}>
        <SearchField value={text} onValueChange={onValueChange ?? setLocal} aria-label={words.sidebar.search} placeholder={words.sidebar.search} variant="inset" />
        <SidebarNav aria-label={label} memory={null} results rail={false} query={text.trim().toLowerCase()} animated={animated}
          navSlot="sidebar-results" emptySlot="sidebar-results-empty" onItemSelect={() => { show(false); onSelect() }}>
          {children}
        </SidebarNav>
      </PopoverContent>
    </Popover>
  )
}

// A group points to the current page without claiming to be a second current page.
const GROUP_CURRENT = "relative bg-sidebar-selected text-sidebar-selected-ink before:absolute before:start-0 before:top-1/2 before:h-3.5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-sidebar-place-mark before:content-['']"

// A control of the sidebar that is not a row of the navigation: the heading of a group that opens, the button at the foot.
const CONTROL = cn(
  "flex min-h-(--control-xs) w-full items-center gap-2 rounded-md px-(--row-pad) text-start text-sidebar-mute pointer-coarse:min-h-11 hover:bg-sidebar-selected/70 hover:text-sidebar-selected-ink active:bg-sidebar-selected active:text-sidebar-selected-ink",
  GROUP_LABEL,
  FOCUS_RING_INSET,
)

// The head row with the button first (`toggle="head-start"`): it starts where the frame's one top row puts the button
// (`SIDEBAR_TOGGLE_INSET`, from the sidebar's outer edge, over the middle of the rail's icons) less the sidebar's own
// 8px, so the button is at one place in the column and on the rail, inside the rail at every density and with a finger.
// design-check-ignore-next-line dimension-value: the frame's place of the sidebar's button less the sidebar's own 8px
const HEAD_START = cn(SIDEBAR_TOGGLE_INSET, "ps-[calc(var(--sidebar-toggle-inset)_-_0.5rem)]")

// The frame's start cell over the sidebar holds its button: a press there is the button's, not a press outside.
const KEEPS_OPEN = '[data-slot="app-shell-top-start"]'

/**
 * `collapseOnBlur`: while `active`, asks `collapse(true)` once the focus has left the sidebar's React tree (portals it
 * opened included) or a pointer goes down outside it. The handlers go on the sidebar's root.
 */
function useCollapseOnBlur(active: boolean, collapse: ((collapsed: boolean) => void) | undefined) {
  // The last press that went through the sidebar's tree: the document's listener compares it with the one it hears.
  const inside = React.useRef<Event | null>(null)
  const leaving = React.useRef(0)
  const latest = React.useRef(collapse)
  React.useLayoutEffect(() => {
    latest.current = collapse
  })
  React.useEffect(() => {
    if (!active) return
    const down = (event: PointerEvent) => {
      if (inside.current === event || (event.target instanceof Element && event.target.closest(KEEPS_OPEN))) return
      latest.current?.(true)
    }
    document.addEventListener("pointerdown", down)
    return () => {
      document.removeEventListener("pointerdown", down)
      cancelAnimationFrame(leaving.current)
    }
  }, [active])
  return {
    // React's events cross portals, so a press or a focus in a menu the sidebar opened still counts as inside.
    onPointerDownCapture: (event: React.PointerEvent) => {
      inside.current = event.nativeEvent
    },
    onFocus: () => cancelAnimationFrame(leaving.current),
    onBlur: () => {
      if (!active) return
      cancelAnimationFrame(leaving.current)
      // After the focus has landed: back inside cancels it (onFocus); switching window or a focused row removed
      // (focus on the body) is no choice of the user's to go elsewhere.
      leaving.current = requestAnimationFrame(() => {
        const now = document.activeElement
        if (document.hasFocus() && now !== null && now !== document.body) latest.current?.(true)
      })
    },
  }
}

function Sidebar({ collapsed: collapsedProp = false, onCollapsedChange, toggle: place = "foot", collapseOnBlur = false, open = false, onOpenChange, resizable, width, defaultWidth, minWidth, maxWidth, onWidthChange, storageKey, header, railHeader, footer, search = false, animated, tint, className, children, ...props }: SidebarProps) {
  const words = useWords()
  // A frame that draws the one top row owns the button and the sidebar's form: the sidebar follows it and keeps no
  // button or head of its own.
  const unified = React.useContext(UnifiedShellContext)
  const owned = unified?.unifiedTop === true
  const collapsed = owned ? unified.collapsed : collapsedProp
  // Inside an `AppShell` the frame's own width decides (a rail from 620px to 850px, a drawer under 620px); alone, the
  // screen does (a drawer under 860px).
  const shell = React.useContext(AppShellContext)
  const shellResize = React.useContext(ShellResizeContext)
  const media = useMedia(NARROW)
  const coarse = useMedia(COARSE)
  const touchFocus = React.useRef<HTMLElement | null>(null)
  const narrow = shell ? shell.sidebar === "drawer" : media
  const forced = shell?.sidebar === "rail"
  const rail = (collapsed || forced) && !narrow
  const sidebarMotion = useMotionAllowed(animated)
  const blur = useCollapseOnBlur(collapseOnBlur && !rail && !narrow, owned ? unified.onCollapsedChange : onCollapsedChange)
  const panelId = React.useId()
  const panelRef = React.useRef<HTMLDivElement>(null)
  const canResize = resizable ?? shellResize?.sidebar.resizable ?? true
  const resolvedWidth = width !== undefined ? width : shellResize?.sidebar.width
  const resolvedDefault = defaultWidth ?? shellResize?.sidebar.defaultWidth ?? SIDEBAR_DEFAULT_WIDTH
  const resolvedMin = minWidth ?? shellResize?.sidebar.minWidth ?? SIDEBAR_MIN_WIDTH
  const resolvedMax = maxWidth ?? shellResize?.sidebar.maxWidth ?? SIDEBAR_MAX_WIDTH
  const resolvedOnChange = onWidthChange ?? shellResize?.sidebar.onWidthChange
  const resolvedKey = storageKey ?? shellResize?.sidebar.storageKey
  const effectiveMax = useShellEffectiveMax(shellResize, resolvedMin, resolvedMax, SHELL_MIN_CONTENT)
  const sizing = useResizableWidth({
    width: resolvedWidth,
    defaultWidth: resolvedDefault,
    fallbackWidth: SIDEBAR_DEFAULT_WIDTH,
    minWidth: resolvedMin,
    maxWidth: effectiveMax,
    onWidthChange: resolvedOnChange,
    storageKey: resolvedKey,
    targetRef: panelRef,
    active: !rail && !narrow,
  })
  const showResize = canResize && !rail && !narrow
  const autoWidth = !rail && !narrow && sizing.auto
  const customWidth = !rail && !narrow && !autoWidth && (canResize || resolvedWidth !== undefined || resolvedDefault !== SIDEBAR_DEFAULT_WIDTH)
  const shellWidth = autoWidth && sizing.measured !== null
    ? sizing.clamp(sizing.measured)
    : customWidth ? sizing.current : null
  React.useLayoutEffect(() => {
    shellResize?.syncSidebarWidth(shellWidth)
  }, [shellResize, shellWidth])
  React.useLayoutEffect(() => () => shellResize?.syncSidebarWidth(null), [shellResize])
  // Inside a frame the sidebar takes its new width at once and the frame slides its work area beside it: the page is
  // laid out once, not at each frame (sidebar-slide.ts). The width the slide starts from is the one last laid out,
  // which the observer tells with no forced layout; the new one is read once, the layout this change needs anyway.
  const slides = sidebarMotion && !narrow && shellResize !== undefined
  const laidOut = React.useRef<number | null>(null)
  React.useLayoutEffect(() => {
    const el = panelRef.current
    laidOut.current = null
    if (!el || !slides || typeof ResizeObserver !== "function") return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) laidOut.current = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width
    })
    observer.observe(el, { box: "border-box" })
    return () => observer.disconnect()
  }, [slides])
  const railBefore = React.useRef(rail)
  React.useLayoutEffect(() => {
    if (railBefore.current === rail) return
    railBefore.current = rail
    const el = panelRef.current
    const from = laidOut.current
    if (!el || from === null || !slides) return
    const to = el.getBoundingClientRect().width
    laidOut.current = to
    shellResize.slideSidebar(el, from, to)
  }, [rail, slides, shellResize])
  // The names ease in as the column widens. The mark is set in the render that widens it, before the slide lays it out.
  const [railShown, setRailShown] = React.useState(rail)
  const [expanding, setExpanding] = React.useState(false)
  if (railShown !== rail) {
    setRailShown(rail)
    setExpanding(sidebarMotion && !rail && !narrow)
  }
  React.useEffect(() => {
    if (!expanding) return
    const timer = setTimeout(() => setExpanding(false), moveMs("sidebar"))
    return () => clearTimeout(timer)
  }, [expanding])
  const [typed, setTyped, memory] = useSidebarFilter(Boolean(search))
  const query = rail ? "" : typed.trim().toLowerCase()
  // One icon at the foot, at its end on the column and in the middle of the rail: the name is a hint and the button's name, not
  // a line of text that takes a row of the sidebar, and never a row of its own under what `footer` holds.
  const toggle = onCollapsedChange && !narrow && !forced && !owned ? (
    <Tooltip label={rail ? words.sidebar.expand : words.sidebar.collapse} side="right" animated={animated}>
      <button
        type="button"
        data-slot="sidebar-collapse"
        aria-label={rail ? words.sidebar.expand : words.sidebar.collapse}
        aria-expanded={!rail}
        onClick={() => onCollapsedChange(!collapsed)}
        className={cn(
          // The one button of the sidebar, the frame's top row's too (src/internal/frame.ts).
          SIDEBAR_TOGGLE,
          // On the rail it sits centered in its column; in the expanded bar `sidebar-bottom` places it beside the footer.
          place === "foot" && rail ? "self-center" : null,
        )}
      >
        {rail ? <Icon name="sidebarOpen" className="size-4" /> : <Icon name="sidebarClose" className="size-4" />}
      </button>
    </Tooltip>
  ) : null
  const widthStyle = autoWidth
    ? ({ "--sidebar-min": `${Math.round(sizing.min)}px`, "--sidebar-max": `${Math.round(sizing.max)}px` } as React.CSSProperties)
    : customWidth
      ? ({ "--sidebar-width": `${Math.round(sizing.current)}px` } as React.CSSProperties)
      : undefined
  const body = (
    <div
      ref={panelRef}
      id={panelId}
      data-slot="sidebar"
      // "slide": the frame slides its work area and the width does not ease (theme/motion.css).
      data-sidebar-motion={sidebarMotion && !narrow && !sizing.dragging ? (slides ? "slide" : "") : undefined}
      data-sidebar-expanding={expanding ? "" : undefined}
      data-collapsed={rail || undefined}
      // The mobile sheet paints the sidebar's surface once, behind this transparent body.
      {...(narrow ? {} : tintAttrs(tint, { region: "sidebar", style: widthStyle }))}
      // design-check-ignore-next-line dimension-value: the rail is one row wide (or wide enough to align with the macOS titlebar start cell when unified) and the sidebar's own 8px of padding on each side
      className={cn(
        "flex h-full shrink-0 flex-col text-sm text-sidebar-ink [--search-pad:var(--row-pad)]",
        SIDEBAR_GHOST_CLASS,
        rail ? "gap-2 p-2" : "gap-(--sidebar-gap) p-(--sidebar-pad)",
        !narrow && "bg-sidebar-paper",
        rail ? (owned ? "w-[max(calc(var(--row-height)_+_1rem),calc(var(--titlebar-start,0px)_+_var(--control-xs)_+_1rem))]" : "w-[calc(var(--row-height)_+_1rem)]") : autoWidth ? "w-fit min-w-(--sidebar-min) max-w-(--sidebar-max)" : customWidth ? "w-(--sidebar-width)" : "w-64",
        narrow && "w-full",
        className,
      )}
    >
      {toggle && place === "head" ? (
        // The header's row: what the app put in `header`, then the button at its end. On the rail the header is gone,
        // as without the button, and the button is alone in the middle; with no header it is alone at the end.
        // In this row the name of the list (a `SidebarRow`) has a title's weight, and its `Count` is the pill a count is
        // on a row of the navigation (`COUNT_PILL`, the sidebar's neutral colours): no part of its own.
        <div data-slot="sidebar-head" className={cn("flex shrink-0 items-center gap-1 [&_[data-slot=sidebar-row]]:font-semibold", COUNT_PILL, COUNT_PILL_ON_SIDEBAR, rail ? "justify-center" : "justify-end")}>
          {header && !rail ? <div data-slot="sidebar-header" className={cn("min-w-0 flex-1", SIDEBAR_HEADER_CLASS)}>{header}</div> : null}
          {toggle}
        </div>
      ) : toggle && place === "head-start" ? (
        // The same row, the button first: at one start offset on the rail and in the column (`HEAD_START`), so it does not
        // move when the sidebar shrinks. Then a hairline and what the app put in `header`; on the rail the button alone.
        <div data-slot="sidebar-head" className={cn("flex shrink-0 items-center gap-2 [&_[data-slot=sidebar-row]]:font-semibold", HEAD_START, COUNT_PILL, COUNT_PILL_ON_SIDEBAR)}>
          {toggle}
          {header && !rail ? (
            <>
              <span data-slot="sidebar-head-divider" aria-hidden="true" className="h-4 w-px shrink-0 bg-sidebar-ink/15" />
              <div data-slot="sidebar-header" className={cn("min-w-0 flex-1", SIDEBAR_BRAND_INK_CLASS)}>{header}</div>
            </>
          ) : null}
        </div>
      ) : header && !rail && (!owned || narrow) ? (
        <div data-slot="sidebar-header" className={cn("shrink-0", SIDEBAR_HEADER_CLASS)}>{header}</div>
      ) : null}
      {rail && railHeader ? (
        <div data-slot="sidebar-rail-header" className="flex shrink-0 flex-col items-center">
          <SidebarEdgeContext.Provider value={true}>{railHeader}</SidebarEdgeContext.Provider>
        </div>
      ) : null}
      {search === "adaptive" && rail ? (
        <RailPanel label={words.sidebar.search} icon={<Icon name="search" />} value={typed} onValueChange={setTyped}
          animated={animated} onSelect={() => setTyped("")}>
          {children}
        </RailPanel>
      ) : search && !rail ? (
        <SearchField
          variant="inset"
          value={typed}
          onValueChange={setTyped}
          aria-label={words.sidebar.search}
          placeholder={words.sidebar.search}
          className={SIDEBAR_SEARCH_CLASS}
        />
      ) : null}
      <SidebarNav
        aria-label={props["aria-label"]}
        memory={memory}
        rail={rail}
        query={query}
        animated={animated}
        navSlot="sidebar-nav"
        emptySlot="sidebar-empty"
        touchFocusRef={narrow ? touchFocus : undefined}
        onItemSelect={narrow || rail ? () => {
          if (typed) setTyped("")
          if (narrow) onOpenChange?.(false)
        } : undefined}
      >
        {children}
      </SidebarNav>
      {footer || (place === "foot" && toggle) ? (
        <div
          data-slot="sidebar-bottom"
          className={cn(
            "flex shrink-0 gap-1",
            rail
              ? "flex-col items-center"
              : footer
                ? "items-center"
                : "justify-end",
          )}
        >
          {footer ? (
            // Only parts with a deliberate compact form take room in the rail.
            <div
              data-slot="sidebar-footer"
              className={cn(
                "min-w-0 flex-1",
                rail && "hidden flex-col gap-1 has-[>[data-slot=sidebar-account]]:flex has-[>[data-slot=sidebar-row-compact]]:flex [&>:not([data-slot=sidebar-account],[data-slot=sidebar-row-compact])]:hidden",
              )}
            >
              <SidebarEdgeContext.Provider value={rail}>{footer}</SidebarEdgeContext.Provider>
            </div>
          ) : null}
          {place === "foot" ? toggle : null}
        </div>
      ) : null}
    </div>
  )
  if (narrow) {
    return (
      <Sheet open={open} onOpenChange={(next) => onOpenChange?.(next)}>
        <SheetContent side="left" showCloseButton={false} initialFocus={coarse ? touchFocus : undefined} animated={animated} {...tintAttrs(tint, { region: "sidebar" })} className="gap-0 bg-sidebar-paper">
          <SheetTitle className="sr-only">{props["aria-label"]}</SheetTitle>
          {body}
        </SheetContent>
      </Sheet>
    )
  }
  return (
    <aside className="relative flex h-full shrink-0" {...blur}>
      {body}
      {showResize ? <ResizeHandle edge="end" label={words.sidebar.resize} controls={panelId} slot="sidebar-resize" state={sizing} /> : null}
    </aside>
  )
}

export type SidebarGroupProps = {
  /** The heading of the group («Favorites», «Projects»). Without it the rows stand alone, as the first group often does. */
  label?: string | undefined
  /** Optional icon before the group heading. Omit for a clean text heading aligned directly above the row icons. */
  icon?: React.ReactNode
  /** The heading opens and closes the group. */
  collapsible?: boolean | undefined
  /** Group named rows behind a single searchable button in the rail. Requires a label. Default: one icon per row. */
  rail?: "items" | "menu" | undefined
  /** When folded, show the current NavItem with true or supply a custom name. Rail menus infer it by default. Pass false to hide it. */
  currentLabel?: string | boolean | undefined
  /** A group that opens and closes: open at first (the default) or closed, when the group keeps its own state. */
  defaultOpen?: boolean | undefined
  /** Open or closed, when the app keeps it. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * What is done to the whole group (a button that adds a place to it, a menu), at the end of its heading and outside
   * the button that opens and closes it. Not on the rail.
   */
  actions?: React.ReactNode
  /** Overrides look.rowActions. True reveals secondary actions on hover or focus, false keeps them visible. Touch always shows them. */
  contextualActions?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  children?: React.ReactNode
}

function currentPlace(children: React.ReactNode): string | undefined {
  let name: string | undefined
  React.Children.forEach(children, child => {
    if (name || !React.isValidElement<NavItemProps>(child)) return
    if (child.type === React.Fragment) name = currentPlace(child.props.children)
    if (child.type !== NavItem) return
    const row = child.props
    if (row.current) name = typeof row.children === "string" ? row.children : row["aria-label"]
    else if (row.items) name = currentPlace(row.items)
  })
  return name
}

/** A group of places. Search temporarily opens the matching groups without changing saved expansion. */
function SidebarGroup({ label, icon, collapsible = false, defaultOpen = true, open: held, onOpenChange, rail: railMode, currentLabel = railMode === "menu", actions, contextualActions, tint, className, children }: SidebarGroupProps) {
  const { rail, query, animated } = React.useContext(SidebarContext)
  const { motion, allowed } = useMotionState(collapsible ? animated : false)
  const [own, setOwn] = React.useState(defaultOpen)
  const open = held ?? own
  const setOpen = (next: boolean) => {
    if (held === undefined) setOwn(next)
    onOpenChange?.(next)
  }
  const rows = React.useContext(NavContext)
  const folded = rail && railMode === "menu" && !!label
  const shown = !label || !collapsible || open || rail || query !== "" || !!rows.results
  const current = currentLabel && (folded || !shown)
    ? typeof currentLabel === "string" ? currentLabel : currentPlace(children)
    : undefined
  // The rows glide open and shut after a press on the heading; a search or the rail opens them at once.
  const reveal = useReveal(shown)
  const list = React.useRef<HTMLUListElement>(null)
  const id = React.useId()
  const [none, setNone] = React.useState(false)
  React.useLayoutEffect(() => {
    setNone(query !== "" && list.current !== null && list.current.querySelector('[data-slot="nav-item-row"]:not([hidden])') === null)
  }, [query, children, folded])
  const group = React.useRef<HTMLDivElement>(null)
  const focused = React.useRef<HTMLElement | null>(null)
  // When the frame forces a rail, the original focused row is removed before the shell's focus fallback runs.
  React.useLayoutEffect(() => {
    const node = group.current
    const before = focused.current
    if (!node || !before || before.isConnected || node.ownerDocument.activeElement !== node.ownerDocument.body) return
    focused.current = null
    const next = folded ? node.querySelector<HTMLElement>('[data-slot="sidebar-group-trigger"]')
      : node.querySelector<HTMLElement>('[aria-current="page"]:not([hidden] *)') ??
        node.querySelector<HTMLElement>('button:not([hidden] *, :disabled), a[href]:not([hidden] *)')
    next?.focus()
  }, [folded])
  const focus = railMode === "menu" ? {
    ref: group,
    onFocusCapture: (event: React.FocusEvent<HTMLDivElement>) => { focused.current = event.target as HTMLElement },
    onBlurCapture: (event: React.FocusEvent<HTMLDivElement>) => { if (event.relatedTarget) focused.current = null },
  } : {}
  if (folded) {
    return (
      <div {...focus} data-slot="sidebar-group" {...tintAttrs(tint, { surface: "sidebar" })} className={className}>
        <RailPanel label={label} current={current} icon={icon ?? <Icon name="folder" />} animated={animated}
          onSelect={() => { setOpen(true); rows.onItemSelect?.() }}>
          <ul role="list" aria-label={label} className="flex flex-col gap-0.5">{children}</ul>
        </RailPanel>
      </div>
    )
  }
  const arrow = <Icon name="chevron" className="size-3.5" />
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  const heading = (
    <>
      {hasIcon ? (
        <span aria-hidden="true" data-slot="sidebar-group-icon" className="inline-flex size-4 shrink-0 items-center justify-center">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {current ? <span data-slot="sidebar-group-current" className="max-w-1/2 truncate text-xs font-medium normal-case tracking-normal">{current}</span> : null}
    </>
  )
  return (
    <div {...focus} data-slot="sidebar-group" {...tintAttrs(tint, { surface: "sidebar" })} hidden={none} className={cn("flex flex-col gap-0.5", className)}>
      {label === undefined || rail ? null : (
        <div data-slot="sidebar-group-head" className="flex items-center gap-1">
          {collapsible && !query && !rows.results ? (
            <button type="button" data-slot="sidebar-group-heading" aria-expanded={shown} aria-controls={id} onClick={event => { if (event.detail) reveal.pressed(); setOpen(!shown) }} className={cn(CONTROL, current && GROUP_CURRENT)}>
              {heading}
              {motion ? <motion.Turn key={reveal.changes} open={shown}>{arrow}</motion.Turn> : <span aria-hidden="true" className={cn("inline-flex", shown ? "rotate-90" : "rtl:-scale-x-100")}>{arrow}</span>}
            </button>
          ) : (
            <div data-slot="sidebar-group-heading" className={cn("flex min-h-(--control-xs) min-w-0 flex-1 items-center gap-2 px-(--row-pad) pointer-coarse:min-h-6", rows.results ? "text-ink-mute" : "text-sidebar-mute", GROUP_LABEL)}>
              {heading}
            </div>
          )}
          {rows.results || actions === undefined || actions === null || actions === false ? null : (
            <div data-slot="sidebar-group-actions" {...rowActionAttrs(contextualActions)} className="flex shrink-0 items-center gap-0.5 text-sidebar-mute">
              {actions}
            </div>
          )}
        </div>
      )}
      <ul ref={list} id={id} role="list" aria-label={label} hidden={!shown} {...(allowed && reveal.attrs)} className="flex flex-col gap-0.5">
        {children}
      </ul>
    </div>
  )
}

export { Sidebar, SidebarGroup }
