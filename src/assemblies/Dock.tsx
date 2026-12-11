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
//   fill the dock with the group and put it back, open it in a window of its own, close it. The menu of a tab (right
//   press, Menu key) closes it, the others or all, fills, floats, opens it in a window: in the app's words
//   (`useWords().dock`); `getTabContextMenuItems` replaces it, `dockTabMenu` gives it to an app that adds its own.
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
import { ensureStyle } from '../internal/look'
import { useMotionAllowed } from '../internal/motion'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Count } from '../primitives/count'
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

export type DockProps = Omit<IDockviewReactProps, 'onReady' | 'theme' | 'className' | 'popoutUrl'> & {
  /** The name of the dock's region (`aria-label`); the words' «Panels» when absent. */
  label?: string | undefined
  className?: string | undefined
  /** Dockview's api, once the dock is made and its layout put back. */
  onReady?: ((api: DockviewApi) => void) | undefined
  /** A layout to put back when the dock is made (the app's saved `onLayoutChange`), checked first (`isDockLayout`). Read once. */
  layout?: unknown
  /** Lays the panels out when there is no layout to put back, or it could not be. */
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

/**
 * The menu of a tab, in the app's words: close it, close the others, close all (the tabs that can be closed); fill the
 * dock with its group or put it back; float it or put its group back in the layout; open it in a window of its own
 * (with `popout`). For an app that adds its own entries to it (`getTabContextMenuItems`).
 */
export function dockTabMenu(
  { panel, group, api }: GetTabContextMenuItemsParams,
  words: Words['dock'],
  options: { floating?: boolean | undefined; popout?: boolean | undefined } = {},
): ReactContextMenuItemConfig[] {
  const others = group.panels.filter((other) => other !== panel && closable(other))
  const all = group.panels.filter(closable)
  const where = group.api.location.type
  const items: ReactContextMenuItemConfig[] = [
    { label: words.close(panel.title ?? ''), action: () => panel.api.close(), disabled: !closable(panel) },
    { label: words.closeOthers, action: () => others.forEach((other) => other.api.close()), disabled: others.length === 0 },
    { label: words.closeAll, action: () => all.forEach((other) => other.api.close()), disabled: all.length === 0 },
    { element: separator() },
  ]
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
  /** What the count counts, for screen readers. */
  countLabel?: string | undefined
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
  return (
    <div
      ref={root}
      data-slot="dock-tab"
      className="flex h-full max-w-64 min-w-0 items-center gap-1.5 ps-2.5 pe-1"
      onPointerDown={(event) => {
        middle.current = event.button === 1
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
        <button
          type="button"
          data-slot="dock-tab-close"
          aria-label={words.close(title)}
          // The tab is the one stop of the strip: the menu (Menu key) closes it from the keyboard.
          tabIndex={-1}
          className="grid size-(--control-xs) shrink-0 place-items-center rounded-sm text-ink-mute opacity-0 hover:bg-selected hover:text-ink in-[.dv-active-tab]:opacity-100 in-[.dv-tab:hover]:opacity-100 pointer-coarse:opacity-100"
          // Not the start of a drag of the tab.
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault()
            api.close()
          }}
        >
          <Icon name="close" className="size-3" />
        </button>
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
  const latest = React.useRef({ onReady, layout, defaultLayout, onLayoutChange, layoutDelay, components, tabComponents, floating, popout, words })
  latest.current = { onReady, layout, defaultLayout, onLayoutChange, layoutDelay, components, tabComponents, floating, popout, words }

  // The api, once the dock is made. Dockview keeps its instance when React only pretends to take the dock away
  // (StrictMode, a hidden Activity) and calls `onReady` once: what listens to it lives in an effect on the api, which
  // is set up again after such a pretend.
  const [api, setApi] = React.useState<DockviewApi | null>(null)
  // What was last told (or put in place): the app is told a layout only where it differs.
  const told = React.useRef<string | null>(null)

  const ready = React.useCallback((event: { api: DockviewApi }) => {
    const { api: made } = event
    const now = latest.current
    const restored =
      now.layout !== undefined &&
      restoreDockLayout(made, now.layout, { components: now.components, tabComponents: now.tabComponents, floating: now.floating, popout: now.popout !== undefined })
    if (!restored) now.defaultLayout?.(made)
    told.current = JSON.stringify(made.toJSON())
    setApi(made)
    now.onReady?.(made)
  }, [])

  // The layout told once it stays still; a change not yet told is told when the dock goes away.
  React.useEffect(() => {
    if (!api) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const tell = () => {
      timer = undefined
      const layout = api.toJSON()
      const text = JSON.stringify(layout)
      if (text === told.current) return
      told.current = text
      latest.current.onLayoutChange?.(layout)
    }
    // Dockview tells a change of the layout in a microtask after it; the app is told once it stays still.
    const subscription = api.onDidLayoutChange(() => {
      if (!latest.current.onLayoutChange) return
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
  }, [api])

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

  const tabMenu = React.useCallback(
    (params: GetTabContextMenuItemsParams) => dockTabMenu(params, latest.current.words, { floating: latest.current.floating, popout: latest.current.popout !== undefined }),
    [],
  )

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
          getTabContextMenuItems={getTabContextMenuItems ?? tabMenu}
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
