// Verifies AmbientShell across all seven curated ambients (wide and narrow 390px), status placement,
// per-place ground/measure overrides, >5-place tabs fallback, and consistent sidebarExtra drawer reachability.
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { AMBIENT_IDS, ambientFrame, type AmbientId } from '../src/index'
import { AmbientShell, ArchetypeShell, NavItem, SidebarGroup, type AmbientPlace } from '../src/layout'
import { Button, Icon, ScrollArea } from '../src/primitives'
import { primaryConflicts } from '../src/internal/primary-actions'

const FOUR_PLACES: readonly AmbientPlace[] = [
  { id: 'today', label: 'Today', icon: 'now', count: 2, countLabel: 'due' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox', count: 3 },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'activity', label: 'Activity', icon: 'activity', measure: 'full', ground: 'paper' },
]

const SIX_PLACES: readonly AmbientPlace[] = [
  ...FOUR_PLACES,
  { id: 'calendar', label: 'Calendar', icon: 'date' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('AmbientShell', () => {
  test('all seven ambients keep the same primary places, put status in AppShell status, honor overrides and >5-place fallback, and keep sidebarExtra reachable', async () => {
    const extra = (onPick: (id: string) => void) => (
      <SidebarGroup label="Projects" icon={<Icon name="folder" />}>
        <NavItem icon={<Icon name="file" />} onClick={() => onPick('project:kitchen')}>
          Kitchen renovation
        </NavItem>
      </SidebarGroup>
    )

    for (const ambient of AMBIENT_IDS) {
      const def = ambientFrame(ambient)
      const onPlaceChange = vi.fn()
      const onExtraPick = vi.fn()
      const onDrawerChange = vi.fn()
      const { container, unmount } = render(
        <AmbientShell
          ambient={ambient}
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
        </AmbientShell>,
      )

      const shell = container.querySelector('[data-slot="app-shell"]')!
      expect(shell.getAttribute('data-frame'), ambient).toBe(def.shell)
      expect(shell.getAttribute('data-top'), ambient).toBe(def.top)

      // Status strip goes in AppShell `status` (under the bar), never `footer`.
      const statusSlot = container.querySelector('[data-slot="app-shell-status"]')
      expect(Boolean(statusSlot), `${ambient} status`).toBe(def.statusBar)
      if (def.statusBar) expect(statusSlot?.textContent).toContain('Synced · 2 due')
      expect(container.querySelector('[data-slot="app-shell-footer"]'), `${ambient} footer`).toBeNull()

      // Default ground and measure from FrameDef.
      const main = container.querySelector('[data-slot="app-shell-content"]')!
      expect(main.getAttribute('data-ground'), `${ambient} ground`).toBe(def.ground === 'quiet' ? 'quiet' : null)
      const measure = container.querySelector('[data-slot="ambient-shell-measure"]')
      expect(measure?.getAttribute('data-measure') ?? 'full', `${ambient} measure`).toBe(def.measure)

      // All four primary places exist and work in every ambient.
      if (def.nav === 'sidebar') {
        const sidebar = container.querySelector<HTMLElement>('[data-slot="sidebar"]')!
        expect(sidebar, ambient).not.toBeNull()
        expect(sidebar.querySelector('[data-test="account-switcher"]'), `${ambient} sidebarHeader`).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(sidebar).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        // sidebarExtra lives directly in Sidebar when docked.
        fireEvent.click(within(sidebar).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
        fireEvent.click(within(sidebar).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
      } else if (def.nav === 'rail') {
        const rail = container.querySelector<HTMLElement>('[data-slot="rail"]')!
        expect(rail, ambient).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(rail).getByRole('button', { name: p.label })).toBeTruthy()
        fireEvent.click(within(rail).getByRole('button', { name: 'Inbox' }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        // sidebarHeader & sidebarExtra open via the shared DrawerButton gesture without duplicating primary places.
        fireEvent.click(within(container).getByRole('button', { name: 'Workspace projects' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${ambient} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${ambient} drawer header`).not.toBeNull()
        expect(within(drawer).queryByRole('button', { name: /Inbox/ })).toBeNull()
        fireEvent.click(within(drawer).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
      } else if (def.nav === 'tabs') {
        const tabs = container.querySelector<HTMLElement>('[data-slot="toolbar-tabs"]')!
        expect(tabs, ambient).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(tabs).getByRole('button', { name: p.label })).toBeTruthy()
        fireEvent.click(within(tabs).getByRole('button', { name: 'Inbox' }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        // Same DrawerButton gesture opens sidebarHeader & sidebarExtra without duplicating primary places.
        fireEvent.click(within(container).getByRole('button', { name: 'Workspace projects' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${ambient} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${ambient} drawer header`).not.toBeNull()
        expect(within(drawer).queryByRole('button', { name: /Inbox/ })).toBeNull()
        fireEvent.click(within(drawer).getByRole('button', { name: 'Kitchen renovation' }))
        expect(onExtraPick).toHaveBeenCalledWith('project:kitchen')
      } else {
        // Focus (`nav: 'drawer'`): DrawerButton opens Drawer holding sidebarHeader, primary places, and sidebarExtra.
        expect(container.querySelector('[data-slot="sidebar"]')).toBeNull()
        expect(container.querySelector('[data-slot="rail"]')).toBeNull()
        fireEvent.click(within(container).getByRole('button', { name: 'Open the menu' }))
        const drawer = await waitFor(() => {
          const found = document.querySelector<HTMLElement>('[data-slot="drawer"]')
          expect(found, `${ambient} drawer`).not.toBeNull()
          return found!
        })
        expect(drawer.querySelector('[data-test="account-switcher"]'), `${ambient} drawer header`).not.toBeNull()
        for (const p of FOUR_PLACES) expect(within(drawer).getByRole('button', { name: new RegExp(p.label) })).toBeTruthy()
        fireEvent.click(within(drawer).getByRole('button', { name: /Inbox/ }))
        expect(onPlaceChange).toHaveBeenCalledWith('inbox')
        expect(onDrawerChange).toHaveBeenCalledWith(false)
      }

      unmount()
    }

    // Per-place measure & ground overrides beat FrameDef defaults (`warm` is quiet + prose, `activity` is paper + full).
    const warmOverride = render(
      <AmbientShell ambient="warm" brand="Workspace" places={FOUR_PLACES} place="activity" onPlaceChange={() => {}}>
        <div>Split view</div>
      </AmbientShell>,
    )
    expect(warmOverride.container.querySelector('[data-slot="app-shell-content"]')?.getAttribute('data-ground')).toBeNull()
    expect(warmOverride.container.querySelector('[data-slot="ambient-shell-measure"]')).toBeNull()
    warmOverride.unmount()

    // `nav: 'tabs'` with >5 places falls back to Sidebar on wide frames, and partial `frame` overrides work.
    const deskMany = render(
      <AmbientShell ambient="desk" frame={{ statusBar: false }} brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={() => {}} status={<span>Hidden</span>}>
        <div>Many places</div>
      </AmbientShell>,
    )
    expect(deskMany.container.querySelector('[data-slot="toolbar-tabs"]')).toBeNull()
    expect(deskMany.container.querySelector('[data-slot="sidebar"]')).not.toBeNull()
    expect(deskMany.container.querySelector('[data-slot="app-shell-status"]')).toBeNull()
    deskMany.unmount()

    // Ashfall (`clean`) uses a regular bar, button-style menubar, larger brand mark, and a centered expanding inset search bar.
    const onSearchChange = vi.fn()
    const ashfall = render(
      <ArchetypeShell
        archetype="clean"
        brand="Venti Workspace"
        menus={[{ id: 'file', label: 'File', items: <></> }]}
        search={{ label: 'Search workspace', placeholder: 'Search…', shortcut: 'Ctrl K', value: '', onValueChange: onSearchChange }}
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={() => {}}
      >
        <div>Workspace</div>
      </ArchetypeShell>,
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

  test('narrow frames (390px) converge to PageHead + BottomTabs up to five places across all seven ambients, and Drawer above five', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0, y: 0, top: 0, left: 0, right: 390, bottom: 844, width: 390, height: 844, toJSON: () => ({}),
    })

    for (const ambient of AMBIENT_IDS as readonly AmbientId[]) {
      const onPlaceChange = vi.fn()
      const { container, unmount } = render(
        <AmbientShell
          ambient={ambient}
          brand="Workspace"
          places={FOUR_PLACES}
          place="today"
          onPlaceChange={onPlaceChange}
          status={<span>Status hidden on phone</span>}
        >
          <div>Phone content</div>
        </AmbientShell>,
      )

      const shell = container.querySelector('[data-slot="app-shell"]')!
      expect(shell.getAttribute('data-sidebar'), ambient).toBe('drawer')
      expect(shell.getAttribute('data-top'), ambient).toBe('bar')
      expect(container.querySelector('[data-head="page"]'), `${ambient} PageHead`).not.toBeNull()
      expect(container.querySelector('[data-slot="sidebar"]'), `${ambient} no sidebar`).toBeNull()
      expect(container.querySelector('[data-slot="rail"]'), `${ambient} no rail`).toBeNull()
      expect(container.querySelector('[data-slot="app-shell-status"]'), `${ambient} no status`).toBeNull()

      const bottom = container.querySelector<HTMLElement>('[data-slot="bottom-tabs"]')!
      expect(bottom, `${ambient} BottomTabs`).not.toBeNull()
      for (const p of FOUR_PLACES) expect(within(bottom).getByRole('button', { name: p.label })).toBeTruthy()
      fireEvent.click(within(bottom).getByRole('button', { name: 'Projects' }))
      expect(onPlaceChange).toHaveBeenCalledWith('projects')
      unmount()
    }

    // Six places on narrow: no BottomTabs, Drawer opened from PageHead start.
    const onPick = vi.fn()
    const six = render(
      <AmbientShell frame={ambientFrame('warm')} brand="Workspace" places={SIX_PLACES} place="today" onPlaceChange={onPick}>
        <div>Six places</div>
      </AmbientShell>,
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

    // ArchetypeShell + BottomTabs center action: sits between the halves, fires its handler, and counts for R3 one-primary.
    const onAdd = vi.fn()
    const kinetic = render(
      <ArchetypeShell
        archetype="kinetic"
        brand="Journal"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={() => {}}
        bottomAction={{ label: 'Add entry', onClick: onAdd }}
      >
        <Button variant="default">Conflicting primary</Button>
      </ArchetypeShell>,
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

    // Phase 6 mobile parts: PageHead collapse + stickyBar, ScrollArea onRefresh, and BottomTabs swipe between places.
    const onSwipePlace = vi.fn()
    const onRefresh = vi.fn(() => Promise.resolve())
    const mobileParts = render(
      <ArchetypeShell
        archetype="kinetic"
        brand="Journal"
        places={FOUR_PLACES}
        place="today"
        onPlaceChange={onSwipePlace}
        pageHead={{ collapse: 40, stickyBar: <span>Compact summary</span>, stickyBarLabel: 'Jump to top' }}
      >
        <ScrollArea aria-label="Feed" onRefresh={onRefresh}>
          <div style={{ height: 1200 }}>Feed body</div>
        </ScrollArea>
      </ArchetypeShell>,
    )
    // 1) PageHead collapse & stickyBar appear when content scrolls past threshold, and tap scrolls back to top.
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

    // 2) ScrollArea onRefresh triggers on vertical pull past threshold at scrollTop 0.
    fireEvent.touchStart(scroller, { touches: [{ clientX: 100, clientY: 20 }] })
    fireEvent.touchMove(scroller, { touches: [{ clientX: 100, clientY: 320 }] })
    expect(mobileParts.container.querySelector('[data-slot="scroll-area-refresh"]')?.getAttribute('data-state')).toBe('armed')
    fireEvent.touchEnd(scroller)
    await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1))

    // 3) ArchetypeShell BottomTabs swipe moves to the next place on horizontal swipe.
    const swipeArea = mobileParts.container.querySelector<HTMLElement>('[data-slot="archetype-shell-swipe"]')!
    fireEvent.touchStart(swipeArea, { touches: [{ clientX: 300, clientY: 200 }] })
    fireEvent.touchMove(swipeArea, { touches: [{ clientX: 140, clientY: 202 }] })
    fireEvent.touchEnd(swipeArea)
    expect(onSwipePlace).toHaveBeenCalledWith('inbox')
    mobileParts.unmount()
  }, 20_000)
})
