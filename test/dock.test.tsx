// The dock (`./dock`): the check of a saved layout, putting one back or the default in its place, the layout told
// once it settles, the tab and the menu of a tab in the toolkit's words.
import * as React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { Dock, dockTabMenu, isDockLayout, type DockviewApi, type IDockviewPanelProps, type SerializedDockview } from '../src/dock'
import { DEFAULT_WORDS } from '../src/words'

function Body({ api }: IDockviewPanelProps) {
  return <p>body of {api.id}</p>
}
const COMPONENTS = { body: Body }

function lay(api: DockviewApi) {
  api.addPanel({ id: 'build', title: 'Build', component: 'body', params: { icon: 'terminal' } })
  api.addPanel({ id: 'notes', title: 'Notes', component: 'body', params: { closable: false } })
  api.addPanel({ id: 'log', title: 'Log', component: 'body', position: { referencePanel: 'build', direction: 'right' } })
}

/** A dock laid out by `lay`, and its layout as Dockview writes it. */
function madeLayout(): SerializedDockview {
  let api: DockviewApi | null = null
  render(<Dock components={COMPONENTS} defaultLayout={lay} onReady={(ready) => (api = ready)} />)
  const layout = api!.toJSON()
  cleanup()
  return layout
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('isDockLayout', () => {
  const layout = () => madeLayout()

  test('takes the layout Dockview writes, drawn by known components', () => {
    expect(isDockLayout(layout(), { components: COMPONENTS })).toBe(true)
  })

  test('refuses what is not one, has no panel, or names a component the dock does not know', () => {
    const good = layout()
    expect(isDockLayout(null, { components: COMPONENTS })).toBe(false)
    expect(isDockLayout('layout', { components: COMPONENTS })).toBe(false)
    expect(isDockLayout({ ...good, panels: {} }, { components: COMPONENTS })).toBe(false)
    expect(isDockLayout({ ...good, grid: undefined }, { components: COMPONENTS })).toBe(false)
    expect(isDockLayout(good, { components: { other: Body } })).toBe(false)
    const ownTab = { ...good, panels: { ...good.panels, build: { ...good.panels.build!, tabComponent: 'counted' } } }
    expect(isDockLayout(ownTab, { components: COMPONENTS })).toBe(false)
    expect(isDockLayout(ownTab, { components: COMPONENTS, tabComponents: { counted: Body } })).toBe(true)
  })

  test('refuses a window of its own unless the dock has them', () => {
    const withPopout = { ...layout(), popoutGroups: [{}] }
    expect(isDockLayout(withPopout, { components: COMPONENTS })).toBe(false)
    expect(isDockLayout(withPopout, { components: COMPONENTS, popout: true })).toBe(true)
  })

  test('refuses a floating group where the dock has none', () => {
    const withFloating = { ...layout(), floatingGroups: [{}] } as unknown as SerializedDockview
    expect(isDockLayout(withFloating, { components: COMPONENTS })).toBe(true)
    expect(isDockLayout(withFloating, { components: COMPONENTS, floating: false })).toBe(false)
  })
})

describe('Dock', () => {
  test('lays the panels out by default, each drawn once, its tab in the toolkit’s words', () => {
    render(<Dock label="Sessions" components={COMPONENTS} defaultLayout={lay} />)
    expect(screen.getByRole('region', { name: 'Sessions' })).toBeTruthy()
    // The shown panel of each group is on screen (Dockview takes a hidden one out of the page, mounted).
    expect(screen.getAllByText('body of notes')).toHaveLength(1)
    expect(screen.getByText('body of log')).toBeTruthy()
    const build = screen.getByRole('tab', { name: 'Build' })
    const notes = screen.getByRole('tab', { name: 'Notes' })
    expect(build.getAttribute('aria-description')).toBe('Close Build')
    expect(build.getAttribute('aria-keyshortcuts')).toBe('Delete Backspace')
    expect(build.querySelector('button')).toBeNull()
    expect(build.querySelector('[data-slot="dock-tab-close"]')?.getAttribute('title')).toBe('Close Build')
    expect(notes.querySelector('[data-slot="dock-tab-close"]')).toBeNull()
    expect(notes.hasAttribute('aria-keyshortcuts')).toBe(false)
    for (const key of ['Delete', 'Backspace']) fireEvent.keyDown(notes, { key })
    expect(notes.isConnected).toBe(true)
    fireEvent.keyDown(build, { key: 'Delete' })
    expect(build.isConnected).toBe(false)
    expect(document.activeElement).toBe(notes)
  })

  test('puts a saved layout back in place of the default one', () => {
    const saved = madeLayout()
    const defaultLayout = vi.fn()
    let api: DockviewApi | null = null
    render(<Dock components={COMPONENTS} layout={saved} defaultLayout={defaultLayout} onReady={(ready) => (api = ready)} />)
    expect(defaultLayout).not.toHaveBeenCalled()
    expect(api!.panels.map((panel) => panel.id).sort()).toEqual(['build', 'log', 'notes'])
  })

  test('a layout it cannot put back gives way to the default one', () => {
    const saved = madeLayout()
    const broken = { ...saved, panels: { ...saved.panels, build: { ...saved.panels.build!, contentComponent: 'gone' } } }
    const defaultLayout = vi.fn(lay)
    render(<Dock components={COMPONENTS} layout={broken} defaultLayout={defaultLayout} />)
    expect(defaultLayout).toHaveBeenCalledTimes(1)
    expect(screen.getByText('body of log')).toBeTruthy()
  })

  test('tells the layout once it settles, and a change not yet told when it goes away', async () => {
    vi.useFakeTimers()
    const onLayoutChange = vi.fn()
    let api: DockviewApi | null = null
    const { unmount } = render(<Dock components={COMPONENTS} defaultLayout={lay} onLayoutChange={onLayoutChange} layoutDelay={300} onReady={(ready) => (api = ready)} />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    // The layout it was made with is not a change.
    expect(onLayoutChange).not.toHaveBeenCalled()
    await act(async () => {
      api!.getPanel('log')!.api.close()
      await vi.advanceTimersByTimeAsync(100)
      api!.addPanel({ id: 'shell', title: 'Shell', component: 'body' })
      await vi.advanceTimersByTimeAsync(100)
    })
    // Still moving: nothing told yet.
    expect(onLayoutChange).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(onLayoutChange).toHaveBeenCalledTimes(1)
    expect(Object.keys((onLayoutChange.mock.lastCall![0] as SerializedDockview).panels).sort()).toEqual(['build', 'notes', 'shell'])

    // Closed and gone at once, before Dockview has said so: still told.
    act(() => api!.getPanel('shell')!.api.close())
    unmount()
    expect(onLayoutChange).toHaveBeenCalledTimes(2)
    expect(Object.keys((onLayoutChange.mock.lastCall![0] as SerializedDockview).panels).sort()).toEqual(['build', 'notes'])
  })

  test('still tells the layout after StrictMode pretends to take the dock away', async () => {
    vi.useFakeTimers()
    const onLayoutChange = vi.fn()
    let api: DockviewApi | null = null
    render(
      <React.StrictMode>
        <Dock components={COMPONENTS} defaultLayout={lay} onLayoutChange={onLayoutChange} layoutDelay={300} onReady={(ready) => (api = ready)} />
      </React.StrictMode>,
    )
    await act(async () => {
      api!.getPanel('log')!.api.close()
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(onLayoutChange).toHaveBeenCalledTimes(1)
    expect(Object.keys((onLayoutChange.mock.lastCall![0] as SerializedDockview).panels).sort()).toEqual(['build', 'notes'])
  })

  test('the menu of a tab closes, fills and floats in the toolkit’s words', () => {
    let api: DockviewApi | null = null
    render(<Dock components={COMPONENTS} defaultLayout={lay} onReady={(ready) => (api = ready)} />)
    const panel = api!.getPanel('build')!
    const items = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock)
    const labels = items.map((item) => item.label).filter(Boolean)
    expect(labels).toEqual(['Close Build', 'Close the others', 'Close all', 'Move to', 'Split right', 'Split below', 'Fill the dock with this group', 'Float'])
    // «Close the others» leaves the tab that cannot be closed.
    act(() => items.find((item) => item.label === 'Close the others')!.action!())
    expect(panel.group.panels.map((other) => other.id).sort()).toEqual(['build', 'notes'])
    // With floating groups off, neither the tab menu nor the group bar offers Float.
    const noFloat = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { floating: false })
    expect(noFloat.map((item) => item.label).filter(Boolean)).not.toContain('Float')
    expect(screen.getAllByRole('button', { name: 'Float' }).length).toBeGreaterThan(0)
    // With a page for its own windows the menu opens one too.
    const withPopout = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { popout: true })
    expect(withPopout.at(-1)!.label).toBe('Open in a new window')
    // A narrow dock, its groups the tabs of one, offers no move and no split.
    const narrow = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { narrow: true })
    expect(narrow.map((item) => item.label).filter(Boolean)).not.toContain('Move to')
    expect(narrow.map((item) => item.label).filter(Boolean)).not.toContain('Split right')
    // Revealing an active tab adjusts scrollLeft by viewport delta (works in both LTR and RTL).
    const buildTab = screen.getByRole('tab', { name: 'Build' })
    const strip = buildTab.closest<HTMLElement>('.dv-tabs-container')!
    vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 200, 36))
    vi.spyOn(buildTab, 'getBoundingClientRect').mockReturnValue(new DOMRect(60, 0, 80, 36))
    strip.scrollLeft = 0
    act(() => api!.getPanel('build')!.api.setActive())
    expect(strip.scrollLeft).toBe(-40)
    // «Split right» puts the tab in a group of its own beside its group, without a drag.
    act(() => items.find((item) => item.label === 'Split right')!.action!())
    expect([panel.group.panels.length, api!.groups.length]).toEqual([1, 3])
    cleanup()
    render(<Dock components={COMPONENTS} defaultLayout={lay} disableFloatingGroups />)
    expect(screen.queryByRole('button', { name: 'Float' })).toBeNull()
  })
})
