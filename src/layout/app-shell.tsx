// The frame of an app: one layout with seven regions, after Imago's `im-shell`, so every app of the suite is laid out
// alike and an app fills in only the regions it needs.
//
//   ┌ title bar: app · views · toolbar · window buttons ───────┐
//   ├ tabs: the views, when they are not in the bar ───────────┤
//   ├ status: the last result · a summary ────────────────────┤
//   │ sidebar │ content                    │ inspector         │
//   │         ├ actions: the primary one at the end ───────────┤
//   ├─────────┴ footer: service · counts · keys ───────────────┤
//   └ bottom bar: the views, when they are at the foot ────────┘
//
// The frame measures its own width, not the screen's, so a window half-snapped on a wide screen is laid out as the
// narrow window it is. Three steps, Imago's:
// - 1000px or more: the inspector is docked at the end and pushes the content (or, with `inspectorAt="sidebar"`, beside
//   the sidebar, before the content); under it, it covers the end of the content as a panel with no backdrop (the page
//   beside it keeps working); under 620px, with the sidebar a drawer, it is a page that covers the frame, with the way
//   back at the start of its head, and the buttons at the foot of the frame share its width (a phone);
// - 850px or more: the sidebar is whole, or a rail if the user shrank it; from 620px to 850px it is the rail, whatever
//   the user chose; under 620px it is out of the layout and opens as a drawer from a button of the title bar.
// The steps are a recommendation, not a rule: an app with a narrower sidebar or a wider inspector passes its own
// (`steps`), and a step set to 0 never happens (`steps={{ rail: 0, sidebar: 0 }}` keeps the sidebar whole at any width).
// Content and inspector text stay selectable across hosts. Controls and draggable chrome keep the arrow.
// With `desktop`, the frame is the window of a native program:
// - what opens over the window (dialogs, sheets, menus, the command palette) opens under the title bar and not over
//   it, so the window can still be moved, minimized and closed while a dialog is open: the overlays of the frame mount
//   into a layer that starts under the bar.
// The keys and menus of the browser engine are a separate switch, `useDesktopGuard`, since a page in a tab keeps them.
// Two forms, chosen with `frame`, with the same regions and steps:
// - `line` (the default): one surface, the page, with a line between the regions;
// - `sheet` (Xiox's frame, Imago's Smooth look; its glass is a theme's `material`): the title bar and the sidebar sit on the window's
//   ground with no line and no fill of their own, and the work area (status, content, inspector, actions, footer) is
//   one sheet of the page's surface with a line at its top and, where a sidebar lies beside it, at its start, with the
//   large corner there. The ground is the sidebar's surface, so a light sidebar and the ground are one; a theme with a
//   sidebar of its own colours (`data-sidebar="own"`, a dark or solid column) keeps its column on the lanes' surface.
//   Where the sidebar is a drawer (under 620px) the sheet reaches the window's edge and has no corner.
// The top of the sheet frame has two forms, chosen with `top`:
// - `bar` (the default): the title bar across the window, the tabs under it, as in the line frame;
// - `unified`: one row, flush above the sheet. At its start, over the sidebar and as wide, the button that shrinks and
//   widens the sidebar (always at the same place, column or rail; disabled where the width forces the rail), a hairline
//   and the app (`sidebarHead`, not on the rail); under 620px, where the sidebar is a drawer, a button that opens it.
//   Then the tabs (a `DocumentTabs`, which rise from the sheet's top line as one piece with it, so the sheet has no
//   corner under them), the `status` in one line when there are no tabs, room that moves the window, the app's tools and the window's buttons.
//   Short of room the tabs give way first, then the tools (`Toolbar`'s own steps); the window's buttons never leave the window, at any text size. The row is the title bar
//   of the window: as tall, moving the window from its empty parts, clear of the system's own buttons, above the layer
//   of the overlays and first in the F6 round. The frame owns the sidebar's button and its form there
//   (`UnifiedShellContext`): the `Sidebar` keeps no button or head of its own and follows `sidebarCollapsed`.
//   The line frame has no such row: there `unified` is `bar`.
// - `inset` on a line frame: the sidebar runs beside the title bar. The footer spans both columns.
// The `Sidebar` and the `Inspector` read the step from the frame (`useAppShell`), so the app passes them as they are.
// F6 moves the focus to the next region (title bar, sidebar, content, inspector, the notices) and Shift+F6 to the one
// before, round again, skipping a region that is absent, closed or has nothing to focus: always, with nothing for the
// app to write (after Imago's `regions`). The frame answers F6 before anything else does (the notices' own F6 among
// them), so the round is one. In a region the focus goes to the place the user is in (`aria-current`), else to the first
// thing that takes it; the content takes it itself when it holds nothing that does.
// The inspector leaves the rest of the window working, docked and as a panel: a press outside it does not close it (a
// row, a node of a canvas, the search field are still the person's), opening it does not move the focus, and closing it
// gives the focus back only when the focus was in it: to what last had it outside, or to the content when that is gone.
// As a page that covers the frame (a phone) nothing else is in sight: the frame under it is inert while it is open, and
// opening it puts the focus on its way back (or its title), which closing gives back to what opened it.
// Its button closes it, and so does Escape with the focus in it, in both forms (not on a field that holds text or on
// an open list or menu, whose key it is); as a drawer a swipe towards its edge does too. Escape with the focus
// elsewhere is not the inspector's: it goes to what has the focus and to the app's commands.
// Without a way to measure (a server, a test) the frame is the wide one.
// Its height is the host's, never a guess (docs/mobile.md, «Heights and orientation»):
// - it is as tall as what the person sees (`--app-height`, which it keeps up to date itself with `useAppHeight`: the
//   browser's bars, the keyboard, a rotation), and never taller than the box it is put in, so a frame in a box of the
//   app's keeps to the box (in a box taller than the window, `className="h-full"` makes it fill the box); the app adds
//   no `h-dvh`;
// - where it is the whole screen (as tall as what is seen: `data-screen`), it keeps clear of the device's edges (the
//   notch, the status bar, the gesture bar: `env(safe-area-inset-*)`, the foot with its maximum, which does not change
//   while the page scrolls), and it writes how much it keeps at its foot (the actions, the footer, the bottom bar) to
//   `--bottom-bar-room` on the root, so the notices sit above it;
// - under 500px of height (`short:`, a phone lying down) the bottom bar is 44px and its views put the word beside the
//   icon, so the bar does not eat the screen.
import { OptionalDetails, type DisclosureDetails } from "../components/disclosure"
import * as React from "react"
import { useRevealAfterMount } from "../internal/reveal"
import { motionMs } from "../internal/motion"
import { AppShellContext, FrameTintsContext, SIDEBAR_TOGGLE, SIDEBAR_TOGGLE_INSET, ShellBottomBarContext, ShellContentRefContext, ShellResizeContext, ShellScrollContext, ShellTabsContext, UnifiedShellContext, useShellEffectiveMax, type AppShellLayout, type ShellResizeState, type UnifiedShellState } from "../internal/frame"
import { useMotionAllowed } from "../internal/motion"
import { lockDocumentOverscroll } from "../internal/overscroll"
import { slideBesideSidebar, type SidebarSlide } from "../internal/sidebar-slide"
import { ResizeHandle, useResizableWidth } from "../internal/resize-handle"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { useMergedRef } from "../lib/refs"
import { watchHeading } from "../internal/typography"
import { cycleRegions, SURFACES, visible } from "../internal/region-focus"
import { FOCUS_TARGET } from "../internal/focus-target"
import { FOCUS_RING, FOCUS_RING_INSET } from "../lib/focus"
import { useAppHeight, visibleHeight } from "../internal/app-height"
import { BOTTOM_BAR_ROOM_VAR, isBackEscape } from "../internal/overlay"
import { useWords } from "../words"
import { FramePortalContainerProvider, useNoticePortalContainer } from "../internal/portal-container"
import { WritingDirectionProvider } from "../internal/direction"
import { Sheet, SheetContent, SheetTitle } from "../primitives/sheet"
import { Button, QUIET_ICON } from "../primitives/button"
import { Tooltip } from "../primitives/tooltip"
import { TOASTS_ATTR } from "../internal/overlay"
import { TitleBarDragContext, type TitleBarDragProps } from "./title-bar"

