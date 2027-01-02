// Verifies ThemeShell across the frames apps give it, including custom drawer/quiet/prose frames (wide and narrow 390px),
// status placement, per-place ground/measure overrides, >5-place tabs fallback, and consistent sidebarExtra drawer reachability.
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { FRAME_IDS, extendFrame, frameById, type FrameDef } from '../src/index'
import { DocumentTab, DocumentTabs, FrameShell, NavItem, SidebarGroup, ThemeShell, type FramePlace, type ThemePlace } from '../src/layout'
import { Button, Card, Icon, ScrollArea } from '../src/primitives'
import { primaryConflicts } from '../src/internal/primary-actions'

const FOUR_PLACES: readonly ThemePlace[] = [
  { id: 'today', label: 'Today', icon: 'now', count: 2, countLabel: (n) => (n === 1 ? 'task due' : 'tasks due') },
  { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 3 },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'activity', label: 'Activity', icon: 'activity', measure: 'full', ground: 'paper' },
]

const SIX_PLACES: readonly ThemePlace[] = [
  ...FOUR_PLACES,
  { id: 'calendar', label: 'Calendar', icon: 'date' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const DRAWER_QUIET_FRAME: FrameDef = { id: 'focus', shell: 'line', top: 'bar', nav: 'drawer', statusBar: false, ground: 'quiet', measure: 'prose', bar: 'low', searchBar: 'icon' }

// The frames of the showcase's example apps: each app owns its frame, no theme carries one.
const APP_FRAMES: Readonly<Record<string, FrameDef>> = {
  suite: frameById('suite'),
  hud: frameById('hud'),
  workstation: extendFrame('workstation', { window: 'square' }),
  feed: frameById('feed'),
  workspace: frameById('workspace'),
  frameless: { id: 'workspace', shell: 'line', top: 'none', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full', window: 'soft' },
  report: { id: 'suite', shell: 'line', top: 'bar', nav: 'tabs', statusBar: true, ground: 'paper', measure: 'full', bar: 'tall', searchBar: 'inset', foot: 'status', tabSeparator: true, tabIcons: false },
  'focus-custom': DRAWER_QUIET_FRAME,
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ThemeShell', () => {
  test('workbench keeps the rail, active document and draft while opening and closing its collection', () => {
    const { container, getByRole, getByText } = render(
      <FrameShell
        frame="workbench" brand="Studio" places={FOUR_PLACES} place="today" onPlaceChange={() => {}}
        sidebarExtra={<SidebarGroup label="Files"><NavItem icon={<Icon name="file" />}>Runs</NavItem></SidebarGroup>}
        tabs={<DocumentTabs value="a" onValueChange={() => {}}><DocumentTab value="a">Orders</DocumentTab></DocumentTabs>}
        footer={<span>Local data</span>}
      >
        <input aria-label="Draft" defaultValue="open" />
      </FrameShell>,
    )
    const shell = container.querySelector('[data-slot="app-shell"]')!
    const rail = shell.querySelector('[data-slot="rail"]')
    expect(rail).toBeTruthy()
    const draft = getByRole('textbox', { name: 'Draft' })
    fireEvent.change(draft, { target: { value: 'ready' } })
    expect(getByRole('tab', { name: 'Orders' }).closest('[data-slot="title-bar"]')).toBeTruthy()
    expect(getByText('Local data').closest('[data-slot="app-shell-work"]')).toBeNull()
    const toggle = getByRole('button', { name: /collapse the sidebar/i })
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(shell.querySelector('[data-slot="rail"]')).toBe(rail)
    fireEvent.click(getByRole('button', { name: /expand the sidebar/i }))
    expect(getByText('Runs')).toBeTruthy()
    expect(getByRole('textbox', { name: 'Draft' })).toBe(draft)
    expect((draft as HTMLInputElement).value).toBe('ready')
  })

  test('app frames and custom drawer frames keep the same primary places, honor overrides and >5-place fallback, and keep sidebarExtra reachable', async () => {
    const extra = (onPick: (id: string) => void) => (
      <SidebarGroup label="Projects" icon={<Icon name="folder" />}>
        <NavItem icon={<Icon name="file" />} onClick={() => onPick('project:kitchen')}>
          Kitchen renovation
        </NavItem>
      </SidebarGroup>
    )

    for (const [label, def] of Object.entries(APP_FRAMES)) {
      const onPlaceChange = vi.fn()
      const onExtraPick = vi.fn()
      const onDrawerChange = vi.fn()
      const { container, unmount } = render(
        <ThemeShell
          frame={def}
          tints={{ sidebar: 'frosted', card: 'blur', titleBar: 'glass' }}
          brand="Workspace"
          places={FOUR_PLACES}
          place="today"
          onPlaceChange={onPlaceChange}
          sidebarHeader={<span data-test="account-switcher">All accounts</span>}
          sidebarExtra={extra(onExtraPick)}
          sidebarExtraLabel="Workspace projects"
          onDrawerOpenChange={onDrawerChange}
          status={<span>Synced · 2 due</span>}
          sidebarCollapseOnBlur
        >
          <Card>Main content</Card>
          <Card tint="classic">Opaque</Card>
        </ThemeShell>,
      )

      const shell = container.querySelector('[data-slot="app-shell"]')!
      expect(shell.getAttribute('data-frame'), label).toBe(def.shell)
      expect(shell.querySelector('[data-slot="card"]')?.getAttribute('data-tint-material')).toBe('blur')
      expect(shell.querySelector('[data-slot="card"][data-tint="classic"]')?.hasAttribute('data-tint-material')).toBe(false)
      if (def.top !== 'none') expect(shell.querySelector('[data-slot="title-bar"]')?.getAttribute('data-tint-material')).toBe('glass')
      expect(shell.getAttribute('data-top'), label).toBe(def.top === 'unified' ? 'unified' : 'bar')
      if (def.top === 'none') expect(container.querySelector('[data-slot="title-bar"]'), `${label} frameless`).toBeNull()

      // Status strip goes in AppShell `status` (under the bar), never `footer`.
      const statusSlot = container.querySelector('[data-slot="app-shell-status"]')
      expect(Boolean(statusSlot), `${label} status`).toBe(def.statusBar)
      if (def.statusBar) expect(statusSlot?.textContent).toContain('Synced · 2 due')
      expect(container.querySelector('[data-slot="app-shell-footer"]'), `${label} footer`).toBeNull()

      // Default ground and measure from FrameDef.
      const main = container.querySelector<HTMLElement>('[data-slot="app-shell-content"]')!
      expect(main.getAttribute('data-ground'), `${label} ground`).toBe(def.ground === 'quiet' ? 'quiet' : null)
      const measure = container.querySelector('[data-slot="theme-shell-measure"]')
      expect(measure?.getAttribute('data-measure') ?? 'full', `${label} measure`).toBe(def.measure)

      // All four primary places exist and work in every frame.
      if (def.nav === 'sidebar') {
        const sidebar = container.querySelector<HTMLElement>('[data-slot="sidebar"]')!
        expect(sidebar, label).not.toBeNull()
        expect(sidebar.querySelector('[data-test="account-switcher"]'), `${label} sidebarHeader`).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(sidebar).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        // A count's label may be a function of the number, passed through to `Count`.
        expect(within(sidebar).getByRole('button', { name: /Today\s*2\s*tasks due/ })).toBeTruthy()
        // sidebarExtra lives directly in Sidebar when docked.
        fireEvent.click(within(sidebar).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
        fireEvent.click(within(sidebar).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        // `sidebarCollapseOnBlur`: a press inside keeps it wide, focus or a press outside shrinks it to its rail.
        fireEvent.pointerDown(within(sidebar).getByRole('button', { name: /Inbox/ }))
        expect(sidebar.hasAttribute('data-collapsed'), `${label} press inside`).toBe(false)
        within(sidebar).getByRole('button', { name: /Inbox/ }).focus()
        main.focus()
        await waitFor(() => expect(sidebar.hasAttribute('data-collapsed'), `${label} focus outside`).toBe(true))
        const widen = container.querySelector<HTMLElement>('[data-slot="sidebar-toggle"], [data-slot="sidebar-collapse"]')!
        fireEvent.pointerDown(widen)
        fireEvent.click(widen)
        expect(sidebar.hasAttribute('data-collapsed'), `${label} widened`).toBe(false)
        fireEvent.pointerDown(main)
        expect(sidebar.hasAttribute('data-collapsed'), `${label} press outside`).toBe(true)
      } else if (def.nav === 'rail') {
        const rail = container.querySelector<HTMLElement>('[data-slot="rail"]')!
        expect(rail, label).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(rail).getByRole('button', { name: p.label })).toBeTruthy()
        fireEvent.click(within(rail).getByRole('button', { name: 'Inbox' }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        // sidebarHeader & sidebarExtra open via the shared DrawerButton gesture without duplicating primary places.
        fireEvent.click(within(container).getByRole('button', { name: 'Workspace projects' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${label} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${label} drawer header`).not.toBeNull()
        expect(within(drawer).queryByRole('button', { name: /Inbox/ })).toBeNull()
        fireEvent.click(within(drawer).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
      } else if (def.nav === 'tabs') {
        const tabs = container.querySelector<HTMLElement>('[data-slot="toolbar-tabs"]')!
        expect(tabs, label).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(tabs).getByRole('button', { name: p.label })).toBeTruthy()
        fireEvent.click(within(tabs).getByRole('button', { name: 'Inbox' }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        if (def.secondaryDock === 'sidebar') {
          const sidebar = container.querySelector<HTMLElement>('[data-slot="sidebar"]')!
          expect(sidebar, `${label} secondaryDock sidebar`).not.toBeNull()
          fireEvent.click(within(sidebar).getByRole('button', { name: 'Kitchen renovation' }))
          expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
        } else {
          // Same DrawerButton gesture opens sidebarHeader & sidebarExtra without duplicating primary places.
          fireEvent.click(within(container).getByRole('button', { name: 'Workspace projects' }))
          const drawer = await waitFor(() => {
            const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
            expect(found, `${label} drawer`).not.toBeNull()
            return found!
          })
          expect(drawer.querySelector('[data-test="account-switcher"]'), `${label} drawer header`).not.toBeNull()
          expect(within(drawer).queryByRole('button', { name: /Inbox/ })).toBeNull()
          fireEvent.click(within(drawer).getByRole('button', { name: 'Kitchen renovation' }))
          expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
        }
      } else {
        // `nav: 'drawer'`: DrawerButton opens Drawer holding sidebarHeader, primary places, and sidebarExtra.
        expect(container.querySelector('[data-slot="sidebar"]')).toBeNull()
        expect(container.querySelector('[data-slot="rail"]')).toBeNull()
        fireEvent.click(within(container).getByRole('button', { name: 'Open the menu' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${label} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${label} drawer header`).not.toBeNull()
        expect(drawer.closest('[data-slot="sheet-content"]')?.getAttribute('data-tint-material')).toBe('frosted')
        expect(drawer.hasAttribute('data-tint-material')).toBe(false)
        for (const p of FOUR_PLACES) expect(within(drawer).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        fireEvent.click(within(drawer).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        expect(onDrawerChange).toHaveBeenCalledWith(false)
      }

      unmount()
    }

    // Per-place measure & ground overrides beat FrameDef defaults (the custom frame is quiet + prose, `activity` is paper + full).
    const quietOverride = render(
      <ThemeShell frame={DRAWER_QUIET_FRAME} brand="Workspace" places={FOUR_PLACES} place="activity" onPlaceChange={() => {}}>
        <div>Split view</div>
      </ThemeShell>,
    )
    expect(quietOverride.container.querySelector('[data-slot="app-shell-content"]')?.getAttribute('data-ground')).toBeNull()
    expect(quietOverride.container.querySelector('[data-slot="theme-shell-measure"]')).toBeNull()
    quietOverride.unmount()

    // `nav: 'tabs'` with >5 places falls back to Sidebar on wide frames, and `extendFrame` overrides work.
    const marginMany = render(
      <ThemeShell frame={extendFrame('workstation', { statusBar: false, foot: 'none' })} brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={() => {}} status={<span>Hidden</span>}>
        <div>Many places</div>
      </ThemeShell>,
    )
    expect(marginMany.container.querySelector('[data-slot="toolbar-tabs"]')).toBeNull()
    expect(marginMany.container.querySelector('[data-slot="sidebar"]')).not.toBeNull()
    expect(marginMany.container.querySelector('[data-slot="app-shell-status"]')).toBeNull()
    marginMany.unmount()

    // The workspace frame uses a regular bar, button-style menubar, larger brand mark, and a centered expanding inset search bar.
    const onSearchChange = vi.fn()
    const ashfall = render(
      <ThemeShell
        frame="workspace"
        brand="Venti Workspace"
        menus={[{ id: 'file', label: 'File', items: <></> }]}
        search={{ label: 'Search workspace', placeholder: 'Search…', shortcut: 'Ctrl K', value: '', onValueChange: onSearchChange }}
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={() => {}}
      >
        <div>Workspace</div>
      </ThemeShell>,
    )
    const ashTitleBar = ashfall.container.querySelector<HTMLElement>('[data-slot="title-bar"]')!
    expect(ashTitleBar.getAttribute('data-size')).toBe('default')
    expect(ashTitleBar.querySelector('[data-slot="menubar"]')?.getAttribute('data-variant')).toBe('buttons')
    expect(ashTitleBar.querySelector('[data-slot="toolbar-brand-mark"]')?.className).toContain('size-7')
    const insetSearch = ashTitleBar.querySelector<HTMLElement>('[data-slot="toolbar-search"][data-variant="inset"]')!
    expect(insetSearch).not.toBeNull()
    expect(insetSearch.hasAttribute('data-expanded')).toBe(false)
    expect(ashTitleBar.querySelectorAll('[data-slot="toolbar-spacer"]').length).toBe(2)
    expect(ashTitleBar.querySelector('[data-slot="toolbar-search-shortcut"]')?.textContent).toBe('Ctrl K')
    const searchInput = within(insetSearch).getByRole('searchbox', { name: 'Search workspace' })
    fireEvent.focus(searchInput)
    expect(insetSearch.hasAttribute('data-expanded')).toBe(true)
    expect(ashTitleBar.querySelector('[data-slot="toolbar-search-shortcut"]')).toBeNull()
    fireEvent.change(searchInput, { target: { value: 'contratto' } })
    expect(onSearchChange).toHaveBeenCalledWith('contratto')
    fireEvent.keyDown(searchInput, { key: 'Escape' })
    expect(insetSearch.hasAttribute('data-expanded')).toBe(false)
    ashfall.unmount()
  }, 20_000)

  test('narrow frames (390px) converge to PageHead + BottomTabs up to five places across all app frames, and Drawer above five', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, top: 0, left: 0, right: 390, bottom: 844, width: 390, height: 844, toJSON: () => ({}),
    })

    for (const [theme, def] of Object.entries(APP_FRAMES)) {
      if (def.nav === 'drawer') continue
      const onPlaceChange = vi.fn()
      const { container, unmount } = render(
        <ThemeShell
          frame={def}
          brand="Workspace"
          places={FOUR_PLACES}
          place="today"
          onPlaceChange={onPlaceChange}
          status={<span>Status hidden on phone</span>}
        >
          <div>Phone content</div>
        </ThemeShell>,
      )

      const shell = container.querySelector('[data-slot="app-shell"]')!
      expect(shell.getAttribute('data-sidebar'), theme).toBe('drawer')
      expect(shell.getAttribute('data-top'), theme).toBe('bar')
      expect(container.querySelector('[data-head="page"]'), `${theme} PageHead`).not.toBeNull()
      expect(container.querySelector('[data-slot="sidebar"]'), `${theme} no sidebar`).toBeNull()
      expect(container.querySelector('[data-slot="rail"]'), `${theme} no rail`).toBeNull()
      expect(container.querySelector('[data-slot="app-shell-status"]'), `${theme} no status`).toBeNull()

      const bottom = container.querySelector<HTMLElement>('[data-slot="bottom-tabs"]')!
      expect(bottom, `${theme} BottomTabs`).not.toBeNull()
      for (const p of FOUR_PLACES) expect(within(bottom).getByRole('button', { name: p.label })).toBeTruthy()
      fireEvent.click(within(bottom).getByRole('button', { name: 'Projects' }))
      expect(onPlaceChange).toHaveBeenCalledWith('projects')
      unmount()
    }

    // Six places on narrow with direct FrameDef: no BottomTabs, Drawer opened from PageHead start.
    const onPick = vi.fn()
    const six = render(
      <ThemeShell frame="workspace" brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={onPick}>
        <div>Six places</div>
      </ThemeShell>,
    )
    expect(six.container.querySelector('[data-slot="bottom-tabs"]')).toBeNull()
    expect(six.container.querySelector('[data-head="page"]')).not.toBeNull()
    fireEvent.click(within(six.container).getByRole('button', { name: 'Open the menu' }))
    const drawer = await waitFor(() => {
      const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
      expect(found).not.toBeNull()
      return found!
    })
    for (const p of SIX_PLACES) expect(within(drawer).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
    fireEvent.click(within(drawer).getByRole('button', { name: 'Settings' }))
    expect(onPick).toHaveBeenCalledWith('settings')
    six.unmount()

    // ThemeShell + BottomTabs center action: sits between the halves, fires its handler, and counts for R3 one-primary.
    const onAdd = vi.fn()
    const kinetic = render(
      <ThemeShell
        frame="feed"
        brand="Journal"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={() => {}}
        bottomAction={{ label: 'Add entry', onClick: onAdd }}
      >
        <Button variant="default">Conflicting primary</Button>
      </ThemeShell>,
    )
    const nav = kinetic.container.querySelector<HTMLElement>('[data-slot="bottom-tabs"]')!
    expect(nav.hasAttribute('data-has-action')).toBe(true)
    const navChildren = Array.from(nav.children)
    expect(navChildren[2]?.getAttribute('data-slot')).toBe('bottom-tabs-action')
    const centerBtn = within(nav).getByRole('button', { name: 'Add entry' })
    fireEvent.click(centerBtn)
    expect(onAdd).toHaveBeenCalledTimes(1)
    // R3: BottomTabs center action + a second solid button inside the shell triggers a conflict.
    expect(primaryConflicts().some((c) => c.buttons.includes('Add entry') && c.buttons.includes('Conflicting primary'))).toBe(true)
    kinetic.unmount()

    // Mobile parts: PageHead collapse + stickyBar, ScrollArea onRefresh, and BottomTabs swipe between places.
    const onSwipePlace = vi.fn()
    const onRefresh = vi.fn(() => Promise.resolve())
    const mobileParts = render(
      <ThemeShell
        frame="feed"
        brand="Journal"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onSwipePlace}
        pageHead={{ collapse: 40, stickyBar: <span>Compact summary</span>, stickyBarLabel: 'Jump to top' }}
      >
        <ScrollArea aria-label="Feed" onRefresh={onRefresh}>
          <div style={{ height: 1200 }}>Feed body</div>
        </ScrollArea>
      </ThemeShell>,
    )
    const head = mobileParts.container.querySelector<HTMLElement>('[data-head="page"]')!
    const scroller = mobileParts.container.querySelector<HTMLElement>('[data-slot="scroll-area"]')!
    expect(head.hasAttribute('data-collapsed')).toBe(false)
    Object.defineProperty(scroller, 'scrollTop', { value: 96, writable: true, configurable: true })
    fireEvent.scroll(scroller)
    await waitFor(() => expect(head.hasAttribute('data-collapsed')).toBe(true))
    const stickyBtn = within(head).getByRole('button', { name: 'Jump to top' })
    expect(stickyBtn).toBeTruthy()
    const scrollToSpy = vi.fn(() => {
      scroller.scrollTop = 0
    })
    scroller.scrollTo = scrollToSpy
    fireEvent.click(stickyBtn)
    expect(scrollToSpy).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    expect(scroller.scrollTop).toBe(0)

    fireEvent.touchStart(scroller, { touches: [{ clientX: 100, clientY: 20 }] })
    fireEvent.touchMove(scroller, { touches: [{ clientX: 100, clientY: 320 }] })
    expect(mobileParts.container.querySelector('[data-slot="scroll-area-refresh"]')?.getAttribute('data-state')).toBe('armed')
    fireEvent.touchEnd(scroller)
    await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1))

    const swipeArea = mobileParts.container.querySelector<HTMLElement>('[data-slot="theme-shell-swipe"]')!
    fireEvent.touchStart(swipeArea, { touches: [{ clientX: 300, clientY: 200 }] })
    fireEvent.touchMove(swipeArea, { touches: [{ clientX: 140, clientY: 202 }] })
    fireEvent.touchEnd(swipeArea)
    expect(onSwipePlace).toHaveBeenCalledWith('inbox')
    // The same swipe across the bottom tabs turns the page as well.
    onSwipePlace.mockClear()
    const tabs = mobileParts.container.querySelector<HTMLElement>('[data-slot="bottom-tabs"]')!
    fireEvent.touchStart(tabs, { touches: [{ clientX: 300, clientY: 20 }] })
    fireEvent.touchMove(tabs, { touches: [{ clientX: 140, clientY: 22 }] })
    fireEvent.touchEnd(tabs)
    expect(onSwipePlace).toHaveBeenCalledWith('inbox')
    mobileParts.unmount()
  }, 20_000)

  test('throws a clear invariant error when no frame is supplied at runtime', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const Broken = ThemeShell as unknown as React.ComponentType<Record<string, unknown>>
      expect(() =>
        render(
          <Broken brand="Broken" places={FOUR_PLACES} place="today" onPlaceChange={() => {}}>
            <div>Body</div>
          </Broken>,
        ),
      ).toThrow(/ThemeShell requires a `frame` prop/)
    } finally {
      spy.mockRestore()
    }
  })

  test('FrameShell renders every FRAME_PRESETS id on its own, navigates via accessible roles, and accepts extendFrame overrides', async () => {
    const places: readonly FramePlace[] = FOUR_PLACES
    for (const frameId of FRAME_IDS) {
      const def = frameById(frameId)
      const onPlaceChange = vi.fn()
      const onReselect = vi.fn()
      const view = render(
        <FrameShell
          frame={frameId}
          brand="Studio"
          places={places}
          place="today"
          onPlaceChange={onPlaceChange}
          onPlaceReselect={onReselect}
          status={<span>Frame status ready</span>}
        >
          <h1>Work area</h1>
        </FrameShell>,
      )

      expect(within(view.container).getByRole('heading', { name: 'Work area', level: 1 })).toBeTruthy()
      if (def.statusBar) {
        expect(within(view.container).getByText('Frame status ready')).toBeTruthy()
      } else {
        expect(within(view.container).queryByText('Frame status ready')).toBeNull()
      }

      if (def.nav === 'dock' || def.nav === 'strip') {
        const active = within(view.container).getByRole('button', { name: /Today/ })
        if (def.nav === 'strip') {
          expect(within(view.container).getAllByRole('navigation')).toHaveLength(1)
          expect(active.closest('[data-slot="nav-strip"]')?.getAttribute('role')).toBe('group')
        }
        expect(active.getAttribute('aria-current')).toBe('page')
        fireEvent.click(active)
        expect(onReselect).toHaveBeenCalledWith('today')
        expect(onPlaceChange).not.toHaveBeenCalled()
      }
      if (def.nav === 'switcher') {
        fireEvent.click(within(view.container).getByRole('button', { name: 'Today' }))
        const inbox = await within(document.body).findByRole('menuitem', { name: /Inbox/ })
        fireEvent.click(inbox)
      } else if (def.nav === 'drawer') {
        fireEvent.click(within(view.container).getByRole('button', { name: 'Open the menu' }))
        const inboxBtn = await waitFor(() => {
          const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]')
          const activeDialog = dialogs[dialogs.length - 1]
          expect(activeDialog).toBeTruthy()
          return within(activeDialog!).getByRole('button', { name: /Inbox/ })
        })
        fireEvent.click(inboxBtn)
      } else {
        fireEvent.click(within(view.container).getByRole('button', { name: /Inbox/ }))
      }
      expect(onPlaceChange).toHaveBeenCalledWith('inbox')
      view.unmount()
    }

    const many = render(
      <FrameShell frame="canvas" brand="Studio" places={SIX_PLACES} place="today" onPlaceChange={() => {}}>
        <h1>Many places</h1>
      </FrameShell>,
    )
    expect(many.container.querySelector('[data-slot="nav-dock"]')).toBeNull()
    expect(within(many.container.querySelector<HTMLElement>('[data-slot="sidebar"]')!).getByRole('button', { name: 'Settings' })).toBeTruthy()
    many.unmount()

    const quietSuite = render(
      <FrameShell
        frame={extendFrame('suite', { statusBar: false })}
        brand="Studio"
        places={places}
        place="today"
        onPlaceChange={() => {}}
        status={<span>Hidden suite status</span>}
        sidebarFooter={<button>Account settings</button>}
        sidebarExtraLabel="Account menu"
      >
        <h1>Custom suite</h1>
      </FrameShell>,
    )
    expect(within(quietSuite.container).getByRole('heading', { name: 'Custom suite', level: 1 })).toBeTruthy()
    expect(within(quietSuite.container).queryByText('Hidden suite status')).toBeNull()
    expect(quietSuite.container.querySelector('[data-slot="sidebar"]')).toBeNull()
    fireEvent.click(within(quietSuite.container).getByRole('button', { name: 'Account menu' }))
    expect(await within(document.body).findByRole('button', { name: 'Account settings' })).toBeTruthy()
    quietSuite.unmount()
  })

  test('spaces (rail-sidebar) docks Rail + Sidebar at wide, folds Sidebar into Drawer at medium (720px), and exposes railPlaces on mobile (390px)', async () => {
    const spaces: readonly ThemePlace[] = [
      { id: 'design', label: 'Design', icon: 'layers' },
      { id: 'engineering', label: 'Engineering', icon: 'code' },
    ]
    const onRailChange = vi.fn()
    const onPlaceChange = vi.fn()

    // 1. Wide (default full width): Rail holds `railPlaces`, Sidebar holds `places` + `sidebarExtra` + inset search.
    const wide = render(
      <FrameShell
        frame="spaces"
        brand={{ name: 'Acme', mark: <Icon name="layers" /> }}
        railLabel="Spaces"
        railPlaces={spaces}
        railPlace="design"
        onRailPlaceChange={onRailChange}
        navLabel="Workspace views"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onPlaceChange}
        sidebarSearch
        sidebarExtra={
          <SidebarGroup label="Projects">
            <NavItem icon={<Icon name="folder" />}>Kitchen renovation</NavItem>
          </SidebarGroup>
        }
      >
        <h1>Spaces board</h1>
      </FrameShell>,
    )

    const railNav = within(wide.container).getByRole('navigation', { name: 'Spaces' })
    const sidebarNav = within(wide.container).getByRole('navigation', { name: 'Workspace views' })
    expect(within(railNav).getByRole('button', { name: 'Design' }).getAttribute('aria-current')).toBe('page')
    fireEvent.click(within(railNav).getByRole('button', { name: 'Engineering' }))
    expect(onRailChange).toHaveBeenCalledWith('engineering')

    fireEvent.click(within(sidebarNav).getByRole('button', { name: /Inbox/ }))
    expect(onPlaceChange).toHaveBeenCalledWith('inbox')
    expect(within(wide.container).getAllByRole('button', { name: /Inbox/ })).toHaveLength(1)

    const search = within(wide.container).getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'Kitchen' } })
    expect(within(sidebarNav).getByRole('button', { name: 'Kitchen renovation' })).toBeTruthy()
    expect(within(sidebarNav).queryByRole('button', { name: /Inbox/ })).toBeNull()
    wide.unmount()

    // 2. Classic 1-level places + sidebarExtra (no railPlaces): places in Rail, sidebarExtra in Sidebar.
    const onExtraPlace = vi.fn()
    const split = render(
      <FrameShell
        frame="spaces"
        brand="Acme"
        navLabel="Primary"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onExtraPlace}
        sidebarExtraLabel="Folders"
        sidebarExtra={
          <SidebarGroup label="Folders">
            <NavItem icon={<Icon name="folder" />}>Quarterly report</NavItem>
          </SidebarGroup>
        }
      >
        <h1>Split body</h1>
      </FrameShell>,
    )
    const primaryRail = within(split.container).getByRole('navigation', { name: 'Primary' })
    const extraSidebar = within(split.container).getByRole('navigation', { name: 'Folders' })
    expect(within(primaryRail).getByRole('button', { name: /Today/ }).getAttribute('aria-current')).toBe('page')
    expect(within(extraSidebar).getByRole('button', { name: 'Quarterly report' })).toBeTruthy()
    fireEvent.click(within(primaryRail).getByRole('button', { name: /Projects/ }))
    expect(onExtraPlace).toHaveBeenCalledWith('projects')
    split.unmount()

    // 3. Medium width (720px -> sidebarMode === 'rail'): Rail stays docked, secondary Sidebar moves to Drawer (never two rails).
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, top: 0, left: 0, right: 720, bottom: 900, width: 720, height: 900, toJSON: () => ({}),
    })
    const medium = render(
      <FrameShell
        frame="spaces"
        brand="Acme"
        railLabel="Spaces"
        railPlaces={spaces}
        railPlace="design"
        onRailPlaceChange={onRailChange}
        navLabel="Workspace views"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onPlaceChange}
      >
        <h1>Medium body</h1>
      </FrameShell>,
    )
    expect(within(medium.container).getByRole('navigation', { name: 'Spaces' })).toBeTruthy()
    expect(within(medium.container).queryByRole('navigation', { name: 'Workspace views' })).toBeNull()
    fireEvent.click(within(medium.container).getByRole('button', { name: 'Open the menu' }))
    const mediumDrawer = await waitFor(() => within(document.body).getByRole('dialog'))
    expect(within(mediumDrawer).getByRole('button', { name: /Inbox/ })).toBeTruthy()
    medium.unmount()

    // 4. Narrow phone (390px): converges to PageHead + BottomTabs with railPlaces accessible inside Drawer.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, top: 0, left: 0, right: 390, bottom: 844, width: 390, height: 844, toJSON: () => ({}),
    })
    const onMobileSpace = vi.fn()
    const mobile = render(
      <FrameShell
        frame="spaces"
        brand="Acme"
        railLabel="Spaces"
        railPlaces={spaces}
        railPlace="design"
        onRailPlaceChange={onMobileSpace}
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onPlaceChange}
      >
        <div>Phone body</div>
      </FrameShell>,
    )
    fireEvent.click(within(mobile.container).getByRole('button', { name: 'Open the menu' }))
    const mobileDrawer = await waitFor(() => within(document.body).getByRole('dialog'))
    fireEvent.click(within(mobileDrawer).getByRole('button', { name: 'Engineering' }))
    expect(onMobileSpace).toHaveBeenCalledWith('engineering')
    mobile.unmount()
  })
})
