// Light, dark and the system's look as three commands of the registry, the same in every app of the suite (owner,
// 2026-11-23): the person chooses the scheme from the palette, and no app writes commands or theme code for it. The app
// calls `useSchemeCommands` inside its `CommandsProvider` with its look (its theme, and the user's tone or own colours
// when it has them) and the key of the browser's storage the choice is kept under. The three commands sit in a group of
// their own («Look», `useWords().scheme`), each with its icon (R6) and a name that stands alone without the heading
// («Light theme»: a screen reader says the row, not the group); the one in use is checked. Choosing one puts the theme
// in that scheme on the document's root at once (`applyTheme`) and keeps it. The pages and the tabs that keep the choice
// under the same key follow it, and the system's choice, the default, follows `prefers-color-scheme` while the page is
// open. A value kept that is not light, dark or the system's is the system's. The storage is the answer whenever it can
// be read; only where the browser gives no storage at all does a choice hold in the page, until it is closed.
// `applyKeptScheme`, called in the app's entry before React renders, puts the kept choice on the root as soon as that
// script runs. On a server nothing reads the browser's storage: the choice is the system's, drawn light. After Imago's
// `mountApp`, whose palette had the same commands.
import * as React from "react"
import { useMedia } from "../internal/media"
import { applyThemeRegionTints } from "../internal/tint"
import { Icon } from "../icons"
import type { ThemeScheme } from "../theme-engine"
import { applyThemePreset, isThemePreset, type ThemeSpecPick } from "../theme-presets"
import { applyTheme, type ThemePick } from "../themes"
import { useWords } from "../words"
import { useCommand } from "./commands"

/** What the person chose: one of the two schemes, or the system's, which follows `prefers-color-scheme`. */
export type SchemeChoice = ThemeScheme | "system"

/** The app's look (a complete `ThemePreset`, built-in `ThemePresetId`, or low-level `ThemeDef`) and where the scheme choice is kept. */
export type SchemeCommandsOptions = Omit<ThemePick, "scheme" | "theme"> & {
  /** Complete generic `ThemePreset`, built-in `ThemePresetId`, or low-level `ThemeDef` (from `colorPalette` / `paletteDef`). */
  theme: ThemePick["theme"] | ThemeSpecPick["theme"]
  /** The key of the browser's storage (`localStorage`) the choice is kept under: one for the app, the same in each of its pages. */
  storageKey: string
}

/** The choice, and the scheme drawn now (for the system's choice, the one the system says). */
export type SchemeState = { choice: SchemeChoice; scheme: ThemeScheme }

const DARK = "(prefers-color-scheme: dark)"
const CHOICES: readonly SchemeChoice[] = ["light", "dark", "system"]
const isChoice = (value: unknown): value is SchemeChoice => (CHOICES as readonly unknown[]).includes(value)

// R6: every entry of a menu has its icon, by its meaning in Sigrid's set. The same elements at every render.
const ICONS: Readonly<Record<SchemeChoice, React.ReactNode>> = { light: <Icon name="sun" />, dark: <Icon name="moon" />, system: <Icon name="appearance" /> }

// A choice made where the browser gives no storage at all (storage turned off or blocked, as some private modes do): it
// holds until the page is closed. It is read only while the storage cannot be read: a storage that can be read is the
// answer, so what another page or a clear keeps there is followed, and a write it refused (a full quota) does not hold.
const unstored = new Map<string, SchemeChoice>()
// The hooks of this document that read a key: a choice made here reaches them at once (the `storage` event reaches only
// the other documents).
const readers = new Map<string, Set<() => void>>()

/** The choice kept under the key: nothing, or a value that is not light, dark or the system's, is the system's. */
function keptChoice(key: string): SchemeChoice {
  if (typeof window === "undefined") return "system"
  try {
    const value = window.localStorage.getItem(key)
    return isChoice(value) ? value : "system"
  } catch {
    // No storage here: the choice made on this page, if any.
    return unstored.get(key) ?? "system"
  }
}

function keep(key: string, choice: SchemeChoice): void {
  try {
    window.localStorage.setItem(key, choice)
    unstored.delete(key)
  } catch {
    unstored.set(key, choice)
  }
  for (const reader of [...(readers.get(key) ?? [])]) reader()
}

function listen(key: string, reader: () => void): () => void {
  const own = readers.get(key) ?? new Set<() => void>()
  readers.set(key, own)
  own.add(reader)
  // Another page or tab of the app kept a choice, or the storage was cleared.
  const stored = (event: StorageEvent) => {
    if (event.key === key || event.key === null) reader()
  }
  window.addEventListener("storage", stored)
  return () => {
    own.delete(reader)
    if (own.size === 0) readers.delete(key)
    window.removeEventListener("storage", stored)
  }
}

