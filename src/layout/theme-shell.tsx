// A frame-driven application shell: receives an app's brand, primary places, tools, status, inspector and content
// once and lays them out according to the app's own `frame` (a `FrameId` preset or a `FrameDef`). The frame is a part
// of the app like any other, never of its theme: the same app keeps its frame under every theme. Every part is composed from Sigrid's
// existing layout components (`AppShell`, `TitleBar`, `Toolbar`, `ToolbarBrand`, `ToolbarTabs`, `Sidebar`, `Rail`,
// `Drawer`, `DrawerButton`, `BottomTabs`, `PageHead`): nothing is redrawn.
// - On wide frames (`useAppShell().sidebar !== 'drawer'`), `FrameDef` picks the `AppShell` form (`line` or `sheet`),
//   top row (`bar`, `unified`, `inset`, `none`, `menu`, `app-menu`), primary navigation (see `FrameNav`),
//   whether the `status` strip renders in `AppShell`'s `status` region under the bar, the default `ground` (`paper` or
//   `quiet`), and the default content `measure` (`full`, `page`, or `prose`, matching `Column`).
// - Individual places may override `measure` and `ground` (e.g. keeping a Kanban board or split pane at `full` width on
//   `paper` while a card feed uses `quiet`, R4).
// - When `nav` is `'tabs'` or `'dock'` and there are more than five places, wide frames automatically fall back to `'sidebar'`.
// - Optional `sidebarExtra` groups live inside `Sidebar` when docked and remain reachable via the same gesture
//   (`DrawerButton` opening `Drawer`, without duplicating primary places) whenever the sidebar is absent.
// - On narrow frames (`useAppShell().sidebar === 'drawer'`), all frames converge to the same mobile layout
//   (`docs/mobile.md`): `PageHead` at the top, `BottomTabs` in `bottomBar` for up to five places, or `Drawer` for six
//   or more, with `status` and `footer` strips omitted.
import * as React from "react"
import { frameById, type FrameDef, type FrameGround, type FrameId, type FrameMeasure, type FrameNav } from "../frame"
import { FrameTintsContext } from "../internal/frame"
import type { ThemeRegionTints } from "../internal/tint"
import { Icon, type IconName } from "../icons"
import { useSwipePages } from "../internal/swipe-pages"
import { Button } from "../primitives/button"
import { Count, type CountProps } from "../primitives/count"
import { useWords } from "../words"
import { AppShell, useAppShell, type AppShellSteps } from "./app-shell"
import { BottomTab, BottomTabs, type BottomTabsAction } from "./bottom-tabs"
import { Drawer } from "./drawer"
import { DrawerButton } from "./drawer-button"
import { NavItem } from "./nav-list"
import { AppMenu } from "./toolbar-menu"
import { NavDock, NavStrip, PlaceSwitcher, renderPlaceIcon } from "./place-navigation"
import { cn } from "../lib/utils"
import { PageHead, type PageHeadProps } from "./page-head"
import { Rail } from "./rail"
import { SIDEBAR_HEADER_CLASS, Sidebar, SidebarGroup, SidebarMemory } from "./sidebar"
import { SidebarRow } from "./sidebar-row"
import { Menubar, type MenubarMenu } from "./menubar"
import { TitleBar, type TitleBarDragProps } from "./title-bar"
import { Toolbar, ToolbarBrand, ToolbarButton, ToolbarSearch, ToolbarSeparator, ToolbarSpacer, ToolbarTab, ToolbarTabs } from "./toolbar"

/** App identity passed to `ThemeShell`: a plain name or `{ name, mark, page }` for `ToolbarBrand`. */
export type ThemeBrand =
  | string
  | {
      readonly name: string
      readonly mark?: React.ReactNode | false | undefined
      readonly page?: string | readonly string[] | undefined
    }

/** Search control placed in the shell's wide title bar: rendered as a centered expanding inset bar when `frame.searchBar === 'inset'`, or a compact toolbar button otherwise. */
export type ThemeSearch = {
  /** Accessible name of the search field or trigger («Search the workspace»). */
  readonly label: string
  /** Current search text. */
  readonly value: string
  /** Called as the user types or clears the search. */
  readonly onValueChange: (value: string) => void
  /** Placeholder shown inside the bar when empty. */
  readonly placeholder?: string | undefined
  /** Optional keyboard shortcut hint («Ctrl K»). */
  readonly shortcut?: string | undefined
  /** Controlled expanded state when the app also opens search from a key. */
  readonly open?: boolean | undefined
  readonly onOpenChange?: ((open: boolean) => void) | undefined
}

