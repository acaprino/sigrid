// A dock: panels the person lays out, in groups of tabs they split, move, float, fill the dock with and close.
// The docking is Dockview's (`dockview-react`: an npm dependency, pinned, see THIRD_PARTY.md), whole and as it is: the
// grid, the floating groups, the windows of their own, the drags and their drop targets, the groups of tabs, the
// layout saved and put back (`toJSON`/`fromJSON`), the announcements to a screen reader. The look and the words are the
// toolkit's. It has its own entry of the package (`./dock`): an app without a dock does not load Dockview.
// - The look: a theme of Dockview (`sigrid-dock`, dock.css) whose variables are the toolkit's tokens, so the dock
//   follows the theme, the scheme, the shape (square corners under `square`) and the density, read live from the page.
//   Dockview's own stylesheet and the toolkit's are put in the page by the part: the app imports no CSS.
// - The tab is `DockTab`: the title (live), an icon or a colour, a count, the close button (and a middle press closes).
//   The app passes what a tab shows in the panel's `params` (`DockTabParams`), or makes its own tab around `DockTab`.
// - The bar of a group has its buttons (`groupActions`): float the group, put a floating group back in the layout,
//   fill the dock with the group (the others out of the keys' way meanwhile) and put it back, open it in a window of
//   its own, close it. The menu of a tab (right press, Menu key) closes it, the others or all, moves it to another group
//   or a new one, splits its group to the right or below, fills, floats, opens it in a window: in the app's words
//   (`useWords().dock`), and worked from the keys as a menu is (the arrows, Enter, Escape); `getTabContextMenuItems`
//   replaces it, `dockTabMenu` gives it to an app that adds its own. So every move of a drag has a way without one.
// - A narrow dock (`tabsBelow`, a phone) shows its groups as the tabs of one group, each panel the whole width; the
//   person's layout comes back when it is wide again, in the proportions it had wide (a dock made narrow is laid out
//   wide first). Its tab menu offers no move or split while it is narrow.
// - The layout is the app's to keep: `layout` is put back when the dock is made (checked first: `isDockLayout`; a
//   layout that cannot be put back gives way to `defaultLayout`), and `onLayoutChange` is told the layout once it
//   settles (`layoutDelay`), and when the dock goes away with a change not yet told.
// - Dragging works by pointer events (`dndStrategy="pointer"`), which a desktop webview does not intercept; pass
//   `dndStrategy="html5"` to take drops from outside the dock. Floating groups stay in the window. A window of its own
//   needs a page of the app to open (`popout`, its address): without one there is none.
// - What Dockview gives is all there: every other prop of `DockviewReact` passes through (`components`,
//   `tabComponents`, `onDidDrop`, `singleTabMode`, `locked`, ...), and `onReady` hands over Dockview's `DockviewApi`.
import * as React from 'react'
import {
  DockviewReact,
  type DockviewApi,
  type DockviewGroupPanel,
  type DockviewGroupPanelApi,
  type DockviewMessages,
  type DockviewPanelApi,
  type DockviewTabGroupColorEntry,
  type DockviewTheme,
  type GetTabContextMenuItemsParams,
  type IContextMenuItemComponentProps,
  type IDockviewHeaderActionsProps,
  type IDockviewPanel,
  type IDockviewPanelHeaderProps,
  type IDockviewReactProps,
  type IWatermarkPanelProps,
  type ReactContextMenuItemConfig,
  type SerializedDockview,
} from 'dockview-react'
import dockviewCss from 'dockview-react/dist/styles/dockview.css?inline'
import { COLORS, COLOR_NAMES } from '../colors'
import { Empty } from '../components/empty'
import { Icon, type IconName } from '../icons'
import { useChartScheme } from '../internal/chart-scheme'
import { ChevronRight } from '../internal/chrome-glyphs'
import { ensureStyle } from '../internal/look'
import { useMotionAllowed } from '../internal/motion'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Count, type CountProps } from '../primitives/count'
import { Dot } from '../primitives/dot'
import { Tooltip } from '../primitives/tooltip'
import { useWords, type Words } from '../words'
import dockCss from './dock.css?inline'

const DOCKVIEW_STYLE_ID = 'sigrid-dockview-base'
/** The name `dockview-react` writes in a saved layout for a panel drawn by the default tab (the dock always has one). */
const DEFAULT_TAB = 'props.defaultTabComponent'
const DOCK_STYLE_ID = 'sigrid-dock-look'

/** What a panel's `params` may carry for its tab (`DockTab`): kept with the layout, as the rest of `params`. */
export type DockTabParams = {
  /** An icon before the title. */
  icon?: IconName | undefined
  /** A colour the person chose (one of `COLORS`), as a dot before the title, where there is no icon. */
  color?: string | undefined
  /** `false`: the tab has no close button, and the menu does not close it. */
  closable?: boolean | undefined
}

/** The buttons of a group's bar, in this order. */
export type DockGroupAction = 'float' | 'maximize' | 'popout' | 'close'

/** The buttons a group's bar has when the app names none. */
export const DOCK_GROUP_ACTIONS: readonly DockGroupAction[] = ['float', 'maximize', 'popout']

/** How long the layout must stay still before `onLayoutChange` is told, in ms. */
export const DOCK_LAYOUT_DELAY_MS = 400

/** The width a dock made narrow is first laid out at (at least twice `tabsBelow`): a desktop window's. */
const DOCK_LAID_OUT_WIDE = 1024

/** The width of the dock, in px, under which its groups are shown as the tabs of one group (`tabsBelow`). */
export const DOCK_TABS_BELOW = 480

