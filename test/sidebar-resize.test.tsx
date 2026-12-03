// Resizable sidebars (`Sidebar` and docked `Inspector`): pointer drag, keyboard steps (16px / Shift 64px / Home / End),
// double-click reset, min/max clamping, RTL direction, rail/drawer hiding with width preserved, `localStorage` persistence,
// `resizable={false}`, and `AppShell` (`top="unified"`) `--sidebar-width` synchronization.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AppShell, Inspector, NavItem, Sidebar, SidebarGroup } from '../src/layout'

beforeEach(() => window.localStorage.clear())
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.documentElement.style.direction = ''
})

function observed() {
  const entries: Array<{ target: Element | null; callback: ResizeObserverCallback }> = []
  vi.stubGlobal('ResizeObserver', class {
    private record: { target: Element | null; callback: ResizeObserverCallback }
    constructor(callback: ResizeObserverCallback) {
      this.record = { target: null, callback }
      entries.push(this.record)
    }
    observe(target: Element) { this.record.target = target }
    unobserve() {}
    disconnect() { this.record.target = null }
  })
  return (width: number, target?: Element | null) =>
    act(() =>
      entries.forEach((entry) => {
        if (!entry.target) return
        if (target !== undefined && entry.target !== target) return
        entry.callback([{ contentRect: { width }, borderBoxSize: [{ inlineSize: width }] } as unknown as ResizeObserverEntry], {} as ResizeObserver)
      }),
    )
}

const sidebarHandle = () => screen.getByRole('separator', { name: 'Resize the sidebar' })
const inspectorHandle = () => screen.getByRole('separator', { name: 'Resize the panel' })
const val = (el: HTMLElement) => Number(el.getAttribute('aria-valuenow'))

function renderSidebar(props: Partial<React.ComponentProps<typeof Sidebar>> = {}) {
  return render(
    <Sidebar aria-label="Main" {...props}>
      <SidebarGroup label="Views">
        <NavItem current>Inbox</NavItem>
      </SidebarGroup>
    </Sidebar>,
  )
}

test('Sidebar is resizable by default with separator semantics, keyboard steps, bounds and double-click reset', () => {
  const changed = vi.fn()
  renderSidebar({ onWidthChange: changed })
  const handle = sidebarHandle()
  expect(handle.tabIndex).toBe(0)
  expect(handle.getAttribute('aria-orientation')).toBe('vertical')
  expect(handle.getAttribute('aria-valuemin')).toBe('180')
  expect(handle.getAttribute('aria-valuemax')).toBe('420')
  expect(val(handle)).toBe(256)
  expect(document.getElementById(handle.getAttribute('aria-controls')!)).toBe(document.querySelector('[data-slot="sidebar"]'))

  fireEvent.keyDown(handle, { key: 'ArrowRight' })
  expect(val(handle)).toBe(272)
  fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true })
  expect(val(handle)).toBe(208)
  fireEvent.keyDown(handle, { key: 'Home' })
  expect(val(handle)).toBe(180)
  fireEvent.keyDown(handle, { key: 'ArrowLeft' })
  expect(val(handle)).toBe(180)
  fireEvent.keyDown(handle, { key: 'End' })
  expect(val(handle)).toBe(420)
  expect(changed).toHaveBeenLastCalledWith(420)

  fireEvent.doubleClick(handle)
  expect(val(handle)).toBe(256)
  expect(changed).toHaveBeenLastCalledWith(null)
})

test('Sidebar pointer drag previews live, clamps to bounds, and notifies once on release', () => {
  const changed = vi.fn()
  renderSidebar({ onWidthChange: changed })
  const handle = sidebarHandle()

  fireEvent.pointerDown(handle, { button: 0, clientX: 256, pointerId: 1 })
  expect(handle.hasAttribute('data-dragging')).toBe(true)
  fireEvent.pointerMove(handle, { clientX: 310, pointerId: 1 })
  expect(val(handle)).toBe(310)
  fireEvent.pointerMove(handle, { clientX: 700, pointerId: 1 })
  expect(val(handle)).toBe(420)
  expect(changed).not.toHaveBeenCalled()

  fireEvent.pointerUp(handle, { pointerId: 1 })
  expect(handle.hasAttribute('data-dragging')).toBe(false)
  expect(changed).toHaveBeenCalledTimes(1)
  expect(changed).toHaveBeenCalledWith(420)
})

