// Surface elevation discipline (R4): a raised card sits above the page and never holds a sunken grey tray (`bg-paper-2`,
// a quiet container) or another raised card inside it. Those inverted or stacked boxes break the elevation ladder and
// read like wireframes. This dev-only watcher mirrors `primary-actions.ts`: every mounted card checks its own subtree
// once after render settles, warns once per offending element in development, stays silent in production, and skips
// anything inside `[data-surface-free]` (inert preview stages that intentionally display sample cards).
// `window.__sigridSurfaces.conflicts()` exposes the live list to tests and coding agents.

/** Elements whose own descendants are sample previews and exempt from surface-nesting checks. */
export const SURFACE_FREE = '[data-surface-free]'
/** Raised card containers watched by the guard. */
export const RAISED_CARD = '[data-slot="card"]:not([data-variant="section"]), [data-slot="preview-card"], [data-slot="field-group"][data-variant="raised"], [data-slot="item-group-rows"][data-variant="raised"], [data-slot="metric"][data-variant="raised"], [data-slot="widget-tile"], [data-slot="voice-recorder"][data-surface="raised"]'
/** Overlays establish an independent surface layer above any card behind them. */
const LAYER_BOUNDARY = '[data-slot="dialog-content"], [data-slot="sheet-content"], [data-slot="popover-content"]'
/** Sunken containers that must never sit inside a raised card (excludes controls like ToggleGroup, SearchField, code). */
const SUNKEN_INSIDE_RAISED = '[data-slot="card"][data-variant="quiet"], [data-slot="metric"][data-variant="quiet"], [data-slot="focus-card"][data-tone="quiet"], :is(div, section, article, aside, main, ul, ol, li, figure).bg-paper-2:not([data-slot])'

export type SurfaceConflictKind = 'sunken-inside-raised' | 'nested-card'

/** A surface elevation violation found inside a raised card. */
export type SurfaceConflict = {
  kind: SurfaceConflictKind
  card: Element
  offender: Element
}

/** The handle on `window.__sigridSurfaces`, for tests and coding agents. */
export type SurfacesHandle = { conflicts: () => readonly SurfaceConflict[] }

const cards = new Set<HTMLElement>()
const told = new WeakSet<Element>()
let queued = false

declare const process: { env?: { NODE_ENV?: string } } | undefined
const production = () => {
  try {
    return process?.env?.NODE_ENV === 'production'
  } catch {
    return false
  }
}

/** True when `node` belongs directly to `card` (no preview exemption, overlay boundary, or closer card in between). */
function belongsToCard(card: HTMLElement, node: Element): boolean {
  const nearest = node.parentElement?.closest(`${SURFACE_FREE}, ${LAYER_BOUNDARY}, ${RAISED_CARD}`)
  return nearest === card
}

/** Live surface conflicts across all mounted cards: sunken trays inside raised cards, or cards nested in cards. */
export function surfaceConflicts(): readonly SurfaceConflict[] {
  const found: SurfaceConflict[] = []
  for (const card of cards) {
    if (!card.isConnected) continue
    if (card.closest(SURFACE_FREE)) continue
    if (typeof card.checkVisibility === 'function' && !card.checkVisibility()) continue

    // Check if this card is itself nested inside another raised card.
    const parentCard = card.parentElement?.closest(`${SURFACE_FREE}, ${LAYER_BOUNDARY}, ${RAISED_CARD}`)
    if (parentCard && parentCard.matches(RAISED_CARD)) {
      found.push({ kind: 'nested-card', card: parentCard, offender: card })
    }

    // Check for sunken grey containers directly inside this raised card.
    for (const sunken of card.querySelectorAll(SUNKEN_INSIDE_RAISED)) {
      if (!belongsToCard(card, sunken)) continue
      if (typeof sunken.checkVisibility === 'function' && !sunken.checkVisibility()) continue
      found.push({ kind: 'sunken-inside-raised', card, offender: sunken })
    }
  }
  return found
}

function check() {
  queued = false
  if (production()) return
  for (const { kind, card, offender } of surfaceConflicts()) {
    if (told.has(offender)) continue
    told.add(offender)
    if (kind === 'sunken-inside-raised') {
      console.warn('Sigrid (R4): sunken surface (`bg-paper-2` or quiet surface) placed inside a raised card. Keep one crisp surface and separate regions with space or `<Separator />`.', { card, offender })
    } else {
      console.warn('Sigrid (R4): nested `<Card>` inside another raised card. Separate sections with `<Column>`, `<Split>`, or `<Separator />` instead of stacking boxes.', { card, offender })
    }
  }
}

const NOOP = () => {}

/** Registers a mounted raised card for surface-hierarchy checks; returns its cleanup. */
export function trackSurface(el: HTMLElement): () => void {
  if (production()) return NOOP
  cards.add(el)
  if (typeof window !== 'undefined') {
    const host = window as unknown as { __sigridSurfaces?: SurfacesHandle }
    host.__sigridSurfaces ??= { conflicts: surfaceConflicts }
  }
  if (!queued) {
    queued = true
    setTimeout(check, 0)
  }
  return () => {
    cards.delete(el)
  }
}
