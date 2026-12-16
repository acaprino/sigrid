// The direction of writing handed to Ark UI, which reads it from its locale and never from the page: by default the
// page's own (the direction the browser computes for `<html>`, so `dir="auto"` and a stylesheet count as well as
// `dir`), followed while the app is open, or the one given to a subtree. It draws nothing. `AppShell` mounts one around
// everything it renders, so an app written from the right sets `<html dir="rtl">` and nothing else.
import { LocaleProvider } from '@ark-ui/react/locale'
import { createContext, memo, useContext, useSyncExternalStore, type ReactNode } from 'react'

/** Ark's own default: a page written from the left gives Ark exactly what it had before the bridge. */
const LTR_LOCALE = 'en-US'
// shortcut: Ark takes a direction only with a locale (`LocaleProvider`; the provider of its context is not exported),
// so a page written from the right whose `lang` is not a language written from the right gives Ark `ar`, a tag it reads
// as right to left. Limit: an Ark part that formats with the locale of the context would format in Arabic; none of
// Sigrid's does (the date fields pass their own `locale`, which wins). Upgrade when Ark gives the direction on its own,
// or before a part that formats with the context's locale comes in.
const RTL_STAND_IN = 'ar'
/** The scripts written from the right, as Ark 5.39.3 (zag's `isRTL`) reads them: a tag taken here is never left to right for Ark. */
// shortcut: a copy of the list in `@zag-js/i18n-utils` (`isRTL`), which Ark does not export and the package may not
// import (test/provenance.test.ts). Limit: a script Ark adds or drops later is not followed here; test/direction.test.tsx
// checks that each one listed is still read right to left through Ark. Upgrade: when Ark exports `isRTL` or its
// `LocaleContextProvider`, read the direction from it or give it directly.
export const RTL_SCRIPTS: ReadonlySet<string> = new Set(['Arab', 'Hebr', 'Thaa', 'Syrc', 'Nkoo', 'Adlm', 'Rohg', 'Mend', 'Samr', 'Mand', 'Armi', 'Avst'])

/** The page's language when it is written from the right, else the stand-in (also for no language, or a tag that is not one). */
function rtlLocale(lang: string): string {
  try {
    return RTL_SCRIPTS.has(new Intl.Locale(lang).maximize().script ?? '') ? lang : RTL_STAND_IN
  } catch {
    return RTL_STAND_IN
  }
}

/** The page's direction and the locale that gives it to Ark, kept from one reading to the next change of `<html>`. */
let page: { readonly dir: 'ltr' | 'rtl'; readonly locale: string } | null = null
/** The direction written in `<html style>` when the page was last read: a change of that attribute counts only when this changes. */
let inlineDir = ''
const listeners = new Set<() => void>()
let observer: MutationObserver | null = null
const notify = () => listeners.forEach((listener) => listener())

// shortcut: of the attributes of `<html>`, `dir`, `lang`, `class` and a direction written in `style` are followed. The
// toolkit writes many others there (the theme, the height, the scheme), and reading the computed direction after each
// had the browser work out the style of the whole page again. Limit: a stylesheet that turns the page on another
// attribute (`html[data-x] { direction: rtl }`) is read at the next of those changes. Upgrade: add the attribute here.
const WATCHED = ['dir', 'lang', 'class', 'style']
const turns = (record: MutationRecord) => record.attributeName !== 'style' || document.documentElement.style.direction !== inlineDir

/** One observer for every bridge, made at the first reading and kept: what it sees empties what was read. */
function watch(): void {
  if (observer || typeof MutationObserver === 'undefined') return
  observer = new MutationObserver((records) => {
    if (!records.some(turns)) return
    page = null
    notify()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: WATCHED })
}

