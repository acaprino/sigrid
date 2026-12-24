// Shared selection and three compact ways to reach the same places as a FrameShell. A compact switcher for the title bar,
// a horizontal index with descriptions and queue counts, or a centred dock at the foot of the window.
import * as React from 'react'
import { Icon, isIconName } from '../icons'
import { ShellScrollContext, ShellTabsContext } from '../internal/frame'
import { useMotion } from '../internal/motion'
import { tintAttrs, type ComponentTint } from '../internal/tint'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Count } from '../primitives/count'
import { DropdownMenuItem } from '../primitives/dropdown-menu'
import { ToolbarMenu } from './toolbar-menu'
import { useToolbarRoving } from './toolbar'
import type { ThemePlace } from './theme-shell'

export type PlaceNavigationProps = {
  'aria-label': string
  /** The same ordered destinations as FrameShell, with stable ids. */
  places: readonly ThemePlace[]
  value: string
  onValueChange: (id: string) => void
  onReselect?: (id: string) => void
  /** Pressing the current place scrolls its AppShell content back to the top by default. */
  scrollTopOnReselect?: boolean
  className?: string
}

export function renderPlaceIcon(icon: React.ReactNode) {
  return typeof icon === 'string' && isIconName(icon) ? <Icon name={icon} /> : icon
}

export function useChoosePlace({ value, onValueChange, onReselect, scrollTopOnReselect = true }: PlaceNavigationProps) {
  const scrollTop = React.useContext(ShellScrollContext)
  return (place: ThemePlace) => {
    if (place.disabled) return
    if (place.id !== value) return onValueChange(place.id)
    if (onReselect) onReselect(value)
    else onValueChange(value)
    if (scrollTopOnReselect) scrollTop?.()
  }
}

export type PlaceSwitcherProps = PlaceNavigationProps & { animated?: boolean; menuTint?: ComponentTint }

/** The active destination opens a menu of all destinations, including queues and unavailable places. */
export function PlaceSwitcher(props: PlaceSwitcherProps) {
  const { places, value, animated, menuTint, className, 'aria-label': label } = props
  const active = places.find((place) => place.id === value)
  const choose = useChoosePlace(props)
  return (
    <span role="group" aria-label={label} data-slot="place-switcher" className={cn('flex min-w-0 max-w-56 items-center', className)}>
      <ToolbarMenu label={active?.label ?? label} icon={renderPlaceIcon(active?.activeIcon ?? active?.icon)} animated={animated} menuTint={menuTint} disabled={!places.length} className="max-w-full shrink bg-ink/6 hover:bg-ink/9 active:bg-ink/12">
        {places.map((place) => (
          <DropdownMenuItem key={place.id} value={place.id} disabled={place.disabled} aria-current={place.id === value ? 'page' : undefined} onSelect={() => choose(place)}>
            {renderPlaceIcon(place.icon)}
            <span className="min-w-0 flex-1 truncate">{place.label}</span>
            <Count value={place.count} label={place.countLabel} />
            {place.id === value && <Icon name="check" />}
          </DropdownMenuItem>
        ))}
      </ToolbarMenu>
    </span>
  )
}

export type NavDockProps = PlaceNavigationProps & { tint?: ComponentTint }
export type NavStripProps = PlaceNavigationProps & { tint?: ComponentTint }

function PlaceRow({ dock, ...props }: NavDockProps & { dock: boolean }) {
  const { places, value, tint, className } = props
  const choose = useChoosePlace(props)
  const row = React.useRef<HTMLDivElement>(null)
  const roving = useToolbarRoving(row, { preferPage: true })
  const motion = useMotion()
  const markId = React.useId()
  const inTabs = React.useContext(ShellTabsContext)
  const Container = inTabs ? 'div' : 'nav'
  // Follow an external route change without scrolling any of the panes around the row.
  const activeIndex = places.findIndex((place) => place.id === value)
  React.useLayoutEffect(() => {
    const node = row.current
    const active = node?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!node || !active) return
    const reveal = () => {
      const area = node.getBoundingClientRect()
      const item = active.getBoundingClientRect()
      if (item.right > area.right) node.scrollLeft += item.right - area.right
      else if (item.left < area.left) node.scrollLeft -= area.left - item.left
    }
    reveal()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(reveal)
    observer.observe(node)
    observer.observe(active)
    return () => observer.disconnect()
  }, [value, activeIndex])

  return (
    <Container
      role={inTabs ? 'group' : undefined}
      ref={row}
      {...roving}
      {...tintAttrs(tint, { region: 'toolbar' })}
      data-slot={dock ? 'nav-dock' : 'nav-strip'}
      aria-label={props['aria-label']}
      className={cn(
        'isolate flex min-w-0 max-w-full items-stretch gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] select-none',
        dock ? 'mx-auto my-2 self-center rounded-lg border border-line bg-raised p-1 shadow-md' : 'flex-1 py-1',
        className,
      )}
    >
      {places.map((place) => {
        const active = place.id === value
        return (
          <button
            key={place.id}
            type="button"
            data-toolbar-nav=""
            tabIndex={-1}
            aria-current={active ? 'page' : undefined}
            aria-disabled={place.disabled || undefined}
            onClick={() => choose(place)}
            className={cn(
              FOCUS_RING_INSET,
              'flex min-h-11 items-center justify-center rounded-md px-2 py-1 font-medium aria-disabled:pointer-events-none aria-disabled:opacity-50 forced-colors:aria-current:underline',
              dock ? 'min-w-11 max-w-28 flex-auto flex-col gap-0.5 text-xs [&_svg]:size-5' : 'min-w-32 max-w-64 flex-1 gap-2 text-sm [&_svg]:size-4',
              !dock && place.description && 'min-w-44',
              active ? cn('text-selected-ink', motion ? 'relative' : 'bg-selected') : 'text-ink-soft enabled:hover:bg-ink/5 enabled:hover:text-ink enabled:active:bg-ink/10 enabled:active:text-ink',
            )}
          >
            {active && motion ? <motion.Highlight id={markId} className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-selected" /> : null}
            {renderPlaceIcon(active ? place.activeIcon ?? place.icon : place.icon)}
            <span className={cn('flex min-w-0 max-w-full flex-col', !dock && 'flex-1 text-start')}>
              <span className="truncate">{place.label}</span>
              {!dock && place.description && <span className="truncate text-xs font-normal">{place.description}</span>}
            </span>
            {!dock && <Count value={place.count} label={place.countLabel} />}
          </button>
        )
      })}
    </Container>
  )
}

/** A raised, content-sized row of labelled icons for two to five destinations in AppShell bottomBar. */
export function NavDock(props: NavDockProps) {
  return <PlaceRow {...props} dock />
}

/** A scrollable row of section names, supporting descriptions and actionable counts, for AppShell tabs. */
export function NavStrip(props: NavStripProps) {
  return <PlaceRow {...props} dock={false} />
}
