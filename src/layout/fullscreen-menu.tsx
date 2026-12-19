// A full-window chooser for the same places as a dock or switcher. The trigger belongs to the app's
// bar. The dialog owns focus and dismissal, and the navigation stays usable with no motion engine.
import * as React from 'react'
import { HubGrid } from '../components/hub-grid'
import { useMotion, useMotionSettings, moves } from '../internal/motion'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Count } from '../primitives/count'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../primitives/dialog'
import { MorphIcon } from '../primitives/morph-icon'
import { NavItem, NavList } from './nav-list'
import { renderPlaceIcon, useChoosePlace, type PlaceNavigationProps } from './place-navigation'
import { menuRevealFrames, type FullscreenMenuTransition } from '../internal/menu-reveal'
import { visibleBox } from '../internal/visible-box'

export type { FullscreenMenuTransition }
export type FullscreenMenuLayout = 'list' | 'big-type' | 'grid'

export type FullscreenMenuProps = PlaceNavigationProps & {
  /** Optional controlled visibility. Otherwise the button manages it. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  /** Rows with counts (default), prominent titles, or equal-weight hub tiles. */
  layout?: FullscreenMenuLayout | undefined
  /** Entrance of the surface, independent of the layout. Defaults to circle-reveal. */
  transition?: FullscreenMenuTransition | undefined
  /** A compact menu icon or a labelled pill. Defaults to pill for pill-expand. */
  trigger?: 'icon' | 'pill' | undefined
  /** The page that recedes on push-back. In AppShell the body is found automatically. */
  pageRef?: React.RefObject<HTMLElement | null> | undefined
  /** Inherits the motion provider. The system preference and screen-expand switch take priority. */
  animated?: boolean | undefined
}

/** Full-window navigation with an icon or pill opener and one accessible destination per place. */
export function FullscreenMenu(props: FullscreenMenuProps) {
  const {
    'aria-label': label, places, value, open: controlled, onOpenChange, className, animated,
    layout = 'list', transition = 'circle-reveal', trigger = transition === 'pill-expand' ? 'pill' : 'icon', pageRef,
  } = props
  const [local, setLocal] = React.useState(false)
  const open = controlled ?? local
  const change = (next: boolean) => {
    if (controlled === undefined) setLocal(next)
    onOpenChange?.(next)
  }
  const choose = useChoosePlace(props)
  const select = (place: typeof places[number]) => {
    if (place.disabled) return
    choose(place)
    change(false)
  }
  const iconFor = (place: typeof places[number]) =>
    renderPlaceIcon(place.id === value ? place.activeIcon ?? place.icon : place.icon)
  const opener = React.useRef<HTMLButtonElement>(null)
  const [panel, setPanel] = React.useState<HTMLDivElement | null>(null)
  const motion = useMotion(animated)
  useMotionSettings(open)
  const kit = motion && moves('screen-expand') ? motion : null
  // Decide once per opening, including when a portal mounts later. Loading Motion or enabling it
  // while reading an open menu must never replay the entrance. A setting change can cancel it.
  const entered = React.useRef(open)
  React.useLayoutEffect(() => {
    if (!open) entered.current = false
    if (!open || !panel || entered.current) return
    entered.current = true
    const button = opener.current
    if (!button || !kit) return
    const box = panel.getBoundingClientRect()
    if (!box.width || !box.height) return
    const from = transition === 'circle-reveal' || transition === 'pill-expand' ? visibleBox(button) : box
    if (!from) return
    const page = transition === 'push-back'
      ? pageRef?.current ?? button.closest('[data-slot="app-shell"]')?.querySelector<HTMLElement>('[data-slot="app-shell-body"]')
      : null
    const mask = menuRevealFrames(transition, box, from, panel.matches(':dir(rtl)'), panel.offsetWidth, panel.offsetHeight)
    return kit.revealMenu(panel, mask, page)
  }, [open, panel, kit, transition, pageRef])

  const pill = trigger === 'pill'
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button ref={opener} data-toolbar-nav="" data-no-press-scale="" aria-label={label} disabled={!places.length}
          variant={pill ? 'outline' : 'ghost'} size={pill ? 'default' : 'icon'}
          shape={pill ? 'pill' : 'default'} className={cn(pill && 'max-w-full', className)}>
          {/* The dialog covers this opener and provides its own close button. Keep the menu glyph still. */}
          <MorphIcon name="menu" active={false} animated={false} />
          {pill && <span className="truncate">{label}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent ref={setPanel} data-slot="fullscreen-menu" data-layout={layout} data-transition={transition}
        animated={false} finalFocus={opener}
        className="absolute inset-0 flex h-full max-h-none w-full max-w-none flex-col gap-0 overflow-hidden rounded-none bg-paper p-0 shadow-none md:p-0">
        <DialogTitle className="shrink-0 truncate px-4 py-4 pe-16">{label}</DialogTitle>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-(--page-pad)">
          <div className={cn('m-auto w-full shrink-0', layout === 'grid' ? 'max-w-64' : 'max-w-md')}>
            {open && (layout === 'grid' ? (
              <HubGrid aria-label={label} items={places.map(place => ({
                id: place.id, label: place.label, disabled: place.disabled, current: place.id === value,
                icon: iconFor(place),
              }))} onSelect={id => {
                const place = places.find(item => item.id === id)
                if (place) select(place)
              }} />
            ) : (
              <NavList aria-label={label} animated={animated}>
                {places.map(place => (
                  <NavItem key={place.id} current={place.id === value} disabled={place.disabled}
                    icon={iconFor(place)}
                    end={<Count value={place.count} label={place.countLabel} />}
                    onClick={() => select(place)} className="min-h-11 py-2">
                    <span className={layout === 'big-type' ? 'type-title' : 'pointer-coarse:text-base'}>{place.label}</span>
                  </NavItem>
                ))}
              </NavList>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
