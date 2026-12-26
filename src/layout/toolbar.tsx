// The toolbar: one row of actions that is a single Tab stop. Native WAI-ARIA roving tabindex carries the behaviour
// (the arrows move among the items, Home and End reach the ends, a disabled item stays reachable); the form is the toolkit's
// `Button` recipe at the dense height, so an item is the same control as everywhere else.
// - `ToolbarButton` is an action. With no children it is an icon alone: its `label` is its accessible name and the
//   hint under the pointer (with the `shortcut` after it, as plain text: R5). With children it is an icon and a word.
//   `pressed` makes it a switch (a filter that is on, a panel that is open): the selection tint, never the accent fill.
//   One item of a toolbar may be `variant="default"`, the one solid action of the screen (R3); the rest stay quiet.
// - `ToolbarSearch` is a search box that takes no room until it is asked for: a magnifier that opens into the
//   toolkit's `SearchField` on a press (or when the app opens it from its own key), and closes again with Esc, or when
//   it is left empty. While it holds text it stays open, so what filters the page is always in sight.
// - `ToolbarBrand` is the app at the start of the bar, as in Imago's apps: a small square in the accent holding the
//   initial of the product's name, and the name beside it, or the name alone (`mark={false}`). With `page` the place
//   follows the name after a chevron («Daodan › Settings»). No drawn logo: the hue and the name tell the apps apart.
// - `ToolbarTabs` are the views of the app as words in the bar, after the brand, as in Xiox («Cleanup · Registry ·
//   Developers · Settings»): the view the user is in has the stronger text and a short bar in the accent under it. The
//   same tabs can sit in a toolbar of their own directly under the title bar (`AppShell`'s `tabs`), in a bar at the
//   foot of the window (`bottomBar`, with `edge="top"` and, on a narrow window, `layout="stacked"`: the icon over the
//   word), or small in the status bar (`size="sm"` in the `footer`).
// - A button with a word shows its `shortcut` after the word, as plain text («Commands Ctrl K»): the way into the
//   command palette.
// - `ToolbarPager` is where the open item stands among the others («2 of 6») with the buttons to the one before and
//   the one after: a reader of messages, of results, of documents. At the ends the button that leads nowhere is
//   disabled (still in the arrows' path).
// - `ToolbarSeparator`, `ToolbarGroup`, `ToolbarTitle` and `ToolbarSpacer` lay the row out. Inside a `TitleBar` the
//   root, the title and the spacers also carry the bar's drag attributes, so the empty parts of the bar move the window.
// Short of room the bar gives way in fixed steps, measured on the toolbar itself and not on the screen (a container
// query, as Imago's frame does: a window half-snapped is narrow on a wide screen). Under 448px a button with an icon
// and a word keeps the icon alone, and the search shown as a field is its magnifier; under 256px the title goes.
// Wider than that, the bar also measures its tools: when they do not fit in its width (long words, a language with
// longer ones, many tools) the words give way the same way, and come back when the bar is again as wide as they
// need; so do the app's name in a `ToolbarBrand` and the words of the views in `ToolbarTabs` that have an icon (a strip
// of views counts as wide as its views, not as the box it scrolls in). With `wrap`, a bar whose icons alone still do
// not fit goes on to a second row instead of being cut; without it, the buttons that still do not fit fold, from the
// end and the one solid action last, into a menu at the end of the bar («More actions»), and come back when there is
// room; so do the views of `ToolbarTabs`, which are never cut at the bar's edge. Which views fold does not depend on
// which is current, so choosing one from the menu moves none of the others: the chosen view stays in the menu, marked
// there, and the menu's button carries the mark of the current view. A menu that holds views alone is «More views».
// What the user needs to act (the buttons) and the places of the app never go out of reach. In a `TitleBar` with the window's buttons the
// bar is clipped at its end, so nothing of it ever lies over those buttons.
// The tools keep their places from one page or state to the next (the owner's rule, above all on a phone): a tool that
// a view lacks keeps its place, empty (`absent`), and a view's word is as wide chosen as not. What grows (a search that
// opens, the place in the brand) sits next to a `ToolbarSpacer`, so it takes the spacer's room and not a tool's place.
// Two sizes, chosen with a parameter: `md`, and `sm` for the dense bars of a classic desktop program (28px items, a
// 20px mark). A toolbar in a compact `TitleBar` is `sm` by itself. Text buttons that open a `DropdownMenu` («File»,
// «Edit», «View») make the menu bar of such a program out of the same parts.
// Icons are the app's (an `Icon`, or any 16px drawing); the magnifier is functional chrome, as in `SearchField`.
import * as React from "react"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "../internal/chrome-glyphs"
import { resolveActionDisplay, useActionDisplay } from "../internal/action-display"
import type { ActionDisplay } from "../theme-catalog"
import { Icon } from "../icons"
import { cn, isEmptyNode } from "../lib/utils"
import { KEY_CAP } from "../primitives/kbd"
import { FOCUS_RING_INSET } from "../lib/focus"
import { steadyLabel } from "../internal/steady-label"
import { buttonVariants } from "../primitives/button"
import { SearchField } from "../components/search-field"
import { Tooltip } from "../primitives/tooltip"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../primitives/dropdown-menu"
import { TitleBarDragContext, TitleBarSizeContext } from "./title-bar"
import { ShellScrollContext } from "../internal/frame"
import { useMotion } from "../internal/motion"
import { trackPrimary } from "../internal/primary-actions"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { useWords } from "../words"

/** The size of the toolbar around: its buttons, its search and its brand read it. */
export const ToolbarSizeContext = React.createContext<"md" | "sm" | null>(null)

export type ToolbarProps = {
  /** Name of the toolbar for screen readers («Message actions»). */
  "aria-label": string
  /**
   * `md` (the default): 32px items at normal density. `sm`: 28px items, for the dense bars of a classic desktop
   * program. Absent: `sm` in a compact `TitleBar`, `md` elsewhere.
   */
  size?: "md" | "sm" | undefined
  /**
   * The last step short of room: when the tools do not fit even with their words gone, the row goes on to a second
   * one instead of being cut (a reader's bar on a narrow window). Off: one row, always.
   */
  wrap?: boolean | undefined
  /** Handle keys from the tools. Prevent the default to take over an arrow key. */
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement> | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  children?: React.ReactNode
}

/**
 * The width the items of the bar take in one row: each as wide as it is drawn (a spacer as its least), the gaps
 * between them and the bar's own padding. Not the bar's scroll width, which a row that wraps does not show.
 */
