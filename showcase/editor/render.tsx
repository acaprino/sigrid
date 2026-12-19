// From elements (ir.ts) to React, and a whole app running from its plan (plan.ts): the run page is `RunApp`, and the
// canvas of the editor uses the same `Frame` with places to drop components in. What the frame is made of here is
// what the export writes (codegen.ts `frameSource`): change the two together.
import * as React from 'react'
import * as Sigrid from './all'
import { BOTTOM_BAR_ROOM_VAR, useDesktopGuard, useMedia } from '../../src/index'
import { Avatar, Column } from '../../src/primitives'
import { Toasts, type ToastItem } from '../../src/components'
import { AppShell, AppShellContext, Inspector, Sidebar, SidebarRow, TitleBar, Toolbar, ToolbarBrand, WindowControls, type AppShellLayout } from '../../src/layout'
import { openDocs, type Doc } from './catalog'
import { isEl, isExpr, isGroups, isJson, isSlot, isWhen, type Child, type Scope, type Val } from './ir'
import type { AppModel, Settings } from './model'
import { DETAILS_PROPS, JOB_STEP, JOB_TICK_MS, NEW_DOC, footBar, isUnified, overSidebar, planOf, screenBody, visible, type ScreenPlan } from './plan'

/** Under this width of the frame the sidebar is a drawer: the app is laid out as on a phone. */
export const NARROW_PX = Sigrid.APP_SHELL_STEPS.rail
export type HostKind = 'web' | 'native'

/** The part an element names: one of the toolkit's, or a fragment. An app made in the editor has no part of its own. */
function tagOf(tag: string): React.ElementType | null {
  if (tag === 'Fragment') return React.Fragment
  return (Sigrid as unknown as Record<string, React.ElementType | undefined>)[tag] ?? null
}

function valueOf(value: Val, scope: Scope): unknown {
  if (isGroups(value)) return value.rows.map(({ id, label, content }) => ({ id, label, [value.$groups]: draw(content, scope) }))
  return isEl(value) ? draw(value, scope) : isExpr(value) ? value.run(scope) : isJson(value) ? value.$json : value
}

/** An element, an expression or a word, as React draws it. */
export function draw(child: Child, scope: Scope, key?: React.Key): React.ReactNode {
  if (child === null || child === undefined || child === false) return null
  if (typeof child === 'string' || typeof child === 'number') return child
  if (isWhen(child)) return child.$when.run(scope) ? draw(child.then, scope, key) : null
  if (isSlot(child)) return React.createElement(child.$slot, { ...child.props, key })
  if (isExpr(child)) {
    const value = child.run(scope)
    // An expression that makes elements (a tab for each open document) is drawn as the elements it makes.
    return Array.isArray(value) ? value.map((made: Child, at) => draw(made, scope, at)) : (value as React.ReactNode)
  }
  const tag = tagOf(child.tag)
  if (!tag) return null
  const props: Record<string, unknown> = { key }
  for (const [name, value] of Object.entries(child.props)) props[name] = valueOf(value, scope)
  return React.createElement(tag, props, ...child.children.map((kid, at) => draw(kid, scope, at)))
}

export const drawAll = (children: readonly Child[], scope: Scope): React.ReactNode => children.map((child, at) => draw(child, scope, at))

/* ———— The frame of an app: AppShell with its regions filled in ———— */