/** One primary destination of an app rendered across every frame form (R6: icon required; R5: actionable counts only). */
export type ThemePlace = {
  /** Stable identifier matched against `place` and passed to `onPlaceChange`. */
  readonly id: string
  /** Visible label of the destination. */
  readonly label: string
  /** Semantic `IconName` or 16px glyph drawn beside the label (R6). */
  readonly icon: IconName | React.ReactNode
  /** Optional filled or emphasized icon drawn when this place is active in `BottomTabs`, `NavDock`, `NavStrip`, `FullscreenMenu` or `PlaceSwitcher`. */
  readonly activeIcon?: IconName | React.ReactNode | undefined
  /** Optional actionable queue count shown in the sidebar, drawer, section strip and switcher (R5: unread, inbox, due — never static totals). */
  readonly count?: number | undefined
  /** Keep a nonzero count as a described dot on the rail. */
  readonly railIndicator?: boolean | undefined
  /**
   * What `count` counts, read after the number by screen readers: a word that holds for every number (`"unread"`), or
   * a function of the value that gives the right form for it (`(n) => (n === 1 ? "item" : "items")`), as `Count`'s `label`.
   */
  readonly countLabel?: CountProps["label"]
  /** Optional quiet subtitle shown under the title in narrow `PageHead` and wide `NavStrip`. */
  readonly description?: React.ReactNode | undefined
  /** Overrides the active frame's `measure` for this destination (e.g. `'full'` for a board or split pane). */
  readonly measure?: FrameMeasure | undefined
  /** Overrides the active frame's `ground` for this destination (e.g. `'paper'` for a list/form on a `'quiet'` frame — R4). */
  readonly ground?: FrameGround | undefined
  /** Disables the destination without removing it (R14). */
  readonly disabled?: boolean | undefined
}

type ThemeShellBaseProps = {
  /** App identity shown in `ToolbarBrand` (wide frames) and fallback `Drawer` header. */
  brand: ThemeBrand
  /** Ordered primary destinations rendered identically in every frame (R6, R14). */
  places: readonly ThemePlace[]
  /** Id of the current destination. */
  place: string
  /** Called when the user selects another destination. */
  onPlaceChange: (id: string) => void
  /** Called when the current tab, dock item, strip item or switcher entry is chosen again. */
  onPlaceReselect?: ((id: string) => void) | undefined
  /** Accessible name of the primary navigation landmark. Absent: toolkit's `words.shell.views`. */
  navLabel?: string | undefined
  /** Optional top-level spaces or modules rendered in the far-start `Rail` when `frame.nav === 'rail-sidebar'` (and grouped in the mobile `Drawer` on narrow frames). */
  railPlaces?: readonly ThemePlace[] | undefined
  /** Active id inside `railPlaces`. */
  railPlace?: string | undefined
  /** Called when the user selects another destination inside `railPlaces`. */
  onRailPlaceChange?: ((id: string) => void) | undefined
  /** Accessible name of the `Rail` landmark when `railPlaces` is provided. Absent: the brand's name. */
  railLabel?: string | undefined
  /** Compact header of a standalone Rail or a collapsed Sidebar, e.g. the same WorkspaceSwitcher as sidebarHeader. */
  railHeader?: React.ReactNode | undefined
  /** Optional compact control or avatar at the foot of the `Rail` when `frame.nav === 'rail-sidebar'`. */
  railFooter?: React.ReactNode | undefined
  /** Enables `Sidebar`'s built-in inset search filter (and `Drawer`'s search filter when the sidebar collapses to a drawer). */
  sidebarSearch?: boolean | "adaptive" | undefined
  /** Toolbar actions placed at the end of the title bar (or `topActions` in `top="unified"`) on wide frames. */
  tools?: React.ReactNode | undefined
  /** Optional workspace search placed in wide title bars (centered inset well when `frame.searchBar === 'inset'`, or compact icon button otherwise). */
  search?: ThemeSearch | undefined
  /**
   * The app's menus (File, View, …), drawn flush in the title bar where the frame's `top` is `'menu'` (a classic desktop
   * program: F10 or Alt takes the focus to them), or behind one button with `top="app-menu"`. Each entry is also a command.
   */
  menus?: readonly MenubarMenu[] | undefined
  /** Accessible name of the menu bar. Absent: the brand's name. */
  menusLabel?: string | undefined
  /**
   * More labelled keys after the places where the frame's `nav` is `'keys'`: `ToolbarButton layout="stacked" keepWord`
   * and `ToolbarSeparator`, for the few actions of the whole app (never a second solid action, R3).
   */
  keys?: React.ReactNode | undefined
  /** Status strip rendered in `AppShell`'s `status` region (under the title bar) when `frame.statusBar` is true on wide frames. */
  status?: React.ReactNode | undefined
  /** The app's status at the foot of the window on wide frames (`StatusCell`s), where the frame's `foot` is `'status'` or `'both'`. */
  footer?: React.ReactNode | undefined
  /** The keys that work now (`KeyHints`), at the end of the foot on wide frames, where the frame's `foot` is `'keys'` or `'both'`. */
  footerKeys?: React.ReactNode | undefined
  /** Optional `Inspector` panel docked on wide frames and promoted to a full page on narrow frames. */
  inspector?: React.ReactNode | undefined
  /** Where the docked inspector stands on wide frames: `'end'` (default) or `'sidebar'`. */
  inspectorAt?: "end" | "sidebar" | undefined
  /** Optional foot action bar forwarded to `AppShell actions`. */
  actions?: React.ReactNode | undefined
  /** Optional `DocumentTabs` in the unified or inset bar. The inset frame keeps the strip below the phone header. */
  tabs?: React.ReactNode | undefined
  /**
   * Optional header placed above primary places in `Sidebar` when docked and in `Drawer` on other frames (a `SidebarRow`,
   * `ToolbarBrand` or `WorkspaceSwitcher` aligned on the column's 0px icon axis).
   */
  sidebarHeader?: React.ReactNode | undefined
  /**
   * Optional secondary sidebar groups (e.g. projects, folders, labels). Shown inside `Sidebar` when docked and
   * reachable via the same `DrawerButton` → `Drawer` gesture on other frames without
   * duplicating primary `places`.
   */
  sidebarExtra?: React.ReactNode | undefined
  /** Accessible label for the `DrawerButton` / `Drawer` when opening `sidebarHeader` or `sidebarExtra` alone. Absent: `words.sidebar.open`. */
  sidebarExtraLabel?: string | undefined
  /** A widened `Sidebar` shrinks back to its rail when it loses focus (`Sidebar collapseOnBlur`). Off by default. */
  sidebarCollapseOnBlur?: boolean | undefined
  /** Footer for Sidebar, Rail or Drawer. A footer alone opens in a drawer on a tabbed frame. */
  sidebarFooter?: React.ReactNode | undefined
  /** Controlled open state of the navigation or secondary-groups `Drawer`. Omit for uncontrolled state. */
  drawerOpen?: boolean | undefined
  /** Called when the `Drawer` opens or closes. */
  onDrawerOpenChange?: ((open: boolean) => void) | undefined
  /** Optional overrides and additions for the narrow-frame `PageHead` (`title`, `description`, `start`, `end`, `search`, `searching`, `children`, `level`, `titleRef`). */
  pageHead?: Partial<PageHeadProps> | undefined
  /** Optional protruding center action in narrow `BottomTabs` (the screen's one solid primary action under R3, unless its `emphasis` is `quiet`). */
  bottomAction?: BottomTabsAction | undefined
  /**
   * Enable horizontal touch swipe between primary `places` when `BottomTabs` is active on narrow frames.
   * Defaults to `true`. Pass `false` for screens with full-bleed horizontal canvases or maps.
   */
  swipePlaces?: boolean | undefined
  /** Optional dialogs, sheets or command palettes mounted inside `AppShell` so desktop overlays open below the title bar. */
  overlays?: React.ReactNode | undefined
  /** Native desktop window mode forwarded to `AppShell desktop`. */
  desktop?: boolean | undefined
  /** Window drag attributes forwarded to `TitleBar` or the unified top row. */
  dragProps?: TitleBarDragProps | undefined
  /** Window buttons (`WindowControls`) forwarded to `TitleBar` or the unified top row. */
  windowControls?: React.ReactNode | undefined
  /** Custom responsive width thresholds forwarded to `AppShell steps`. */
  steps?: Partial<AppShellSteps> | undefined
  /** Accessible name of the main content region. Absent: the active place's label or brand name. */
  contentLabel?: string | undefined
  /** Enables gesture motion on `Sidebar`, `Rail`, `Drawer` and `DrawerButton`. */
  animated?: boolean | undefined
  /** Optional regional chromatic tonalities (`sidebar`, `titleBar`, `menu`, `toolbar`, `statusBar`, `card`) forwarded directly to the shell's layout parts. */
  tints?: Partial<ThemeRegionTints> | undefined
  className?: string | undefined
  /** Application content; constrained to the active `measure` when `'page'` or `'prose'`. */
  children?: React.ReactNode | undefined
}

