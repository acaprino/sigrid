// Light, dark and the system's look as three commands of the registry (`useSchemeCommands`): in the palette in a group
// of their own, each with its icon and a name that stands alone without the heading, the one in use checked; a choice
// puts the app's theme in that scheme on the root at once and keeps it under the app's key; another provider with the
// same key reads it, and so does a page opened later or a tab that changed it; the system's choice follows
// `prefers-color-scheme` while the page is open; a value kept that is not a choice is the system's; the storage is read
// first, and a choice holds in the page only where the storage cannot be read at all; on a server nothing reads the
// storage; `applyKeptScheme` puts the kept choice on the root before React renders.
// The hook keeps the readers of a key and the choices no storage took in its module, for the whole run: each test keeps
// its choice under a key of its own (`key()`), so no test meets what another left there.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { colorPalette, extendTheme } from '../src'
import { CommandPalette, CommandsProvider, useSchemeCommands, type SchemeState } from '../src/assemblies'
import { flush } from './helpers'

// `flush()`: the dialog opens and closes in a frame of its own, as in a browser.
const THEME = colorPalette({ id: 'tasks', label: 'Tasks', color: '#006398' })
const DARK = '(prefers-color-scheme: dark)'
const root = document.documentElement
/** The key of the running test: the same within a test, another in each test. */
const key = () => `scheme:${expect.getState().currentTestName ?? ''}`

// The system's setting, which a test turns while the page is open.
let systemDark = false
const changes = new Set<() => void>()

beforeEach(() => {
  systemDark = false
  changes.clear()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return query === DARK && systemDark
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => {
      if (query === DARK) changes.add(listener)
    },
    removeEventListener: (_type: string, listener: () => void) => {
      changes.delete(listener)
    },
  }))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  for (const name of ['data-theme', 'data-scheme', 'style']) root.removeAttribute(name)
})

/** An app that gives its look and its key; `seen` is told the choice and the scheme drawn at each render. */
function App({ storageKey, seen }: { storageKey: string; seen?: (state: SchemeState) => void }) {
  const state = useSchemeCommands({ theme: THEME, storageKey })
  seen?.(state)
  return null
}

const openPalette = async () => {
  fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true })
  await flush()
}

test('the storage is read first: a write it refused (its quota full) does not hold, and what another page or a clear keeps is followed', async () => {
  localStorage.setItem(key(), 'dark')
  let state: SchemeState | undefined
  render(
    <CommandsProvider>
      <App storageKey={key()} seen={(seen) => (state = seen)} />
      <CommandPalette />
    </CommandsProvider>,
  )
  expect(state).toEqual({ choice: 'dark', scheme: 'dark' })
  await openPalette()
  // The storage is full: it refuses this one write, and it can still be read, so its choice stands.
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
  })
  fireEvent.click(screen.getByRole('option', { name: 'Light theme' }))
  await flush()
  expect(localStorage.getItem(key())).toBe('dark')
  expect(state).toEqual({ choice: 'dark', scheme: 'dark' })
  expect(root.getAttribute('data-scheme')).toBe('dark')
  // Another page of the app keeps light: this page follows it.
  act(() => {
    localStorage.setItem(key(), 'light')
    window.dispatchEvent(new StorageEvent('storage', { key: key(), newValue: 'light' }))
  })
  expect(state).toEqual({ choice: 'light', scheme: 'light' })
  expect(root.getAttribute('data-scheme')).toBe('light')
  // The storage is cleared: nothing kept is the system's.
  act(() => {
    localStorage.clear()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
  })
  expect(state).toEqual({ choice: 'system', scheme: 'light' })
})

test('where the storage cannot be read or written at all (a private mode), a choice holds in the page', async () => {
  systemDark = true
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('The storage is not available.', 'SecurityError')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
  })
  let state: SchemeState | undefined
  render(
    <CommandsProvider>
      <App storageKey={key()} seen={(seen) => (state = seen)} />
      <CommandPalette />
    </CommandsProvider>,
  )
  expect(state).toEqual({ choice: 'system', scheme: 'dark' })
  await openPalette()
  fireEvent.click(screen.getByRole('option', { name: 'Light theme' }))
  await flush()
  expect(state).toEqual({ choice: 'light', scheme: 'light' })
  expect(root.getAttribute('data-scheme')).toBe('light')
})

test('useSchemeCommands accepts a complete ThemePreset and applies its fonts, density and dials', () => {
  const fullTheme = extendTheme('ashfall', { id: 'starter', label: 'Starter', color: '#00857a' })
  function FullApp() {
    useSchemeCommands({ theme: fullTheme, storageKey: key() })
    return null
  }
  render(
    <CommandsProvider>
      <FullApp />
    </CommandsProvider>,
  )
  expect(root.getAttribute('data-theme')).toBe('starter')
  expect(root.getAttribute('data-font')).toBe('inter')
  expect(root.getAttribute('data-chrome')).toBe('quiet')
  expect(root.getAttribute('data-scheme')).toBe('light')
})

test('useSchemeCommands forwards ground: null and own overrides on a ThemePreset', () => {
  const tinted = extendTheme('dreamdiver', { id: 'tinted', label: 'Tinted' })
  function TintedApp({ ground }: { ground?: string | null }) {
    useSchemeCommands({ theme: tinted, ground, own: { accent: '#00857a' }, storageKey: key() })
    return null
  }
  const first = render(
    <CommandsProvider>
      <TintedApp />
    </CommandsProvider>,
  )
  const defaultPaper = root.style.getPropertyValue('--color-paper')
  first.unmount()

  render(
    <CommandsProvider>
      <TintedApp ground={null} />
    </CommandsProvider>,
  )
  const neutralPaper = root.style.getPropertyValue('--color-paper')
  // Dreamdiver defaults to a cool tinted ground; ground: null must neutralize it to a pure gray.
  expect(neutralPaper).not.toBe(defaultPaper)
  expect(root.style.getPropertyValue('--color-primary')).not.toBe('')
})