// The regions F6 goes through, in order: inside the frame, or (the inspector shown as a drawer, a sheet, and the column
// of notices) in a layer of the page. Docked beside the sidebar (`inspectorAt="sidebar"`), the inspector comes before
// the content, as it is laid out.
type Region = { inside: string; page?: string }
const TITLE_BAR_REGION: Region = { inside: '[data-slot="title-bar"]' }
const SIDEBAR_REGION: Region = { inside: '[data-slot="sidebar"], [data-slot="rail"]' }
const CONTENT_REGION: Region = { inside: '[data-slot="app-shell-content"]' }
const INSPECTOR_REGION: Region = { inside: '[data-slot="inspector"]', page: '[data-inspector-form="drawer"]' }
const NOTICES_REGION: Region = { inside: `[${TOASTS_ATTR}]`, page: `[${TOASTS_ATTR}]` }
const REGIONS: readonly Region[] = [TITLE_BAR_REGION, SIDEBAR_REGION, CONTENT_REGION, INSPECTOR_REGION, NOTICES_REGION]
const REGIONS_INSPECTOR_FIRST: readonly Region[] = [TITLE_BAR_REGION, SIDEBAR_REGION, INSPECTOR_REGION, CONTENT_REGION, NOTICES_REGION]

/** Where the docked inspector stands: at the `end` of the frame, or beside the `sidebar`, before the content. */
const InspectorAtContext = React.createContext<"end" | "sidebar">("end")
const SCROLL_PANES = '[data-slot="nav-pages-page"], [data-slot="sheet-pile-page"], [data-slot="page-body"], [data-slot="panel-body"], [data-slot="scroll-area"], [data-slot="table-container"], [data-slot="virtual-list"]'
// Inside the inspector, an open list, menu or dialog keeps its Escape, and so does the field or button whose list is
// open; a row that is only opened in place (a `Disclosure`, a branch of a tree) does not.
const KEEPS_ESCAPE = `${SURFACES}, [role="combobox"][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]`
// A field that holds text keeps its Escape too: there it empties a search or gives up an edit.
const TEXT_FIELD = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="range"], [type="file"], [type="color"], [type="image"])'
const EDITED = '[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'
// Focus guards at the ends of a layer: the focus passes through them, it is never the person's place.
const GUARD = "[data-focus-guard]"

/** Whether `target` is a field that holds text, or text being edited in place. */
const holdsText = (target: EventTarget | null) =>
  target instanceof Element && (target.closest(EDITED) !== null || (target.matches(TEXT_FIELD) && (target as HTMLInputElement | HTMLTextAreaElement).value !== ""))

/**
 * Whether Escape pressed on `target`, in the inspector `region`, belongs to `target` and not to the inspector. Without
 * `text`, a field that holds text does not keep it (Android Back, which leaves the inspector, not the field).
 */
function keepsEscape(target: EventTarget | null, region: Element | null, text = true): boolean {
  if (!(target instanceof Element)) return false
  if (text && holdsText(target)) return true
  const surface = target.closest(KEEPS_ESCAPE)
  return surface !== null && !(region && surface.contains(region))
}
/** Whether the focus is nowhere: on no element, or on the page itself. */
const nowhere = (doc: Document) => doc.activeElement === null || doc.activeElement === doc.body || doc.activeElement === doc.documentElement

/** The widths, in px of the frame, at which the layout changes: the recommended ones, which an app can replace. */
// The actions at the foot of a frame as narrow as a phone: the buttons share its width, so each is as wide as a thumb
// and the solid one, last, is under it (docs/mobile.md, «Read at the head, act at the foot»). What is not a button
// (a count, a word) keeps its width.
const FOOT_OF_A_PHONE = "py-(--foot-pad) [&>[data-slot=button]]:min-w-0 [&>[data-slot=button]]:flex-1"

export const APP_SHELL_STEPS = { inspector: 1000, sidebar: 850, rail: 620 } as const

export type AppShellSteps = { readonly inspector: number; readonly sidebar: number; readonly rail: number }

export { AppShellContext, type AppShellLayout }

const WIDE: AppShellLayout = { sidebar: "full", inspector: "docked" }

/** The layout for a width of the frame, with the recommended steps or an app's own. */
export function appShellLayout(width: number, steps: AppShellSteps = APP_SHELL_STEPS): AppShellLayout {
  return {
    sidebar: width >= steps.sidebar ? "full" : width >= steps.rail ? "rail" : "drawer",
    inspector: width >= steps.inspector ? "docked" : "drawer",
  }
}


/**
 * The layout of the frame around: an app reads it to show the button that opens the sidebar only where the sidebar is
 * a drawer. Outside an `AppShell` it is the wide layout.
 */
export function useAppShell(): AppShellLayout {
  return React.useContext(AppShellContext) ?? WIDE
}

/** The content of the frame around: where the inspector sends the focus when what had it is gone. */
const ContentContext = React.createContext<{ readonly current: HTMLElement | null } | undefined>(undefined)

/** Covers the frame around (the inspector as a page, on a phone): its parts turn inert until the returned function is called. */
const CoverContext = React.createContext<(() => () => void) | undefined>(undefined)

export type AppShellProps = {
  /** The bar at the top (a `TitleBar`). Not drawn with `top="unified"`: the one top row is the bar. */
  titleBar?: React.ReactNode
  /**
   * Directly under the bar, across the whole window: the views of the app (a `Toolbar` of `ToolbarTabs`), when they are
   * not in the bar. With `top="unified"`: the open documents (a `DocumentTabs`), in the one top row, joined to the sheet.
   */
  tabs?: React.ReactNode
  /** Under the bar: the last result and a summary, one line. With `top="unified"` and no `tabs`, in the one top row, where the tabs would be. */
  status?: React.ReactNode
  /** The navigation (a `Sidebar`). */
  sidebar?: React.ReactNode
  /** The details of what is selected (an `Inspector`). */
  inspector?: React.ReactNode
  /**
   * Where the inspector is docked: at the `end` of the frame (the default), or beside the `sidebar`, between it and the
   * content, so the details open next to the list they were chosen in. With no sidebar beside the work area (none, or
   * one that is a drawer) it is at the end; as a drawer, under the inspector's step, it covers the end of the content.
   */
  inspectorAt?: "end" | "sidebar" | undefined
  /** Under the content: the actions on it (including a contextual SelectionToolbar), the primary one last (R3: one). */
  actions?: React.ReactNode
  /** The foot: the state of the service, counts, the keys that work now. */
  footer?: React.ReactNode
  /**
   * Under everything, across the whole window: a centred NavDock or the places of the app as tabs at the foot (`BottomTabs`, with a
   * `BottomTab` each; a bar that also holds a tool is a `Toolbar`, and the tabs in it `ToolbarTabs` with `edge="top"`
   * and `layout="stacked"`). Where the frame is the whole screen it keeps clear of the gesture bar, and its height
   * (with the actions and the footer above it) is written to `--bottom-bar-room`. A bar that draws nothing takes no
   * room: a component that reads `useAppShell()` and returns null on a wide frame, where the places are in the sidebar.
   */
  bottomBar?: React.ReactNode
  /**
   * The frame is the window of a program. Overlays open under the title bar. Content stays selectable.
   * Leave it off for a page in a browser tab.
   */
  desktop?: boolean | undefined
  /**
   * `line` (the default): one surface with lines between the regions. `sheet`: the title bar and the sidebar on the
   * window's ground, the work area one sheet with a corner, as in Xiox.
   */
  frame?: "line" | "sheet" | undefined
  /**
   * `bar` (the default): the `titleBar` across the window and the `tabs` under it.
   * `inset` on a line frame keeps the bar and tabs beside the sidebar and the footer under the whole window.
   * `unified`: one row shared by the sidebar's head (its button, a hairline, `sidebarHead`) and the work area (`tabs`,
   * or the `status` when there are none, room that moves the window, `topActions`, `windowControls`), flush above the sheet; it is the window's title bar and
   * `titleBar` is not drawn. Only with `frame="sheet"`: the line frame keeps its bar.
   */
  top?: "bar" | "unified" | "inset" | undefined
  /** With `top="unified"`: the app (a `ToolbarBrand`), beside the sidebar's button over the sidebar. Not on the rail. */
  sidebarHead?: React.ReactNode
  /** With `top="unified"`: the sidebar is shrunk to its rail. The frame's button and the `Sidebar` follow it alike. */
  sidebarCollapsed?: boolean | undefined
  /**
   * With `top="unified"`: the button at the start of the row, over the sidebar, asks for this; without it there is no
   * button. Where the frame's width forces the rail (620px to 850px) the button stays in its place, disabled.
   */
  onSidebarCollapsedChange?: ((collapsed: boolean) => void) | undefined
  /** With `top="unified"`, where the sidebar is a drawer (under 620px of frame): a button at the start of the row opens it. */
  onSidebarOpen?: (() => void) | undefined
  /** Allow dragging the sidebar's inner edge to resize it. Forwarded to `Sidebar` when not set on `Sidebar` directly. Default `true`. */
  sidebarResizable?: boolean | undefined
  /** Controlled expanded sidebar width in px (synced with `top="unified"` start cell). `null` resets to default. */
  sidebarWidth?: number | null | undefined
  /** Initial expanded sidebar width in px, or `"auto"` to fit its content between `minSidebarWidth` and `maxSidebarWidth`. Default 256. */
  defaultSidebarWidth?: number | "auto" | undefined
  /** Minimum expanded sidebar width in px. Default 180. */
  minSidebarWidth?: number | undefined
  /** Maximum expanded sidebar width in px. Default 420. */
  maxSidebarWidth?: number | undefined
  /** Called when the sidebar is resized by pointer release, keyboard, or reset (`null`). */
  onSidebarWidthChange?: ((width: number | null) => void) | undefined
  /** Optional `localStorage` key where the sidebar keeps its width when uncontrolled. */
  sidebarStorageKey?: string | undefined
  /** With `top="unified"`: the host's own mark of a drag region, as `TitleBar`'s `dragProps`. */
  dragProps?: TitleBarDragProps | undefined
  /** With `top="unified"`: the window's buttons (`WindowControls`), at the end of the row and flush with its corner. */
  windowControls?: React.ReactNode
  /** With `top="unified"`: the app's tools (a `Toolbar`), at the end of the row before the window's buttons. */
  topActions?: React.ReactNode
  /** The app's own steps, all or some, in place of the recommended ones (`APP_SHELL_STEPS`); 0 switches a step off. */
  steps?: Partial<AppShellSteps> | undefined
  /**
   * What the content lies on. `paper` (the default) is the page: lists, text, forms. `quiet` is the sunken ground under
   * a feed of cards (a `Card` for each thing, one under the other): the raised cards stand out from it by their fill,
   * not only by their shadow, which is what tells them apart on a phone in daylight. On the quiet ground stand cards and
   * the headings between them; a control with a sunken track of its own goes in a card or in a bar.
   */
  ground?: "paper" | "quiet" | undefined
  /** The name of the content for screen readers, and where the skip link goes. */
  contentLabel: string
  className?: string | undefined
  /** The content: what the app is for. It scrolls by itself. */
  children?: React.ReactNode
}

