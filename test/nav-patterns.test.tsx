// An interrupted or unrelated pointer must not trigger Back in NavPages, and MultiPane solves and drives 1..N vertical columns cleanly.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { AppShell, MultiPane, NavItem, NavPages, Sidebar, SidebarAccount, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, solveMultiPane, type MultiPaneColumn, type NavPage } from '../src/layout'
import { Tree } from '../src/components'
import { Button, Icon } from '../src/primitives'

const PAGES: readonly NavPage[] = [
  { id: 'settings', title: 'Settings' },
  { id: 'notifications', title: 'Notifications' },
  { id: 'email', title: 'Email' },
]

const FOUR_COLUMNS: readonly MultiPaneColumn[] = [
  {
    id: 'menu',
    label: 'Navigation',
    surface: 'sidebar',
    defaultWidth: 220,
    minWidth: 180,
    rail: <button type="button">Menu rail</button>,
    railWidth: 60,
    priority: 20,
    children: <button type="button">Menu action</button>,
  },
  {
    id: 'steering',
    label: 'Progress and steering',
    defaultWidth: 300,
    minWidth: 240,
    priority: 30,
    children: <input aria-label="Steering note" defaultValue="Check page 4" />,
  },
  {
    id: 'main',
    label: 'Main content',
    grow: true,
    minWidth: 320,
    priority: 100,
    children: <button type="button">Open bundle</button>,
  },
  {
    id: 'outline',
    label: 'Bundle outline',
    defaultWidth: 240,
    minWidth: 200,
    priority: 10,
    children: <button type="button">Section 1</button>,
  },
]