test('Sidebar respects RTL direction for both keyboard and pointer drag', () => {
  document.documentElement.style.direction = 'rtl'
  renderSidebar()
  const handle = sidebarHandle()

  // In RTL the sidebar sits on the right, so ArrowLeft widens and ArrowRight narrows.
  fireEvent.keyDown(handle, { key: 'ArrowLeft' })
  expect(val(handle)).toBe(272)
  fireEvent.keyDown(handle, { key: 'ArrowRight' })
  expect(val(handle)).toBe(256)

  fireEvent.pointerDown(handle, { button: 0, clientX: 500, pointerId: 2 })
  fireEvent.pointerMove(handle, { clientX: 460, pointerId: 2 })
  expect(val(handle)).toBe(296)
  fireEvent.pointerUp(handle, { pointerId: 2 })
  expect(val(handle)).toBe(296)
})

test('Sidebar hides its resize handle when collapsed to a rail or disabled, and restores width when expanded again', () => {
  function Demo() {
    const [collapsed, setCollapsed] = useState(false)
    return (
      <Sidebar aria-label="Main" collapsed={collapsed} onCollapsedChange={setCollapsed}>
        <SidebarGroup>
          <NavItem current>Inbox</NavItem>
        </SidebarGroup>
      </Sidebar>
    )
  }
  const { unmount } = render(<Demo />)
  fireEvent.keyDown(sidebarHandle(), { key: 'ArrowRight', shiftKey: true })
  expect(val(sidebarHandle())).toBe(320)

  fireEvent.click(screen.getByRole('button', { name: 'Collapse the sidebar' }))
  expect(screen.queryByRole('separator', { name: 'Resize the sidebar' })).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: 'Expand the sidebar' }))
  expect(val(sidebarHandle())).toBe(320)
  unmount()

  renderSidebar({ resizable: false })
  expect(screen.queryByRole('separator', { name: 'Resize the sidebar' })).toBeNull()
})

test('Sidebar storageKey persists width across remounts and clears on double-click reset', () => {
  const first = renderSidebar({ storageKey: 'test.sidebar.width' })
  fireEvent.keyDown(sidebarHandle(), { key: 'ArrowRight' })
  expect(window.localStorage.getItem('test.sidebar.width')).toBe('272')
  first.unmount()

  renderSidebar({ storageKey: 'test.sidebar.width' })
  expect(val(sidebarHandle())).toBe(272)

  fireEvent.doubleClick(sidebarHandle())
  expect(val(sidebarHandle())).toBe(256)
  expect(window.localStorage.getItem('test.sidebar.width')).toBeNull()
})

test('AppShell unified sheet syncs --sidebar-width on the shell root and forwards sidebar sizing props', () => {
  const resize = observed()
  const changed = vi.fn()
  render(
    <AppShell
      frame="sheet"
      top="unified"
      contentLabel="Notes"
      sidebarStorageKey="test.imago.sidebar"
      onSidebarWidthChange={changed}
      sidebar={
        <Sidebar aria-label="Main">
          <SidebarGroup>
            <NavItem current>All notes</NavItem>
          </SidebarGroup>
        </Sidebar>
      }
    >
      <p>Body</p>
    </AppShell>,
  )
  resize(1200)
  const shell = document.querySelector<HTMLElement>('[data-slot="app-shell"]')!
  expect(shell.style.getPropertyValue('--sidebar-width')).toBe('256px')

  fireEvent.keyDown(sidebarHandle(), { key: 'ArrowRight', shiftKey: true })
  expect(shell.style.getPropertyValue('--sidebar-width')).toBe('320px')
  expect(changed).toHaveBeenCalledWith(320)
  expect(window.localStorage.getItem('test.imago.sidebar')).toBe('320')

  // Narrowing the frame forces rail mode and removes the handle.
  resize(700)
  expect(screen.queryByRole('separator', { name: 'Resize the sidebar' })).toBeNull()
  expect(shell.style.getPropertyValue('--sidebar-width')).toBe('')
})