const STRIP = "flex shrink-0 items-center gap-3 px-4 text-2xs text-ink-mute"
// Under a theme that asks for a tall status strip (`ThemeDef.statusStrip: 'tall'`, `data-status-strip="tall"` on the
// root): 40px, so a 20px badge sits in its middle with room around it; 44px with a finger, as every dense control.
const STATUS_TALL = "[[data-status-strip=tall]_&]:min-h-10 [[data-status-strip=tall]_&]:pointer-coarse:min-h-11"
// Under the same choice the strip speaks at the size of the body (14px) in place of a label's 12px. The footer has the
// strip's text style (`STRIP`), so it takes the same size; its height stays its own.
const STRIP_BODY_TEXT = "[[data-status-strip=tall]_&]:text-sm"

// The one top row (`top="unified"`). Its start cell is as wide as the sidebar under it (the column, or the rail of one
// row and the sidebar's 8px on each side), and never narrower than the system's buttons (`--titlebar-start`) and the
// sidebar's button with 16px of room beside it, which the button's place (`TOP_START_INSET`, 8px to 16px) never passes:
// the button always fits, at every density and with a finger (`--control-xs` and `--row-height` are 44px then). On a
// Mac the cell widens over the rail rather than the button reaching the traffic lights.
// design-check-ignore-next-line dimension-value: the sidebar's column (`--sidebar-width`, default 16rem), or the system's buttons and the sidebar's button with 16px of room
const TOP_START_COLUMN = "w-[max(var(--sidebar-width,16rem),calc(var(--titlebar-start,0px)_+_var(--control-xs)_+_1rem))]"
// design-check-ignore-next-line dimension-value: the sidebar's rail (one row and 8px on each side), or the system's buttons and the sidebar's button with 16px of room
const TOP_START_RAIL = "w-[max(calc(var(--row-height)_+_1rem),calc(var(--titlebar-start,0px)_+_var(--control-xs)_+_1rem))]"
// The button's place, after the system's buttons and the same in the column and on the rail (R14): the sidebar's own
// (`SIDEBAR_TOGGLE_INSET`, src/internal/frame.ts), over the middle of the rail's icons, never less than 8px from the
// system's buttons nor more than 16px, so with the cell's least width above it always fits. A `Sidebar
// toggle="head-start"` puts its button at the same place.
// design-check-ignore-next-line dimension-value: the system's buttons, then the sidebar's place of its button
const TOP_START_INSET = cn(SIDEBAR_TOGGLE_INSET, "ps-[calc(var(--titlebar-start,0px)_+_var(--sidebar-toggle-inset))]")
/** The unified row's tabs or status: they give their room before the tools beside them lose any of theirs. */
const TOP_GIVES = "shrink-[99999]"
// On a sidebar of its own colours (`data-sidebar="own"`, a dark or solid column) the start cell is the top of that column,
// and what the app puts in it reads in the column's inks, as the sidebar's own rows do: there the page's ink is the
// sidebar's ink and its muted ink the sidebar's muted ink, so a `ToolbarBrand` (its name, the place and the steps before
// it) needs nothing of its own. Elsewhere (the shared sidebar, a `TitleBar`) nothing changes.
const TOP_START_OWN = cn(
  "in-data-[sidebar=own]:bg-sidebar-paper in-data-[sidebar=own]:text-sidebar-ink",
  "in-data-[sidebar=own]:[--color-ink:var(--color-sidebar-ink)] in-data-[sidebar=own]:[--color-ink-soft:var(--color-sidebar-ink)] in-data-[sidebar=own]:[--color-ink-mute:var(--color-sidebar-mute)] in-data-[sidebar=own]:[--color-ring:var(--color-sidebar-accent)]",
)
/** Outside the one top row: the sidebar keeps its own button and head, and a strip of tabs its own look. */
const NOT_UNIFIED: UnifiedShellState = { unifiedTop: false, collapsed: false, attachedTabs: false }

/** Re-applies inert coverage to newly added siblings only while at least one full-screen inspector cover is active. */
function CoverWatcher({ apply }: { apply: () => void }) {
  React.useLayoutEffect(apply)
  return null
}