export type FrameProps = {
  name: string
  settings: Settings
  screen: Pick<ScreenPlan, 'id' | 'name' | 'detailsTitle'>
  host: HostKind
  narrow: boolean
  /**
   * What each region holds. Null: the region is not there. `bar` is what the toolbar of the bar holds (in the one top
   * row, the tools at its end); `tabs` is drawn as it is, its toolbars made by the caller (plan.ts: never one around
   * the document tabs).
   */
  bar: React.ReactNode
  tabs: React.ReactNode | null
  status: React.ReactNode | null
  nav: React.ReactNode | null
  foot: React.ReactNode | null
  bottom: React.ReactNode | null
  /** The bar at the foot is given whole (the places alone, a `BottomTabs`: plan.ts `footBar`), and not as the parts of a toolbar. */
  bottomWhole?: boolean | undefined
  content: React.ReactNode
  details: React.ReactNode | null
  actions: React.ReactNode | null
  menu: boolean
  onMenu: (open: boolean) => void
  detailsOpen: boolean
  onDetails: (open: boolean) => void
  /** In the one top row over a sidebar: the sidebar is shrunk to its rail, and the row's button asks to change it. */
  collapsed?: boolean | undefined
  onCollapsed?: ((collapsed: boolean) => void) | undefined
  animated?: boolean | undefined
  /**
   * On the canvas: how the frame is laid out at its width. There the drawer and the panel of the details are drawn in
   * place, over the content, and not as sheets: a sheet would close at the first press outside it.
   */
  edit?: AppShellLayout | undefined
}

const DOCKED: AppShellLayout = { sidebar: 'full', inspector: 'docked' }

export function Frame({ name, settings, screen, host, narrow, bar, tabs, status, nav, foot, bottom, bottomWhole, content, details, actions, menu, onMenu, detailsOpen, onDetails, collapsed, onCollapsed, animated, edit }: FrameProps) {
  // A window of its own on a computer: the app draws the window's bar. On a phone the system draws everything.
  const ownWindow = host === 'native' && !narrow
  const [maximized, setMaximized] = React.useState(false)
  const drag = ownWindow ? { 'data-tauri-drag-region': '' } : undefined
  const controls = ownWindow ? <WindowControls maximized={maximized} onMinimize={() => {}} onMaximizeToggle={() => setMaximized(!maximized)} onClose={() => {}} /> : undefined
  // The sheet frame's one top row (codegen.ts prints the same): it is the window's bar, so it takes the drag and the
  // window's buttons; the app is its head over the sidebar, and the bar's tools go to its end.
  const unified = isUnified(settings)
  const head = overSidebar(settings)
  const sidebar = nav ? (
    <Sidebar
      aria-label="Places"
      open={menu}
      onOpenChange={onMenu}
      search={settings.sidebarSearch ? (settings.sidebarRailSearch ? 'adaptive' : true) : undefined}
      animated={animated}
      footer={settings.account ? <SidebarRow leading={<Avatar name={settings.account} size="xs" decorative />}>{settings.account}</SidebarRow> : undefined}
    >
      {nav}
    </Sidebar>
  ) : undefined
  const inspector = details ? (
    <Inspector title={screen.detailsTitle || 'Details'} open={detailsOpen} onOpenChange={onDetails} animated={animated}>
      {details}
    </Inspector>
  ) : undefined
  return (
    <AppShell
      // A frame in a box of the editor's (the canvas, a host's window): it fills the box, whatever the window's height.
      className="h-full"
      desktop={ownWindow}
      frame={settings.frame === 'sheet' ? 'sheet' : undefined}
      top={unified ? 'unified' : undefined}
      contentLabel={screen.name}
      titleBar={
        unified ? undefined : (
          <TitleBar size={settings.barSize} dragProps={drag} windowControls={controls}>
            <Toolbar aria-label={name}>{bar}</Toolbar>
          </TitleBar>
        )
      }
      sidebarHead={head ? <ToolbarBrand name={name} /> : undefined}
      sidebarCollapsed={head ? collapsed : undefined}
      onSidebarCollapsedChange={head ? onCollapsed : undefined}
      onSidebarOpen={unified && settings.sidebar === 'always' ? () => onMenu(true) : undefined}
      dragProps={unified ? drag : undefined}
      windowControls={unified ? controls : undefined}
      topActions={unified && bar ? <Toolbar aria-label={name}>{bar}</Toolbar> : undefined}
      tabs={tabs ?? undefined}
      status={status ?? undefined}
      sidebar={
        !edit || !sidebar ? (
          sidebar
        ) : edit.sidebar === 'drawer' ? (
          menu ? (
            <div data-edit-overlay="sidebar" className="absolute inset-y-0 start-0 z-30 flex shadow-lg">
              <AppShellContext.Provider value={DOCKED}>{sidebar}</AppShellContext.Provider>
            </div>
          ) : unified ? (
            // The drawer is closed, but the app has it: the one top row keeps its button to open it in place.
            <React.Fragment />
          ) : undefined
        ) : (
          sidebar
        )
      }
      inspector={
        !edit || !inspector ? (
          inspector
        ) : edit.inspector === 'drawer' ? (
          detailsOpen ? (
            <div data-edit-overlay="details" className="absolute inset-y-0 end-0 z-30 flex bg-raised shadow-lg">
              <AppShellContext.Provider value={DOCKED}>{inspector}</AppShellContext.Provider>
            </div>
          ) : undefined
        ) : (
          inspector
        )
      }
      actions={actions ?? undefined}
      footer={foot ?? undefined}
      bottomBar={bottom ? (bottomWhole ? bottom : <Toolbar aria-label="Views at the foot">{bottom}</Toolbar>) : undefined}
    >
      {content}
    </AppShell>
  )
}