// On a server, and in the browser's first render over a page drawn on a server: the default, never a read of the
// browser's storage. It is drawn light, as `useMedia` says on a server.
const onServer = (): SchemeChoice => "system"
// Whether this render is the browser's own: false on a server and in the first render over a page drawn there.
const nothingToHear = () => () => {}
const inBrowser = () => true
const notYet = () => false

const drawn = (choice: SchemeChoice, systemDark: boolean): ThemeScheme => (choice === "system" ? (systemDark ? "dark" : "light") : choice)

/** What was last put on an element from here: the look by its objects, the scheme, and the theme the element then said. */
const put = new WeakMap<HTMLElement, { look: readonly unknown[]; scheme: ThemeScheme; theme: string | null }>()

function applyOption(el: HTMLElement, look: SchemeCommandsOptions, scheme: ThemeScheme): void {
  // The same look in the same scheme is already there: the entry file put it before the first render, and the hook
  // asks again as it mounts. Putting it again would write the theme's motion over the person's and back, and every
  // property written on the root has the browser work out the style of the whole page once more.
  const asked = [look.theme, look.own, look.tone, look.harmony, look.sidebar, look.ground]
  const last = put.get(el)
  if (last && last.scheme === scheme && el.getAttribute("data-scheme") === scheme && el.getAttribute("data-theme") === last.theme && last.look.every((value, at) => value === asked[at])) return
  applyLook(el, look, scheme)
  put.set(el, { look: asked, scheme, theme: el.getAttribute("data-theme") })
}

function applyLook(el: HTMLElement, look: SchemeCommandsOptions, scheme: ThemeScheme): void {
  if (isThemePreset(look.theme) || typeof look.theme === "string") {
    applyThemePreset(el, look.theme, {
      scheme,
      ...(look.own !== undefined ? { own: look.own } : {}),
      ...(look.tone !== undefined ? { tone: look.tone } : {}),
      ...(look.harmony ? { harmony: look.harmony } : {}),
      ...(look.sidebar ? { sidebar: look.sidebar } : {}),
      ...(look.ground !== undefined ? { ground: look.ground } : {}),
    })
    return
  }
  applyThemeRegionTints(el, null)
  applyTheme(el, {
    theme: look.theme,
    own: look.own ?? null,
    tone: look.tone ?? null,
    harmony: look.harmony ?? null,
    sidebar: look.sidebar ?? null,
    ground: look.ground ?? null,
    scheme,
  })
}

/**
 * Puts the kept choice on the document's root (`applyTheme` or `applyThemePreset`) and says it: for the app's entry
 * file, before React renders, so the scheme kept is on the root as soon as that script runs (what the page painted
 * before it is the stylesheet's, in the system's scheme). Without `matchMedia` the system's choice is light; without a
 * document (a server) it puts nothing and says the system's choice, drawn light.
 */
export function applyKeptScheme(options: SchemeCommandsOptions): SchemeState {
  if (typeof window === "undefined" || typeof document === "undefined") return { choice: "system", scheme: "light" }
  const choice = keptChoice(options.storageKey)
  const systemDark = typeof window.matchMedia === "function" && window.matchMedia(DARK).matches
  const scheme = drawn(choice, systemDark)
  applyOption(document.documentElement, options, scheme)
  return { choice, scheme }
}

/**
 * Declares light, dark and the system's look in the registry (`CommandsProvider`), in a group of their own where the
 * hook is called, each with its icon, the one in use checked, and keeps the app's look on the document's root in the
 * scheme chosen. Give the theme, the tone and the own colours as the same objects at every render (a constant, or
 * `useMemo`): a new one puts the theme again. It says the choice and the scheme drawn, for a part that draws in the
 * scheme (a preview, or the frame of the window the app runs in: README, «Light, dark and the system's look»).
 */
export function useSchemeCommands(options: SchemeCommandsOptions): SchemeState {
  const { storageKey, theme, own, tone, harmony, sidebar, ground } = options
  const words = useWords().scheme
  const subscribe = React.useCallback((reader: () => void) => listen(storageKey, reader), [storageKey])
  const read = () => keptChoice(storageKey)
  const choice = React.useSyncExternalStore(subscribe, read, onServer)
  const scheme = drawn(choice, useMedia(DARK))
  // Over a page drawn on a server, the first render is the server's default: the root keeps what `applyKeptScheme` put
  // there until the browser's own render, which reads the storage.
  const browser = React.useSyncExternalStore(nothingToHear, inBrowser, notYet)
  React.useLayoutEffect(() => {
    if (browser) applyOption(document.documentElement, { storageKey, theme, own, tone, harmony, sidebar, ground }, scheme)
  }, [browser, storageKey, theme, own, tone, harmony, sidebar, ground, scheme])
  const command = (id: SchemeChoice) => ({ id: `sigrid.scheme.${id}` as const, label: words[id], group: words.group, keywords: words.keywords, icon: ICONS[id], checked: choice === id, run: () => keep(storageKey, id) })
  useCommand(command("light"))
  useCommand(command("dark"))
  useCommand(command("system"))
  return { choice, scheme }
}