export type FrameBrand = ThemeBrand
export type FramePlace = ThemePlace
export type FrameSearch = ThemeSearch
export type FrameShellProps = ThemeShellBaseProps & {
  /** The app's frame: a named `FrameId` preset (`FRAME_IDS`) or a `FrameDef` (`extendFrame`). Required: no hidden default, and no theme supplies one. */
  frame: FrameId | FrameDef
}
/** The same props as `FrameShell`: the frame is the app's, whatever its theme. */
export type ThemeShellProps = FrameShellProps

// Matches `Column`'s own widths (`src/primitives/layout.tsx`) so `ThemeShell` introduces no new widths.
const MEASURE: Readonly<Record<Exclude<FrameMeasure, "full">, string>> = {
  page: "mx-auto h-full w-full max-w-3xl",
  prose: "mx-auto h-full w-full max-w-prose",
}

const MAX_BAR_PLACES = 5

/** Reads `AppShell`'s measured sidebar form synchronously before paint without adding DOM nodes. */
function ShellSidebarSync({ onChange }: { onChange: (mode: "full" | "rail" | "drawer") => void }) {
  const mode = useAppShell().sidebar
  React.useLayoutEffect(() => {
    onChange(mode)
  }, [mode, onChange])
  return null
}

/** Application shell composing `AppShell` and Sigrid's navigation parts from the app's `FrameDef`. */
function ThemeShell({
  frame,
  brand,
  places,
  place,
  onPlaceChange,
  onPlaceReselect,
  navLabel,
  railPlaces,
  railPlace,
  onRailPlaceChange,
  railLabel,
  railHeader,
  railFooter,
  sidebarSearch,
  tools,
  search,
  menus,
  menusLabel,
  keys,
  status,
  footer,
  footerKeys,
  inspector,
  inspectorAt,
  actions,
  tabs,
  sidebarHeader,
  sidebarExtra,
  sidebarExtraLabel,
  sidebarCollapseOnBlur,
  sidebarFooter,
  drawerOpen: drawerOpenProp,
  onDrawerOpenChange,
  pageHead,
  bottomAction,
  swipePlaces,
  overlays,
  desktop,
  dragProps,
  windowControls,
  steps,
  contentLabel,
  animated,
  tints,
  className,
  children,
}: ThemeShellProps) {
  const words = useWords()
  const [sidebarMode, setSidebarMode] = React.useState<"full" | "rail" | "drawer">("full")
  const sidebarMemory = React.useRef({ filter: "", top: 0, height: 0 })
  const [collapsed, setCollapsed] = React.useState(false)
  const [internalDrawerOpen, setInternalDrawerOpen] = React.useState(false)

  const narrow = sidebarMode === "drawer"
  const medium = sidebarMode === "rail"
  const sidebarIsRail = collapsed || medium
  const isDrawerOpen = drawerOpenProp ?? internalDrawerOpen
  const setDrawerOpen = React.useCallback(
    (next: boolean) => {
      if (drawerOpenProp === undefined) setInternalDrawerOpen(next)
      onDrawerOpenChange?.(next)
    },
    [drawerOpenProp, onDrawerOpenChange],
  )

  // `frame` is typed as required; an untyped caller that leaves it out is told so instead of getting a silent default.
  const resolved: FrameDef | undefined = typeof frame === "string" ? frameById(frame) : frame
  if (!resolved) {
    throw new Error('ThemeShell requires a `frame` prop: a `FrameId` or a `FrameDef`. The frame is the app\'s own, not its theme\'s.')
  }
  // More than five places never fit as horizontal bar tabs: fall back to a full sidebar on wide frames too.
  const effectiveNav: FrameNav = (resolved.nav === "tabs" || resolved.nav === "dock") && places.length > MAX_BAR_PLACES ? "sidebar" : resolved.nav

  const brandName = typeof brand === "string" ? brand : brand.name
  const brandMark = typeof brand === "string" ? undefined : brand.mark
  const brandPageProp = typeof brand === "string" ? undefined : brand.page

  const activePlace = places.find((item) => item.id === place)
  const effectiveGround: FrameGround = activePlace?.ground ?? resolved.ground
  const effectiveMeasure: FrameMeasure = activePlace?.measure ?? resolved.measure

  const navAriaLabel = navLabel ?? words.shell.views
  const railAriaLabel = railLabel ?? brandName
  const navigation = { "aria-label": navAriaLabel, places, value: place, onValueChange: onPlaceChange, onReselect: onPlaceReselect }
  const extraAriaLabel = sidebarExtraLabel ?? words.sidebar.open
  const hasHeader = sidebarHeader !== undefined && sidebarHeader !== null && sidebarHeader !== false
  const hasExtra = sidebarExtra !== undefined && sidebarExtra !== null && sidebarExtra !== false
  const hasFooter = sidebarFooter !== undefined && sidebarFooter !== null && sidebarFooter !== false
  const hasRailPlaces = railPlaces !== undefined && railPlaces.length > 0
  const isRailSidebar = effectiveNav === "rail-sidebar"
  const documents = resolved.top === "inset" && resolved.shell === "line" && isRailSidebar
  const inset = documents && !narrow
  const railSidebarDual = isRailSidebar && (hasRailPlaces || hasExtra || (documents && (hasHeader || hasFooter)))
  const railStyle = inset && "min-w-13 py-3"
  const railSidebarSplit = !narrow && !medium && railSidebarDual
  const hasSecondary = hasHeader || hasExtra || (hasFooter && (narrow || effectiveNav !== "rail"))
  const resolvedContentLabel = contentLabel ?? activePlace?.label ?? brandName

  const useUnifiedTop = !narrow && resolved.shell === "sheet" && resolved.top === "unified" && effectiveNav === "sidebar"
  const useFramelessTop = !narrow && resolved.top === "none" && (effectiveNav === "sidebar" || isRailSidebar)
  const narrowUsesBottomTabs = narrow && places.length <= MAX_BAR_PLACES
  const narrowUsesPlacesDrawer = narrow && places.length > MAX_BAR_PLACES
  const previousPlace = React.useRef(place)
  React.useLayoutEffect(() => {
    // Choosing another tab (including a swipe) must not leave the new destination behind a desktop filter.
    if (narrowUsesBottomTabs && place !== previousPlace.current) sidebarMemory.current = { filter: "", top: 0, height: 0 }
    previousPlace.current = place
  }, [narrowUsesBottomTabs, place])
  const enabledPlaceIds = React.useMemo(() => places.filter((item) => !item.disabled).map((item) => item.id), [places])
  const swipeActive = narrowUsesBottomTabs && swipePlaces !== false && enabledPlaceIds.length > 1
  const swipe = useSwipePages({
    ids: enabledPlaceIds,
    value: place,
    onValueChange: onPlaceChange,
    animated,
    disabled: !swipeActive,
  })

  // Drawer holds primary places in `focus` (`nav: 'drawer'`) and narrow >5 places; when primary places already live in
  // `Rail`, `ToolbarTabs`, or narrow `BottomTabs`, the same drawer gesture exposes `sidebarHeader`/`sidebarExtra` without duplicating them.
  // When `frame.secondaryDock === 'sidebar'` on a wide `sheet` + `tabs` frame, secondary navigation docks as a
  // collapsible left `Sidebar` on the window ground beside the rounded work sheet.
  // In `nav: 'rail-sidebar'`, both panes dock at full width (`sidebarMode === 'full'`) and the secondary column moves
  // into `Drawer` at medium width (`sidebarMode === 'rail'`) so two icon rails never stack side by side.
  const sheetTabsDockSidebar = !narrow && resolved.secondaryDock === "sidebar" && resolved.shell === "sheet" && effectiveNav === "tabs" && (hasHeader || hasExtra)
  const wideNeedsExtraDrawer =
    !narrow &&
    effectiveNav !== "sidebar" &&
    effectiveNav !== "drawer" &&
    !sheetTabsDockSidebar &&
    (isRailSidebar ? medium && railSidebarDual : hasSecondary)
  const narrowNeedsExtraDrawer = narrowUsesBottomTabs && (hasSecondary || hasRailPlaces)
  const drawerIncludesPlaces = (!narrow && effectiveNav === "drawer") || narrowUsesPlacesDrawer || (medium && isRailSidebar && hasRailPlaces)
  const hasDrawer = drawerIncludesPlaces || wideNeedsExtraDrawer || narrowNeedsExtraDrawer

  React.useEffect(() => {
    if (!hasDrawer && isDrawerOpen) setDrawerOpen(false)
  }, [hasDrawer, isDrawerOpen, setDrawerOpen])

  function revealPlace() {
    if (isDrawerOpen) setDrawerOpen(false)
    if (inset && railSidebarSplit && collapsed) setCollapsed(false)
  }

  const placeNavItems = places.map((item) => (
    <NavItem
      key={item.id}
      data-place={item.id}
      current={place === item.id}
      icon={renderPlaceIcon(item.icon)}
      disabled={item.disabled}
      railIndicator={item.railIndicator}
      end={item.count !== undefined ? <Count value={item.count} label={item.countLabel} reserve /> : undefined}
      onClick={() => {
        revealPlace()
        onPlaceChange(item.id)
      }}
    >
      {item.label}
    </NavItem>
  ))

  const railPlaceNavItems = railPlaces?.map((item) => (
    <NavItem
      key={item.id}
      current={railPlace === item.id}
      icon={renderPlaceIcon(item.icon)}
      disabled={item.disabled}
      railIndicator={item.railIndicator}
      end={item.count !== undefined ? <Count value={item.count} label={item.countLabel} reserve /> : undefined}
      onClick={() => {
        revealPlace()
        onRailPlaceChange?.(item.id)
      }}
    >
      {item.label}
    </NavItem>
  ))

  const brandPage = brandPageProp ?? (effectiveNav === "tabs" || effectiveNav === "switcher" ? undefined : activePlace?.label)
  const wideDrawerTrigger =
    !narrow && (effectiveNav === "drawer" || wideNeedsExtraDrawer) ? (
      <DrawerButton
        always
        label={drawerIncludesPlaces ? words.sidebar.open : extraAriaLabel}
        onOpen={() => setDrawerOpen(true)}
        animated={animated}
      />
    ) : null

  const useMenuTop = !narrow && resolved.top === "menu"
  const bar = resolved.bar ?? (resolved.top === "menu" ? "low" : "regular")
  const barSize = bar === "low" ? "compact" : bar === "tall" ? "tall" : "default"
  const foot = resolved.foot ?? "both"
  const footStatus = foot === "status" || foot === "both" ? footer : undefined
  const footKeys = foot === "keys" || foot === "both" ? footerKeys : undefined
  const wideFooter =
    footStatus && footKeys ? (
      <>
        <div
          data-slot="theme-shell-foot-status"
          className="flex min-w-0 shrink items-stretch self-stretch overflow-clip has-[>[data-slot=status-bar]]:-ms-4 [&>[data-slot=status-bar]]:mx-0 [&>[data-slot=status-bar]]:flex-initial"
        >
          {footStatus}
        </div>
        <div data-slot="theme-shell-foot-keys" className="ms-auto flex min-w-0 flex-1 items-center justify-end overflow-clip">
          {footKeys}
        </div>
      </>
    ) : (
      (footStatus ?? footKeys)
    )
  const windowClass = resolved.window ? `window-${resolved.window}` : undefined
  const keysRow =
    !narrow && effectiveNav === "keys" ? (
      <Toolbar aria-label={navAriaLabel} size="sm" tint={tints?.toolbar}>
        {places.map((item) => (
          <ToolbarButton
            key={item.id}
            label={item.label}
            layout="stacked"
            keepWord
            icon={renderPlaceIcon(item.icon)}
            pressed={place === item.id}
            disabled={item.disabled}
            onClick={() => (place === item.id ? onPlaceReselect?.(item.id) : onPlaceChange(item.id))}
          >
            {item.label}
          </ToolbarButton>
        ))}
        {keys ? <ToolbarSeparator /> : null}
        {keys}
      </Toolbar>
    ) : null

  const hasSearch = search !== undefined
  const insetSearch = hasSearch && resolved.searchBar === "inset"
  const searchControl = hasSearch ? (
    <ToolbarSearch
      variant={insetSearch ? "inset" : "outline"}
      closed={insetSearch ? "field" : "icon"}
      label={search.label}
      placeholder={search.placeholder}
      shortcut={search.shortcut}
      value={search.value}
      onValueChange={search.onValueChange}
      open={search.open}
      onOpenChange={search.onOpenChange}
      animated={animated}
    />
  ) : null

  const placeSwitcher = effectiveNav === "switcher" ? <PlaceSwitcher {...navigation} animated={animated} menuTint={tints?.menu} /> : null
  const wideTitleStart = useMenuTop ? (
    <>
      {wideDrawerTrigger}
      <ToolbarBrand name={brandName} mark={brandMark} page={menus?.length ? undefined : brandPage} />
      {menus?.length ? <Menubar aria-label={menusLabel ?? brandName} variant={bar === "low" ? "flush" : "buttons"} windowKeys menus={menus} menuTint={tints?.menu} /> : null}
      {placeSwitcher}
      {effectiveNav === "tabs" ? (
        <>
          <ToolbarSeparator />
          <ToolbarTabs aria-label={navAriaLabel} value={place} onValueChange={onPlaceChange} onReselect={onPlaceReselect}>
            {places.map((item) => (
              <ToolbarTab key={item.id} value={item.id} disabled={item.disabled}>
                {item.label}
              </ToolbarTab>
            ))}
          </ToolbarTabs>
        </>
      ) : null}
    </>
  ) : (
    <>
      {wideDrawerTrigger}
      {resolved.top === "app-menu" && menus?.length ? (
        <AppMenu label={menusLabel ?? brandName} menus={menus} menuTint={tints?.menu} animated={animated} />
      ) : null}
      <ToolbarBrand name={brandName} mark={brandMark} page={brandPage} />
      {placeSwitcher}
      {effectiveNav === "tabs" ? (
        <>
          {resolved.tabSeparator === false ? null : <ToolbarSeparator />}
          <ToolbarTabs aria-label={navAriaLabel} value={place} onValueChange={onPlaceChange} onReselect={onPlaceReselect}>
            {places.map((item) => (
              <ToolbarTab key={item.id} value={item.id} icon={resolved.tabIcons === false ? undefined : renderPlaceIcon(item.icon)} disabled={item.disabled}>
                {item.label}
              </ToolbarTab>
            ))}
          </ToolbarTabs>
        </>
      ) : null}
    </>
  )

  const wideTitleBar = useUnifiedTop || useFramelessTop ? undefined : inset ? (
    <TitleBar dragProps={dragProps} windowControls={windowControls} tint={tints?.titleBar} className="gap-1 bg-paper-2 pt-px">
      {wideDrawerTrigger}
      {railSidebarSplit ? (
        <ToolbarButton
          label={collapsed ? words.sidebar.expand : words.sidebar.collapse}
          aria-expanded={!collapsed}
          icon={<Icon name={collapsed ? "sidebarOpen" : "sidebarClose"} />}
          onClick={() => setCollapsed(!collapsed)}
        />
      ) : null}
      {tabs ?? <ToolbarBrand name={brandName} mark={brandMark} page={brandPage} />}
      <ToolbarSpacer />
      {searchControl}
      {tools}
    </TitleBar>
  ) : (
    <TitleBar size={barSize} dragProps={dragProps} windowControls={windowControls} tint={tints?.titleBar}>
      <Toolbar aria-label={brandName}>
        {insetSearch ? (
          <>
            <div data-slot="toolbar-start" {...dragProps} className="flex min-w-fit flex-1 basis-0 items-center gap-x-1 self-stretch">
              {wideTitleStart}
              <ToolbarSpacer />
            </div>
            {searchControl}
            <div data-slot="toolbar-end" {...dragProps} className="flex min-w-fit flex-1 basis-0 items-center justify-end gap-x-1 self-stretch">
              <ToolbarSpacer />
              {tools}
            </div>
          </>
        ) : (
          <>
            {wideTitleStart}
            <ToolbarSpacer />
            {searchControl}
            {tools}
          </>
        )}
      </Toolbar>
    </TitleBar>
  )

  const narrowDrawerTrigger =
    narrowUsesPlacesDrawer || narrowNeedsExtraDrawer ? (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={narrowUsesPlacesDrawer ? words.sidebar.open : extraAriaLabel}
        data-sidebar-trigger=""
        onClick={() => setDrawerOpen(true)}
      >
        <Icon name="sidebarOpen" />
      </Button>
    ) : undefined

  const narrowTitleBar = (
    <PageHead
      tint={pageHead?.tint ?? tints?.titleBar}
      level={pageHead?.level ?? 1}
      title={pageHead?.title ?? activePlace?.label ?? brandName}
      titleRef={pageHead?.titleRef}
      description={pageHead?.description !== undefined ? pageHead.description : activePlace?.description}
      start={pageHead?.start !== undefined ? pageHead.start : narrowDrawerTrigger}
      end={pageHead?.end}
      search={pageHead?.search}
      searching={pageHead?.searching}
      collapse={pageHead?.collapse}
      scrollRef={pageHead?.scrollRef}
      stickyBar={pageHead?.stickyBar}
      stickySource={pageHead?.stickySource}
      stickyBarLabel={pageHead?.stickyBarLabel}
    >
      {pageHead?.children}
    </PageHead>
  )

  const lineBorder = resolved.shell === "line" ? "border-e border-line" : undefined
  const railOwnsMark = railSidebarDual && useFramelessTop && railHeader === undefined && brandMark !== undefined && brandMark !== false
  const effectiveRailHeader =
    medium && useFramelessTop && railSidebarDual
      ? (
        <>
          {railHeader ?? (railOwnsMark ? <span data-slot="rail-brand" aria-hidden="true" className="grid size-8 place-items-center text-sidebar-ink">{brandMark}</span> : null)}
          {wideDrawerTrigger}
        </>
      )
      : (railHeader ?? (railOwnsMark ? <span data-slot="rail-brand" aria-hidden="true" className="grid size-8 place-items-center text-sidebar-ink">{brandMark}</span> : undefined))
  const framelessHeader = useFramelessTop ? (
    <div
      data-slot="theme-shell-frameless-head"
      className="flex min-w-0 items-center justify-between gap-1 py-1 ps-(--row-pad) pe-1 text-sidebar-ink [&_button[data-slot=button]]:hover:bg-sidebar-selected/70 [&_button[data-slot=button]]:hover:text-sidebar-selected-ink [&_button[data-slot=button]]:aria-pressed:bg-sidebar-selected [&_button[data-slot=button]]:aria-pressed:text-sidebar-selected-ink"
    >
      <ToolbarBrand name={brandName} mark={railOwnsMark ? false : brandMark} className="shrink px-0" />
      {tools ? <Toolbar aria-label={brandName} className="min-w-(--control-sm) justify-end">{tools}</Toolbar> : null}
    </div>
  ) : undefined

  const collectionHead = inset ? (
    <div
      data-slot="collection-bar"
      {...dragProps}
      className="flex min-h-(--titlebar-height) items-center border-b border-line px-(--sidebar-pad) pt-px -mx-(--sidebar-pad) -mt-(--sidebar-pad)"
    >
      {sidebarHeader ?? <ToolbarBrand name={brandName} mark={brandMark} className="px-(--row-pad)" />}
    </div>
  ) : sidebarHeader ?? framelessHeader
  const wideSidebar =
    narrow
      ? undefined
      : effectiveNav === "sidebar" || (isRailSidebar && !railSidebarDual && !inset)
        ? (
          <Sidebar
            aria-label={navAriaLabel}
            collapsed={useUnifiedTop ? undefined : collapsed}
            onCollapsedChange={useUnifiedTop ? undefined : setCollapsed}
            collapseOnBlur={sidebarCollapseOnBlur}
            search={sidebarSearch}
            animated={animated}
            tint={tints?.sidebar}
            header={useUnifiedTop ? undefined : (sidebarHeader ?? framelessHeader)}
            railHeader={railHeader}
            footer={sidebarFooter}
            className={lineBorder}
          >
            {useUnifiedTop && hasHeader && !sidebarIsRail ? (
              <div data-slot="theme-shell-sidebar-header" className={cn("shrink-0", SIDEBAR_HEADER_CLASS)}>
                {sidebarHeader}
              </div>
            ) : null}
            <SidebarGroup>{placeNavItems}</SidebarGroup>
            {sidebarExtra}
          </Sidebar>
        )
        : railSidebarSplit
          ? (
            <div data-slot="rail-sidebar" className="flex h-full shrink-0">
              <Rail
                aria-label={hasRailPlaces ? railAriaLabel : navAriaLabel}
                header={effectiveRailHeader}
                footer={railFooter}
                animated={animated}
                tint={tints?.sidebar}
                className={cn("border-e border-sidebar-ink/12", railStyle)}
              >
                {hasRailPlaces ? railPlaceNavItems : placeNavItems}
              </Rail>
              <Sidebar
                aria-label={hasRailPlaces ? navAriaLabel : extraAriaLabel}
                search={sidebarSearch}
                animated={animated}
                tint={tints?.sidebar}
                header={collectionHead}
                footer={sidebarFooter}
                className={cn(lineBorder, inset && collapsed && "hidden")}
              >
                {hasRailPlaces ? <SidebarGroup>{placeNavItems}</SidebarGroup> : null}
                {sidebarExtra}
              </Sidebar>
            </div>
          )
        : isRailSidebar && (medium || inset)
          ? (
            <Rail
              aria-label={hasRailPlaces ? railAriaLabel : navAriaLabel}
              header={effectiveRailHeader}
              footer={railFooter ?? sidebarFooter}
              animated={animated}
              tint={tints?.sidebar}
              className={cn(lineBorder, railStyle)}
            >
              {hasRailPlaces ? railPlaceNavItems : placeNavItems}
            </Rail>
          )
        : sheetTabsDockSidebar
          ? (
            <Sidebar
              toggle="head"
              aria-label={extraAriaLabel}
              collapsed={collapsed}
              onCollapsedChange={setCollapsed}
              collapseOnBlur={sidebarCollapseOnBlur}
              search={sidebarSearch}
              animated={animated}
              tint={tints?.sidebar}
              header={sidebarHeader}
              railHeader={railHeader}
              footer={sidebarFooter}
            >
              {sidebarExtra}
            </Sidebar>
          )
        : effectiveNav === "rail"
          ? (
            <Rail aria-label={navAriaLabel} animated={animated} tint={tints?.sidebar} header={railHeader} footer={sidebarFooter} className={lineBorder}>
              {placeNavItems}
            </Rail>
          )
          : undefined

  const narrowBottomBar = narrowUsesBottomTabs ? (
    <BottomTabs aria-label={navAriaLabel} value={place} onValueChange={onPlaceChange} onReselect={onPlaceReselect} action={bottomAction} tint={tints?.toolbar} swipe={swipeActive ? swipe.area : undefined}>
      {places.map((item) => (
        <BottomTab
          key={item.id}
          value={item.id}
          icon={renderPlaceIcon(item.icon)}
          activeIcon={item.activeIcon !== undefined ? renderPlaceIcon(item.activeIcon) : undefined}
          disabled={item.disabled}
        >
          {item.label}
        </BottomTab>
      ))}
    </BottomTabs>
  ) : undefined

  const drawer = hasDrawer ? (
    <Drawer
      aria-label={drawerIncludesPlaces ? navAriaLabel : extraAriaLabel}
      open={isDrawerOpen}
      onOpenChange={setDrawerOpen}
      search={!!sidebarSearch}
      animated={animated}
      tint={tints?.sidebar}
      header={sidebarHeader ?? <SidebarRow>{drawerIncludesPlaces ? brandName : (sidebarExtraLabel ?? brandName)}</SidebarRow>}
      footer={narrow || effectiveNav !== "rail" ? sidebarFooter : undefined}
    >
      {narrow && hasRailPlaces ? <SidebarGroup label={railAriaLabel}>{railPlaceNavItems}</SidebarGroup> : null}
      {drawerIncludesPlaces ? <SidebarGroup>{placeNavItems}</SidebarGroup> : null}
      {sidebarExtra}
    </Drawer>
  ) : null

  const measuredContent =
    effectiveMeasure === "full" ? (
      children
    ) : (
      <div data-slot="theme-shell-measure" data-measure={effectiveMeasure} className={MEASURE[effectiveMeasure]}>
        {children}
      </div>
    )
  // Keep the content subtree mounted when the phone gesture becomes available.
  const content = swipeActive ? (
    <div ref={swipe.page} {...swipe.area} data-slot="theme-shell-swipe" className="h-full min-h-0">
      {measuredContent}
    </div>
  ) : (
    <div className="contents">{measuredContent}</div>
  )

  const shell = (
    <AppShell
      frame={resolved.shell}
      top={inset ? "inset" : useUnifiedTop ? "unified" : "bar"}
      defaultSidebarWidth={inset ? 280 : undefined}
      ground={effectiveGround}
      desktop={desktop}
      contentLabel={resolvedContentLabel}
      steps={steps}
      inspector={inspector}
      inspectorAt={inspectorAt}
      actions={actions}
      titleBar={narrow ? narrowTitleBar : wideTitleBar}
      sidebar={wideSidebar}
      sidebarHead={useUnifiedTop ? <ToolbarBrand name={brandName} mark={brandMark} /> : undefined}
      sidebarCollapsed={useUnifiedTop ? collapsed : undefined}
      onSidebarCollapsedChange={useUnifiedTop ? setCollapsed : undefined}
      dragProps={useUnifiedTop ? dragProps : undefined}
      windowControls={useUnifiedTop ? windowControls : undefined}
      topActions={useUnifiedTop && (tools || searchControl) ? <Toolbar aria-label={brandName}>{searchControl}{tools}</Toolbar> : undefined}
      tabs={documents ? (narrow ? tabs : undefined) : narrow ? undefined : effectiveNav === "strip" ? (
        <>
          <NavStrip {...navigation} tint={tints?.toolbar} />
          {tabs}
        </>
      ) : keysRow ? <>{keysRow}{tabs}</> : tabs}
      status={!narrow && resolved.statusBar ? status : undefined}
      footer={narrow ? undefined : wideFooter}
      bottomBar={!narrow && effectiveNav === "dock" ? <NavDock {...navigation} tint={tints?.toolbar} /> : narrowBottomBar}
      className={windowClass ? (className ? `${windowClass} ${className}` : windowClass) : className}
    >
      <ShellSidebarSync onChange={setSidebarMode} />
      <SidebarMemory.Provider value={null}>{content}</SidebarMemory.Provider>
      {drawer}
      <SidebarMemory.Provider value={null}>{overlays}</SidebarMemory.Provider>
    </AppShell>
  )
  return (
    <FrameTintsContext.Provider value={tints}>
      <SidebarMemory.Provider value={sidebarMemory}>{shell}</SidebarMemory.Provider>
    </FrameTintsContext.Provider>
  )
}

/** `ThemeShell` under the name that says what drives it: a `FrameId` preset or `FrameDef`. */
function FrameShell(props: FrameShellProps) {
  return <ThemeShell {...props} />
}

export { FrameShell, ThemeShell }