export type DockProps = Omit<IDockviewReactProps, 'onReady' | 'theme' | 'className' | 'popoutUrl'> & {
  /** The name of the dock's region (`aria-label`); the words' «Panels» when absent. */
  label?: string | undefined
  className?: string | undefined
  /** Dockview's api, once the dock is made and its layout put back. */
  onReady?: ((api: DockviewApi) => void) | undefined
  /** A layout to put back when the dock is made (the app's saved `onLayoutChange`), checked first (`isDockLayout`). Read once. */
  layout?: unknown
  /**
   * Lays the panels out when there is no layout to put back, or it could not be. A dock made narrower than `tabsBelow`
   * runs it at a desktop width (`api.width` is then 1024, or twice `tabsBelow`): size the panels for a wide dock.
   */
  defaultLayout?: ((api: DockviewApi) => void) | undefined
  /** Told the layout once it settles after a change, to keep it. */
  onLayoutChange?: ((layout: SerializedDockview) => void) | undefined
  /** How long the layout stays still before `onLayoutChange` is told, in ms. */
  layoutDelay?: number | undefined
  /** The address of a blank page of the app, for groups opened in a window of their own; without it there are no such windows. */
  popout?: string | undefined
  /** The buttons of a group's bar (`DOCK_GROUP_ACTIONS` when absent); `false` for none. */
  groupActions?: readonly DockGroupAction[] | false | undefined
  /** What a dock with nothing open shows: a title, or a whole element. The words' «Nothing is open» when absent. */
  empty?: React.ReactNode
  /** The space between the groups, in px (0: they meet at a hairline). */
  gap?: number | undefined
  /**
   * Under this width of the dock, in px, the groups of the grid are shown as the tabs of one group, so each panel has
   * the whole width (a phone, a narrow window); the person's layout comes back when the dock is wide again, with what
   * they closed or opened meanwhile, and it is that layout `onLayoutChange` is told. `DOCK_TABS_BELOW` when absent;
   * `false`: never.
   */
  tabsBelow?: number | false | undefined
  /** Motion for this dock only (the tabs sliding as one is dragged), over `MotionProvider`. */
  animated?: boolean | undefined
}

type DockSettings = {
  groupActions: readonly DockGroupAction[]
  floating: boolean
  popout: boolean
  empty: React.ReactNode
}

const DockSettingsContext = React.createContext<DockSettings>({ groupActions: DOCK_GROUP_ACTIONS, floating: true, popout: false, empty: undefined })

/** The toolkit's eighteen colours, for the groups of tabs. */
const TAB_GROUP_COLORS: DockviewTabGroupColorEntry[] = COLORS.map((value) => ({ id: COLOR_NAMES[value].toLowerCase(), value, label: COLOR_NAMES[value] }))

const own = (record: Readonly<Record<string, unknown>>, key: string) => Object.prototype.hasOwnProperty.call(record, key)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** What a dock can put back: the components it draws with, and whether it has floating groups and windows of their own. */
export type DockLayoutOptions = {
  components: Readonly<Record<string, unknown>>
  tabComponents?: Readonly<Record<string, unknown>> | undefined
  /** `false` where the dock has no floating groups (`disableFloatingGroups`). */
  floating?: boolean | undefined
  /** Whether the dock has windows of their own (a `popout` page). */
  popout?: boolean | undefined
}

/**
 * Whether a value is a layout the dock can put back: Dockview's serialized layout, with at least one panel, every
 * panel drawn by a component the dock knows (`components`, and `tabComponents` for a tab of its own), no floating
 * group where the dock has none (`floating: false`) and no window of its own unless the dock has them (`popout`). A
 * saved layout from an older app, or from other data, is not one.
 */
export function isDockLayout(
  value: unknown,
  options: DockLayoutOptions,
): value is SerializedDockview {
  if (!isRecord(value) || !isRecord(value.grid) || !isRecord(value.grid.root) || !isRecord(value.panels)) return false
  const panels = Object.values(value.panels)
  if (panels.length === 0) return false
  for (const panel of panels) {
    if (!isRecord(panel) || typeof panel.id !== 'string') return false
    if (typeof panel.contentComponent !== 'string' || !own(options.components, panel.contentComponent)) return false
    const tab = panel.tabComponent
    if (tab !== undefined && tab !== DEFAULT_TAB && (typeof tab !== 'string' || !options.tabComponents || !own(options.tabComponents, tab))) return false
  }
  if (!options.popout && Array.isArray(value.popoutGroups) && value.popoutGroups.length > 0) return false
  if (options.floating === false && Array.isArray(value.floatingGroups) && value.floatingGroups.length > 0) return false
  return true
}

/**
 * Puts a layout back in a dock (`isDockLayout` first): `true` when it is in place with at least one panel. A layout
 * that fails is cleared away, so the dock is empty and ready for a default layout.
 */
export function restoreDockLayout(api: DockviewApi, value: unknown, options: DockLayoutOptions): boolean {
  if (!isDockLayout(value, options)) return false
  try {
    api.fromJSON(value)
  } catch {
    api.clear()
    return false
  }
  if (api.panels.length > 0) return true
  api.clear()
  return false
}

type GridNode = SerializedDockview['grid']['root']
type GroupState = Exclude<GridNode['data'], unknown[]>
type Leaf = GridNode & { type: 'leaf'; data: GroupState }

function leavesOf(node: GridNode): Leaf[] {
  return Array.isArray(node.data) ? node.data.flatMap(leavesOf) : [node as Leaf]
}

/**
 * The groups of the grid as the tabs of one group, the active group's, in reading order: what a narrow dock shows.
 * `null` when the grid has one group already.
 */
function asTabs(layout: SerializedDockview): SerializedDockview | null {
  const { root, ...grid } = layout.grid
  const leaves = leavesOf(root)
  if (leaves.length < 2) return null
  const active = leaves.find((leaf) => leaf.data.id === layout.activeGroup) ?? leaves[0]!
  const views = leaves.flatMap((leaf) => leaf.data.views)
  const tabGroups = leaves.flatMap((leaf) => leaf.data.tabGroups ?? [])
  const activeView = active.data.activeView ?? views[0]
  const one: Leaf = {
    type: 'leaf',
    data: { ...active.data, views, ...(activeView !== undefined && { activeView }), ...(tabGroups.length > 0 && { tabGroups }) },
    size: (grid.orientation as string) === 'HORIZONTAL' ? grid.width : grid.height,
  }
  return { ...layout, grid: { width: grid.width, height: grid.height, orientation: grid.orientation, root: { type: 'branch', data: [one], size: root.size } }, activeGroup: active.data.id }
}

