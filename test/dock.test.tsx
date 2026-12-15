// Pure layout validation (`isDockLayout`), menu builder (`dockTabMenu`) and fake-timer `onLayoutChange` debounce / StrictMode
// contracts for `./dock`. Interactive Dock tab/close/context-menu/persistence/narrow/RTL/mobile E2E coverage lives in
// `test/browser/components/dock.spec.ts`.
import * as React from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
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

describe('Dock debounce, StrictMode and tab menu builder', () => {
  test('tells the layout once it settles, and a change not yet told when it goes away', async () => {
    vi.useFakeTimers()
    const onLayoutChange = vi.fn()
    let api: DockviewApi | null = null
    const { unmount } = render(<Dock components={COMPONENTS} defaultLayout={lay} onLayoutChange={onLayoutChange} layoutDelay={300} onReady={(ready) => (api = ready)} />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(onLayoutChange).not.toHaveBeenCalled()
    await act(async () => {
      api!.getPanel('log')!.api.close()
      await vi.advanceTimersByTimeAsync(100)
      api!.addPanel({ id: 'shell', title: 'Shell', component: 'body' })
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(onLayoutChange).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(onLayoutChange).toHaveBeenCalledTimes(1)
    expect(Object.keys((onLayoutChange.mock.lastCall![0] as SerializedDockview).panels).sort()).toEqual(['build', 'notes', 'shell'])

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

  test('dockTabMenu respects floating, popout, narrow flags and tab reveal scrollLeft delta', () => {
    let api: DockviewApi | null = null
    render(<Dock components={COMPONENTS} defaultLayout={lay} onReady={(ready) => (api = ready)} />)
    const panel = api!.getPanel('build')!
    const items = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock)
    const labels = items.map((item) => item.label).filter(Boolean)
    expect(labels).toEqual(['Close Build', 'Close the others', 'Close all', 'Move to', 'Split right', 'Split below', 'Fill the dock with this group', 'Float'])
    act(() => items.find((item) => item.label === 'Close the others')!.action!())
    expect(panel.group.panels.map((other) => other.id).sort()).toEqual(['build', 'notes'])
    const noFloat = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { floating: false })
    expect(noFloat.map((item) => item.label).filter(Boolean)).not.toContain('Float')
    const withPopout = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { popout: true })
    expect(withPopout.at(-1)!.label).toBe('Open in a new window')
    const narrow = dockTabMenu({ panel, group: panel.group, api: api!, event: new MouseEvent('contextmenu') }, DEFAULT_WORDS.dock, { narrow: true })
    expect(narrow.map((item) => item.label).filter(Boolean)).not.toContain('Move to')
    expect(narrow.map((item) => item.label).filter(Boolean)).not.toContain('Split right')

    const buildTab = screen.getByRole('tab', { name: 'Build' })
    const strip = buildTab.closest<HTMLElement>('.dv-tabs-container')!
    vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 200, 36))
    vi.spyOn(buildTab, 'getBoundingClientRect').mockReturnValue(new DOMRect(60, 0, 80, 36))
    strip.scrollLeft = 0
    act(() => api!.getPanel('build')!.api.setActive())
    expect(strip.scrollLeft).toBe(-40)
  })
})
