// A persistent bar of desktop menus, with one Tab stop and coordinated pointer and arrow-key navigation. Uses
// Sigrid's DropdownMenu for each popup and follows the WAI-ARIA Menu and Menubar pattern illustrated by Ariakit.
import * as React from 'react'
import { Menu } from '@ark-ui/react/menu'
import { Icon, type IconName } from '../icons'
import { tintAttrs, type ComponentTint } from '../internal/tint'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { buttonVariants } from '../primitives/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../primitives/dropdown-menu'

export type MenubarMenu = {
  /** Stable identifier for this menu within the bar. */
  id: string
  /** Text of the trigger, such as File, Edit or View. */
  label: string
  /** Optional Sigrid icon before the label. */
  icon?: IconName | undefined
  /** The menu stays discoverable with the arrow keys but cannot be opened. */
  disabled?: boolean | undefined
  /** The existing DropdownMenu items, groups, separators and submenus in this menu. */
  items: React.ReactNode
}

export type MenubarProps = {
  /** Accessible name of the bar, such as Application menu. */
  'aria-label': string
  menus: readonly MenubarMenu[]
  /** Animate each popup with the shared popup entrance. */
  animated?: boolean | undefined
  /**
   * `buttons` (the default): each menu is a small ghost button. `flush`: the menus of a classic desktop program, each
   * as tall as the bar it sits in, side by side with no gap and no corner, and its popup hangs from the bar's edge.
   */
  variant?: "buttons" | "flush" | undefined
  /**
   * The keys a desktop program gives its menus: F10, or Alt pressed and let go alone, takes the focus to the bar, and
   * the same key (or Escape with no menu open) gives it back to where it was. Off by default: a page in a browser tab
   * leaves Alt and F10 to the browser.
   */
  windowKeys?: boolean | undefined
  /** Chromatic variant for the menubar strip itself, derived strictly from the active Palette & Harmony. */
  tint?: ComponentTint | undefined
  /** Chromatic variant forwarded to each menu popup (`DropdownMenuContent`) opened from this bar. */
  menuTint?: ComponentTint | undefined
  className?: string | undefined
}

type OpenMenu = { id: string; highlightFirst?: boolean | undefined }

const NEXT_MENU_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End'])
const ITEM_SELECTOR = '[role^="menuitem"][data-value]:not([aria-disabled="true"])'
const TAB_STOP = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]'

function adjacentTabStop(bar: HTMLElement, trigger: HTMLElement, backwards: boolean): HTMLElement | undefined {
  const modal = bar.closest('[aria-modal="true"]')
  const root = modal ?? bar.ownerDocument.body
  const stops = Array.from(root.querySelectorAll<HTMLElement>(TAB_STOP)).filter((element) =>
    element === trigger || (
      !bar.contains(element) && element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[hidden], [inert], [aria-hidden="true"], [data-focus-guard], [role="menu"]') &&
      (element.checkVisibility?.({ visibilityProperty: true }) ?? true)
    ),
  )
  const order = (element: HTMLElement) => element.tabIndex > 0 ? element.tabIndex : Number.MAX_SAFE_INTEGER
  stops.sort((a, b) => order(a) - order(b))
  return stops[stops.indexOf(trigger) + (backwards ? -1 : 1)] ?? (modal ? stops[backwards ? stops.length - 1 : 0] : undefined)
}

function MenuPopup({ focusFirst, ...props }: React.ComponentProps<typeof DropdownMenuContent> & { focusFirst: boolean }) {
  return (
    <Menu.Context>
      {(api) => (
        <DropdownMenuContent
          align="start"
          tabIndex={-1}
          // The menus of a bar are swept with the pointer and the arrows many times a day: their items do not arrive.
          staggerItems={false}
          {...props}
          ref={focusFirst ? (content) => {
            // Opening by a horizontal arrow enters the new menu at its first enabled item. Directly opening with
            // Up or Down is handled by Ark and keeps its native first/last item behavior.
            const first = content?.querySelector<HTMLElement>(ITEM_SELECTOR)?.dataset.value
            if (first !== undefined && api.highlightedValue == null) api.setHighlightedValue(first)
          } : undefined}
        />
      )}
    </Menu.Context>
  )
}

/**
 * The popup of a flush bar, and of a submenu opened from it: a sheet of the bar's own paper, square, with rows that
 * reach its edges, raised by its shadow alone (R4). It reads as the bar let down, not as a card laid over the page.
 */