/* ———— An app, running ———— */

/** Tells the notices how much room the app keeps at its foot, so they sit above it. */
function useFootRoom(root: React.RefObject<HTMLElement | null>, screenId: string, narrow: boolean, plan: unknown) {
  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const kept = ['[data-slot="app-shell-bottom"]', '[data-slot="app-shell-actions"]', '[data-slot="app-shell-footer"]']
    const room = kept.reduce((sum, slot) => sum + (el.querySelector<HTMLElement>(slot)?.offsetHeight ?? 0), 0)
    el.ownerDocument.documentElement.style.setProperty(BOTTOM_BAR_ROOM_VAR, `${room}px`)
  }, [root, screenId, narrow, plan])
}

export type RunAppProps = {
  app: AppModel
  host: HostKind
  /** The screen to start on, and to follow when it changes from outside (the editor shows the same one). */
  screen?: string | undefined
  onScreen?: ((id: string) => void) | undefined
}

/** The app as it runs: the same plan the export prints, with its state, its navigation and its notices. */
export function RunApp({ app, host, screen: asked, onScreen }: RunAppProps) {
  const plan = React.useMemo(() => planOf(app), [app])
  const [screenId, setScreenId] = React.useState(asked && plan.screens.some((s) => s.id === asked) ? asked : plan.start)
  const [menu, setMenu] = React.useState(false)
  // The details start open only where they are docked beside the content: on a narrow frame they would cover it.
  const [details, setDetails] = React.useState(() => window.matchMedia(`(min-width: ${Sigrid.APP_SHELL_STEPS.inspector}px)`).matches)
  const [values, setValues] = React.useState<Record<string, unknown>>({})
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  // The app's job: how far it is, in percent, while it runs (codegen.ts writes the same timer).
  const [job, setJob] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (job === null) return
    const timer = setTimeout(() => setJob(job >= 100 ? null : Math.min(100, job + JOB_STEP)), JOB_TICK_MS)
    return () => clearTimeout(timer)
  }, [job])
  // The sidebar shrunk to its rail by the button of the one top row, and the documents open in tabs and the one in
  // sight (codegen.ts writes the same): the app's own, apart from the screen.
  const [collapsed, setCollapsed] = React.useState(false)
  const [docs, setDocs] = React.useState<readonly Doc[]>(() => openDocs(plan.uses.docTabs ?? []))
  const [activeDoc, setActiveDoc] = React.useState<string | null>(() => openDocs(plan.uses.docTabs ?? [])[0]?.id ?? null)
  const count = React.useRef(0)
  const root = React.useRef<HTMLDivElement>(null)
  const narrow = useMedia(`(width < ${NARROW_PX}px)`)
  useDesktopGuard(host === 'native' && !narrow)
  // Only when another screen is asked for: an edit makes a new plan, and must not take the user back to the first screen.
  const screensNow = React.useRef(plan.screens)
  screensNow.current = plan.screens
  React.useEffect(() => {
    if (asked && screensNow.current.some((s) => s.id === asked)) setScreenId(asked)
  }, [asked])
  const screen = plan.screens.find((s) => s.id === screenId) ?? plan.screens[0]
  useFootRoom(root, screenId, narrow, plan)
  if (!screen) return null

  const go = (next: string) => {
    if (!plan.screens.some((s) => s.id === next)) return
    setScreenId(next)
    setMenu(false)
    onScreen?.(next)
  }
  const scope: Scope = {
    screen: screen.id,
    go,
    SCREENS: Object.fromEntries(plan.screens.map((s) => [s.id, s.name])),
    narrow,
    menu,
    setMenu,
    details,
    setDetails,
    toggleDetails: () => setDetails((open) => !open),
    say: (said: string) => setNotices((list) => [...list, { id: `notice-${(count.current += 1)}`, text: said }]),
    job,
    busy: job !== null,
    runJob: () => setJob(0),
    docs,
    activeDoc,
    setActiveDoc,
    addDoc: () => {
      // A colon is in no id of a title (`trip`), so a new document never takes the id of one open at the start.
      const id = `doc:${(count.current += 1)}`
      setDocs((list) => [...list, { id, title: NEW_DOC }])
      setActiveDoc(id)
    },
    // A tab that closes: if it was the one in sight, the one beside it is, the next or else the one before.
    closeDoc: (id: string) => {
      const at = docs.findIndex((doc) => doc.id === id)
      const left = docs.filter((doc) => doc.id !== id)
      setDocs(left)
      if (activeDoc === id) setActiveDoc(left[Math.min(at, left.length - 1)]?.id ?? null)
    },
    inspector: Object.fromEntries(plan.screens.map((s) => [s.id, s.details !== null])),
  }
  for (const state of plan.states) {
    scope[state.name] = state.name in values ? values[state.name] : state.initial
    scope[state.setter] = (next: unknown) => setValues((now) => ({ ...now, [state.name]: next }))
  }
  const region = (slot: 'tabs' | 'nav' | 'foot' | 'bottom', vis: Settings['sidebar']) => (visible(vis, narrow) ? <>{drawAll(plan.shared[slot], scope)}</> : null)
  // In the one top row a bar with no tools is no tools at its end (plan.ts).
  const bar = plan.shared.bar.length > 0 ? drawAll(plan.shared.bar, scope) : null
  // The bar at the foot as the export writes it (codegen.ts): a `NavDock` or `BottomTabs` can stand alone.
  const foot = footBar(plan.shared.bottom)
  const footWhole = foot.tag !== 'Toolbar'
  return (
    <div ref={root} className="h-full">
      <Frame
        name={plan.name}
        settings={plan.settings}
        screen={screen}
        host={host}
        narrow={narrow}
        animated={app.look.animated}
        bar={bar}
        tabs={region('tabs', plan.settings.tabs)}
        status={screen.status ? <>{drawAll(screen.status, scope)}</> : null}
        nav={region('nav', plan.settings.sidebar)}
        foot={region('foot', plan.settings.foot)}
        bottom={footWhole ? (visible(plan.settings.bottom, narrow) ? draw(foot, scope) : null) : region('bottom', plan.settings.bottom)}
        bottomWhole={footWhole}
        content={draw(screenBody(screen, screen.content), scope)}
        details={screen.details ? <Column {...DETAILS_PROPS}>{drawAll(screen.details, scope)}</Column> : null}
        actions={screen.actions ? <>{drawAll(screen.actions, scope)}</> : null}
        menu={menu}
        onMenu={setMenu}
        detailsOpen={details}
        onDetails={setDetails}
        collapsed={collapsed}
        onCollapsed={setCollapsed}
      />
      {plan.uses.say ? <Toasts items={notices} durationMs={5000} onDismiss={(id) => setNotices((list) => list.filter((n) => n.id !== id))} animated={app.look.animated} /> : null}
    </div>
  )
}
