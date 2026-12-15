// One primary action in sight (R3): a screen, a window, a sheet, a popover or a notice holds at most one solid
// button, so a person with little attention to spare is never asked to choose which of two to press. The rule is the
// app's to keep; this watches it while the app is being made. Every solid `Button` on the page is counted in its
// region (the nearest of `PRIMARY_REGIONS`: a window over the page is a region of its own, so its one solid button
// and the page's do not add up), and a region with more than one says so once in the console, with the names of the
// buttons. Never in production, and never inside what is marked `data-primary-free` (a gallery of buttons, a
// showcase), which is no screen. `window.__sigridPrimaryActions.conflicts()` gives the same to a test or an agent.

/** Menu regions stay flat and neutral: zero solid primary buttons are permitted inside them (R3). */
export const MENU_REGIONS = '[data-slot="dropdown-menu-content"], [data-slot="dropdown-menu-sub-content"], [data-slot="menubar"]'
/** What bounds the count: the nearest of these around a solid button is its region; with none, the page. */
export const PRIMARY_REGIONS = `[data-primary-region], [data-slot="dialog-content"], [data-slot="sheet-content"], [data-slot="popover-content"], [data-slot="command-palette"], [data-slot="filter-popover-content"], ${MENU_REGIONS}, [data-scope="toast"][data-part="root"], [data-slot="app-shell"]`
/** What is no screen: a gallery that shows many solid buttons on purpose. Nothing inside it is counted. */
export const PRIMARY_FREE = '[data-primary-free]'

/** A region that holds more than one solid button, and the names of those buttons. */
export type PrimaryConflict = { region: Element; buttons: readonly string[] }

/** The handle on `window.__sigridPrimaryActions`, for tests and coding agents. */
export type PrimaryActionsHandle = { conflicts: () => readonly PrimaryConflict[] }

const solid = new Set<HTMLElement>()
const told = new WeakMap<Element, number>()
let queued = false

/** A bundler writes the mode in place of `process.env.NODE_ENV`; where nothing does (a page with no build), it is not production. */
declare const process: { env?: { NODE_ENV?: string } } | undefined
const production = () => {
  try {
    return process?.env?.NODE_ENV === 'production'
  } catch {
    return false
  }
}

const nameOf = (el: HTMLElement) => (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ') || '(no name)'

/** The regions that break R3 now: more than one solid button in a screen/overlay, or any solid button inside a menu. */
export function primaryConflicts(): readonly PrimaryConflict[] {
  const byRegion = new Map<Element, HTMLElement[]>()
  for (const el of solid) {
    if (!el.isConnected) continue
    // Not drawn (a closed panel, a page kept mounted): it asks for nothing.
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) continue
    const bound = el.closest(`${PRIMARY_FREE}, ${PRIMARY_REGIONS}`)
    if (bound?.matches(PRIMARY_FREE)) continue
    const region = bound ?? el.ownerDocument.body
    byRegion.set(region, [...(byRegion.get(region) ?? []), el])
  }
  return [...byRegion]
    .filter(([region, buttons]) => (region.matches(MENU_REGIONS) ? buttons.length > 0 : buttons.length > 1))
    .map(([region, buttons]) => ({ region, buttons: buttons.map(nameOf) }))
}

function check() {
  queued = false
  if (production()) return
  for (const { region, buttons } of primaryConflicts()) {
    if (told.get(region) === buttons.length) continue
    told.set(region, buttons.length)
    const slot = region.getAttribute('data-slot') ?? region.getAttribute('data-part') ?? 'page'
    const message = region.matches(MENU_REGIONS)
      ? `Sigrid (R3): solid button inside ${slot}: ${buttons.map((b) => `«${b}»`).join(', ')}. Keep menus flat and neutral; use menu items or outline/ghost buttons.`
      : `Sigrid (R3): ${buttons.length} solid buttons in one ${slot}: ${buttons.map((b) => `«${b}»`).join(', ')}. Keep one solid action in sight; make the others outline or ghost.`
    console.warn(message, region)
  }
}

const NOOP = () => {}

/** Counts a solid button from now on; what it returns stops counting it (when it goes, or is no longer solid). */
export function trackPrimary(el: HTMLElement): () => void {
  if (production()) return NOOP
  solid.add(el)
  if (typeof window !== 'undefined') {
    const host = window as unknown as { __sigridPrimaryActions?: PrimaryActionsHandle }
    host.__sigridPrimaryActions ??= { conflicts: primaryConflicts }
  }
  if (!queued) {
    queued = true
    // After the screen has settled: the buttons of one render are counted together.
    setTimeout(check, 0)
  }
  return () => {
    solid.delete(el)
  }
}