export const MENUBAR_FLUSH_POPUP = 'gap-0 rounded-none! bg-paper p-0 py-1 text-ink [&_[data-slot=dropdown-menu-separator]]:mx-0 [&_[data-slot=dropdown-menu-separator]]:my-1 [&_[role^=menuitem]]:rounded-none'

const MenubarVariantContext = React.createContext<'buttons' | 'flush'>('buttons')
/** The variant of the menu bar whose menu this is: for the rows of a menu that open a popup of their own. */
export function useMenubarVariant(): 'buttons' | 'flush' {
  return React.useContext(MenubarVariantContext)
}

// The ring sits inside: the trigger fills the height of its bar, whose edge would clip a ring outside it (R8).
const FLUSH_TRIGGER = cn(
  'inline-flex shrink-0 cursor-default items-center gap-1.5 self-stretch px-2.5 text-sm text-ink-soft select-none hover:bg-ink/6 hover:text-ink focus-visible:bg-ink/6 focus-visible:text-ink data-[disabled]:opacity-50 data-[state=open]:bg-selected data-[state=open]:text-selected-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&_svg]:size-4',
  FOCUS_RING_INSET,
)

/** F10, or Alt alone, moves the focus into the bar and back; Escape with no menu open gives it back too. */
function useWindowKeys(on: boolean, bar: React.RefObject<HTMLDivElement | null>, firstTrigger: () => HTMLElement | undefined, menuOpen: boolean) {
  const open = React.useRef(menuOpen)
  open.current = menuOpen
  const first = React.useRef(firstTrigger)
  first.current = firstTrigger
  React.useEffect(() => {
    const root = bar.current
    const view = root?.ownerDocument.defaultView
    if (!on || !root || !view) return
    const doc = root.ownerDocument
    // Alt counts as pressed alone until another key or a press of the pointer.
    let altAlone = false
    let back: HTMLElement | null = null
    const inBar = () => root.contains(doc.activeElement)
    const toggle = () => {
      if (inBar()) {
        const target = back
        back = null
        if (target?.isConnected) target.focus()
        else if (doc.activeElement instanceof HTMLElement) doc.activeElement.blur()
        return
      }
      const trigger = first.current()
      if (!trigger) return
      back = doc.activeElement instanceof HTMLElement && doc.activeElement !== doc.body ? doc.activeElement : null
      trigger.focus()
    }
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Alt') {
        altAlone = !event.repeat || altAlone
        return
      }
      altAlone = false
      const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      if (event.key === 'F10' && plain) {
        event.preventDefault()
        toggle()
      } else if (event.key === 'Escape' && inBar() && !open.current) toggle()
    }
    const up = (event: KeyboardEvent) => {
      if (event.key !== 'Alt' || !altAlone) return
      altAlone = false
      event.preventDefault()
      toggle()
    }
    const reset = () => {
      altAlone = false
    }
    view.addEventListener('keydown', down)
    view.addEventListener('keyup', up)
    view.addEventListener('pointerdown', reset)
    view.addEventListener('blur', reset)
    return () => {
      view.removeEventListener('keydown', down)
      view.removeEventListener('keyup', up)
      view.removeEventListener('pointerdown', reset)
      view.removeEventListener('blur', reset)
    }
  }, [on, bar])
}

