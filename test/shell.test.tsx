// @vitest-environment jsdom
// Contracts of the optional desktop shell (`@acaprino/sigrid/shell` and `crates/tauri-plugin-sigrid` `shell` feature):
// theme derivation across every Sigrid preset, native ground colour parity with `theme.rs`, language fallbacks,
// `startApp` + `AppWindow` + `useNotify`/`useNotices` + `ScreenBoundary`, and clean public exports.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { colorPalette, spotOf, THEME_PRESET_IDS, themePresetById, themeSpec, themeTints, themeVariables } from '@acaprino/sigrid'
import { Button, Text } from '@acaprino/sigrid/primitives'
import { NavItem, Sidebar } from '@acaprino/sigrid/layout'
import * as ShellExports from '../shell/index'
import { AppWindow, defineApp, ScreenBoundary, startApp, useLook, useNotices, useNotify, type AppView } from '../shell/index'
import { accentsOf, appearanceOf, changeAppearance, lookOf, motionOf, SHELL_MOTION, shellPreset, shellTheme } from '../shell/preset'
import { languageOf, SHELL_WORDS, shellWords } from '../shell/words'
import { root } from './helpers'

describe('@acaprino/sigrid/shell exports and preset contracts', () => {
  test('the entry exports only its public shell surface', () => {
    expect(Object.keys(ShellExports).sort()).toEqual([
      'AppWindow',
      'ScreenBoundary',
      'defineApp',
      'focusContent',
      'startApp',
      'useFocusKept',
      'useGlass',
      'useLook',
      'useMotionChoice',
      'useNotices',
      'useNotify',
      'useSoundChoice',
      'useWindow',
    ])
  })

  test('defineApp validates accent, spot and ownKeysIn, and fills default storage keys', () => {
    const base = { id: 'demo', name: 'Demo', lang: 'en', storage: { scheme: 'demo.scheme', zoom: 'demo.zoom', sidebar: 'demo.sidebar' } }
    for (const accent of ['red', '#fff', '006398', '']) {
      expect(() => defineApp({ ...base, accent })).toThrow(/#rrggbb/)
    }
    const app = defineApp({ ...base, accent: '#006398' })
    expect(app.theme.label).toBe('Demo')
    expect(app.storage).toEqual({
      scheme: 'demo.scheme',
      zoom: 'demo.zoom',
      sidebar: 'demo.sidebar',
      motion: 'demo.motion',
      sound: 'demo.sound',
    })
    expect(defineApp({ ...base, accent: '#006398', ownKeysIn: '.xterm, .cm-editor' }).ownKeysIn).toBe('.xterm, .cm-editor')
    for (const ownKeysIn of ['', '  ']) {
      expect(() => defineApp({ ...base, accent: '#006398', ownKeysIn })).toThrow(/ownKeysIn of demo/)
    }
  })

  test('shell words speak English and Italian with complete translation parity', () => {
    expect(['it', 'IT', 'it-IT', 'en', 'en-GB', 'de', ''].map(languageOf)).toEqual(['it', 'it', 'it', 'en', 'en', 'en', 'en'])
    expect(shellWords('en')).toBe(SHELL_WORDS)
    expect(shellWords('de')).toBe(SHELL_WORDS)
    const italian = shellWords('it')
    expect(Object.keys(italian).sort()).toEqual(Object.keys(SHELL_WORDS).sort())
    for (const [name, word] of Object.entries(italian)) {
      const english = SHELL_WORDS[name as keyof typeof SHELL_WORDS]
      expect(typeof word).toBe(typeof english)
      const itText = typeof word === 'function' ? (word as (...parts: string[]) => string)('a', 'b') : word
      const enText = typeof english === 'function' ? (english as (...parts: string[]) => string)('a', 'b') : english
      expect(itText).not.toBe(enText)
    }
  })

  test('suite default derives Sigrid colour surfaces and matches Rust DARK_GROUND and LIGHT_GROUND', () => {
    const app = defineApp({ id: 'demo', name: 'Demo', lang: 'it', accent: '#6ed0ff', storage: { scheme: 's', zoom: 'z', sidebar: 'b' } })
    const sigrid = colorPalette({ id: 'demo', label: 'Demo', color: '#6ed0ff', accentAt: 'scheme', ground: '#1a202c' })
    expect(app.theme.surfaces).toEqual(sigrid.surfaces)
    expect(accentsOf('#6ed0ff')).toEqual({ dark: app.theme.surfaces!.dark.accent, light: app.theme.surfaces!.light.accent })
    expect([SHELL_MOTION.enabled, SHELL_MOTION.settings.preset, SHELL_MOTION.ease, SHELL_MOTION.pace]).toEqual([true, 'calm', 'fluent', 0.9])
    expect(motionOf(app)).toEqual({ storageKey: 'demo.motion', defaultEnabled: true })

    const rust = readFileSync(join(root, 'crates/tauri-plugin-sigrid/src/shell/theme.rs'), 'utf8')
    for (const scheme of ['dark', 'light'] as const) {
      const vars = themeVariables({ theme: app.theme, scheme })
      const rgb = vars['--color-sidebar-paper']!.slice(1).toUpperCase().match(/../g)!.map((byte) => `0x${byte}`)
      expect(rust).toContain(`pub const ${scheme.toUpperCase()}_GROUND: Color = Color(${rgb.join(', ')}, 255);`)
    }
  })

  test('every Sigrid preset inherits the app brand, keeps its dials, and honours solid/glass/clear host material', () => {
    const app = { id: 'demo', name: 'Demo', lang: 'it', accent: '#00714F', storage: { scheme: 's', zoom: 'z', sidebar: 'b' } }
    const motion = { ...SHELL_MOTION, pace: 1.5 }
    for (const id of THEME_PRESET_IDS) {
      const base = themePresetById(id)
      const current = defineApp({ ...app, preset: id })
      const preset = shellPreset(current, current)
      const expected = themeSpec({ theme: base, id: app.id, label: app.name, color: app.accent })
      expect(current.theme).toEqual(expected)
      const tints = id === 'brera' ? { ...base.tints, sidebar: base.tints?.titleBar } : base.tints
      expect(preset.tints).toEqual(tints)
      for (const [glass, secondary, material] of [[false, false, 'solid'], [true, false, 'glass'], [true, true, 'clear']] as const) {
        const { theme } = lookOf('s', preset, motion, glass, secondary)
        if (typeof theme !== 'object' || !('look' in theme)) throw new Error('expected ThemePreset')
        expect(theme.look.material).toBe(material)
        const ownSidebar = themeTints(preset).sidebar
        const sidebar = material === 'glass' && ownSidebar === 'classic' ? 'frosted' : ownSidebar
        expect(themeTints(theme).sidebar).toBe(sidebar)
      }
    }

    const own = appearanceOf(app)
    const changed = changeAppearance(own, { preset: 'margin', tone: 'vivid', spot: 'QUIET', harmony: 'tetradic' })
    expect(changeAppearance(changed, { preset: null, tone: null, spot: null, harmony: null })).toEqual(own)
    const next = changeAppearance(changed, { accent: '#FF8040' })
    expect(shellTheme({ ...app, ...next }).spot).toBe(spotOf({ color: '#ff8040', harmony: 'analogous' }))
  })
})

describe('startApp, AppWindow, notices and ScreenBoundary', () => {
  let stop: (() => void) | undefined

  afterEach(() => {
    act(() => { stop?.() })
    stop = undefined
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    localStorage.clear()
  })

  test('mounts AppWindow, records kept notices, switches live look and recovers a failed view via ScreenBoundary', () => {
    const app = defineApp({
      id: 'demo',
      name: 'Demo Shell',
      lang: 'en',
      accent: '#006398',
      keepNotices: true,
      storage: { scheme: 'demo.scheme', zoom: 'demo.zoom', sidebar: 'demo.sidebar' },
    })
    const views: readonly AppView<'home' | 'crash'>[] = [
      { id: 'home', label: 'Home', icon: 'home' },
      { id: 'crash', label: 'Crash', icon: 'bug' },
    ]

    function Crashy({ fail }: { fail: boolean }) {
      if (fail) throw new Error('Simulated view failure')
      return <Text>Recovered view</Text>
    }

    function Harness() {
      const notify = useNotify()
      const notices = useNotices()
      const look = useLook()
      return (
        <AppWindow views={views} view="home" onView={() => {}}>
          <Text>Accent:{look.accent}</Text>
          <Text>Unread:{notices.unread}</Text>
          <Button onAction={() => notify('Saved draft')}>Keep notice</Button>
          <Button onAction={() => look.set({ accent: '#00714f' })}>Recolour</Button>
          <ScreenBoundary of="sub">
            <Crashy fail={look.accent === '#00714f'} />
          </ScreenBoundary>
        </AppWindow>
      )
    }

    const container = document.createElement('div')
    document.body.appendChild(container)
    const spy = console.error
    console.error = () => {}
    try {
      act(() => {
        stop = startApp(app, container, <Harness />)
      })
      expect(screen.getByText('Accent:#006398')).toBeTruthy()
      expect(screen.getByText('Recovered view')).toBeTruthy()

      act(() => {
        fireEvent.click(screen.getByText('Keep notice'))
      })
      expect(screen.getByText('Unread:1')).toBeTruthy()

      act(() => {
        fireEvent.click(screen.getByText('Recolour'))
      })
      expect(screen.getByText('Accent:#00714f')).toBeTruthy()
      expect(screen.getByText('Simulated view failure')).toBeTruthy()
    } finally {
      console.error = spy
    }
  })

  test('places in the sidebar: one top row with the state and the tools, no tabs, and every place still a command', async () => {
    const app = defineApp({
      id: 'demo', name: 'Demo Shell', lang: 'en', accent: '#006398',
      storage: { scheme: 'demo.scheme', zoom: 'demo.zoom', sidebar: 'demo.sidebar' },
    })
    const views: readonly AppView<'home' | 'code'>[] = [{ id: 'home', label: 'Home', icon: 'home' }, { id: 'code', label: 'Code', icon: 'code' }]
    function Harness() {
      const [view, setView] = useState<'home' | 'code'>('home')
      return (
        <AppWindow
          views={views} view={view} onView={setView} placesIn="sidebar" sidebarStartsCollapsed status={<Text>Ready</Text>}
          sidebar={(state) => (
            <Sidebar aria-label="Places" {...state}>
              {views.map((item) => <NavItem key={item.id} current={item.id === view} onClick={() => setView(item.id)}>{item.label}</NavItem>)}
            </Sidebar>
          )}
        >
          <Text>{`Showing ${view}`}</Text>
        </AppWindow>
      )
    }
    // A window at least as wide as each step asks.
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('width >='), media: query, addEventListener: () => {}, removeEventListener: () => {} }))
    const container = document.createElement('div')
    document.body.appendChild(container)
    act(() => { stop = startApp(app, container, <Harness />) })
    const frame = container.querySelector('[data-slot="app-shell"]')!
    expect(frame.getAttribute('data-top')).toBe('unified')
    expect(container.querySelectorAll('[data-slot="title-bar"]')).toHaveLength(1)
    expect(container.querySelector('[data-slot="app-shell-top-status"]')!.textContent).toBe('Ready')
    expect(container.querySelector('[data-slot="app-shell-status"]')).toBeNull()
    expect(screen.queryAllByRole('tab')).toHaveLength(0)
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Code' })) })
    expect(screen.getByText('Showing code')).toBeTruthy()

    // It starts as the rail, and once widened stays so at the next start.
    expect(localStorage.getItem('demo.sidebar')).toBeNull()
    act(() => { fireEvent.click(screen.getByRole('button', { name: /expand/i })) })
    expect(localStorage.getItem('demo.sidebar')).toBe('open')
    act(() => { stop?.() })
    act(() => { stop = startApp(app, container, <Harness />) })
    act(() => { fireEvent.click(screen.getByRole('button', { name: /collapse/i })) })
    expect(localStorage.getItem('demo.sidebar')).toBe('collapsed')

    act(() => { fireEvent.click(screen.getByRole('button', { name: /^Commands/ })) })
    expect((await screen.findAllByRole('option')).map((option) => option.textContent).join(' ')).toContain('Home')
  })
})