/**
 * The person's layout from before the dock was narrow, with what changed since (`now`): the panels closed are taken
 * out of their groups (a group left empty goes), the ones opened join the group being worked in, the tab shown is
 * shown again, and the floating groups and the panels' state are today's.
 */
function backFromTabs(wide: SerializedDockview, now: SerializedDockview): SerializedDockview {
  const nowLeaves = leavesOf(now.grid.root)
  const shown = nowLeaves.flatMap((leaf) => leaf.data.views)
  const placed = new Set<string>()
  const prune = (node: GridNode): GridNode | null => {
    if (Array.isArray(node.data)) {
      const data = node.data.map(prune).filter((child): child is GridNode => child !== null)
      return data.length > 0 ? { ...node, data } : null
    }
    const views = node.data.views.filter((id) => shown.includes(id))
    if (views.length === 0) return null
    views.forEach((id) => placed.add(id))
    const tabGroups = node.data.tabGroups?.map((tabs) => ({ ...tabs, panelIds: tabs.panelIds.filter((id) => views.includes(id)) })).filter((tabs) => tabs.panelIds.length > 0)
    const activeView = node.data.activeView !== undefined && views.includes(node.data.activeView) ? node.data.activeView : views[0]
    const { tabGroups: _was, ...data } = node.data
    return { ...node, data: { ...data, views, ...(activeView !== undefined && { activeView }), ...(tabGroups && tabGroups.length > 0 && { tabGroups }) } }
  }
  const root = prune(wide.grid.root)
  if (!root || !Array.isArray(root.data)) return now
  const leaves = leavesOf(root)
  const working = nowLeaves.find((leaf) => leaf.data.id === now.activeGroup) ?? nowLeaves[0]
  const home = leaves.find((leaf) => leaf.data.id === working?.data.id) ?? leaves[0]!
  home.data.views.push(...shown.filter((id) => !placed.has(id)))
  const showing = working?.data.activeView
  const holder = showing === undefined ? undefined : leaves.find((leaf) => leaf.data.views.includes(showing))
  if (holder) holder.data.activeView = showing
  // The group being worked in stays so; a floating one too.
  const activeGroup = working && working.data.id === now.activeGroup ? (holder ?? home).data.id : now.activeGroup
  return { ...now, grid: { width: wide.grid.width, height: wide.grid.height, orientation: wide.grid.orientation, root }, ...(activeGroup !== undefined && { activeGroup }) }
}

/** A layout as text, in one form whether it was read wide or put back from narrow: what tells two layouts apart. */
function layoutText(layout: SerializedDockview): string {
  return JSON.stringify(backFromTabs(layout, layout))
}

// Dockview's grid as it lives, past its layout: each branch's proportions as Dockview keeps them. shortcut: read through
// Dockview's private grid (the version is pinned); read them from its api once Dockview gives them there.
type LiveNode = { children?: LiveNode[]; splitview?: { proportions?: readonly (number | undefined)[] }; view?: { id?: string } }

/**
 * `layout` (read now) with the sizes of the proportions Dockview keeps, not the sizes it shows: pressed narrow, or held at
 * a group's least or most, the grid shows other sizes than the ones it goes back to once there is room. Each branch keeps
 * the room its children have in `layout`, shared as Dockview would share it. `layout` as it is where the grids differ.
 */
function keptSizes(layout: SerializedDockview, api: DockviewApi): SerializedDockview {
  const live = (api as unknown as { component?: { gridview?: { root?: LiveNode } } }).component?.gridview?.root
  const same = (node: GridNode, from: LiveNode): boolean =>
    Array.isArray(node.data)
      ? from.children?.length === node.data.length && node.data.every((child, at) => same(child, from.children![at]!))
      : from.children === undefined && from.view?.id === node.data.id
  const sized = (node: GridNode, from: LiveNode): GridNode => {
    if (!Array.isArray(node.data)) return node
    const children = node.data
    const read = from.splitview?.proportions
    const shares = read?.length === children.length ? read : []
    let room = 0
    let whole = 0
    children.forEach((child, at) => {
      const share = shares[at]
      if (share === undefined) return
      room += child.size ?? 0
      whole += share
    })
    const data = children.map((child, at) => {
      const next = sized(child, from.children![at]!)
      const share = shares[at]
      return share === undefined || whole <= 0 ? next : { ...next, size: (share / whole) * room }
    })
    return { ...node, data }
  }
  return live && same(layout.grid.root, live) ? { ...layout, grid: { ...layout.grid, root: sized(layout.grid.root, live) } } : layout
}

/** Whether a panel is on screen (its tab shown, its group not hidden behind a filled one): live. */
export function useDockPanelVisible(api: DockviewPanelApi): boolean {
  return React.useSyncExternalStore(
    React.useCallback((notify: () => void) => {
      const subscription = api.onDidVisibilityChange(notify)
      return () => subscription.dispose()
    }, [api]),
    () => api.isVisible,
    () => true,
  )
}

/** A panel's title: live. */
export function useDockTitle(api: DockviewPanelApi): string {
  return React.useSyncExternalStore(
    React.useCallback((notify: () => void) => {
      const subscription = api.onDidTitleChange(notify)
      return () => subscription.dispose()
    }, [api]),
    () => api.title ?? '',
    () => api.title ?? '',
  )
}

function closable(panel: IDockviewPanel): boolean {
  return (panel.params as DockTabParams | undefined)?.closable !== false
}