/** The page's direction now, as the browser computes it for `<html>`, and the locale that gives it to Ark. */
function readPage(): { readonly dir: 'ltr' | 'rtl'; readonly locale: string } {
  const html = document.documentElement
  // A change made earlier in this task has not reached the observer yet: taken here, and told once this render is over.
  if (observer?.takeRecords().some(turns)) {
    page = null
    queueMicrotask(notify)
  }
  // `dir="auto"` follows the text of the page, which no attribute tells: read each time (as where nothing can watch).
  if (page && observer && html.getAttribute('dir') !== 'auto') return page
  const dir = getComputedStyle(html).direction === 'rtl' ? 'rtl' : 'ltr'
  const locale = dir === 'rtl' ? rtlLocale(html.lang) : LTR_LOCALE
  inlineDir = html.style.direction
  watch()
  // The same object while nothing changed, as `useSyncExternalStore` asks of what it reads.
  if (!page || page.dir !== dir || page.locale !== locale) page = { dir, locale }
  return page
}

const readPageDir = (): 'ltr' | 'rtl' => readPage().dir
/** The direction the page is written in, as the browser computes it for `<html>`: read once, then kept until `<html>` changes. */
export const pageDirection = readPageDir
const readPageLocale = (): string => readPage().locale

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The `dir` of the nearest `WritingDirectionProvider` above that was given one: what a provider without `dir` follows first. */
const GivenDir = createContext<'ltr' | 'rtl' | null>(null)

/** What a provider is around, handed past `ArkLocale` to where Ark's context is already given. */
const Inside = createContext<ReactNode>(null)
const Outlet = () => useContext(Inside)
const OUTLET = <Outlet />
// Ark's `LocaleProvider` makes its context value anew at each render, and every Ark part reads it (a checkbox, a menu, a
// tooltip, a dialog). Rendered only when the locale changes, it keeps the value: a render of what holds the provider
// (the frame, at each change of its own state) no longer renders every Ark part of the page (`maintainers/performance.md`).
const ArkLocale = memo(function ArkLocale({ locale }: { locale: string }) {
  return <LocaleProvider locale={locale}>{OUTLET}</LocaleProvider>
})

/** The effective writing direction (`'ltr'` or `'rtl'`) from the nearest `WritingDirectionProvider` or `<html dir>`. */
export function useWritingDirection(): 'ltr' | 'rtl' {
  const given = useContext(GivenDir)
  const pageDir = useSyncExternalStore(subscribe, readPageDir, () => 'ltr' as const)
  return given ?? pageDir
}

/**
 * The direction of writing of the Ark-based parts under it (their keys, where they open, how they slide): with `dir`,
 * that one; with no `dir`, the one of the nearest `WritingDirectionProvider` above that has a `dir`, else the page's, followed
 * as `<html dir>` and `lang` change. `AppShell` already mounts one without `dir`, so `<WritingDirectionProvider dir="rtl">`
 * around an `AppShell` turns the frame too. This is for the parts outside a frame, and for a subtree written the other
 * way from its page, whose element also carries that `dir` (for its text and its logical sides: this sets no attribute).
 */
export function WritingDirectionProvider({ dir, children }: { dir?: 'ltr' | 'rtl' | undefined; children: ReactNode }) {
  const given = useContext(GivenDir)
  const pageDir = useSyncExternalStore(subscribe, readPageDir, () => 'ltr' as const)
  const pageLocale = useSyncExternalStore(subscribe, readPageLocale, () => LTR_LOCALE)
  const wanted = dir ?? given ?? pageDir
  const locale = wanted === pageDir ? pageLocale : wanted === 'rtl' ? RTL_STAND_IN : LTR_LOCALE
  return (
    <GivenDir.Provider value={dir ?? given}>
      <Inside.Provider value={children}>
        <ArkLocale locale={locale} />
      </Inside.Provider>
    </GivenDir.Provider>
  )
}

/**
 * @deprecated Use `WritingDirectionProvider`. Kept as an alias for one version so writing direction (`ltr`/`rtl`) stays
 * distinct from theme configuration.
 */
export const DirectionProvider = WritingDirectionProvider