function rowWidth(el: HTMLElement): number {
  const style = getComputedStyle(el)
  const gap = parseFloat(style.columnGap) || 0
  let width = (parseFloat(style.paddingInlineStart) || 0) + (parseFloat(style.paddingInlineEnd) || 0)
  let items = 0
  for (const child of Array.from(el.children)) {
    if (!(child instanceof HTMLElement)) continue
    const own = getComputedStyle(child)
    // The menu of the folded tools is not one of the tools: room is kept for it apart.
    // Nor is the pass of light of an `Attention` drawn over the bar: it lies over the row and takes no room in it.
    if (own.display === "none" || child.dataset["slot"] === "toolbar-more" || child.dataset["slot"] === "attention-light") continue
    const slot = child.dataset["slot"]
    // A strip of views scrolls inside its box: what it needs is the width of its views.
    const drawn = slot === "toolbar-spacer" ? parseFloat(own.minWidth) || 0 : slot === "toolbar-tabs" ? Math.max(child.getBoundingClientRect().width, child.scrollWidth) : child.getBoundingClientRect().width
    const margins = (parseFloat(own.marginInlineStart) || 0) + (parseFloat(own.marginInlineEnd) || 0)
    width += drawn + margins + (items > 0 ? gap : 0)
    items++
  }
  return width
}

/**
 * Once tools are folded, what has nothing left to hold or to part folds with them: a group whose tools all went, and a
 * separator with no tool left on one of its sides (or right after another).
 */
function tidyFolds(el: HTMLElement) {
  const children = Array.from(el.children).filter((child): child is HTMLElement => child instanceof HTMLElement)
  const gone = (item: Element) => item.hasAttribute("data-folded") || getComputedStyle(item).display === "none"
  for (const child of children) {
    if (child.dataset["slot"] === "toolbar-group") child.toggleAttribute("data-folded", Array.from(child.children).every(gone))
  }
  const parts = new Set(["toolbar-spacer", "toolbar-separator", "toolbar-more", "attention-light"])
  let toolSince = false
  let kept: HTMLElement | null = null
  for (const child of children) {
    if (child.dataset["slot"] === "toolbar-separator") {
      child.toggleAttribute("data-folded", !toolSince)
      if (toolSince) kept = child
      toolSince = false
    } else if (!parts.has(child.dataset["slot"] ?? "") && !gone(child)) {
      toolSince = true
    }
  }
  if (kept && !toolSince) kept.setAttribute("data-folded", "")
}

/** A button or a view of the bar as its menu of folded tools shows it, read at the menu's own render. */
type FoldTool = { label: React.ReactNode; icon: React.ReactNode; pressed: boolean | undefined; disabled: boolean; run: () => void; view?: { current: boolean } | undefined }

/** Where the buttons of a bar make themselves known, so the bar can list in its menu those it folds. */
const ToolbarFoldContext = React.createContext<((id: string, tool: { readonly current: FoldTool }) => () => void) | null>(null)

const NAV_SELECTOR = "[data-toolbar-nav]"

function ownItems(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(NAV_SELECTOR)).filter((item) => item.closest("[data-roving]") === root && !item.matches(":disabled"))
}

function navItems(root: HTMLElement): HTMLElement[] {
  return ownItems(root).filter((item) => item.closest("[hidden], [inert], [data-folded]") === null && (item.checkVisibility?.({ visibilityProperty: true }) ?? true))
}

/** The bar's stops while the bar itself is out of sight (a tab not chosen yet): what it hides or folds inside stays out. */
function hiddenBarItems(root: HTMLElement): HTMLElement[] {
  return ownItems(root).filter((item) => {
    const off = item.closest("[hidden], [inert], [data-folded]")
    return off === null || !root.contains(off)
  })
}

function syncTabStop(el: HTMLElement, preferPage = false, active = el.ownerDocument.activeElement) {
  // A bar out of sight keeps a stop too: when its tab is chosen, Tab enters it at once, not a frame later once it is measured.
  const shown = navItems(el)
  const items = shown.length > 0 ? shown : hiddenBarItems(el)
  const current = items.find((item) => item === active)
    ?? (preferPage ? items.find((item) => item.getAttribute("aria-current") === "page") : undefined)
    ?? items.find((item) => item.tabIndex === 0) ?? items[0]
  for (const item of items) {
    const index = item === current ? 0 : -1
    if (item.tabIndex !== index) item.tabIndex = index
  }
}

/** Single-Tab-stop arrow/Home/End focus shared by toolbars, navigation rows and vertical tool rails. */
export function useToolbarRoving<T extends HTMLElement>(ref: React.RefObject<T | null>, {
  vertical = false, preferPage = false, onKeyDown: onKey,
}: { vertical?: boolean; preferPage?: boolean; onKeyDown?: React.KeyboardEventHandler<T> | undefined } = {}) {
  React.useLayoutEffect(() => {
    if (ref.current) syncTabStop(ref.current, preferPage)
  })

  const onFocusCapture = (event: React.FocusEvent<T>) => {
    const target = (event.target as Element).closest?.(NAV_SELECTOR) as HTMLElement | null
    if (!target || !ref.current || target.closest("[data-roving]") !== ref.current) return
    syncTabStop(ref.current, preferPage, target)
  }

  const onBlurCapture = (event: React.FocusEvent<T>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return
    syncTabStop(event.currentTarget, true, null)
  }

  const onKeyDown = (event: React.KeyboardEvent<T>) => {
    onKey?.(event)
    if (event.defaultPrevented) return
    const key = event.key
    if (key !== "Home" && key !== "End" && !(vertical ? key === "ArrowUp" || key === "ArrowDown" : key === "ArrowRight" || key === "ArrowLeft")) return
    const el = ref.current
    if (!el) return
    const items = navItems(el)
    const current = items.indexOf(el.ownerDocument.activeElement as HTMLElement)
    if (current === -1 || items.length === 0) return
    const rtl = getComputedStyle(el).direction === "rtl"
    const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight"
    let next: HTMLElement | undefined
    if (key === "Home") next = items[0]
    else if (key === "End") next = items[items.length - 1]
    else if (key === forward) next = items[(current + 1) % items.length]
    else next = items[(current - 1 + items.length) % items.length]
    if (!next) return
    event.preventDefault()
    for (const item of items) item.tabIndex = item === next ? 0 : -1
    next.focus()
  }

  // A closed menu normally consumes Up/Down itself. In a vertical palette these keys belong
  // to the palette. Enter and Space still open it, and its own list keeps all its keys.
  const onKeyDownCapture = (event: React.KeyboardEvent<T>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const target = event.target as HTMLElement
    if (!target.matches('[data-toolbar-nav][aria-haspopup="menu"][aria-expanded="false"]') || target.closest("[data-roving]") !== event.currentTarget) return
    onKeyDown(event)
    if (event.defaultPrevented) event.stopPropagation()
  }

  return { "data-roving": "", onFocusCapture, onKeyDown, ...(vertical && { onKeyDownCapture }), ...(preferPage && { onBlurCapture }) }
}