/** Puts a floating group back in the layout, as a new group at the right of the grid. */
function dockGroup(group: DockviewGroupPanel): void {
  group.api.moveTo({ position: 'right' })
}

/** The groups a tab can be moved into from its menu: the other groups of the grid and the floating ones. */
function moveTargets(api: DockviewApi, group: DockviewGroupPanel): DockviewGroupPanel[] {
  return api.groups.filter((other) => other !== group && (other.api.location.type === 'grid' || other.api.location.type === 'floating'))
}

/** A group named by what it holds: the titles of its tabs. */
function groupName(group: DockviewGroupPanel): string {
  return group.panels.map((panel) => panel.title ?? panel.id).join(', ')
}

/**
 * The «Move to» entry of a tab's menu: it opens, under itself, the list of the other groups and a new group, so a tab
 * goes anywhere without a drag. Its words come in `componentProps` (`{ words }`), as the menu's.
 */
function DockMoveItem({ panel, group, api, close, componentProps }: IContextMenuItemComponentProps) {
  const { words } = componentProps as { words: Words['dock'] }
  const [open, setOpen] = React.useState(false)
  const list = React.useId()
  const first = React.useRef<HTMLDivElement>(null)
  const self = React.useRef<HTMLDivElement>(null)
  // The list opened or closed: the menu, taller or shorter, is kept inside the dock, and the list's first entry takes
  // the focus, so the keys go on from there.
  React.useLayoutEffect(() => {
    const menu = self.current?.closest<HTMLElement>('.dv-context-menu')
    if (menu) keepMenuInView(menu)
    if (open) focusMenuItem(first.current)
  }, [open])
  const move = (to: DockviewGroupPanel | null) => {
    close()
    panel.api.moveTo({ group: to ?? api.addGroup({ direction: 'right' }) })
  }
  const targets = moveTargets(api, group)
  return (
    <div ref={self} role="none" data-slot="dock-move">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- the menu's keys are the menu's own (`keyboardMenu`). */}
      <div
        role="menuitem"
        tabIndex={-1}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        className="dv-context-menu-item gap-2"
        onClick={() => setOpen((was) => !was)}
      >
        <span className="min-w-0 flex-1 truncate">{words.moveTo}</span>
        <ChevronRight aria-hidden className={cn('size-3.5 shrink-0 text-ink-mute', open ? 'rotate-90' : 'rtl:rotate-180')} />
      </div>
      {open ? (
        <div id={list} role="menu" aria-label={words.moveTo} data-slot="dock-move-targets">
          {[...targets, null].map((to, index) => (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- the menu's keys are the menu's own (`keyboardMenu`).
            <div
              key={to?.id ?? 'new'}
              ref={index === 0 ? first : undefined}
              role="menuitem"
              tabIndex={-1}
              className="dv-context-menu-item"
              onClick={() => move(to)}
            >
              <span className="min-w-0 truncate">{to ? groupName(to) : words.newGroup}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/**
 * The menu of a tab, in the app's words: close it, close the others, close all (the tabs that can be closed); move it
 * to another group or a new one, or split its group to the right or below (so nothing needs a drag); fill the dock with
 * its group or put it back; float it or put its group back in the layout; open it in a window of its own (with
 * `popout`). For an app that adds its own entries to it (`getTabContextMenuItems`). While the dock shows its groups as
 * the tabs of one (`tabsBelow`) it offers no move and no split, which the one group could not show; `narrow` says so
 * where the dock cannot (by default, read from the dock around the group).
 */
export function dockTabMenu(
  { panel, group, api }: GetTabContextMenuItemsParams,
  words: Words['dock'],
  options: { floating?: boolean | undefined; popout?: boolean | undefined; narrow?: boolean | undefined } = {},
): ReactContextMenuItemConfig[] {
  const narrow = options.narrow ?? group.element.closest('[data-slot="dock"]')?.hasAttribute('data-narrow') ?? false
  const others = group.panels.filter((other) => other !== panel && closable(other))
  const all = group.panels.filter(closable)
  const where = group.api.location.type
  const items: ReactContextMenuItemConfig[] = [
    { label: words.close(panel.title ?? ''), action: () => panel.api.close(), disabled: !closable(panel) },
    { label: words.closeOthers, action: () => others.forEach((other) => other.api.close()), disabled: others.length === 0 },
    { label: words.closeAll, action: () => all.forEach((other) => other.api.close()), disabled: all.length === 0 },
    { element: separator() },
  ]
  if (!narrow && (where === 'grid' || where === 'floating')) {
    items.push({ label: words.moveTo, component: DockMoveItem, componentProps: { words } })
    if (where === 'grid') {
      // A tab alone in its group has nothing to split from.
      const alone = group.panels.length < 2
      items.push(
        { label: words.splitRight, action: () => panel.api.moveTo({ group, position: 'right' }), disabled: alone },
        { label: words.splitBelow, action: () => panel.api.moveTo({ group, position: 'bottom' }), disabled: alone },
      )
    }
    items.push({ element: separator() })
  }
  if (where === 'grid') {
    items.push(
      group.api.isMaximized()
        ? { label: words.restore, action: () => group.api.exitMaximized() }
        : { label: words.maximize, action: () => group.api.maximize(), disabled: gridGroups(api) < 2 },
    )
    if (options.floating !== false) items.push({ label: words.float, action: () => api.addFloatingGroup(panel) })
  } else if (where === 'floating') {
    items.push({ label: words.dock, action: () => dockGroup(group) })
  }
  if (options.popout && where !== 'popout') items.push({ label: words.popout, action: () => void api.addPopoutGroup(panel) })
  return items
}

/** The room a tab's menu keeps from the edges of the dock, in px. */
const MENU_MARGIN = 8

/**
 * Keeps an open tab's menu inside the dock: never taller than it (the entries scroll), and moved in from an edge it
 * would pass. Again whenever the menu grows or shrinks (the list under «Move to»).
 */
function keepMenuInView(menu: HTMLElement): void {
  const wrapper = menu.parentElement
  const root = wrapper?.parentElement?.parentElement
  if (!wrapper || !root) return
  const room = root.getBoundingClientRect()
  menu.style.setProperty('--dock-menu-room', `${Math.max(0, room.height - 2 * MENU_MARGIN)}px`)
  wrapper.style.transform = ''
  const box = wrapper.getBoundingClientRect()
  const shift = (start: number, end: number, from: number, to: number) => {
    const move = end > to - MENU_MARGIN ? to - MENU_MARGIN - end : 0
    return start + move < from + MENU_MARGIN ? from + MENU_MARGIN - start : move
  }
  const x = shift(box.left, box.right, room.left, room.right)
  const y = shift(box.top, box.bottom, room.top, room.bottom)
  if (x !== 0 || y !== 0) wrapper.style.transform = `translate(${x}px, ${y}px)`
}

/** Puts the focus on an entry of a tab's menu, the menu scrolled to show it. */
function focusMenuItem(item: HTMLElement | null): void {
  if (!item) return
  item.tabIndex = -1
  item.focus({ preventScroll: true })
  const menu = item.closest<HTMLElement>('.dv-context-menu')
  if (!menu) return
  const seen = menu.getBoundingClientRect()
  const at = item.getBoundingClientRect()
  if (at.top < seen.top) menu.scrollTop -= seen.top - at.top
  else if (at.bottom > seen.bottom) menu.scrollTop += at.bottom - seen.bottom
}

/**
 * Makes a tab's menu, as Dockview opens it, work from the keys as a menu does: its first entry takes the focus; the
 * arrows, Home and End go through the entries in sight; Enter and Space choose; the arrow toward the end opens a list
 * under an entry («Move to»), the one toward the start and Escape close it; Tab and Escape close the menu. When the
 * menu goes away the focus goes back to what had it, or to the tab of the panel where it was moved, if nothing else
 * took it.
 */
function keyboardMenu(menu: HTMLElement, opener: HTMLElement | null, panel: IDockviewPanel): void {
  const doc = menu.ownerDocument
  const items = () => Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter((item) => item.getClientRects().length > 0)
  const focus = (item: HTMLElement | undefined) => focusMenuItem(item ?? null)
  const dismiss = () => doc.defaultView?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  menu.addEventListener('keydown', (event) => {
    const list = items()
    const current = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[role="menuitem"]') : null
    const at = current ? list.indexOf(current) : -1
    const inner = current?.parentElement?.closest<HTMLElement>('[role="menu"]')
    const sub = inner && inner !== menu ? inner : null
    const owner = sub ? list.find((item) => item.getAttribute('aria-controls') === sub.id) ?? null : null
    const rtl = getComputedStyle(menu).direction === 'rtl'
    const toEnd = rtl ? 'ArrowLeft' : 'ArrowRight'
    const toStart = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (event.key === 'ArrowDown') focus(list[(at + 1) % list.length])
    else if (event.key === 'ArrowUp') focus(list[(at - 1 + list.length) % list.length])
    else if (event.key === 'Home') focus(list[0])
    else if (event.key === 'End') focus(list[list.length - 1])
    else if (event.key === 'Enter' || event.key === ' ') {
      if (current && current.getAttribute('aria-disabled') !== 'true') current.click()
    } else if (event.key === toEnd && current?.getAttribute('aria-haspopup') === 'menu') {
      if (current.getAttribute('aria-expanded') !== 'true') current.click()
    } else if ((event.key === toStart || event.key === 'Escape') && owner) {
      owner.click()
      focus(owner)
    } else if (event.key === 'Tab') dismiss()
    else return
    event.preventDefault()
    event.stopPropagation()
  })
  const host = menu.parentElement?.parentElement
  if (host) {
    const watch = new MutationObserver(() => {
      if (menu.isConnected) return
      watch.disconnect()
      if (doc.activeElement !== null && doc.activeElement !== doc.body) return
      const back = opener?.isConnected ? opener : panel.view.tab.element.closest<HTMLElement>('.dv-tab')
      if (back?.isConnected) back.focus({ preventScroll: true })
    })
    watch.observe(host, { childList: true })
  }
  keepMenuInView(menu)
  focus(items()[0])
}

function separator(): HTMLElement {
  const line = document.createElement('div')
  line.className = 'dv-context-menu-separator'
  line.setAttribute('role', 'separator')
  return line
}

function gridGroups(api: DockviewApi): number {
  return api.groups.filter((group) => group.api.location.type === 'grid').length
}

/** What a group's bar needs to know of the group, read again on every change of the layout. */
function useGroupState(group: DockviewGroupPanelApi, dock: DockviewApi) {
  const read = React.useCallback(
    () => `${group.location.type}:${group.location.type === 'grid' && group.isMaximized() ? 1 : 0}:${gridGroups(dock) > 1 ? 1 : 0}`,
    [group, dock],
  )
  const key = React.useSyncExternalStore(
    React.useCallback(
      (notify: () => void) => {
        const subscriptions = [group.onDidLocationChange(notify), dock.onDidMaximizedGroupChange(notify), dock.onDidLayoutChange(notify)]
        return () => subscriptions.forEach((subscription) => subscription.dispose())
      },
      [group, dock],
    ),
    read,
    read,
  )
  const [where, maximized, several] = key.split(':')
  return { where: where as 'grid' | 'floating' | 'popout' | 'edge', maximized: maximized === '1', several: several === '1' }
}

function GroupButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return (
    <Tooltip label={label}>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={label}
        className={cn('text-ink-mute hover:text-ink', FOCUS_RING_INSET)}
        // A press on a button of the bar is not the start of a drag of the group.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onPress}
      >
        <Icon name={icon} className="size-3.5" />
      </Button>
    </Tooltip>
  )
}

/** The buttons of a group's bar (`groupActions`). */
export function DockGroupActions({ api, containerApi, group }: IDockviewHeaderActionsProps) {
  const words = useWords().dock
  const { groupActions, floating, popout } = React.useContext(DockSettingsContext)
  const { where, maximized, several } = useGroupState(api, containerApi)
  const buttons: React.ReactNode[] = []
  for (const action of groupActions) {
    if (action === 'float') {
      if (floating && where === 'grid' && !maximized) buttons.push(<GroupButton key="float" label={words.float} icon="layers" onPress={() => containerApi.addFloatingGroup(group)} />)
      else if (where === 'floating') buttons.push(<GroupButton key="float" label={words.dock} icon="layout" onPress={() => dockGroup(group)} />)
    } else if (action === 'maximize') {
      if (where === 'grid' && maximized) buttons.push(<GroupButton key="maximize" label={words.restore} icon="windowRestore" onPress={() => api.exitMaximized()} />)
      else if (where === 'grid' && several) buttons.push(<GroupButton key="maximize" label={words.maximize} icon="windowMaximize" onPress={() => api.maximize()} />)
    } else if (action === 'popout') {
      if (popout && where !== 'popout') buttons.push(<GroupButton key="popout" label={words.popout} icon="external" onPress={() => void containerApi.addPopoutGroup(group)} />)
    } else if (action === 'close') {
      buttons.push(<GroupButton key="close" label={words.closeGroup} icon="close" onPress={() => api.close()} />)
    }
  }
  if (buttons.length === 0) return null
  return (
    <div data-slot="dock-group-actions" className="flex h-full items-center gap-0.5 px-1">
      {buttons}
    </div>
  )
}

export type DockTabProps = IDockviewPanelHeaderProps & {
  /** A count after the title (things in the panel); nothing, or zero, shows nothing. */
  count?: number | string | null | undefined
  /**
   * What the count counts, read after the number by screen readers: a word that holds for every number, or a function
   * of the value that gives the right form for it (`(n) => (n === 1 ? 'line' : 'lines')`), as `Count`'s `label`.
   */
  countLabel?: CountProps['label']
  /** In place of the panel's `params` (`DockTabParams`). */
  icon?: IconName | undefined
  color?: string | undefined
  closable?: boolean | undefined
}

/**
 * The tab of a panel: its title (live), an icon or a colour, a count, and the close button (a middle press closes too).
 * A tab whose panel comes on screen is brought into sight in its strip (a layout put back, a panel opened by a command).
 */
export function DockTab({ api, params, tabLocation, count, countLabel, icon, color, closable: closableProp }: DockTabProps) {
  const words = useWords().dock
  const title = useDockTitle(api)
  const tabParams = (params ?? {}) as DockTabParams
  const shownIcon = icon ?? tabParams.icon
  const shownColor = color ?? tabParams.color
  const canClose = (closableProp ?? tabParams.closable) !== false
  const middle = React.useRef(false)
  const crossPressed = React.useRef(false)
  const root = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (tabLocation !== 'header') return
    // Only the strip scrolls: never the page around the dock. Delta from bounding rects works in both LTR and RTL.
    const reveal = () => {
      const tab = root.current?.closest<HTMLElement>('.dv-tab')
      const strip = tab?.closest<HTMLElement>('.dv-tabs-container')
      if (!api.isVisible || !tab || !strip) return
      const tabRect = tab.getBoundingClientRect()
      const stripRect = strip.getBoundingClientRect()
      if (tabRect.width === 0 || stripRect.width === 0) return
      if (tabRect.left < stripRect.left) strip.scrollLeft += tabRect.left - stripRect.left
      else if (tabRect.right > stripRect.right) strip.scrollLeft += tabRect.right - stripRect.right
    }
    reveal()
    const subscription = api.onDidVisibilityChange(reveal)
    return () => subscription.dispose()
  }, [api, tabLocation])
  // Dockview owns the tab and moves focus after Delete/Backspace, but its
  // keyboard handler does not know about the toolkit's closable flag.
  React.useLayoutEffect(() => {
    const tab = root.current?.closest<HTMLElement>('.dv-tab[role="tab"]')
    if (!tab) return
    if (canClose) {
      tab.setAttribute('aria-keyshortcuts', 'Delete Backspace')
      tab.setAttribute('aria-description', words.close(title))
      return () => {
        tab.removeAttribute('aria-keyshortcuts')
        tab.removeAttribute('aria-description')
      }
    }
    const preventClose = (event: KeyboardEvent) => {
      if (event.target !== tab || (event.key !== 'Delete' && event.key !== 'Backspace')) return
      event.preventDefault()
      event.stopPropagation()
    }
    tab.addEventListener('keydown', preventClose)
    return () => tab.removeEventListener('keydown', preventClose)
  }, [canClose, title, words])
  // The cross is a pointer shortcut for the same action, also available in the tab menu.
  return (
    <div
      ref={root}
      data-slot="dock-tab"
      className="flex h-full max-w-64 min-w-0 items-center gap-2 ps-3 pe-1"
      onPointerDown={(event) => {
        middle.current = event.button === 1
        crossPressed.current = event.target instanceof Element && event.target.closest('[data-slot="dock-tab-close"]') !== null
      }}
      onPointerUp={(event) => {
        if (middle.current && event.button === 1 && canClose) {
          event.preventDefault()
          api.close()
        }
        middle.current = false
      }}
      onPointerLeave={() => {
        middle.current = false
      }}
    >
      {shownIcon ? <Icon name={shownIcon} className="size-3.5 shrink-0" /> : shownColor ? <Dot color={shownColor} /> : null}
      <span className="min-w-0 truncate">{title}</span>
      <Count value={count} label={countLabel} />
      {canClose ? (
        <span
          data-slot="dock-tab-close"
          aria-hidden="true"
          title={words.close(title)}
          // On touch only the chosen tab has its cross: a finger near the cross of a short tab would close it instead of
          // choosing it (the browser gives the tap to the nearest control). It keeps its room, so no tab changes width.
          className="grid cursor-pointer size-(--control-xs) shrink-0 place-items-center rounded-sm text-ink-mute opacity-0 hover:bg-selected hover:text-ink in-[.dv-active-tab]:opacity-100 in-[.dv-tab:hover]:opacity-100 pointer-coarse:in-[.dv-inactive-tab]:invisible"
          // Not the start of a drag of the tab.
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault()
            // Only a press that began on the cross closes. A tap that chose the tab began on the tab: WebKit gives its
            // click to the cross the choice brought under the finger.
            if (crossPressed.current) api.close()
          }}
        >
          <Icon name="close" className="size-3" />
        </span>
      ) : (
        <span aria-hidden className="w-1" />
      )}
    </div>
  )
}

/** What a dock with nothing open shows (`empty`). */
function DockEmpty(_props: IWatermarkPanelProps) {
  const words = useWords().dock
  const { empty } = React.useContext(DockSettingsContext)
  return (
    <div data-slot="dock-empty" className="flex size-full items-center justify-center bg-paper p-4">
      {empty === undefined || empty === null || typeof empty === 'string' ? <Empty title={empty ?? words.empty} /> : empty}
    </div>
  )
}

/** A dock: Dockview in the toolkit's look and words (see the top of this file). */
export function Dock({
  label,
  className,
  onReady,
  layout,
  defaultLayout,
  onLayoutChange,
  layoutDelay = DOCK_LAYOUT_DELAY_MS,
  popout,
  groupActions = DOCK_GROUP_ACTIONS,
  empty,
  gap = 0,
  tabsBelow = DOCK_TABS_BELOW,
  animated,
  components,
  tabComponents,
  getTabContextMenuItems,
  ...rest
}: DockProps) {
  const words = useWords().dock
  const box = React.useRef<HTMLDivElement>(null)
  const scheme = useChartScheme(box)
  const motion = useMotionAllowed(animated)

  // Dockview's stylesheet, then the toolkit's look of it, once per document, before the dock is drawn.
  React.useLayoutEffect(() => {
    const doc = box.current?.ownerDocument
    if (!doc) return
    ensureStyle(doc, DOCKVIEW_STYLE_ID, dockviewCss)
    ensureStyle(doc, DOCK_STYLE_ID, dockCss)
  }, [])

  // What the callbacks read when they run: the latest props, never the ones of the first render.
  const floating = rest.disableFloatingGroups !== true
  const latest = React.useRef({ onReady, layout, defaultLayout, onLayoutChange, layoutDelay, components, tabComponents, floating, popout, words, getTabContextMenuItems, tabsBelow })
  latest.current = { onReady, layout, defaultLayout, onLayoutChange, layoutDelay, components, tabComponents, floating, popout, words, getTabContextMenuItems, tabsBelow }

  // The api, once the dock is made. Dockview keeps its instance when React only pretends to take the dock away
  // (StrictMode, a hidden Activity) and calls `onReady` once: what listens to it lives in an effect on the api, which
  // is set up again after such a pretend.
  const [api, setApi] = React.useState<DockviewApi | null>(null)
  // What was last told (or put in place): the app is told a layout only where it differs.
  const told = React.useRef<string | null>(null)
  // The person's layout while the dock is narrow and shows its groups as the tabs of one (`tabsBelow`).
  const wide = React.useRef<SerializedDockview | null>(null)
  // The group that filled the dock when it went narrow: it fills it again once wide.
  const filled = React.useRef<string | null>(null)
  // The dock is putting a layout back itself: Dockview's change that follows (a microtask later) is not the person's.
  const putting = React.useRef(false)
  const kept = React.useCallback((made: DockviewApi) => (wide.current ? backFromTabs(wide.current, made.toJSON()) : made.toJSON()), [])

  const ready = React.useCallback((event: { api: DockviewApi }) => {
    const { api: made } = event
    const now = latest.current
    // A dock made narrow is laid out as a wide one first, so the layout it shows once widened has the sizes the app
    // asked for (`initialWidth` is in pixels), then at its own width.
    const width = made.width
    const limit = now.tabsBelow
    const below = limit !== false && width > 0 && width < limit
    if (below) made.layout(Math.max(DOCK_LAID_OUT_WIDE, limit * 2), made.height, true)
    const restored =
      now.layout !== undefined &&
      restoreDockLayout(made, now.layout, { components: now.components, tabComponents: now.tabComponents, floating: now.floating, popout: now.popout !== undefined })
    if (!restored) now.defaultLayout?.(made)
    const laid = made.toJSON()
    if (below) made.layout(width, made.height, true)
    told.current = layoutText(laid)
    setApi(made)
    now.onReady?.(made)
  }, [])

  // The layout told once it stays still; a change not yet told is told when the dock goes away.
  React.useEffect(() => {
    if (!api) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const tell = () => {
      timer = undefined
      const layout = kept(api)
      const text = layoutText(layout)
      if (text === told.current) return
      told.current = text
      latest.current.onLayoutChange?.(layout)
    }
    // Dockview tells a change of the layout in a microtask after it; the app is told once it stays still. A switch
    // between the groups and their tabs is no change.
    const subscription = api.onDidLayoutChange(() => {
      if (!latest.current.onLayoutChange || putting.current) return
      if (timer !== undefined) clearTimeout(timer)
      timer = setTimeout(tell, latest.current.layoutDelay)
    })
    return () => {
      subscription.dispose()
      if (timer !== undefined) clearTimeout(timer)
      if (!latest.current.onLayoutChange) return
      try {
        tell()
      } catch {
        // The dock is already taken apart: the last change is lost, as a change made while closing.
      }
    }
  }, [api, kept])

  // A group that fills the dock leaves the others pressed to nothing: out of the keys' way and the readers' too, until it
  // is restored. The floating groups stay usable over it.
  React.useEffect(() => {
    if (!api) return
    const hide = () => {
      const filled = api.hasMaximizedGroup()
      for (const group of api.groups) group.element.toggleAttribute('inert', filled && group.api.location.type === 'grid' && !group.api.isMaximized())
    }
    hide()
    const subscriptions = [api.onDidMaximizedGroupChange(hide), api.onDidLayoutChange(({ reasons }) => reasons.has('structure') && hide())]
    return () => {
      subscriptions.forEach((subscription) => subscription.dispose())
      for (const group of api.groups) group.element.removeAttribute('inert')
    }
  }, [api])

  // Narrow or not: the dock's own width, not the window's.
  const [narrow, setNarrow] = React.useState(false)
  React.useEffect(() => {
    const el = box.current
    if (!el || tabsBelow === false || typeof ResizeObserver === 'undefined') {
      setNarrow(false)
      return
    }
    const read = () => {
      const width = el.getBoundingClientRect().width
      setNarrow(width > 0 && width < tabsBelow)
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [tabsBelow])

  // A narrow dock shows its groups as the tabs of one group; a wide one the person's layout again. The panels are the
  // same ones, moved (`reuseExistingPanels`): nothing in them starts again. Not with windows of their own open, which
  // putting a layout back would open again.
  React.useEffect(() => {
    if (!api) return
    // What the dock does itself is no change of the person's: Dockview tells it in a microtask, before this one.
    const quietly = (change: () => void) => {
      putting.current = true
      change()
      queueMicrotask(() => {
        putting.current = false
      })
    }
    if (narrow && !wide.current) {
      if (gridGroups(api) < 2 || api.groups.some((group) => group.api.location.type === 'popout')) return
      const full = api.groups.find((group) => group.api.location.type === 'grid' && group.api.isMaximized())
      quietly(() => {
        // Read with its groups all shown: a filled group shows the others pressed to nothing.
        if (full) api.exitMaximizedGroup()
        const layout = keptSizes(api.toJSON(), api)
        const tabs = asTabs(layout)
        if (!tabs) return
        filled.current = full?.id ?? null
        wide.current = layout
        api.fromJSON(tabs, { reuseExistingPanels: true })
      })
    } else if (!narrow && wide.current) {
      const now = api.toJSON()
      const back = backFromTabs(wide.current, now)
      wide.current = null
      const full = filled.current
      filled.current = null
      if ((now.popoutGroups?.length ?? 0) === 0) {
        quietly(() => {
          api.fromJSON(back, { reuseExistingPanels: true })
          const group = full === null ? undefined : api.getGroup(full)
          if (group?.api.location.type === 'grid' && gridGroups(api) > 1) group.api.maximize()
        })
      }
    }
    // The menu of a tab reads it (`dockTabMenu`): no move or split while the groups are the tabs of one.
    box.current?.toggleAttribute('data-narrow', wide.current !== null)
  }, [api, narrow])

  const theme = React.useMemo<DockviewTheme>(
    () => ({
      name: 'sigrid',
      className: 'sigrid-dock',
      colorScheme: scheme,
      gap,
      dndOverlayMounting: 'absolute',
      dndPanelOverlay: 'group',
      dndTabIndicator: 'line',
      tabGroupIndicator: 'wrap',
      tabAnimation: motion ? 'smooth' : 'default',
    }),
    [scheme, gap, motion],
  )

  const appMessages = rest.messages
  const messages = React.useMemo<Partial<DockviewMessages>>(
    () => ({
      panelOpened: words.opened,
      panelClosed: words.closed,
      groupMaximized: words.maximized,
      groupRestored: words.restored,
      groupFloated: words.floated,
      groupDocked: words.docked,
      groupPoppedOut: words.poppedOut,
      closeTab: (title) => words.close(title),
      closeTabPlain: () => words.close(),
      ...appMessages,
    }),
    [words, appMessages],
  )

  // The menu of a tab: the app's (`getTabContextMenuItems`) or the toolkit's, made to work from the keys once Dockview
  // has opened it (in the same task, before anything else runs).
  const tabMenu = React.useCallback((params: GetTabContextMenuItemsParams) => {
    const now = latest.current
    const items = now.getTabContextMenuItems ? now.getTabContextMenuItems(params) : dockTabMenu(params, now.words, { floating: now.floating, popout: now.popout !== undefined })
    const doc = params.group.element.ownerDocument
    const opener = doc.activeElement instanceof HTMLElement ? doc.activeElement : null
    if (items.length > 0) {
      queueMicrotask(() => {
        const menus = doc.querySelectorAll<HTMLElement>('.dv-context-menu')
        const menu = menus[menus.length - 1]
        if (!menu || menu.dataset.keys !== undefined) return
        menu.dataset.keys = ''
        keyboardMenu(menu, opener, params.panel)
      })
    }
    return items
  }, [])

  const settings = React.useMemo<DockSettings>(
    () => ({ groupActions: groupActions === false ? [] : groupActions, floating, popout: popout !== undefined, empty }),
    [groupActions, floating, popout, empty],
  )

  return (
    <DockSettingsContext.Provider value={settings}>
      <div ref={box} data-slot="dock" data-gap={gap && gap > 0 ? '' : undefined} role="region" aria-label={label ?? words.label} className={cn('relative size-full min-h-0 min-w-0', className)}>
        <DockviewReact
          dndStrategy="pointer"
          floatingGroupBounds="boundedWithinViewport"
          tabGroupColors={TAB_GROUP_COLORS}
          defaultTabComponent={DockTab}
          rightHeaderActionsComponent={DockGroupActions}
          watermarkComponent={DockEmpty}
          getTabContextMenuItems={tabMenu}
          {...rest}
          components={components}
          tabComponents={tabComponents}
          messages={messages}
          theme={theme}
          popoutUrl={popout}
          onReady={ready}
        />
      </div>
    </DockSettingsContext.Provider>
  )
}