function AppShell({ titleBar, tabs, status, sidebar, inspector, inspectorAt = "end", actions, footer, bottomBar, desktop = false, frame = "line", top = "bar", sidebarHead, sidebarCollapsed, onSidebarCollapsedChange, onSidebarOpen, sidebarResizable, sidebarWidth, defaultSidebarWidth, minSidebarWidth, maxSidebarWidth, onSidebarWidthChange, sidebarStorageKey, dragProps, windowControls, topActions, steps, ground = "paper", contentLabel, className, children }: AppShellProps) {
  const words = useWords()
  const root = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLElement>(null)
  // An embedded shell keeps its own scroll and skip target inside the document's single main landmark.
  const Content = React.useContext(ContentContext) ? "section" : "main"
  const [layout, setLayout] = React.useState<AppShellLayout>(WIDE)
  const navFocus = React.useRef<HTMLElement | null>(null)
  React.useLayoutEffect(() => {
    const before = navFocus.current
    const frame = root.current
    if (!before || !frame) return
    // ThemeShell mounts the replacement in the same commit cycle, after it reads this shell's new width.
    queueMicrotask(() => {
      if (before.isConnected || !frame.isConnected || frame.ownerDocument.activeElement !== frame.ownerDocument.body) return
      navFocus.current = null
      const place = before.dataset.place
      const name = before.querySelector('[data-slot="nav-item-label"]')?.textContent
      const options = frame.querySelectorAll<HTMLElement>(
        '[data-slot="sidebar"] [data-slot="nav-item"], [data-slot="rail-nav"] [data-slot="nav-item"], [data-slot="bottom-tabs"] [data-place], [data-slot="sidebar"] input[type="search"], [data-slot="sidebar-search-trigger"], [data-slot="sidebar"] [data-slot="workspace-switcher"], [data-slot="rail-header"] [data-slot="workspace-switcher"], [data-sidebar-trigger], [data-slot="sidebar-toggle"], [data-slot="sidebar-collapse"]',
      )
      const rows = Array.from(options).filter(row => row.closest('[data-slot="app-shell"]') === frame &&
        !row.closest('[hidden], [inert], :disabled, [aria-disabled="true"]') && row.getClientRects().length)
      const same = rows.filter(row => place !== undefined ? row.dataset.place === place
        : name ? !row.dataset.place && row.querySelector('[data-slot="nav-item-label"]')?.textContent === name
        : before.hasAttribute("data-sidebar-trigger") ? row.matches('[data-slot="sidebar-toggle"], [data-slot="sidebar-collapse"]')
        : before.dataset.slot === "workspace-switcher" ? row.dataset.slot === "workspace-switcher"
        : before.matches('input[type="search"], [data-slot="sidebar-search-trigger"]') && row.matches('input[type="search"], [data-slot="sidebar-search-trigger"]'))
      const next = (same.length === 1 ? same[0] : null) ?? rows.find(row => row.hasAttribute("data-sidebar-trigger"))
        ?? rows.find(row => row.getAttribute("aria-current") === "page")
      next?.focus()
    })
  }, [layout.sidebar])
  const shellWidthRef = React.useRef(0)
  const widthListeners = React.useRef(new Set<() => void>())
  const getShellWidth = React.useCallback(() => shellWidthRef.current, [])
  const subscribeShellWidth = React.useCallback((listener: () => void) => {
    widthListeners.current.add(listener)
    return () => {
      widthListeners.current.delete(listener)
    }
  }, [])
  const inspectorStep = steps?.inspector ?? APP_SHELL_STEPS.inspector
  const sidebarStep = steps?.sidebar ?? APP_SHELL_STEPS.sidebar
  const railStep = steps?.rail ?? APP_SHELL_STEPS.rail
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    const read = (width: number) => {
      // A frame not laid out yet measures nothing: the wide layout stays.
      if (width <= 0) return
      if (shellWidthRef.current !== width) {
        shellWidthRef.current = width
        widthListeners.current.forEach((listener) => listener())
      }
      const next = appShellLayout(width, { inspector: inspectorStep, sidebar: sidebarStep, rail: railStep })
      setLayout((now) => (now.sidebar === next.sidebar && now.inspector === next.inspector ? now : next))
    }
    read(el.getBoundingClientRect().width)
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) read(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [inspectorStep, sidebarStep, railStep])
  useAppHeight()
  React.useLayoutEffect(() => {
    if (!desktop || !root.current) return
    return lockDocumentOverscroll(root.current.ownerDocument, "both")
  }, [desktop])
  // What the frame keeps at its foot, under the content: the actions, the footer, the bottom bar.
  const actionsBox = React.useRef<HTMLDivElement>(null)
  const footerBox = React.useRef<HTMLElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const hasBar = Boolean(bottomBar)
  const hasActions = Boolean(actions)
  const hasFooter = Boolean(footer)
  // Is the frame the whole screen (or filling its notice portal host)? Then it writes its foot room to
  // `--bottom-bar-room` on that target, so notices sit above it; a loose preview box writes nothing.
  const noticeContainer = useNoticePortalContainer()
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el || typeof ResizeObserver === "undefined") return
    const doc = el.ownerDocument
    const view = doc.defaultView
    const html = doc.documentElement
    const foot = [actionsBox.current, footerBox.current, bar.current]
    let wroteOn: HTMLElement | null = null
    let releaseOverscroll: (() => void) | null = null
    const clear = () => {
      if (!wroteOn) return
      wroteOn.style.removeProperty(BOTTOM_BAR_ROOM_VAR)
      wroteOn = null
    }
    const read = () => {
      const rect = el.getBoundingClientRect()
      const winHeight = view && view !== window ? (view.visualViewport?.height ?? view.innerHeight) : visibleHeight()
      const whole = Math.abs(rect.height - winHeight) <= 1
      // A floating bar (`PillBar`) right under the content: what scrolls under it fades out before it (`motion.css`).
      const main = content.current
      const floats = !hasActions && !hasFooter && bar.current?.firstElementChild?.getAttribute("data-slot") === "pill-bar"
      if (main && main.hasAttribute("data-foot-fade") !== floats) main.toggleAttribute("data-foot-fade", floats)
      el.toggleAttribute("data-screen", whole)
      bar.current?.toggleAttribute("data-screen", whole)
      if (whole && !releaseOverscroll) {
        releaseOverscroll = lockDocumentOverscroll(doc, "both")
      } else if (!whole && releaseOverscroll) {
        releaseOverscroll()
        releaseOverscroll = null
      }
      const hosted = noticeContainer !== undefined && noticeContainer.isConnected && Math.abs(rect.height - noticeContainer.getBoundingClientRect().height) <= 1
      const target = hosted ? noticeContainer : whole ? html : null
      const room = target ? foot.reduce((sum, part) => sum + (part?.offsetHeight ?? 0), 0) : 0
      if (target && room > 0) {
        if (wroteOn && wroteOn !== target) clear()
        target.style.setProperty(BOTTOM_BAR_ROOM_VAR, `${room}px`)
        wroteOn = target
      } else {
        clear()
      }
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    if (noticeContainer) observer.observe(noticeContainer)
    for (const part of foot) if (part) observer.observe(part)
    return () => {
      observer.disconnect()
      releaseOverscroll?.()
      clear()
    }
  }, [hasBar, hasActions, hasFooter, noticeContainer])
  const id = React.useId()
  // The order of the regions, the frame's as it is now drawn (set below, once the layout is known).
  const regionOrder = React.useRef(REGIONS)
  // F6 and Shift+F6, from wherever the focus is in the frame (or nowhere): the next region that has something to focus.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const doc = el.ownerDocument
    // A region of this frame, not of a frame inside its content (a sample, a preview).
    const own = (region: Element) => region.closest('[data-slot="app-shell"]') === el
    const listen = (event: KeyboardEvent) => {
      if (event.key !== "F6" || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
      const found = regionOrder.current.flatMap<HTMLElement | null>(({ inside, page }) => {
        const region = Array.from(el.querySelectorAll<HTMLElement>(inside)).find(own) ?? (page ? doc.querySelector<HTMLElement>(page) : null)
        if (region && inside === CONTENT_REGION.inside) {
          const panes = Array.from(region.querySelectorAll<HTMLElement>('[data-slot="multi-pane-column"]')).filter((pane) => own(pane) && visible(pane))
          if (panes.length > 0) {
            // Inline examples must not displace the rest of the page from the round.
            return region.firstElementChild?.matches('[data-slot="multi-pane"]') ? panes : [region, ...panes]
          }
        }
        return [region]
      })
      const active = doc.activeElement
      const nowhere = active === null || active === doc.body || active === doc.documentElement
      // With the focus nowhere, the outermost frame answers; with it somewhere, the frame it is in (or one of its
      // regions in a layer of the page); an open surface that is not a region keeps F6.
      if (nowhere ? el.parentElement?.closest('[data-slot="app-shell"]') : !(active.closest('[data-slot="app-shell"]') === el || found.some((region) => region?.contains(active)))) return
      if (!nowhere && active.closest(SURFACES) && !found.some((region) => region?.contains(active))) return
      cycleRegions(found, doc, event)
    }
    doc.addEventListener("keydown", listen, { capture: true })
    return () => doc.removeEventListener("keydown", listen, { capture: true })
  }, [])
  // While the inspector covers the frame (a page on a phone), what lies under it takes neither the focus nor a press:
  // every part of the frame is inert, all but the layer the overlays open in. Set and taken back on the elements
  // themselves, at once, so the focus can go back to the page in the same commit that closes the inspector; parts drawn
  // anew while it covers are made inert after each render.
  const covers = React.useRef(0)
  const covered = React.useRef(new Set<Element>())
  const [covering, setCovering] = React.useState(false)
  const applyCover = React.useCallback(() => {
    const el = root.current
    if (!el || covers.current === 0) return
    const below = el.querySelector(':scope > [data-slot="app-shell-below"]')
    for (const part of [...Array.from(el.children), ...(below ? Array.from(below.children) : [])]) {
      if (part === below || part.matches('[data-slot="app-shell-overlays"]') || part.hasAttribute("inert")) continue
      part.setAttribute("inert", "")
      covered.current.add(part)
    }
  }, [])
  const cover = React.useCallback(() => {
    covers.current += 1
    if (covers.current === 1) setCovering(true)
    applyCover()
    let released = false
    return () => {
      if (released) return
      released = true
      covers.current -= 1
      if (covers.current > 0) return
      setCovering(false)
      for (const part of covered.current) part.removeAttribute("inert")
      covered.current.clear()
    }
  }, [applyCover])
  const [overlays, setOverlays] = React.useState<HTMLDivElement | null>(null)
  const sheet = frame === "sheet"
  // The sheet has its corner and its start edge only where a sidebar lies beside it.
  const beside = Boolean(sidebar) && layout.sidebar !== "drawer"
  // Docked beside the sidebar only where one lies beside the work area; a drawer stays over the end of the content.
  const inspectorFirst = inspectorAt === "sidebar" && beside && layout.inspector === "docked"
  regionOrder.current = inspectorFirst ? REGIONS_INSPECTOR_FIRST : REGIONS
  // The one top row, in the sheet frame only: the line frame has no ground for it to sit on, and keeps its bar.
  const unified = sheet && top === "unified"
  const inset = !sheet && top === "inset"
  const collapsed = Boolean(sidebarCollapsed)
  // The sidebar's form as the row draws it, read in the same render as the `Sidebar` reads it: the rail where the user
  // shrank it or where the width forces it.
  const rail = collapsed || layout.sidebar === "rail"
  // Over a drawer, the button that opens it stands before the tabs.
  const opens = unified && Boolean(sidebar) && layout.sidebar === "drawer" && onSidebarOpen !== undefined
  // What the row shares with the sidebar under it and with its own tabs; everything else in the frame (the content, a
  // frame drawn inside it) is outside the row. The tabs start where the sheet does (beside the sidebar, or across a sheet
  // as wide as the frame) unless the drawer's button stands before them.
  const shared = React.useMemo<UnifiedShellState>(
    () => (unified ? { unifiedTop: true, collapsed, onCollapsedChange: onSidebarCollapsedChange, attachedTabs: true, flushStart: !opens } : NOT_UNIFIED),
    [unified, collapsed, onSidebarCollapsedChange, opens],
  )
  // The row's start: over a sidebar beside the sheet, the sidebar's button (disabled where the width forces the rail),
  // a hairline and the app; over a drawer, the button that opens it.
  const toggle = unified && beside && onSidebarCollapsedChange ? (
    <Tooltip label={rail ? words.sidebar.expand : words.sidebar.collapse}>
      <button
        type="button"
        data-slot="sidebar-toggle"
        aria-label={rail ? words.sidebar.expand : words.sidebar.collapse}
        aria-expanded={!rail}
        disabled={layout.sidebar === "rail"}
        onClick={() => onSidebarCollapsedChange(!collapsed)}
        // The sidebar's own button (`SIDEBAR_TOGGLE`, as sidebar.tsx draws it), on the sidebar's surface.
        className={SIDEBAR_TOGGLE}
      >
        <Icon name={rail ? "sidebarOpen" : "sidebarClose"} className="size-4" />
      </button>
    </Tooltip>
  ) : null
  const head = sidebarHead && !rail ? sidebarHead : null
  const opener = opens && onSidebarOpen ? (
    <Tooltip label={words.sidebar.open}>
      <Button variant="ghost" size="icon-sm" data-slot="sidebar-drawer-open" data-sidebar-trigger="" aria-label={words.sidebar.open} onClick={onSidebarOpen} className="ms-2 me-1 shrink-0 self-center">
        <Icon name="sidebarOpen" />
      </Button>
    </Tooltip>
  ) : null
  // The sidebar's width goes on the one cell that reads it (the row's start), never on the frame's root: a custom
  // property written there styles every element of the app again, at each shrink, widen and step of a resize.
  const topStart = React.useRef<HTMLDivElement | null>(null)
  const topStartWidth = React.useRef<string | null>(null)
  const writeTopStartWidth = React.useCallback(() => {
    const el = topStart.current
    if (!el) return
    const width = topStartWidth.current
    if (el.style.getPropertyValue("--sidebar-width") === (width ?? "")) return
    if (width === null) el.style.removeProperty("--sidebar-width")
    else el.style.setProperty("--sidebar-width", width)
  }, [])
  const setTopStart = React.useCallback((el: HTMLDivElement | null) => {
    topStart.current = el
    writeTopStartWidth()
  }, [writeTopStartWidth])
  const syncSidebarWidth = React.useCallback((width: number | null) => {
    topStartWidth.current = width === null ? null : `${Math.round(width)}px`
    writeTopStartWidth()
  }, [writeTopStartWidth])
  // A sidebar that shrinks or widens takes its width at once; the work area slides to its place (sidebar-slide.ts).
  const work = React.useRef<HTMLDivElement>(null)
  const sliding = React.useRef<SidebarSlide | null>(null)
  const slideSidebar = React.useCallback((sidebar: HTMLElement, from: number, to: number) => {
    const carried = sliding.current?.stop() ?? 0
    sliding.current = work.current ? slideBesideSidebar(work.current, sidebar, from - to, carried, () => { sliding.current = null }) : null
  }, [])
  React.useEffect(() => () => { sliding.current?.stop() }, [])
  const frameTints = React.useContext(FrameTintsContext)
  const sidebarTint = React.isValidElement<{ tint?: ComponentTint }>(sidebar) ? sidebar.props.tint : undefined
  const band = unified ? (
    // The window's title bar (theme.css: its height, the drag, the room for the system's buttons): one bar, not the
    // app's `titleBar` too. No stacking of its own and nothing that clips: the tabs lie 1px over the sheet's top line,
    // above it (`DocumentTabs` attached is `relative z-10`, and the layer under the bar is positioned with no z-index),
    // and under the overlays' layer.
    <header
      data-slot="title-bar"
      {...tintAttrs(frameTints?.titleBar, { region: "titleBar" })}
      data-unified=""
      data-window-controls={windowControls ? "" : undefined}
      {...dragProps}
      className="flex shrink-0 cursor-default items-stretch text-ink select-none"
    >
      <TitleBarDragContext.Provider value={dragProps}>
        <UnifiedShellContext.Provider value={shared}>
          {beside ? (
            <div
              ref={setTopStart}
              data-slot="app-shell-top-start"
              {...dragProps}
              {...tintAttrs(sidebarTint, { region: "sidebar" })}
              // On a sidebar of its own colours or regional tint the cell is the top of its column; on the shared one, the ground.
              className={cn("flex shrink-0 items-center gap-2", TOP_START_OWN, TOP_START_INSET, rail ? TOP_START_RAIL : TOP_START_COLUMN)}
            >
              {toggle}
              {head ? (
                <>
                  {toggle ? <span data-slot="app-shell-top-divider" aria-hidden="true" className="h-4 w-px shrink-0 bg-ink/15" /> : null}
                  <div data-slot="app-shell-top-head" {...dragProps} className="flex min-w-0 flex-1 items-center pe-2">
                    {head}
                  </div>
                </>
              ) : null}
            </div>
          ) : null}
          {/* The work area's part, over the sheet: with no cell before it, it keeps clear of the system's buttons itself.
              The tabs reach its foot, onto the sheet's top line; the window's buttons reach its corner and stay whole:
              the tabs or the status give way first (`TOP_GIVES`), then the app's tools. */}
          <div data-slot="app-shell-top-work" {...dragProps} className={cn("flex min-w-0 flex-1 items-end self-stretch", !beside && "ps-(--titlebar-start)")}>
            {opener}
            {tabs ? (
              <div data-slot="app-shell-top-tabs" className={cn("flex min-w-0", TOP_GIVES)}>
                {tabs}
              </div>
            ) : null}
            {status && !tabs ? (
              <div data-slot="app-shell-top-status" role="status" {...dragProps} className={cn("flex min-w-0 items-center gap-2 self-center overflow-hidden px-3 text-2xs whitespace-nowrap text-ink-mute", TOP_GIVES, STRIP_BODY_TEXT)}>
                {status}
              </div>
            ) : null}
            <div data-slot="app-shell-top-drag" aria-hidden="true" {...dragProps} className="min-w-2 flex-1 self-stretch" />
            {topActions ? (
              <div data-slot="app-shell-top-actions" {...dragProps} className={cn("flex min-w-0 items-center gap-1 self-center", windowControls ? "me-2" : null)}>
                {topActions}
              </div>
            ) : null}
            {windowControls}
          </div>
        </UnifiedShellContext.Provider>
      </TitleBarDragContext.Provider>
    </header>
  ) : null
  const viewTabs = tabs && !unified ? (
    <nav data-slot="app-shell-tabs" aria-label={words.shell.views} className={cn("flex min-h-(--control-md) shrink-0 items-stretch px-2 select-none", !sheet && "border-b border-line")}>
      <ShellTabsContext.Provider value={true}>{tabs}</ShellTabsContext.Provider>
    </nav>
  ) : null
  const foot = footer ? (
    <footer ref={footerBox} data-slot="app-shell-footer" {...tintAttrs(frameTints?.statusBar, { region: "statusBar" })} className={cn(STRIP, "border-t border-line", inset ? "min-h-7 bg-paper-2" : "min-h-(--control-xs)", STRIP_BODY_TEXT)}>
      {footer}
    </footer>
  ) : null
  const below = (
    <>
      {!inset && viewTabs}
      <div data-slot="app-shell-body" className="flex min-h-0 flex-1">
        <UnifiedShellContext.Provider value={shared}>{sidebar}</UnifiedShellContext.Provider>
        <div
          ref={work}
          data-slot="app-shell-work"
          data-sheet={sheet ? (beside ? "beside" : "alone") : undefined}
          // Under the tabs of the one top row the corner is square: the sheet's start edge drops straight under the
          // strip, whichever tab is chosen or scrolled into view.
          className={cn("flex min-w-0 flex-1 flex-col", sheet && "overflow-hidden border-t border-line bg-paper", sheet && beside && "border-s", sheet && beside && !(unified && tabs) && "rounded-ss-lg")}
        >
          {inset && titleBar}
          {inset && viewTabs}
          {status && !(unified && !tabs) ? (
            <div data-slot="app-shell-status" role="status" className={cn(STRIP, "min-h-(--control-sm)", STATUS_TALL, STRIP_BODY_TEXT, !sheet && "border-b border-line")}>
              {status}
            </div>
          ) : null}
          {/* Beside the sidebar the inspector comes first, in the order it is read in; keyed, so it moves without being
              drawn anew. Its slide from the start is kept off the sidebar. */}
          <div data-slot="app-shell-columns" className={cn("flex min-h-0 flex-1", inspectorFirst && "overflow-hidden")}>
            <InspectorAtContext.Provider value={inspectorFirst ? "sidebar" : "end"}>
              {inspectorFirst ? <React.Fragment key="inspector">{inspector}</React.Fragment> : null}
              <Content key="content" ref={content} id={id} tabIndex={-1} aria-label={contentLabel} data-slot="app-shell-content" data-ground={ground === "quiet" ? "quiet" : undefined} className={cn("relative min-w-0 flex-1 overflow-y-auto overscroll-held scroll-py-1", FOCUS_TARGET, ground === "quiet" && "bg-paper-2 [--ground-here:var(--color-paper-2)]")}>
                {children}
              </Content>
              {inspectorFirst ? null : <React.Fragment key="inspector">{inspector}</React.Fragment>}
            </InspectorAtContext.Provider>
          </div>
          {actions ? (
            <div ref={actionsBox} data-slot="app-shell-actions" className={cn("flex shrink-0 items-center justify-end gap-2 border-t border-line px-4 py-2 empty:hidden", layout.sidebar === "drawer" && FOOT_OF_A_PHONE)}>
              {actions}
            </div>
          ) : null}
          {!inset && foot}
        </div>
      </div>
      {inset && foot}
      {bottomBar ? (
        <div ref={bar} data-slot="app-shell-bottom" className="relative z-10 flex min-h-12 shrink-0 items-stretch border-t border-line px-2 select-none empty:hidden short:min-h-11 data-screen:pb-(--safe-area-max-inset-bottom)">
          <ShellBottomBarContext.Provider value>{bottomBar}</ShellBottomBarContext.Provider>
        </div>
      ) : null}
    </>
  )
  const regions = (
    <>
      {unified ? band : !inset && titleBar}
      <div data-slot="app-shell-below" className="relative flex min-h-0 flex-1 flex-col">
        {below}
        {desktop ? <div ref={setOverlays} data-slot="app-shell-overlays" className={cn("pointer-events-none absolute inset-0", inset && titleBar && "top-(--titlebar-height)")} /> : null}
      </div>
    </>
  )
  const resizeState = React.useMemo<ShellResizeState>(
    () => ({
      getShellWidth,
      subscribeShellWidth,
      sidebar: {
        resizable: sidebarResizable,
        width: sidebarWidth,
        defaultWidth: defaultSidebarWidth,
        minWidth: minSidebarWidth,
        maxWidth: maxSidebarWidth,
        onWidthChange: onSidebarWidthChange,
        storageKey: sidebarStorageKey,
      },
      syncSidebarWidth,
      slideSidebar,
    }),
    [getShellWidth, subscribeShellWidth, sidebarResizable, sidebarWidth, defaultSidebarWidth, minSidebarWidth, maxSidebarWidth, onSidebarWidthChange, sidebarStorageKey, syncSidebarWidth, slideSidebar],
  )
  const scrollMotion = useMotionAllowed()
  const scrollContentToTop = React.useCallback(() => {
    const main = content.current
    if (!main) return
    const behavior: ScrollBehavior = scrollMotion ? "smooth" : "instant"
    let target = main
    let deepest = 0
    for (const pane of main.querySelectorAll<HTMLElement>(SCROLL_PANES)) {
      if (pane.scrollTop <= 0 || !visible(pane)) continue
      let depth = 0
      for (let parent: HTMLElement | null = pane; parent && parent !== main; parent = parent.parentElement) depth += 1
      if (depth <= deepest) continue
      target = pane
      deepest = depth
    }
    if (typeof target.scrollTo === "function") target.scrollTo({ top: 0, behavior })
    else target.scrollTop = 0
  }, [scrollMotion])
  return (
    // The page's direction for every Ark-based part the frame holds, those that open over it among them.
    <WritingDirectionProvider>
    <AppShellContext.Provider value={layout}>
      <ShellResizeContext.Provider value={resizeState}>
      <ShellScrollContext.Provider value={scrollContentToTop}>
      <ShellContentRefContext.Provider value={content}>
      <ContentContext.Provider value={content}>
      <CoverContext.Provider value={cover}>
      {/* Outside the row and the sidebar (the content, a frame drawn inside it) nothing is in the one top row. */}
      <UnifiedShellContext.Provider value={NOT_UNIFIED}>
      <div
        ref={root}
        data-slot="app-shell"
        onFocusCapture={(event) => {
          const el = event.target
          const owner = el.closest('[data-slot="app-shell"]')
          navFocus.current = (!owner || owner === event.currentTarget) && el.closest('[data-slot="sidebar"], [data-slot="drawer"], [data-slot="bottom-tabs"], [data-slot="rail"], [data-sidebar-trigger]') ? el : null
        }}
        onBlurCapture={(event) => {
          const el = event.target
          if (navFocus.current === el) queueMicrotask(() => {
            if (el.isConnected && navFocus.current === el && !el.matches(":focus")) navFocus.current = null
          })
        }}
        data-frame={frame}
        data-top={inset ? "inset" : unified ? "unified" : "bar"}
        data-desktop={desktop ? "" : undefined}
        data-sidebar={layout.sidebar}
        data-inspector={layout.inspector}
        className={cn(
          // `overflow-clip` keeps positioned descendants inside the frame without making the frame itself a scroll container.
          // Left/right safe-area insets are physical screen edges applied in `theme.css` (`[data-slot="app-shell"][data-screen]`).
          "relative flex h-(--app-height) max-h-full min-h-0 w-full flex-col overflow-clip text-ink",
          "data-screen:pt-(--safe-area-inset-top)",
          // With a bottom bar the bar keeps clear of the gesture bar, with its own fill under it.
          !hasBar && "data-screen:pb-(--safe-area-max-inset-bottom)",
          sheet ? "bg-sidebar-paper in-data-[sidebar=own]:bg-paper-2" : "bg-paper",
          className,
        )}
      >
        {/* A link for what it is, but a move of the focus for what it does: an app that keeps its place in the address
            (after the `#`) would read the link's own address as a place of its own and leave the content. */}
        <a
          href={`#${id}`}
          data-slot="app-shell-skip"
          onClick={(event) => {
            const main = content.current
            if (!main) return
            event.preventDefault()
            main.focus()
          }}
          className={cn("sr-only top-2 start-2 z-50 rounded-md bg-popover px-3 py-2 text-sm font-medium text-ink shadow-lg focus:not-sr-only focus:absolute", FOCUS_RING)}
        >
          {words.shell.skip}
        </a>
        {/* The provider is there from the first render, with or without its layer: the frame is never mounted twice. */}
        {desktop ? <FramePortalContainerProvider container={overlays}>{regions}</FramePortalContainerProvider> : regions}
        {covering ? <CoverWatcher apply={applyCover} /> : null}
      </div>
      </UnifiedShellContext.Provider>
      </CoverContext.Provider>
      </ContentContext.Provider>
      </ShellContentRefContext.Provider>
      </ShellScrollContext.Provider>
      </ShellResizeContext.Provider>
    </AppShellContext.Provider>
    </WritingDirectionProvider>
  )
}