function Toolbar({ size, wrap = false, tint, className, children, onKeyDown, ...props }: ToolbarProps) {
  const drag = React.useContext(TitleBarDragContext)
  const bar = React.useContext(TitleBarSizeContext)
  const own = size ?? (bar === "compact" ? "sm" : "md")
  const root = React.useRef<HTMLDivElement>(null)
  // The buttons of the bar, by the id each marks itself with, and those folded into the menu at its end, in their order.
  const [tools] = React.useState(() => new Map<string, { readonly current: FoldTool }>())
  const register = React.useCallback(
    (id: string, tool: { readonly current: FoldTool }) => {
      tools.set(id, tool)
      return () => {
        tools.delete(id)
      }
    },
    [tools],
  )
  const [folded, setFolded] = React.useState<readonly string[]>([])
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    let frame = 0
    const measure = () => {
      frame = 0
      if (el.clientWidth === 0) return
      // Measure with the words present and every tool in place, so replacing a tool or closing Search can free space
      // at the same width. The bar's own width is read then too: at the end of a frame's top row it is as wide as what
      // it holds, up to the room the row leaves it.
      el.removeAttribute("data-tight")
      for (const tool of Array.from(el.querySelectorAll("[data-folded]"))) tool.removeAttribute("data-folded")
      const width = el.clientWidth
      const tight = rowWidth(el) > width + 0.5
      el.toggleAttribute("data-tight", tight)
      // Still too wide with the words gone, on one row: the buttons fold from the end (the one solid action last) into
      // the menu at the end of the bar, until the others and that menu's button fit; the views with them, from the last,
      // the current one as any other (so choosing a folded view moves none of the others). A button that opens
      // something in place (a menu of its own, the search's magnifier) and the pager's stay.
      const out: string[] = []
      if (tight && !wrap) {
        const own = Array.from(el.querySelectorAll<HTMLElement>("[data-toolbar-fold]")).filter(
          (tool) => tool.closest('[data-slot="toolbar"]') === el && tool.closest('[data-slot="toolbar-pager"], [data-slot="toolbar-split-button"], [data-slot="history-buttons"]') === null && !tool.hasAttribute("aria-haspopup") && !tool.hasAttribute("aria-expanded") && (tool.dataset["slot"] === "toolbar-tab" || !tool.hasAttribute("aria-current")),
        )
        const candidates = [...own].reverse().sort((a, b) => Number(a.dataset["variant"] === "default") - Number(b.dataset["variant"] === "default"))
        const more = el.querySelector<HTMLElement>(':scope > [data-slot="toolbar-more"]')
        const gap = parseFloat(getComputedStyle(el).columnGap) || 0
        let fits = rowWidth(el) <= width + 0.5
        for (const tool of candidates) {
          if (fits) break
          // The menu's button is as wide as a button that shows an icon alone: as wide as it is tall.
          const reserve = (more ? more.getBoundingClientRect().width : tool.getBoundingClientRect().height) + gap
          tool.setAttribute("data-folded", "")
          out.push(tool.dataset["toolbarFold"] ?? "")
          tidyFolds(el)
          fits = rowWidth(el) + reserve <= width + 0.5
        }
        const order = own.map((tool) => tool.dataset["toolbarFold"] ?? "")
        out.sort((a, b) => order.indexOf(a) - order.indexOf(b))
      }
      // A toolbar in a hidden tab may become visible without another render of its own.
      // Re-establish its Tab stop after measuring the tools that actually fit.
      syncTabStop(el)
      setFolded((now) => (now.length === out.length && now.every((id, i) => id === out[i]) ? now : out))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(schedule)
    // There a bar without its words does not grow with the row: the row says when there is room for them again.
    const row = el.closest('[data-slot="app-shell-top-work"]')
    const observeTools = () => {
      observer.disconnect()
      observer.observe(el)
      if (row) observer.observe(row)
      for (const child of el.children) observer.observe(child)
    }
    const mutations = new MutationObserver((changes) => {
      if (changes.some((change) => change.type === "childList" && change.target === el)) observeTools()
      schedule()
    })
    mutations.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class", "data-slot", "aria-current"] })
    observeTools()
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mutations.disconnect()
    }
  }, [wrap])

  const roving = useToolbarRoving(root, { onKeyDown })

  return (
    <div
      ref={root}
      role="toolbar"
      aria-orientation="horizontal"
      data-slot="toolbar"
      data-size={own}
      {...roving}
      {...drag}
      {...props}
      {...tintAttrs(tint, { region: "toolbar" })}
      className={cn(
        "group/toolbar @container/toolbar flex min-w-0 flex-1 items-center self-stretch pointer-coarse:gap-x-2",
        // Beside the window's buttons nothing of the bar ever lies over them: it is clipped at its sides, with room for
        // the focus ring of the tools at its ends.
        "in-data-[window-controls]:overflow-x-clip in-data-[window-controls]:[overflow-clip-margin:--spacing(1)]",
        wrap && "flex-wrap gap-y-1 pointer-coarse:gap-y-2",
        own === "sm" ? "gap-x-0.5" : "gap-x-1",
        className,
      )}
    >
      <ToolbarFoldContext.Provider value={register}>
        <ToolbarSizeContext.Provider value={own}>{children}</ToolbarSizeContext.Provider>
      </ToolbarFoldContext.Provider>
      {folded.length > 0 ? <ToolbarMore ids={folded} tools={tools} small={own === "sm"} /> : null}
    </div>
  )
}