test('Docked Inspector is resizable at end (ArrowLeft widens) and beside sidebar (ArrowRight widens), with storageKey and drawer hiding', () => {
  const resize = observed()
  const changed = vi.fn()
  const { rerender } = render(
    <AppShell
      contentLabel="Messages"
      sidebar={
        <Sidebar aria-label="Main">
          <SidebarGroup>
            <NavItem current>Inbox</NavItem>
          </SidebarGroup>
        </Sidebar>
      }
      inspector={
        <Inspector title="Details" open onWidthChange={changed} storageKey="test.inspector.width">
          <p>Metadata</p>
        </Inspector>
      }
    >
      <p>Body</p>
    </AppShell>,
  )
  resize(1280)
  const handle = inspectorHandle()
  expect(val(handle)).toBe(300)
  expect(handle.getAttribute('aria-valuemin')).toBe('240')
  expect(handle.getAttribute('aria-valuemax')).toBe('520')

  // Docked at end (right): ArrowLeft widens, ArrowRight narrows.
  fireEvent.keyDown(handle, { key: 'ArrowLeft' })
  expect(val(handle)).toBe(316)
  expect(changed).toHaveBeenLastCalledWith(316)
  expect(window.localStorage.getItem('test.inspector.width')).toBe('316')

  fireEvent.doubleClick(handle)
  expect(val(handle)).toBe(300)
  expect(window.localStorage.getItem('test.inspector.width')).toBeNull()

  // Docked beside sidebar: ArrowRight widens.
  rerender(
    <AppShell
      contentLabel="Messages"
      inspectorAt="sidebar"
      sidebar={
        <Sidebar aria-label="Main">
          <SidebarGroup>
            <NavItem current>Inbox</NavItem>
          </SidebarGroup>
        </Sidebar>
      }
      inspector={
        <Inspector title="Details" open onWidthChange={changed}>
          <p>Metadata</p>
        </Inspector>
      }
    >
      <p>Body</p>
    </AppShell>,
  )
  fireEvent.keyDown(inspectorHandle(), { key: 'ArrowRight' })
  expect(val(inspectorHandle())).toBe(316)

  // Below 1000px Inspector switches to drawer Sheet: no docked resize handle.
  resize(900)
  expect(screen.queryByRole('separator', { name: 'Resize the panel' })).toBeNull()
})