/** How long a closing inspector keeps what it showed: the time of its slide (the sheet's and the docked column's, 200ms) and a frame more. */
const LEAVE_MS = 240
const INSPECTOR_DEFAULT_WIDTH = 300
const INSPECTOR_MIN_WIDTH = 240
const INSPECTOR_MAX_WIDTH = 520
const SHELL_MIN_CONTENT = 240

export type InspectorProps = {
  /** Optional secondary information. Keep the primary task and any recovery action visible. */
  details?: DisclosureDetails | undefined
  /** What it shows («Details»): its heading and its name for screen readers. */
  title: string
  open: boolean
  /**
   * With it, a button in the heading closes the inspector, and so does Escape pressed with the focus in it (not on a
   * field that holds text, nor on an open list or menu); as a drawer a swipe towards its edge does too, and Android
   * Back with the focus in it, from a field that holds text too. A press outside it never closes it, and Escape with
   * the focus elsewhere is left to the app (a command on Escape).
   */
  onOpenChange?: ((open: boolean) => void) | undefined
  /** Under the body, always in sight: the actions on what is selected. */
  footer?: React.ReactNode
  /** Allow dragging the docked inspector's inner edge (or using arrow keys on it) to resize it. Default `true`. */
  resizable?: boolean | undefined
  /** Controlled width of the docked inspector in px; `null` uses `defaultWidth`. */
  width?: number | null | undefined
  /** Initial width of the docked inspector in px, or `"auto"` to fit its content between `minWidth` and `maxWidth`. Restored on double click. Default 300. */
  defaultWidth?: number | "auto" | undefined
  /** Minimum width of the docked inspector in px. Default 240. */
  minWidth?: number | undefined
  /** Maximum width of the docked inspector in px. Default 520. */
  maxWidth?: number | undefined
  /** Called once when a drag finishes, on keyboard resize, or with `null` on double-click reset. */
  onWidthChange?: ((width: number | null) => void) | undefined
  /** Optional `localStorage` key where the docked inspector keeps its width when uncontrolled. */
  storageKey?: string | undefined
  /** The drawer slides in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  children?: React.ReactNode
}

/**
 * The details or the form of what is selected, at the end of the frame, or beside the sidebar where the frame asks for
 * it (`inspectorAt`). It is not modal: the rest of the window keeps
 * working beside it. Docked it is a column with a line at its inner edge (R4); in a frame under 1000px it is a raised
 * panel over the end of the content, and in one under 620px (a phone) a page that covers the frame, with the way back
 * at the start of its head and the buttons of its `footer` sharing the width. Closed, the content takes its room.
 * A press outside it does not close it, and docked or as a panel opening it does not move the focus (a selection opened
 * it, not a request: the person goes in with Tab, F6 or a press); as a page it covers the frame, which is inert while it
 * is open, and the focus goes to its way back (or its title). Closed with the focus in it, it gives the focus back to
 * what last had it outside, or to the content when that is gone or hidden; closed with the focus elsewhere, it moves
 * nothing. It
 * does the same when it is taken out of the page while open. When what had the focus in it is removed, the focus
 * stays in it, on the inspector itself (it takes the focus, with the ring of a region: F6 lands there too when it
 * holds no control).
 */
function Inspector({ open, onOpenChange, resizable = true, width, defaultWidth = INSPECTOR_DEFAULT_WIDTH, minWidth = INSPECTOR_MIN_WIDTH, maxWidth = INSPECTOR_MAX_WIDTH, onWidthChange, storageKey, animated, tint, className, ...given }: InspectorProps) {
  // Docked, it slides in from the edge it stands at and out to it when the app opens or closes it; never on load.
  const reveal = useRevealAfterMount(open)
  const at = React.useContext(InspectorAtContext)
  const { inspector, sidebar } = useAppShell()
  // In a frame as narrow as a phone (the sidebar a drawer) the inspector is a page: it covers the frame, with the way
  // back at the start of its head. A panel three quarters of 390px leaves a strip of the list nobody can use.
  const page = inspector === "drawer" && sidebar === "drawer"
  const shellResize = React.useContext(ShellResizeContext)
  const panelId = React.useId()
  const root = React.useRef<HTMLElement | null>(null)
  const effectiveMax = useShellEffectiveMax(shellResize, minWidth, maxWidth, SHELL_MIN_CONTENT)
  const sizing = useResizableWidth({
    width,
    defaultWidth,
    fallbackWidth: INSPECTOR_DEFAULT_WIDTH,
    minWidth,
    maxWidth: effectiveMax,
    onWidthChange,
    storageKey,
    targetRef: root,
    active: inspector === "docked" && open,
  })
  const autoWidth = sizing.auto
  const customWidth = !autoWidth && (resizable || width !== undefined || defaultWidth !== INSPECTOR_DEFAULT_WIDTH)
  // What it showed while open is what it shows on its way out: an app that closes it because nothing is chosen any
  // more hands it nothing to show (no title, no body), and it must not empty while it slides. Kept for the time of
  // the slide (`LEAVE_MS`), then it is the app's again; opened again before that, it is the app's at once.
  const kept = React.useRef<Pick<InspectorProps, "title" | "footer" | "children" | "details"> | null>(null)
  if (open) kept.current = { title: given.title, footer: given.footer, children: given.children, details: given.details }
  const [, forget] = React.useReducer((count: number) => count + 1, 0)
  React.useEffect(() => {
    if (open || kept.current === null) return
    const timer = setTimeout(() => {
      kept.current = null
      forget()
    }, motionMs(LEAVE_MS))
    return () => clearTimeout(timer)
  }, [open])
  const { title, footer, children, details } = open ? given : (kept.current ?? given)
  const words = useWords()
  const content = React.useContext(ContentContext)
  // The focus, the same way in both forms, kept in three facts:
  // - `at`: the last thing that took the focus in the inspector, from the focus events that reach it (those of a menu
  //   or a list it opens in a layer of the page too, since they come up React's tree);
  // - `from`: the last thing that took the focus outside it, from the document's `focusin` (React has answered the
  //   same event before the document hears it, so a target that is `at` is inside). Base UI's sentinels are passed
  //   over, and so is what is in a dialog or a menu, which will be gone: `from` is a place of the window;
  // - `inside`: whether the focus was last in the inspector, for when it is on nothing (what had it was removed, which
  //   sends no `blur`; or the drawer is out of the page already).
  // The focus is in the inspector when the element that has it is `at`, or when it is nowhere and `inside` holds. Then,
  // and only then, the inspector gives it back to `from` (to the content, if `from` is gone, hidden or does not take
  // it): when `open` turns false, and when it is taken out of the page while open. Otherwise it moves nothing.
  // When what had the focus in it is removed and leaves the focus nowhere (a link its own press replaced; seen at the
  // inspector's next render), the focus stays in the inspector, on the inspector itself: the person is still there.
  // `from` is dropped when the focus leaves it for nothing (a touch outside any control): a later closing must not
  // bring back a field the person had left, and its keyboard with it.
  const focus = React.useRef<{ at: EventTarget | null; from: HTMLElement | null; inside: boolean }>({ at: null, from: null, inside: false })
  // The element drawn (the docked column, or the sheet once it is in the page), so the page form can act once it is there.
  const [drawn, setDrawn] = React.useState<HTMLElement | null>(null)
  const setRoot = React.useCallback((el: HTMLElement | null) => {
    root.current = el
    setDrawn(el)
  }, [])
  // The first place of the page form: its way back, or its title where it has none.
  const entry = React.useRef<HTMLElement | null>(null)
  const coverFrame = React.useContext(CoverContext)
  const within = React.useCallback(() => {
    const doc = content?.current?.ownerDocument ?? document
    return nowhere(doc) ? focus.current.inside : doc.activeElement === focus.current.at
  }, [content])
  const giveBack = React.useCallback(() => {
    const doc = content?.current?.ownerDocument ?? document
    const was = within()
    const { from } = focus.current
    focus.current.at = null
    focus.current.inside = false
    if (!was) return
    const back = from && from.isConnected && visible(from) ? from : null
    back?.focus({ preventScroll: true })
    if (!back || doc.activeElement !== back) content?.current?.focus({ preventScroll: true })
  }, [content, within])
  const track = {
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      focus.current.at = event.target
      focus.current.inside = true
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      // To nothing (a press on plain text of the page). The window losing the focus is not that: the document still
      // has it there. A blur towards another element is heard as that element's `focusin`.
      if (event.relatedTarget === null && event.currentTarget.ownerDocument.activeElement !== event.target) focus.current.inside = false
    },
  }
  React.useEffect(() => {
    const doc = content?.current?.ownerDocument ?? document
    const note = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement) || target === doc.body || target === focus.current.at || target.matches(GUARD)) return
      focus.current.inside = false
      if (!target.closest(SURFACES)) focus.current.from = target
    }
    note(doc.activeElement)
    const listen = (event: FocusEvent) => note(event.target)
    // To nothing, and not the window losing the focus (the document still has it there then).
    const leave = (event: FocusEvent) => {
      if (event.relatedTarget === null && event.target === focus.current.from && doc.activeElement !== event.target) focus.current.from = null
    }
    doc.addEventListener("focusin", listen)
    doc.addEventListener("focusout", leave)
    return () => {
      doc.removeEventListener("focusin", listen)
      doc.removeEventListener("focusout", leave)
    }
  }, [content])
  // As a page that covers the frame (a phone) it is all the person sees: the focus goes into it (its way back, or its
  // title), first, so the frame does not lose it to nothing, and then what it covers turns inert, so Tab does not walk
  // controls nobody sees. Closed, the frame is given back before the focus is (below), to what had it outside.
  React.useLayoutEffect(() => {
    if (!page || !open || !coverFrame || !drawn) return
    const doc = drawn.ownerDocument
    if (!drawn.contains(doc.activeElement)) (entry.current ?? drawn).focus({ preventScroll: true })
    return coverFrame()
  }, [page, open, coverFrame, drawn])
  React.useLayoutEffect(() => {
    if (!open) giveBack()
  }, [open, giveBack])
  // What had the focus in the inspector is gone (a link its own press replaced): the focus stays in the inspector.
  // Where the inspector itself is not there to take it (the other form, at another width, not drawn yet), it goes back.
  React.useLayoutEffect(() => {
    const { at, inside } = focus.current
    if (!open || !inside || !(at instanceof Node) || at.isConnected) return
    const doc = at.ownerDocument ?? document
    if (!nowhere(doc)) return
    root.current?.focus({ preventScroll: true })
    if (nowhere(doc)) giveBack()
  })
  // Taken out of the page.
  React.useLayoutEffect(() => giveBack, [giveBack])
  const headingRef = useMergedRef<HTMLHeadingElement>(onOpenChange ? undefined : (entry as React.RefObject<HTMLHeadingElement | null>), watchHeading)
  const heading = page ? (
    // A page: the way back first, where a phone's own pages have it, then the name of what is shown.
    <div data-slot="inspector-header" data-page="" className="flex min-h-(--row-height) shrink-0 items-center gap-1 border-b border-line ps-1 pe-4">
      {onOpenChange ? (
        <Button ref={entry as React.RefObject<HTMLButtonElement | null>} variant="ghost" size="icon" data-slot="inspector-close" aria-label={words.common.close} onClick={() => onOpenChange(false)} className={QUIET_ICON}>
          <Icon name="back" />
        </Button>
      ) : null}
      <h2 ref={headingRef} tabIndex={onOpenChange ? undefined : -1} className={cn("min-w-0 flex-1 text-balance type-headline text-ink", FOCUS_TARGET, !onOpenChange && "ps-3")}>{title}</h2>
    </div>
  ) : (
    <div data-slot="inspector-header" className="flex min-h-(--row-height) shrink-0 items-center gap-2 border-b border-line ps-4 pe-2">
      <h2 ref={watchHeading} className="min-w-0 flex-1 text-balance text-sm font-heading text-ink">{title}</h2>
      {onOpenChange ? (
        <Button variant="ghost" size="icon-xs" data-slot="inspector-close" aria-label={words.common.close} onClick={() => onOpenChange(false)} className={QUIET_ICON}>
          <Icon name="close" />
        </Button>
      ) : null}
    </div>
  )
  const body = (
    <>
      <div data-slot="inspector-body" className="relative min-h-0 flex-1 overflow-y-auto overscroll-held p-4 scroll-py-1 text-sm">
        {children}
        {details ? <OptionalDetails details={details} className="mt-2" /> : null}
      </div>
      {footer ? (
        <div data-slot="inspector-footer" className={cn("flex shrink-0 items-center justify-end gap-2 border-t border-line px-4 py-2", page && FOOT_OF_A_PHONE)}>
          {footer}
        </div>
      ) : null}
    </>
  )
  if (inspector === "drawer") {
    return (
      <Sheet
        open={open}
        modal={false}
        disablePointerDismissal
        // Escape is the inspector's only with the focus in it, and not on a field that holds text or on an open list.
        // Android Back closes it from a field that holds text too: Back leaves the inspector, not the field.
        closesOnEscape={(event) => within() && !keepsEscape((content?.current?.ownerDocument ?? document).activeElement, null, !isBackEscape(event))}
        onOpenChange={(next) => onOpenChange?.(next)}
      >
        {/* Not the sheet's ways: the focus stays where it is on opening, and on closing the inspector gives it back itself (above). */}
        <SheetContent
          side="right"
          cover={page}
          showCloseButton={false}
          animated={animated}
          tint={tint}
          initialFocus={false}
          onCloseAutoFocus={(event) => event.preventDefault()}
          ref={setRoot}
          {...track}
          data-inspector-form="drawer"
          // The inspector is a region of the frame, drawn over the page here: the ground it has when docked.
          className={cn("gap-0 bg-paper p-0", className)}
        >
          <SheetTitle className="sr-only">{title}</SheetTitle>
          {heading}
          {body}
        </SheetContent>
      </Sheet>
    )
  }
  return (
    <aside
      id={panelId}
      data-slot="inspector"
      data-inspector-form="docked"
      data-inspector-at={at}
      aria-label={title}
      hidden={!open}
      {...reveal}
      // It takes the focus itself, as the drawer does: on a press on its text, and when what had the focus in it is removed.
      ref={setRoot}
      tabIndex={-1}
      {...track}
      // Escape with the focus in it closes it, as the drawer's does, unless the key is already answered or belongs to
      // what has the focus: a field that holds text, an open list or menu.
      onKeyDown={(event) => {
        if (!onOpenChange || event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
        // The key goes on, as in the drawer: an app's own listener still hears it (the registry leaves it to the field).
        if (keepsEscape(event.target, event.currentTarget)) return
        event.preventDefault()
        onOpenChange(false)
      }}
      {...tintAttrs(tint, {
        style: autoWidth
          ? ({ "--inspector-min": `${Math.round(sizing.min)}px`, "--inspector-max": `${Math.round(sizing.max)}px` } as React.CSSProperties)
          : customWidth
            ? ({ "--inspector-width": `${Math.round(sizing.current)}px` } as React.CSSProperties)
            : undefined,
      })}
      // The line is at its inner edge: towards the content.
      className={cn(
        "relative flex shrink-0 flex-col border-line bg-paper",
        autoWidth ? "w-fit min-w-(--inspector-min) max-w-(--inspector-max)" : customWidth ? "w-(--inspector-width)" : "w-75",
        at === "sidebar" ? "border-e" : "border-s",
        FOCUS_RING_INSET,
        className,
      )}
    >
      {heading}
      {body}
      {resizable && open ? <ResizeHandle edge={at === "sidebar" ? "end" : "start"} label={words.shell.resizeInspector} controls={panelId} slot="inspector-resize" state={sizing} /> : null}
    </aside>
  )
}

export { AppShell, Inspector }