describe('NavPages and MultiPane', () => {
  test('navigation survives interrupted drags and responsive pane changes', async () => {
    const back = vi.fn()
    const { container, getByRole, unmount } = render(<NavPages pages={PAGES} onBack={back}><input aria-label="Search" /></NavPages>)
    const section = container.querySelector('[data-slot="nav-pages"]')!
    const surface = container.querySelector<HTMLElement>('[data-slot="nav-pages-surface"]')!
    const first = { pointerId: 1, pointerType: 'touch', isPrimary: true }
    fireEvent.pointerDown(getByRole('textbox'), { ...first, clientX: 5 })
    fireEvent.pointerMove(section, { ...first, clientX: 95 })
    expect(surface.hasAttribute('data-swiping')).toBe(false)
    fireEvent.pointerDown(section, { ...first, clientX: 5 })
    fireEvent.pointerMove(section, { ...first, clientX: 45 })
    fireEvent.pointerUp(section, { pointerId: 2, pointerType: 'touch', clientX: 110 })
    expect(surface.hasAttribute('data-swiping')).toBe(true)
    fireEvent.lostPointerCapture(section, first)
    expect(surface.hasAttribute('data-swiping')).toBe(false)
    expect(back).not.toHaveBeenCalled()
    unmount()
    cleanup()

    // Pure N-column responsive solver: 4 columns -> 3 columns -> rail + 2 columns -> 1 column.
    const wide = solveMultiPane(FOUR_COLUMNS, 1280, undefined, { menu: 500, steering: 520, outline: 480 })
    expect(wide.visibleIds).toEqual(['menu', 'steering', 'main', 'outline'])
    expect(wide.forms).toEqual({ menu: 'full', steering: 'full', main: 'full', outline: 'full' })
    const wideFixedSum = (wide.effectiveWidths.menu ?? 0) + (wide.effectiveWidths.steering ?? 0) + (wide.effectiveWidths.outline ?? 0)
    expect(wideFixedSum).toBeLessThanOrEqual(1280 - 320 - 18)

    const three = solveMultiPane(FOUR_COLUMNS, 800, undefined)
    expect(three.visibleIds).toEqual(['menu', 'steering', 'main'])
    expect(three.forms.outline).toBe('hidden')

    const railed = solveMultiPane(FOUR_COLUMNS, 640, undefined)
    expect(railed.forms).toEqual({ menu: 'rail', steering: 'full', main: 'full', outline: 'hidden' })

    expect(solveMultiPane(FOUR_COLUMNS, 390, 'steering').forms.menu).toBe('rail')
    const narrow = solveMultiPane(FOUR_COLUMNS, 300, 'steering')
    expect(narrow.visibleIds).toEqual(['steering'])
    expect(narrow.growIds.has('steering')).toBe(true)

    // Interactive MultiPane inside AppShell: accessible regions, separators, keyboard/pointer resize, persistence, F6 round, and drawer sheet.
    window.localStorage.removeItem('test.multipane.widths')
    const onWidthsChange = vi.fn()
    const onDrawerChange = vi.fn()
    const view = render(
      <AppShell
        contentLabel="Workspace"
        titleBar={
          <TitleBar>
            <Toolbar aria-label="Workspace tools">
              <ToolbarBrand name="Archive" />
            </Toolbar>
          </TitleBar>
        }
      >
        <MultiPane
          columns={FOUR_COLUMNS}
          storageKey="test.multipane.widths"
          onWidthsChange={onWidthsChange}
        />
      </AppShell>,
    )

    expect(screen.getByRole('region', { name: 'Navigation' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Progress and steering' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Main content' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Bundle outline' })).toBeTruthy()

    const steeringDivider = screen.getByRole('separator', { name: 'Resize Progress and steering' })
    expect(steeringDivider.getAttribute('aria-valuenow')).toBe('300')
    fireEvent.keyDown(steeringDivider, { key: 'ArrowRight' })
    expect(steeringDivider.getAttribute('aria-valuenow')).toBe('316')
    fireEvent.keyDown(steeringDivider, { key: 'ArrowRight', shiftKey: true })
    expect(steeringDivider.getAttribute('aria-valuenow')).toBe('380')
    expect(JSON.parse(window.localStorage.getItem('test.multipane.widths') ?? '{}').steering).toBe(380)

    // Pointer drag on trailing column after `grow` (edge="start": dragging left widens `outline`).
    const outlineDivider = screen.getByRole('separator', { name: 'Resize Bundle outline' })
    expect(outlineDivider.getAttribute('aria-valuenow')).toBe('240')
    fireEvent.pointerDown(outlineDivider, { button: 0, pointerId: 7, clientX: 900 })
    fireEvent.pointerMove(outlineDivider, { pointerId: 7, clientX: 860 })
    fireEvent.pointerUp(outlineDivider, { pointerId: 7, clientX: 860 })
    expect(outlineDivider.getAttribute('aria-valuenow')).toBe('280')

    fireEvent.pointerDown(outlineDivider, { button: 0, pointerId: 8, clientX: 860 })
    fireEvent.pointerMove(outlineDivider, { pointerId: 8, clientX: 820 })
    fireEvent.lostPointerCapture(outlineDivider, { pointerId: 8 })
    expect(outlineDivider.getAttribute('aria-valuenow')).toBe('280')
    expect(onWidthsChange).toHaveBeenCalledTimes(3)

    // Double click resets width to defaultWidth.
    fireEvent.doubleClick(steeringDivider)
    expect(steeringDivider.getAttribute('aria-valuenow')).toBe('300')

    // AppShell F6 walks each visible MultiPane column in reading order.
    const menuBtn = screen.getByRole('button', { name: 'Menu action' })
    const steeringInput = screen.getByRole('textbox', { name: 'Steering note' })
    const mainBtn = screen.getByRole('button', { name: 'Open bundle' })
    const outlineBtn = screen.getByRole('button', { name: 'Section 1' })
    menuBtn.focus()
    expect(document.activeElement).toBe(menuBtn)
    fireEvent.keyDown(document, { key: 'F6' })
    expect(document.activeElement).toBe(steeringInput)
    fireEvent.keyDown(document, { key: 'F6' })
    expect(document.activeElement).toBe(mainBtn)
    fireEvent.keyDown(document, { key: 'F6' })
    expect(document.activeElement).toBe(outlineBtn)
    fireEvent.keyDown(document, { key: 'F6', shiftKey: true })
    expect(document.activeElement).toBe(mainBtn)

    // Collapsed column opens on demand as a slide-over Sheet drawer and closes cleanly.
    const collapsedCols = FOUR_COLUMNS.map((c) => (c.id === 'steering' ? { ...c, collapsed: true, rail: <button>Notes</button> } : c))
    const workspace = (drawer: string | null, columns = collapsedCols) => (
      <AppShell contentLabel="Workspace">
        <MultiPane columns={columns} drawer={drawer} onDrawerChange={onDrawerChange} />
      </AppShell>
    )
    fireEvent.change(steeringInput, { target: { value: 'Unsent' } })
    view.rerender(workspace(null))
    view.rerender(workspace('steering'))
    const dialog = await screen.findByRole('dialog', { name: 'Progress and steering' })
    expect(dialog.contains(steeringInput)).toBe(true)
    expect((steeringInput as HTMLInputElement).value).toBe('Unsent')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(onDrawerChange).toHaveBeenCalledWith(null))
    view.rerender(workspace(null))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    view.rerender(workspace(null, [...FOUR_COLUMNS]))
    expect(screen.getByRole('textbox', { name: 'Steering note' })).toBe(steeringInput)
    const logs = { ...FOUR_COLUMNS[3]!, id: 'events', label: 'Events' }
    view.rerender(workspace(null, [...FOUR_COLUMNS, logs]))
    expect(screen.getAllByRole('separator').map(el => el.getAttribute('aria-label'))).toEqual([
      'Resize Navigation', 'Resize Progress and steering', 'Resize Bundle outline', 'Resize Events',
    ])
    const controlled = vi.fn()
    view.rerender(
      <MultiPane columns={FOUR_COLUMNS} widths={{ steering: 312 }} storageKey="test.multipane.widths" onWidthsChange={controlled} />,
    )
    const divider = screen.getByRole('separator', { name: 'Resize Progress and steering' })
    fireEvent.keyDown(divider, { key: 'Home' })
    expect(controlled).toHaveBeenCalledWith({ steering: 240 })
    expect(divider.getAttribute('aria-valuenow')).toBe('312')
    expect(JSON.parse(window.localStorage.getItem('test.multipane.widths') ?? '{}').steering).toBeUndefined()
    const menu = screen.getByRole('button', { name: 'Menu action' })
    menu.focus()
    fireEvent.keyDown(menu, { key: 'F6', shiftKey: true })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Section 1' }))
    window.localStorage.removeItem('test.multipane.widths')
  })

  test('SidebarGroup optional icon, unified NavItem surface with actions/expand, inset Sidebar search, and two-line SidebarAccount', () => {
    const onSelect = vi.fn()
    const onExpand = vi.fn()
    const onAdd = vi.fn()
    const onAccount = vi.fn()
    const onNotify = vi.fn()

    render(
      <Sidebar
        aria-label="Main navigation"
        search
        footer={
          <SidebarAccount
            name="Elena Rossi"
            description="elena@studio.example"
            onClick={onAccount}
            end={
              <Button variant="ghost" size="icon-sm" aria-label="Notifications" onClick={onNotify}>
                <Icon name="notifications" />
              </Button>
            }
          />
        }
      >
        <SidebarGroup label="Workspace">
          <NavItem
            current
            icon={<Icon name="folder" />}
            expanded={false}
            onExpandedChange={onExpand}
            actions={
              <Button variant="ghost" size="icon-xs" aria-label="Add to Projects" onClick={onAdd}>
                <Icon name="plus" />
              </Button>
            }
            onClick={onSelect}
          >
            Projects
          </NavItem>
          <NavItem icon={<Icon name="inbox" />}>Inbox</NavItem>
        </SidebarGroup>
        <SidebarGroup label="Shared" icon={<Icon name="team" />}>
          <NavItem icon={<Icon name="file" />}>Specs</NavItem>
        </SidebarGroup>
      </Sidebar>,
    )

    // Group without icon omits the empty icon slot; group with icon keeps it.
    const workspaceList = screen.getByRole('list', { name: 'Workspace' })
    const sharedList = screen.getByRole('list', { name: 'Shared' })
    const workspaceGroup = workspaceList.closest('[data-slot="sidebar-group"]')!
    const sharedGroup = sharedList.closest('[data-slot="sidebar-group"]')!
    expect(workspaceGroup.querySelector('[data-slot="sidebar-group-icon"]')).toBeNull()
    expect(sharedGroup.querySelector('[data-slot="sidebar-group-icon"]')).not.toBeNull()

    // NavItem with expand + actions keeps all three buttons distinct (no nested buttons) inside one unified active surface.
    const projectsBtn = screen.getByRole('button', { name: 'Projects' })
    const expandBtn = screen.getByRole('button', { name: /Open Projects/i })
    const addBtn = screen.getByRole('button', { name: 'Add to Projects' })
    expect(projectsBtn.getAttribute('aria-current')).toBe('page')
    expect(projectsBtn.contains(expandBtn)).toBe(false)
    expect(projectsBtn.contains(addBtn)).toBe(false)
    const surface = projectsBtn.closest('[data-slot="nav-item-surface"]')!
    expect(surface).not.toBeNull()
    expect(surface.hasAttribute('data-current')).toBe(true)
    expect(surface.contains(expandBtn)).toBe(true)
    expect(surface.contains(addBtn)).toBe(true)

    fireEvent.click(projectsBtn)
    fireEvent.click(expandBtn)
    fireEvent.click(addBtn)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onExpand).toHaveBeenCalledWith(true)
    expect(onAdd).toHaveBeenCalledTimes(1)

    // Inset Sidebar search filters rows and displays empty status when nothing matches.
    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'Specs' } })
    expect(within(sharedList).getByRole('button', { name: 'Specs' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Inbox' })).toBeNull()
    fireEvent.change(search, { target: { value: 'nonexistent-query' } })
    expect(screen.getByRole('status')).toBeTruthy()

    // Two-line SidebarAccount and trailing notification button fire independently.
    fireEvent.click(screen.getByRole('button', { name: /Elena Rossi/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(onAccount).toHaveBeenCalledTimes(1)
    expect(onNotify).toHaveBeenCalledTimes(1)

    cleanup()
  })

  test('flat Tree omits empty chevron slots while branching Tree keeps chevrons aligned across leaves and branches', () => {
    const flat = render(
      <Tree
        aria-label="Flat documents"
        search
        nodes={[
          { id: 'readme', name: 'README.md' },
          { id: 'license', name: 'LICENSE' },
        ]}
      />,
    )
    expect(flat.container.querySelectorAll('[data-slot="tree-chevron"]').length).toBe(0)
    expect(flat.container.querySelectorAll('[data-slot="tree-icon-empty"]').length).toBe(0)
    flat.unmount()

    const nested = render(
      <Tree
        aria-label="Nested documents"
        defaultExpanded={['src']}
        nodes={[
          { id: 'src', name: 'src', children: [{ id: 'index', name: 'index.ts' }] },
          { id: 'readme', name: 'README.md' },
        ]}
      />,
    )
    expect(nested.container.querySelectorAll('[data-slot="tree-chevron"]').length).toBe(3)
    cleanup()
  })

  test('SidebarGroup respects controlled open and notifies onOpenChange when toggled', () => {
    const onOpenChange = vi.fn()
    const view = render(
      <Sidebar aria-label="Navigation">
        <SidebarGroup label="Projects" collapsible open={false} onOpenChange={onOpenChange}>
          <NavItem onClick={() => {}}>Kitchen</NavItem>
        </SidebarGroup>
      </Sidebar>,
    )
    const toggle = screen.getByRole('button', { name: 'Projects', expanded: false })
    expect(screen.queryByRole('button', { name: 'Kitchen' })).toBeNull()
    fireEvent.click(toggle)
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    // Controlled open=false keeps the list hidden until the parent updates open.
    expect(screen.queryByRole('button', { name: 'Kitchen' })).toBeNull()

    view.rerender(
      <Sidebar aria-label="Navigation">
        <SidebarGroup label="Projects" collapsible open={true} onOpenChange={onOpenChange}>
          <NavItem onClick={() => {}}>Kitchen</NavItem>
        </SidebarGroup>
      </Sidebar>,
    )
    expect(screen.getByRole('button', { name: 'Projects', expanded: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Kitchen' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Projects', expanded: true }))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    cleanup()
  })
})