test('Sidebar defaultWidth="auto" adapts between min and max, drags from live width, and double-click returns to auto', () => {
  const resize = observed()
  const changed = vi.fn()
  const { unmount } = renderSidebar({ defaultWidth: 'auto', minWidth: 160, maxWidth: 360, onWidthChange: changed, storageKey: 'test.sidebar.auto' })
  const sidebar = document.querySelector<HTMLElement>('[data-slot="sidebar"]')!
  const handle = sidebarHandle()

  expect(sidebar.style.getPropertyValue('--sidebar-min')).toBe('160px')
  expect(sidebar.style.getPropertyValue('--sidebar-max')).toBe('360px')
  expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('')
  expect(val(handle)).toBe(256)

  // Live content-driven width updates aria-valuenow while staying in auto mode.
  resize(220, sidebar)
  expect(val(handle)).toBe(220)
  expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('')

  // Clicking the handle without moving leaves auto mode untouched.
  fireEvent.pointerDown(handle, { button: 0, clientX: 220, pointerId: 3 })
  fireEvent.pointerUp(handle, { pointerId: 3 })
  expect(changed).not.toHaveBeenCalled()
  expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('')

  // Dragging starts from the measured auto width (220) and commits a fixed width on release.
  fireEvent.pointerDown(handle, { button: 0, clientX: 220, pointerId: 4 })
  fireEvent.pointerMove(handle, { clientX: 265, pointerId: 4 })
  fireEvent.pointerUp(handle, { pointerId: 4 })
  expect(changed).toHaveBeenCalledWith(265)
  expect(val(handle)).toBe(265)
  expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('265px')
  expect(window.localStorage.getItem('test.sidebar.auto')).toBe('265')

  // Double-click resets back to adaptive auto mode and clears persistence.
  fireEvent.doubleClick(handle)
  expect(changed).toHaveBeenLastCalledWith(null)
  expect(window.localStorage.getItem('test.sidebar.auto')).toBeNull()
  expect(sidebar.style.getPropertyValue('--sidebar-width')).toBe('')
  expect(sidebar.style.getPropertyValue('--sidebar-min')).toBe('160px')
  unmount()

  // Adaptive auto-width also works without a resize handle when resizable={false}.
  renderSidebar({ defaultWidth: 'auto', resizable: false, minWidth: 160, maxWidth: 340 })
  const fixedAuto = document.querySelector<HTMLElement>('[data-slot="sidebar"]')!
  expect(screen.queryByRole('separator', { name: 'Resize the sidebar' })).toBeNull()
  expect(fixedAuto.style.getPropertyValue('--sidebar-min')).toBe('160px')
  expect(fixedAuto.style.getPropertyValue('--sidebar-max')).toBe('340px')
})

test('AppShell unified sheet with defaultSidebarWidth="auto" and docked Inspector defaultWidth="auto" sync live widths', () => {
  const resize = observed()
  const inspectorChanged = vi.fn()
  render(
    <AppShell
      frame="sheet"
      top="unified"
      contentLabel="Notes"
      defaultSidebarWidth="auto"
      minSidebarWidth={180}
      maxSidebarWidth={400}
      sidebar={
        <Sidebar aria-label="Main">
          <SidebarGroup>
            <NavItem current>Short</NavItem>
          </SidebarGroup>
        </Sidebar>
      }
      inspector={
        <Inspector title="Details" open defaultWidth="auto" minWidth={220} maxWidth={480} onWidthChange={inspectorChanged}>
          <p>Compact metadata</p>
        </Inspector>
      }
    >
      <p>Body</p>
    </AppShell>,
  )
  const shell = document.querySelector<HTMLElement>('[data-slot="app-shell"]')!
  const sidebar = document.querySelector<HTMLElement>('[data-slot="sidebar"]')!
  const inspector = document.querySelector<HTMLElement>('[data-slot="inspector"]')!

  resize(1200, shell)
  resize(210, sidebar)
  expect(shell.style.getPropertyValue('--sidebar-width')).toBe('210px')
  expect(val(sidebarHandle())).toBe(210)

  resize(260, inspector)
  expect(val(inspectorHandle())).toBe(260)
  expect(inspector.style.getPropertyValue('--inspector-min')).toBe('220px')
  expect(inspector.style.getPropertyValue('--inspector-max')).toBe('480px')
  expect(inspector.style.getPropertyValue('--inspector-width')).toBe('')

  // Keyboard resize from auto Inspector commits a fixed width; double-click returns to auto.
  fireEvent.keyDown(inspectorHandle(), { key: 'ArrowLeft' })
  expect(val(inspectorHandle())).toBe(276)
  expect(inspectorChanged).toHaveBeenLastCalledWith(276)
  expect(inspector.style.getPropertyValue('--inspector-width')).toBe('276px')

  fireEvent.doubleClick(inspectorHandle())
  expect(inspectorChanged).toHaveBeenLastCalledWith(null)
  expect(inspector.style.getPropertyValue('--inspector-width')).toBe('')
  expect(inspector.style.getPropertyValue('--inspector-min')).toBe('220px')
})