/** The menu at the end of a bar too narrow for its tools: the buttons folded out of it, each doing what it does there. */
function ToolbarMore({ ids, tools, small }: { ids: readonly string[]; tools: ReadonlyMap<string, { readonly current: FoldTool }>; small: boolean }) {
  const words = useWords().toolbar
  // Read here, after the buttons drew in the same pass: the menu shows them as they are now.
  const shown = ids.flatMap((id) => {
    const tool = tools.get(id)
    return tool ? [{ id, ...tool.current }] : []
  })
  // The views first, as one choice (the current one marked), then the buttons.
  const views = shown.filter((tool) => tool.view !== undefined)
  const buttons = shown.filter((tool) => tool.view === undefined)
  const current = views.find((tool) => tool.view?.current)
  const name = buttons.length === 0 && views.length > 0 ? words.moreViews : words.more
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild hint={name}>
        <button
          type="button"
          data-slot="toolbar-more"
          data-toolbar-item="button"
          data-toolbar-nav=""
          data-current={current ? "" : undefined}
          aria-label={name}
          tabIndex={-1}
          className={cn(buttonVariants({ variant: "ghost", size: small ? "icon-xs" : "icon-sm" }), ITEM, MORE_CURRENT)}
        >
          <Icon name="more" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {views.length > 0 ? (
          <DropdownMenuRadioGroup value={current?.id ?? ""} onValueChange={(id) => views.find((tool) => tool.id === id)?.run()}>
            {views.map((tool) => (
              <DropdownMenuRadioItem key={tool.id} value={tool.id} disabled={tool.disabled}>
                {tool.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        ) : null}
        {views.length > 0 && buttons.length > 0 ? <DropdownMenuSeparator /> : null}
        {/* A switch of the bar is a choice that is on or off here too. */}
        {buttons.map((tool) =>
          tool.pressed === undefined ? (
            <DropdownMenuItem key={tool.id} disabled={tool.disabled} onSelect={tool.run}>
              {tool.icon}
              {tool.label}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuCheckboxItem key={tool.id} disabled={tool.disabled} checked={tool.pressed} onCheckedChange={tool.run}>
              {tool.label}
            </DropdownMenuCheckboxItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// The menu's button while the current view is folded into it: the short line of the current view under it, as a view
// of the bar has it (drawn with `before`, as `after` is the button's wider target).
const MORE_CURRENT =
  "data-current:text-ink data-current:before:absolute data-current:before:inset-x-2 data-current:before:bottom-0 data-current:before:h-0.5 data-current:before:rounded-full data-current:before:bg-place-mark [:where([data-selection=neutral])_&]:data-current:before:bg-ink data-current:before:content-['']"

export type ToolbarButtonProps = Omit<React.ComponentProps<"button">, "aria-label" | "aria-pressed"> & {
  /** The name of the action: the accessible name, and the hint of a button that shows an icon alone. */
  label: string
  /** The drawing, 16px (an `Icon`). */
  icon?: React.ReactNode
  /** The key that does the same («Ctrl K»): plain text in the hint. */
  shortcut?: string | undefined
  /**
   * `ghost` (the default) for an action among others, `outline` for one that stands out, `default` for the one solid
   * action (R3). `quiet` is an outline that does not ask to be pressed (the way to the commands, with its key): the
   * hairline of a divider and the muted ink, the ink under the pointer; it keeps the hairline under a theme with
   * strong control borders (`ThemeDef.controls`), where an `outline` takes the control border.
   */
  variant?: "ghost" | "outline" | "quiet" | "default" | undefined
  /** A switch: on or off. Absent: a plain action. */
  pressed?: boolean | undefined
  /** With an icon and a word: the word stays on a narrow bar too (by default it gives way under 448px). */
  keepWord?: boolean | undefined
  /** Per-button override for how an icon toolbar button displays (`'icons'`, `'both'`, or `'labels'`). */
  actionDisplay?: ActionDisplay | undefined
  /**
   * `stacked`: the icon over its word, at the label's size, as the labelled toolbar of a classic desktop program. The
   * key is in the hint, not beside the word. `inline` (the default): the icon beside the word.
   */
  layout?: "inline" | "stacked" | undefined
  /** The button responds to a press and the hint fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /**
   * The tool is not there in this view or this state: its place stays, empty and as wide as the tool, so the tools
   * beside it do not move (a control never changes place between pages or states). It is out of the page for the
   * keyboard and for screen readers.
   */
  absent?: boolean | undefined
}

// A switch that is on has the selection tint and its ink; a disabled item stays in the arrows' path, dimmed. With a
// mouse a button is pressed on more than it draws: 6px above and below it (a 28px icon is a 40px target, as tall as the
// bar it sits in) and 2px at each side; in a vertical `ToolRail` (`gap-1`, `p-1`) the axes transpose to 2px above and
// below and 4px at each side so stacked targets neither overlap nor overflow the rail's padding. With a finger the
// toolkit's `touch-area` needs 4px on each side of a 36px icon button. The 8px coarse gaps leave room for both neighbouring targets.
const ITEM = "relative aria-pressed:bg-selected aria-pressed:text-selected-ink data-disabled:pointer-events-none data-disabled:opacity-50 pointer-fine:after:absolute pointer-fine:after:-inset-x-0.5 pointer-fine:after:-inset-y-1.5 in-data-[slot=tool-rail]:pointer-fine:after:-inset-x-1 in-data-[slot=tool-rail]:pointer-fine:after:-inset-y-0.5 pointer-fine:after:content-['']"

/** Gone while the toolbar is under 448px wide, or while its tools do not fit (`data-tight`). */
const NARROW_GONE = "@max-md/toolbar:hidden group-data-[tight]/toolbar:hidden"

// The quiet button of a bar: the outline button with the muted ink, and its hairline kept where a theme's strong
// control borders would replace it (one attribute heavier than that rule, which sits in `:where()`).
const QUIET = "text-ink-mute hover:text-ink [[data-controls=strong]_&]:border-line"

// The icon over the word: as tall as two lines need, at least 56px wide so short and long words keep one rhythm.
const STACKED = "h-auto min-w-14 flex-col gap-0.5 px-2 py-1 text-2xs font-normal [&_svg]:size-[1.125rem]"

function ToolbarButton({ label, icon, shortcut, variant = "ghost", pressed, keepWord = false, actionDisplay, layout = "inline", animated, absent = false, disabled, onClick, className, children, type = "button", ref, ...props }: ToolbarButtonProps) {
  const small = React.useContext(ToolbarSizeContext) === "sm"
  const inheritedDisplay = useActionDisplay()
  const element = React.useRef<HTMLButtonElement | null>(null)
  // Known to the bar, which may fold it into its menu when it is short of room: there a choice presses this button.
  const fold = React.useContext(ToolbarFoldContext)
  const foldId = React.useId()
  const tool = React.useRef<FoldTool>({ label, icon, pressed, disabled: Boolean(disabled), run: () => element.current?.click() })
  tool.current = { label, icon, pressed, disabled: Boolean(disabled), run: () => element.current?.click() }
  React.useLayoutEffect(() => {
    if (!fold || absent) return
    return fold(foldId, tool)
  }, [fold, foldId, absent])
  const attachRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      element.current = node
      if (typeof ref === "function") ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  React.useEffect(() => {
    if (variant !== "default" || absent || !element.current) return
    return trackPrimary(element.current)
  }, [variant, absent])
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  const hasChildren = !isEmptyNode(children)
  const pinnedWord = keepWord || variant === "quiet" || layout === "stacked"
  const resolvedDisplay = hasIcon
    ? resolveActionDisplay(actionDisplay, inheritedDisplay, { protectLabel: pinnedWord })
    : undefined
  const showIcon = hasIcon && resolvedDisplay !== "labels"
  const showWord = !hasIcon || resolvedDisplay !== "icons"
  const wordContent = hasChildren ? children : label
  const iconOnly = !showWord
  const stacked = layout === "stacked" && showWord && showIcon
  const withHint = iconOnly || (stacked && !!shortcut)
  const motion = useMotion(absent || disabled ? false : animated)
  React.useEffect(() => {
    if (motion && element.current) return motion.pressable(element.current)
  }, [motion, withHint])
  // Keep the button's full foreground so the shortcut reads on quiet and filled buttons alike.
  const key = shortcut && !iconOnly && !stacked ? <span data-slot="toolbar-button-shortcut" className={cn("text-2xs font-medium", KEY_CAP)}>{shortcut}</span> : null
  const look = cn(buttonVariants({ variant: variant === "quiet" ? "outline" : variant, size: iconOnly ? (small ? "icon-xs" : "icon-sm") : small ? "xs" : "sm" }), variant === "quiet" && QUIET, ITEM, stacked && STACKED, "data-folded:hidden", className)
  const body = (
    <>
      {showIcon ? icon : null}
      {iconOnly ? null : showIcon && !keepWord ? (
        <span data-slot="toolbar-button-word" className={cn("flex min-w-0 items-center gap-2", stacked ? "justify-center" : "flex-1", NARROW_GONE)}>
          {wordContent}
          {key}
        </span>
      ) : (
        <>
          {wordContent}
          {key}
        </>
      )}
    </>
  )
  // The same box with the same content, unseen: not an item of the toolbar, so the arrows pass it by.
  if (absent) {
    return (
      <span data-slot="toolbar-slot" aria-hidden="true" inert className={cn(look, "invisible")}>
        {body}
      </span>
    )
  }
  const button = (
    <button
      data-slot="button"
      data-toolbar-item="button"
      data-toolbar-nav=""
      data-toolbar-fold={fold ? foldId : undefined}
      data-variant={variant}
      data-action-display={resolvedDisplay}
      data-disabled={disabled ? "" : undefined}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={disabled ? true : undefined}
      tabIndex={-1}
      type={type}
      onClick={disabled ? (event) => event.preventDefault() : onClick}
      {...props}
      ref={attachRef}
      className={look}
    >
      {body}
    </button>
  )
  if (!withHint) return button
  return (
    <Tooltip label={label} shortcut={shortcut} animated={animated}>
      {button}
    </Tooltip>
  )
}

export type ToolbarTabsProps = {
  /** Name of the views for screen readers («Views»). */
  "aria-label": string
  /** The view the user is in. */
  value: string
  onValueChange: (value: string) => void
  /** Called when the user taps the tab that is already active. Inside an `AppShell`, the active view also scrolls back to top. */
  onReselect?: ((value: string) => void) | undefined
  /** Scroll the active `AppShell` view to top when tapping the active tab. Default `true`. */
  scrollTopOnReselect?: boolean | undefined
  /**
   * The edge of its bar the accent bar of the current view sits on: `bottom` (the default) for tabs in or under the
   * title bar, `top` for tabs in a bar at the foot of the window.
   */
  edge?: "bottom" | "top" | undefined
  /** `sm` for tabs in a status bar: 12px words. */
  size?: "md" | "sm" | undefined
  /** `stacked`: the icon over the word, each tab taking an equal share of the bar (a bottom bar on a narrow window). */
  layout?: "inline" | "stacked" | undefined
  className?: string | undefined
  children?: React.ReactNode
}

type TabsLook = { edge: "bottom" | "top"; size: "md" | "sm"; layout: "inline" | "stacked" }
export const TabsContext = React.createContext<
  ({ value: string; onValueChange: (value: string) => void; onReselect?: ((value: string) => void) | undefined; scrollTopOnReselect?: boolean | undefined; mark: string } & TabsLook) | null
>(null)

/** The views of the app, as words in a toolbar. They are places, not panels: the one the user is in is the current page. */
function ToolbarTabs({ value, onValueChange, onReselect, scrollTopOnReselect = true, edge = "bottom", size = "md", layout = "inline", className, children, ...props }: ToolbarTabsProps) {
  const mark = React.useId()
  const context = React.useMemo(
    () => ({ value, onValueChange, onReselect, scrollTopOnReselect, edge, size, layout, mark }),
    [value, onValueChange, onReselect, scrollTopOnReselect, edge, size, layout, mark],
  )
  return (
    <div role="group" data-slot="toolbar-tabs" data-edge={edge} {...props} className={cn("isolate flex items-stretch self-stretch", layout === "stacked" ? "min-w-0 flex-1" : "min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      <TabsContext.Provider value={context}>{children}</TabsContext.Provider>
    </div>
  )
}

export type ToolbarTabProps = {
  value: string
  /** A 16px drawing before the word (or 20px above it in `BottomTabs`). */
  icon?: React.ReactNode
  /** Optional filled or emphasized icon drawn in place of `icon` when this tab is the current page. */
  activeIcon?: React.ReactNode
  disabled?: boolean | undefined
  className?: string | undefined
  children?: React.ReactNode
}

// As tall as the bar, so the short accent bar of the current view sits on the bar's edge. The others get a quiet wash
// under the pointer, as the buttons beside them do; the current one has its bar (`MARK`) and takes no wash. With motion
// on the bar is the chunk's `Highlight`, which slides from the old view to the new one as the tint of `Tabs` does.
const TAB = cn(
  "relative flex cursor-default data-folded:hidden items-center whitespace-nowrap text-ink-soft hover:text-ink not-aria-[current=page]:hover:bg-ink/6 active:bg-ink/10 active:text-ink data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&_svg]:size-4 [&_svg]:shrink-0",
  "aria-[current=page]:font-semibold aria-[current=page]:text-ink",
  FOCUS_RING_INSET,
)

// Under a theme with bold tabs (`ThemeDef.tabs: 'bold'`, `data-tabs="bold"` on the root; the owner, 2026-11-24), an
// exception to R7 scoped to that attribute: the mark of the chosen view is its weight and its line, not a fill. The
// others are weight 500 in the muted ink and turn to the ink under the pointer, with no wash; the chosen one is 700
// in the ink; the line is square.
// Each class has the state of the class it takes the place of and one attribute more, so it wins over it.
const TAB_BOLD =
  "[[data-tabs=bold]_&]:not-aria-[current=page]:font-medium [[data-tabs=bold]_&]:not-aria-[current=page]:text-ink-mute [[data-tabs=bold]_&]:not-aria-[current=page]:hover:bg-transparent [[data-tabs=bold]_&]:not-aria-[current=page]:hover:text-ink [[data-tabs=bold]_&]:aria-[current=page]:font-bold [[data-tabs=bold]_&]:aria-[current=page]:text-ink"

// The bar of the chosen view, on the edge of the bar it sits on. Under bold tabs it is square and stops 3px short of
// that edge, so clear ground is always seen between it and the hairline of what lies beyond (the sheet under the bar,
// the page above a bar at the foot).
const MARK = "pointer-events-none absolute inset-x-3 z-10 h-0.5 rounded-full bg-place-mark [:where([data-selection=neutral])_&]:bg-ink [[data-tabs=bold]_&]:rounded-none"
const MARK_EDGE = { bottom: "bottom-0 [[data-tabs=bold]_&]:bottom-0.75", top: "top-0 [[data-tabs=bold]_&]:top-0.75" } as const

function ToolbarTab({ value, icon, activeIcon, disabled, className, children }: ToolbarTabProps) {
  const tabs = React.useContext(TabsContext)
  const scrollTop = React.useContext(ShellScrollContext)
  const current = tabs?.value === value
  const motion = useMotion(tabs ? undefined : false)
  const iconProps = current && activeIcon === undefined && React.isValidElement<{ name: string; filled?: boolean; className?: string }>(icon) && icon.type === Icon ? icon.props : null
  const glyph = current && activeIcon !== undefined ? activeIcon : icon
  // In a bar short of room a view folds into its menu as a button does (never a stacked strip, whose views share the
  // bar's width), the current one too: there a choice presses this tab.
  const element = React.useRef<HTMLButtonElement | null>(null)
  const fold = React.useContext(ToolbarFoldContext)
  const folds = fold !== null && tabs?.layout !== "stacked"
  const foldId = React.useId()
  const tool = React.useRef<FoldTool>({ label: children, icon, pressed: undefined, disabled: Boolean(disabled), run: () => element.current?.click(), view: { current } })
  tool.current = { label: children, icon, pressed: undefined, disabled: Boolean(disabled), run: () => element.current?.click(), view: { current } }
  React.useLayoutEffect(() => {
    if (!fold || !folds) return
    return fold(foldId, tool)
  }, [fold, folds, foldId])
  const look = cn(
    // Stacked, under 500px of height (a phone lying down) the word goes beside the icon: the bar stays 44px. Each view
    // has an equal share of the bar, with a narrow margin, as a phone's own tab bar.
    // The icon of a place at the foot is 20px, a step above the 16px of a tool: it is what the thumb aims at, and at
    // 16px over a 12px word a bar of places reads as a row of small tools. Lying down it is a tool's size again.
    tabs?.layout === "stacked" ? "min-w-0 flex-1 flex-col justify-center gap-0.5 px-1 py-1.5 text-2xs [&_svg]:size-5 short:flex-row short:gap-1.5 short:py-0 short:[&_svg]:size-4" : cn("shrink-0 gap-2 px-3", tabs?.size === "sm" ? "text-2xs" : "text-sm"),
  )
  const onSelect = () => {
    if (current) {
      if (tabs?.onReselect) tabs.onReselect(value)
      else tabs?.onValueChange(value)
      if (tabs?.scrollTopOnReselect !== false) scrollTop?.()
      return
    }
    tabs?.onValueChange(value)
  }
  return (
    <button
      ref={element}
      data-slot="toolbar-tab"
      data-place={value}
      data-layout={tabs?.layout === "stacked" ? "stacked" : undefined}
      data-toolbar-nav=""
      data-toolbar-fold={folds ? foldId : undefined}
      data-disabled={disabled ? "" : undefined}
      tabIndex={-1}
      type="button"
      aria-disabled={disabled ? true : undefined}
      aria-current={current ? "page" : undefined}
      onClick={disabled ? (event) => event.preventDefault() : onSelect}
      className={cn(TAB, TAB_BOLD, look, className)}
    >
      {glyph !== undefined && glyph !== null && glyph !== false ? (
        <span data-slot="toolbar-tab-icon" className="inline-flex shrink-0 items-center justify-center">
          {iconProps ? (
            <>
              <span data-tab-glyph="regular" className="inline-flex items-center justify-center">{glyph}</span>
              <span data-tab-glyph="filled" className="inline-flex items-center justify-center">
                <Icon name={iconProps.name} filled className={iconProps.className} />
              </span>
            </>
          ) : (
            glyph
          )}
        </span>
      ) : null}
      {/* As wide when it is the current view as when it is not: the views beside it never move. With an icon, on a
          bar short of room the word gives way (still the view's name for screen readers). Stacked, the view's share
          of the bar sets its width, not its word: a word longer than that share ends in an ellipsis, as on a phone's
          own tab bar, and never spills over the views beside it. */}
      {tabs?.layout === "stacked" ? (
        <span data-slot="toolbar-tab-word" className="max-w-full truncate">
          {children}
        </span>
      ) : icon ? (
        <span data-slot="toolbar-tab-word" className="group-data-[tight]/toolbar:sr-only">
          {steadyLabel(children)}
        </span>
      ) : (
        steadyLabel(children)
      )}
      {tabs && current ? (
        motion ? <motion.Highlight id={tabs.mark} className={cn(MARK, MARK_EDGE[tabs.edge])} /> : <span aria-hidden="true" data-slot="highlight" className={cn(MARK, MARK_EDGE[tabs.edge])} />
      ) : null}
    </button>
  )
}

function ToolbarSeparator({ className }: { className?: string | undefined }) {
  return <div role="separator" aria-orientation="vertical" data-slot="toolbar-separator" className={cn("mx-1 h-4 w-px shrink-0 bg-line data-folded:hidden", className)} />
}

export type ToolbarGroupProps = {
  /** Name of the group for screen readers («View»). */
  "aria-label": string
  className?: string | undefined
  children?: React.ReactNode
}

function ToolbarGroup({ className, children, ...props }: ToolbarGroupProps) {
  return (
    <div role="group" data-slot="toolbar-group" {...props} className={cn("flex shrink-0 items-center gap-0.5 pointer-coarse:gap-2 data-folded:hidden", className)}>
      {children}
    </div>
  )
}

/** The first letter of a name, in capitals: what the mark shows. The same on every machine, whatever its language. */
export function brandInitial(name: string): string {
  const letter = Array.from(name.trim().normalize("NFC")).find((character) => /\p{L}/u.test(character))
  return letter ? (Array.from(letter.toUpperCase())[0] ?? "") : ""
}

export type ToolbarBrandProps = {
  /** The name of the product («Xiox»): shown beside the mark, and the source of its letter. */
  name: string
  /** In place of the letter, the app's own mark (a 16px drawing): the square stays. `false`: the name alone. */
  mark?: React.ReactNode | false
  /**
   * Where the user is, after the name: «Daodan › Settings». One name, or the path to it. On a toolbar under 448px
   * the app's name gives way and the place stays, after the mark.
   */
  page?: string | readonly string[] | undefined
  className?: string | undefined
}

/**
 * The app, at the start of the bar: the mark and the name. In a `TitleBar` both move the window. Under 256px of
 * toolbar, and on a bar whose tools do not fit, the name goes and the mark stays.
 */
function ToolbarBrand({ name, mark, page, className }: ToolbarBrandProps) {
  const drag = React.useContext(TitleBarDragContext)
  const toolbarSize = React.useContext(ToolbarSizeContext)
  const titleBarSize = React.useContext(TitleBarSizeContext)
  const small = toolbarSize === "sm" || titleBarSize === "compact"
  const letter = brandInitial(name)
  const path = page === undefined ? [] : typeof page === "string" ? [page] : page
  return (
    <span data-slot="toolbar-brand" {...drag} className={cn("flex min-w-0 items-center gap-2 px-1", path.length === 0 && "shrink-0", className)}>
      {mark !== false && (mark || letter) ? (
        <span data-slot="toolbar-brand-mark" aria-hidden="true" {...drag} className={cn("flex shrink-0 items-center justify-center bg-primary font-semibold text-primary-foreground", small ? "size-5 rounded-sm text-2xs [&_svg]:size-3.5" : "size-7 rounded-md text-sm [&_svg]:size-4")}>
          {mark ?? letter}
        </span>
      ) : null}
      <span data-slot="toolbar-brand-name" {...drag} className={cn("truncate text-sm font-semibold text-ink", path.length > 0 ? NARROW_GONE : "@max-3xs/toolbar:hidden group-data-[tight]/toolbar:hidden")}>
        {name}
      </span>
      {path.map((place, i) => {
        const last = i === path.length - 1
        return (
          <React.Fragment key={`${i}-${place}`}>
            <ChevronRight aria-hidden="true" {...drag} className={cn("size-3.5 shrink-0 text-ink-mute rtl:-scale-x-100", NARROW_GONE)} />
            <span data-slot="toolbar-brand-page" aria-current={last ? "page" : undefined} {...drag} className={cn("truncate text-sm", last ? "font-medium text-ink" : cn("text-ink-mute", NARROW_GONE))}>
              {place}
            </span>
          </React.Fragment>
        )
      })}
    </span>
  )
}

/** The name of the window or of the place, in the bar: short of room it is cut with an ellipsis, down to 80px. */
function ToolbarTitle({ className, children }: { className?: string | undefined; children?: React.ReactNode }) {
  const drag = React.useContext(TitleBarDragContext)
  return (
    <span data-slot="toolbar-title" {...drag} className={cn("min-w-20 truncate px-1 text-sm font-semibold text-ink @max-3xs/toolbar:hidden", className)}>
      {children}
    </span>
  )
}

/** Empty room that pushes what follows to the end of the bar; in a `TitleBar` it moves the window. */
function ToolbarSpacer({ className }: { className?: string | undefined }) {
  const drag = React.useContext(TitleBarDragContext)
  return <span data-slot="toolbar-spacer" aria-hidden="true" {...drag} className={cn("min-w-2 flex-1 self-stretch group-data-[tight]/toolbar:min-w-0", className)} />
}

export type ToolbarPagerProps = {
  /** Where the open item stands, from 1. */
  position: number
  /** How many items there are. */
  total: number
  /** Opens the item before; the button is disabled on the first. */
  onPrevious: () => void
  /** Opens the item after; the button is disabled on the last. */
  onNext: () => void
  /** The names of the two buttons, for what the app shows («Previous message»). Default: the toolkit's words. */
  previousLabel?: string | undefined
  nextLabel?: string | undefined
  /** The keys that do the same, shown in the hints («↑», «↓»). */
  previousShortcut?: string | undefined
  nextShortcut?: string | undefined
  /** `vertical` (the default): items of a list, one under the other (up and down); `horizontal`: pages side by side. */
  direction?: "vertical" | "horizontal" | undefined
  className?: string | undefined
}

/**
 * Where the open item stands among the others («2 of 6», in the words of the toolkit: `words.toolbar.count`), and
 * the buttons to the one before and the one after. The place is read out when it changes.
 */
function ToolbarPager({ position, total, onPrevious, onNext, previousLabel, nextLabel, previousShortcut, nextShortcut, direction = "vertical", className }: ToolbarPagerProps) {
  const words = useWords().toolbar
  const vertical = direction === "vertical"
  const Before = vertical ? ChevronUp : ChevronLeft
  const After = vertical ? ChevronDown : ChevronRight
  // Pages side by side mirror in a language written from the right; a list does not.
  const mirror = vertical ? undefined : "rtl:-scale-x-100"
  return (
    <span data-slot="toolbar-pager" className={cn("flex shrink-0 items-center gap-0.5", className)}>
      <span data-slot="toolbar-pager-count" aria-live="polite" aria-atomic="true" className="whitespace-nowrap px-1 text-xs text-ink-mute tabular-nums">
        {words.count(position, total)}
      </span>
      <ToolbarButton label={previousLabel ?? words.previous} shortcut={previousShortcut} icon={<Before aria-hidden="true" className={cn("size-4", mirror)} />} disabled={position <= 1} onClick={onPrevious} />
      <ToolbarButton label={nextLabel ?? words.next} shortcut={nextShortcut} icon={<After aria-hidden="true" className={cn("size-4", mirror)} />} disabled={position >= total} onClick={onNext} />
    </span>
  )
}

export type ToolbarSearchProps = {
  /** The name of the search («Search the mail»): of the magnifier, of the field, and its placeholder. */
  label: string
  /** The text searched for. */
  value: string
  onValueChange: (value: string) => void
  /** Open, when the app decides (its own key opens it). Absent: the toolbar keeps the state. */
  open?: boolean | undefined
  defaultOpen?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /**
   * Closed, it is the magnifier alone (`icon`, the default) or a quiet field with its name and its key (`field`), for
   * a bar where the search is the main way in. On a narrow bar the field is the magnifier too.
   */
  closed?: "icon" | "field" | undefined
  /**
   * `outline` (the default): a button that swaps into an outlined `SearchField`. `inset`: an always-mounted recessed
   * toolbar well (respecting the theme's `rounded-md` corners) that expands cleanly on click/focus and collapses when cleared.
   */
  variant?: "outline" | "inset" | undefined
  /** The key the app opens it with («Ctrl K»), shown in the hint. The app binds the key. */
  shortcut?: string | undefined
  /** The placeholder, if it differs from the name. */
  placeholder?: string | undefined
  animated?: boolean | undefined
  /** The search is not there in this view: its place stays, empty and as wide as it is closed, so the tools beside it do not move. */
  absent?: boolean | undefined
  className?: string | undefined
}

const FIELD_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"])

function ToolbarSearch({ label, value, onValueChange, open, defaultOpen = false, onOpenChange, closed = "icon", variant = "outline", shortcut, placeholder, animated, absent = false, className }: ToolbarSearchProps) {
  const small = React.useContext(ToolbarSizeContext) === "sm"
  const [own, setOwn] = React.useState(defaultOpen)
  const asked = open ?? own
  const shown = asked || value !== ""
  const input = React.useRef<HTMLInputElement | null>(null)
  const button = React.useRef<HTMLButtonElement | null>(null)
  const want = React.useRef<"input" | "button" | null>(null)
  const set = (next: boolean) => {
    if (open === undefined) setOwn(next)
    onOpenChange?.(next)
  }
  // Focus follows the box: into the field when it opens from the magnifier, back to the magnifier when Esc closes it.
  React.useEffect(() => {
    if (want.current === "input" && shown) input.current?.focus()
    if (want.current === "button" && !shown) {
      if (button.current && (button.current.checkVisibility?.({ visibilityProperty: true }) ?? true)) button.current.focus()
    }
    want.current = null
  }, [shown])
  // Opened by the app (its key): the field takes the focus as well.
  const first = React.useRef(true)
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (open) input.current?.focus()
  }, [open])
  if (variant === "inset") {
    return (
      <>
        <ToolbarButton
          ref={button}
          data-toolbar-item="search"
          label={label}
          absent={absent}
          shortcut={shortcut}
          animated={animated}
          aria-expanded={false}
          icon={<Icon name="search" />}
          className={shown ? "hidden" : "hidden @max-md/toolbar:inline-flex group-data-[tight]/toolbar:inline-flex"}
          onClick={() => {
            want.current = "input"
            set(true)
          }}
        />
        <div
          data-slot="toolbar-search"
          data-variant="inset"
          data-expandable=""
          data-expanded={shown ? "" : undefined}
          data-no-drag=""
          aria-hidden={absent || undefined}
          inert={absent || undefined}
          className={cn(
            "relative min-w-24 max-w-full shrink",
            small ? "[&_input]:h-(--control-xs)" : "[&_input]:h-(--control-sm)",
            shown ? "w-80" : "w-56 @max-md/toolbar:hidden group-data-[tight]/toolbar:hidden",
            absent && "invisible",
            className,
          )}
          onBlur={(event) => {
            if (value === "" && !event.currentTarget.contains(event.relatedTarget)) set(false)
          }}
        >
          <SearchField
            ref={input}
            variant="inset"
            data-toolbar-nav=""
            aria-label={label}
            placeholder={placeholder ?? label}
            value={value}
            onValueChange={onValueChange}
            onFocus={() => {
              if (!asked) set(true)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation()
                want.current = "button"
                if (value !== "") onValueChange("")
                set(false)
                input.current?.blur()
              } else if (FIELD_KEYS.has(event.key)) {
                // Inside the field the arrows move the caret, not the toolbar's focus.
                event.stopPropagation()
              }
            }}
            className={!shown && shortcut ? "[&_input]:pe-16" : undefined}
          />
          {!shown && shortcut && value === "" ? (
            <span
              data-slot="toolbar-search-shortcut"
              aria-hidden="true"
              className={cn("pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-2xs font-medium text-ink-mute", KEY_CAP)}
            >
              {shortcut}
            </span>
          ) : null}
        </div>
      </>
    )
  }
  if ((absent || !shown) && closed === "field") {
    return (
      <ToolbarButton
        ref={button}
        data-toolbar-item="search"
        label={label}
        absent={absent}
        variant="outline"
        aria-expanded={false}
        icon={<Icon name="search" className="text-ink-mute" />}
        className="justify-start font-normal text-ink-mute @max-md/toolbar:border-transparent @max-md/toolbar:[[data-controls=strong]_&]:border-transparent @md/toolbar:w-48"
        onClick={() => {
          want.current = "input"
          set(true)
        }}
      >
        <span className="flex-1 truncate text-start">{placeholder ?? label}</span>
        {shortcut ? <span data-slot="toolbar-search-shortcut" className={cn("text-2xs font-medium", KEY_CAP)}>{shortcut}</span> : null}
      </ToolbarButton>
    )
  }
  if (absent || !shown) {
    return (
      <ToolbarButton
        ref={button}
        data-toolbar-item="search"
        label={label}
        absent={absent}
        shortcut={shortcut}
        animated={animated}
        aria-expanded={false}
        icon={<Icon name="search" />}
        onClick={() => {
          want.current = "input"
          set(true)
        }}
      />
    )
  }
  return (
    <div
      data-slot="toolbar-search"
      className={cn("w-64 min-w-24 shrink", small ? "[&_input]:h-(--control-xs)" : "[&_input]:h-(--control-sm)", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation()
          want.current = "button"
          if (value !== "") onValueChange("")
          set(false)
        } else if (FIELD_KEYS.has(event.key)) {
          // Inside the field the arrows move the caret, not the toolbar's focus.
          event.stopPropagation()
        }
      }}
      onBlur={(event) => {
        if (value === "" && !event.currentTarget.contains(event.relatedTarget)) set(false)
      }}
    >
      <SearchField ref={input} aria-label={label} placeholder={placeholder ?? label} value={value} onValueChange={onValueChange} />
    </div>
  )
}

export { Toolbar, ToolbarBrand, ToolbarButton, ToolbarGroup, ToolbarPager, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarTab, ToolbarTabs, ToolbarTitle }