/** Persistent desktop menus with one Tab stop. Arrows move across the bar or switch the open menu. */
export function Menubar({ 'aria-label': label, menus, animated, variant = 'buttons', windowKeys = false, tint, menuTint, className }: MenubarProps) {
  const bar = React.useRef<HTMLDivElement>(null)
  const triggers = React.useRef(new Map<string, HTMLButtonElement>())
  const [focused, setFocused] = React.useState<string>()
  const [open, setOpen] = React.useState<OpenMenu | null>(null)
  const openId = menus.some((menu) => menu.id === open?.id && !menu.disabled) ? open?.id : undefined
  const tabStop = openId ?? (menus.some((menu) => menu.id === focused) ? focused : menus[0]?.id)

  const flush = variant === 'flush'
  useWindowKeys(windowKeys, bar, () => (tabStop === undefined ? undefined : triggers.current.get(tabStop)), openId !== undefined)

  function closeMenu(id: string) {
    setOpen((current) => current?.id === id ? null : current)
    const trigger = triggers.current.get(id)
    const target = trigger?.ownerDocument.activeElement
    if (!(target instanceof HTMLElement) || !trigger || bar.current?.contains(target) || target.closest('[role="menu"]') || target === trigger.ownerDocument.body) return
    // Ark restores the trigger on close. Keep a focus target already reached outside the bar, such as via Tab or a click.
    trigger.ownerDocument.defaultView?.requestAnimationFrame(() => {
      if (target.isConnected && trigger.ownerDocument.activeElement === trigger) target.focus({ preventScroll: true })
    })
  }

  function moveBetweenMenus(event: React.KeyboardEvent, id: string, fromPopup: boolean) {
    const root = bar.current
    if (!root || event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key
    if (!NEXT_MENU_KEYS.has(key) || (fromPopup && (key === 'Home' || key === 'End'))) return
    const direction = getComputedStyle(root).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    if (fromPopup && key === direction) {
      // When Ark puts focus in the popup itself, its active descendant may be an arrow-operated submenu trigger.
      const popup = event.currentTarget
      const activeId = popup.getAttribute('aria-activedescendant')
      const active = activeId ? popup.ownerDocument.getElementById(activeId) : event.target as Element
      if (active?.closest('[aria-haspopup="menu"][role="menuitem"]:not([aria-disabled="true"])')) return
    }
    const available = fromPopup ? menus.filter((menu) => !menu.disabled) : menus
    const activeIndex = available.findIndex((menu) => menu.id === id)
    const offset = key === direction ? 1 : -1
    const next = key === 'Home' ? available[0] : key === 'End' ? available[available.length - 1] : available[(activeIndex + offset + available.length) % available.length]
    if (!next) return
    event.preventDefault()
    event.stopPropagation()
    if (next.id === id) return

    if (openId && !next.disabled) {
      setFocused(next.id)
      setOpen({ id: next.id, highlightFirst: true })
    } else {
      if (openId) setOpen(null)
      triggers.current.get(next.id)?.focus()
    }
  }

  return (
    <div ref={bar} role="menubar" aria-label={label} data-slot="menubar" data-variant={variant} {...tintAttrs(tint, { region: 'toolbar' })} className={cn('flex min-w-0', flush ? 'items-stretch self-stretch' : 'flex-wrap items-center gap-1', className)}>
      {menus.map((menu) => (
        <DropdownMenu key={menu.id} open={openId === menu.id} loopFocus onOpenChange={(next) => {
          if (next && !menu.disabled) {
            setFocused(menu.id)
            setOpen({ id: menu.id })
          } else closeMenu(menu.id)
        }}>
          <DropdownMenuTrigger
            ref={(element) => {
              if (element) triggers.current.set(menu.id, element)
              else triggers.current.delete(menu.id)
            }}
            role="menuitem"
            data-slot="menubar-trigger"
            tabIndex={menu.id === tabStop ? 0 : -1}
            aria-disabled={menu.disabled || undefined}
            data-disabled={menu.disabled || undefined}
            onFocus={() => setFocused(menu.id)}
            onKeyDown={(event) => moveBetweenMenus(event, menu.id, false)}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse' && openId && openId !== menu.id && !menu.disabled) {
                setFocused(menu.id)
                setOpen({ id: menu.id })
              }
            }}
            className={flush ? FLUSH_TRIGGER : cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'cursor-default data-[state=open]:bg-selected data-[state=open]:text-selected-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11')}
          >
            {menu.icon === undefined ? null : <Icon name={menu.icon} />}
            {menu.label}
          </DropdownMenuTrigger>
          <MenuPopup animated={animated} tint={menuTint} {...(flush ? { sideOffset: 0, className: MENUBAR_FLUSH_POPUP } : {})} focusFirst={openId === menu.id && open?.highlightFirst === true} onKeyDownCapture={(event) => {
            if (event.key === 'Tab' && !event.defaultPrevented) {
              event.stopPropagation()
              const trigger = triggers.current.get(menu.id)
              if (!trigger || !bar.current) return
              // The portaled menu is outside the bar's tab order. Move on from the active trigger's position.
              const next = adjacentTabStop(bar.current, trigger, event.shiftKey)
              if (next) event.preventDefault()
              const target = next ?? trigger
              target.focus()
              closeMenu(menu.id)
            } else if (event.currentTarget.contains(event.target as Node)) moveBetweenMenus(event, menu.id, true)
          }}>
            <MenubarVariantContext.Provider value={variant}>{menu.items}</MenubarVariantContext.Provider>
          </MenuPopup>
        </DropdownMenu>
      ))}
    </div>
  )
}
