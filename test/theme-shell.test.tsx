// Verifies ThemeShell across all six built-in themes plus custom drawer/quiet/prose frames (wide and narrow 390px),
// status placement, per-place ground/measure overrides, >5-place tabs fallback, and consistent sidebarExtra drawer reachability.
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { FRAME_IDS, THEME_PRESET_IDS, extendFrame, extendTheme, frameById, themeFrame, type ThemePreset, type ThemePresetId } from '../src/index'
import { FrameShell, NavItem, SidebarGroup, ThemeShell, type FramePlace, type ThemePlace } from '../src/layout'
import { Button, Icon, ScrollArea } from '../src/primitives'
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

const DRAWER_QUIET_THEME: ThemePreset = extendTheme('ashfall', {
  id: 'focus-custom',
  label: 'Focus Custom',
  frame: { id: 'focus', shell: 'line', top: 'bar', nav: 'drawer', statusBar: false, ground: 'quiet', measure: 'prose', bar: 'low', searchBar: 'icon' },
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ThemeShell', () => {
  test('all built-in themes and custom drawer themes keep the same primary places, honor overrides and >5-place fallback, and keep sidebarExtra reachable', async () => {
    const extra = (onPick: (id: string) => void) => (
      <SidebarGroup label="Projects" icon={<Icon name="folder" />}>
        <NavItem icon={<Icon name="file" />} onClick={() => onPick('project:kitchen')}>
          Kitchen renovation
        </NavItem>
      </SidebarGroup>
    )

    const cases: readonly (ThemePresetId | ThemePreset)[] = [...THEME_PRESET_IDS, DRAWER_QUIET_THEME]

    for (const theme of cases) {
      const label = typeof theme === 'string' ? theme : theme.id
      const def = themeFrame(theme)
      const onPlaceChange = vi.fn()
      const onExtraPick = vi.fn()
      const onDrawerChange = vi.fn()
      const { container, unmount } = render(
        <ThemeShell
          theme={theme}
          brand="Workspace"
          places={FOUR_PLACES}
          place="today"
          onPlaceChange={onPlaceChange}
          sidebarHeader={<span data-test="account-switcher">All accounts</span>}
          sidebarExtra={extra(onExtraPick)}
          sidebarExtraLabel="Workspace projects"
          onDrawerOpenChange={onDrawerChange}
          status={<span>Synced · 2 due</span>}
        >
          <div>Main content</div>
        </ThemeShell>,
      )

      const shell = container.querySelector('[data-slot="app-shell"]')!
      expect(shell.getAttribute('data-frame'), label).toBe(def.shell)
      expect(shell.getAttribute('data-top'), label).toBe(def.top === 'unified' ? 'unified' : 'bar')
      if (def.top === 'none') expect(container.querySelector('[data-slot="title-bar"]'), `${label} frameless`).toBeNull()

      // Status strip goes in AppShell `status` (under the bar), never `footer`.
      const statusSlot = container.querySelector('[data-slot="app-shell-status"]')
      expect(Boolean(statusSlot), `${label} status`).toBe(def.statusBar)
      if (def.statusBar) expect(statusSlot?.textContent).toContain('Synced · 2 due')
      expect(container.querySelector('[data-slot="app-shell-footer"]'), `${label} footer`).toBeNull()

      // Default ground and measure from FrameDef.
      const main = container.querySelector('[data-slot="app-shell-content"]')!
      expect(main.getAttribute('data-ground'), `${label} ground`).toBe(def.ground === 'quiet' ? 'quiet' : null)
      const measure = container.querySelector('[data-slot="theme-shell-measure"]')
      expect(measure?.getAttribute('data-measure') ?? 'full', `${label} measure`).toBe(def.measure)

      // All four primary places exist and work in every theme.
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
      } else if (def.nav === 'keys') {
        // Labelled keys under the bar hold the places; the same DrawerButton gesture reaches sidebarHeader & sidebarExtra.
        expect(container.querySelector('[data-slot="sidebar"]'), label).toBeNull()
        for (const p of FOUR_PLACES) expect(within(container).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        fireEvent.click(within(container).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        fireEvent.click(within(container).getByRole('button', { name: 'Workspace projects' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${label} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${label} drawer header`).not.toBeNull()
        fireEvent.click(within(drawer).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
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
        for (const p of FOUR_PLACES) expect(within(drawer).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        fireEvent.click(within(drawer).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        expect(onDrawerChange).toHaveBeenCalledWith(false)
      }

      unmount()
    }

    // Per-place measure & ground overrides beat FrameDef defaults (custom theme is quiet + prose, `activity` is paper + full).
    const quietOverride = render(
      <ThemeShell theme={DRAWER_QUIET_THEME} brand="Workspace" places={FOUR_PLACES} place="activity" onPlaceChange={() => {}}>
        <div>Split view</div>
      </ThemeShell>,
    )
    expect(quietOverride.container.querySelector('[data-slot="app-shell-content"]')?.getAttribute('data-ground')).toBeNull()
    expect(quietOverride.container.querySelector('[data-slot="theme-shell-measure"]')).toBeNull()
    quietOverride.unmount()

    // `nav: 'tabs'` with >5 places falls back to Sidebar on wide frames, and partial `frame` overrides work.
    const marginMany = render(
      <ThemeShell theme="margin" frame={{ statusBar: false, foot: 'none' }} brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={() => {}} status={<span>Hidden</span>}>
        <div>Many places</div>
      </ThemeShell>,
    )
    expect(marginMany.container.querySelector('[data-slot="toolbar-tabs"]')).toBeNull()
    expect(marginMany.container.querySelector('[data-slot="sidebar"]')).not.toBeNull()
    expect(marginMany.container.querySelector('[data-slot="app-shell-status"]')).toBeNull()
    marginMany.unmount()

    // Ashfall uses a regular bar, button-style menubar, larger brand mark, and a centered expanding inset search bar.
    const onSearchChange = vi.fn()
    const ashfall = render(
      <ThemeShell
        theme="ashfall"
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

  test('narrow frames (390px) converge to PageHead + BottomTabs up to five places across all themes, and Drawer above five', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, top: 0, left: 0, right: 390, bottom: 844, width: 390, height: 844, toJSON: () => ({}),
    })

    for (const theme of THEME_PRESET_IDS as readonly ThemePresetId[]) {
      const onPlaceChange = vi.fn()
      const { container, unmount } = render(
        <ThemeShell
          theme={theme}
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
      <ThemeShell frame={themeFrame('ashfall')} brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={onPick}>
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
        theme="kinetic"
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
        theme="kinetic"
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
    mobileParts.unmount()
  }, 20_000)

  test('throws a clear invariant error when neither theme nor frame is supplied at runtime', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const Broken = ThemeShell as unknown as React.ComponentType<Record<string, unknown>>
      expect(() =>
        render(
          <Broken brand="Broken" places={FOUR_PLACES} place="today" onPlaceChange={() => {}}>
            <div>Body</div>
          </Broken>,
        ),
      ).toThrow(/ThemeShell requires either a `theme` or an explicit `frame` prop/)
    } finally {
      spy.mockRestore()
    }
  })

  test('FrameShell renders every FRAME_PRESETS id without any theme prop, navigates via accessible roles, and accepts extendFrame overrides', async () => {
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
})
