// A home that leads to every part of an app: a grid of places, each a drawing in a tile and its name under it (the
// first screen of a wallet, of a bank, of a tool with many small functions). For an app whose parts are many and equal,
// where no three of them deserve the bar at the foot. Every tile is a button of at least 44px, named by its word; the
// grid holds as many columns as its width does, so it needs no breakpoint. The drawing takes the accent, as the icons
// of the main views do (R2); the tile under it is the accent's soft ground, never a colour of the place's own (R10).
// More than twelve places are too many to tell at a glance: group them under headings, one grid each.
import type * as React from "react"

import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"

/** A place of the hub: what tells it from the others, its name and its drawing. */
export type HubItem = {
  id: string
  /** The name under the tile: a word or two. */
  label: string
  /** The drawing in the tile (an `Icon`). */
  icon: React.ReactNode
  /** Mark the current page when the hub is used as navigation. */
  current?: boolean | undefined
  /** Not reachable now: dimmed, and it takes no press. */
  disabled?: boolean | undefined
}

export type HubGridProps = {
  /** The name of the navigation, for screen readers («Services»). */
  "aria-label": string
  /** The places, in the order they are shown. */
  items: readonly HubItem[]
  /** A place was pressed: the app goes there. */
  onSelect: (id: string) => void
  className?: string | undefined
}

/** A grid of places to go: a tile with a drawing and its name, as many in a row as the width holds. */
function HubGrid({ "aria-label": label, items, onSelect, className }: HubGridProps) {
  return (
    <nav aria-label={label} data-slot="hub-grid" className={className}>
      <ul role="list" data-slot="hub-grid-list" className="grid gap-x-2 gap-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex min-w-0">
            <button
              type="button"
              data-slot="hub-grid-item"
              aria-current={item.current ? "page" : undefined}
              disabled={item.disabled}
              onClick={() => onSelect(item.id)}
              className={cn("group flex min-h-11 w-full min-w-0 flex-col items-center gap-2 rounded-md px-1 py-2 text-center text-xs text-ink active:bg-ink/4 disabled:pointer-events-none disabled:opacity-50",
                item.current && "relative bg-selected font-medium text-selected-ink active:bg-selected before:absolute before:start-0 before:top-1/2 before:h-3.5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-place-mark forced-colors:before:bg-[Highlight]",
                FOCUS_RING)}
            >
              <span aria-hidden="true" data-slot="hub-grid-tile" className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent group-hover:bg-selected group-hover:text-selected-ink group-active:bg-selected group-active:text-selected-ink [&_svg]:size-4">
                {item.icon}
              </span>
              <span className="line-clamp-2 max-w-full min-w-0 break-words">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export { HubGrid }
