// A menu in a toolbar, a default action with alternatives, and the menus of an application behind one trigger.
// Each uses the regular DropdownMenu items, keyboard behaviour, focus restoration and overlay layer.
import * as React from 'react'
import { Icon } from '../icons'
import { ChevronDown } from '../internal/chrome-glyphs'
import type { ComponentTint } from '../internal/tint'
import { cn } from '../lib/utils'
import { buttonVariants } from '../primitives/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '../primitives/dropdown-menu'
import type { MenubarMenu } from './menubar'
import { ToolbarButton, ToolbarSizeContext } from './toolbar'

export type ToolbarMenuProps = {
  /** The trigger's accessible name and, by default, its visible text. */
  label: string
  icon?: React.ReactNode
  /** With an icon, show only the icon and give the trigger a hint. */
  iconOnly?: boolean
  disabled?: boolean
  align?: 'start' | 'center' | 'end'
  animated?: boolean
  menuTint?: ComponentTint
  className?: string
  /** DropdownMenu items, groups, separators and submenus. */
  children?: React.ReactNode
}

/** A persistent trigger that takes part in the bar's arrow navigation and stays out of its overflow menu. */
export function ToolbarMenu({ label, icon, iconOnly, disabled, align = 'start', animated, menuTint, className, children }: ToolbarMenuProps) {
  const size = React.useContext(ToolbarSizeContext)
  const small = size === 'sm'
  const compact = iconOnly && icon
  return (
    <DropdownMenu loopFocus>
      <DropdownMenuTrigger asChild hint={compact ? label : undefined} animated={animated} disabled={disabled || !React.Children.toArray(children).length}>
        <button
          type="button"
          data-slot="toolbar-menu"
          data-toolbar-nav=""
          tabIndex={size ? -1 : 0}
          aria-label={label}
          className={cn(
            buttonVariants({ variant: 'ghost', size: compact ? (small ? 'icon-xs' : 'icon-sm') : small ? 'xs' : 'sm' }),
            'min-w-0 data-[state=open]:bg-selected data-[state=open]:text-selected-ink pointer-coarse:min-h-11 pointer-coarse:min-w-11',
            className,
          )}
        >
          {icon}
          {compact ? null : <><span className="truncate">{label}</span><ChevronDown aria-hidden="true" /></>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} animated={animated} tint={menuTint}>{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

export type ToolbarSplitButtonProps = Omit<ToolbarMenuProps, 'iconOnly' | 'align'> & {
  /** Disable only the default action. Use disabled to disable both controls. */
  primaryDisabled?: boolean
  /** Disable just the disclosure. An empty menu is always disabled. */
  menuDisabled?: boolean
  /** A separate name for the disclosure, such as “Other export formats”. */
  menuLabel: string
  /** Run the default action immediately. */
  onClick: React.MouseEventHandler<HTMLButtonElement>
}

/** Two joined controls inside a Toolbar. The default action and the menu always stay together. */
export function ToolbarSplitButton({ label, menuLabel, icon, onClick, disabled, primaryDisabled, menuDisabled, className, ...menu }: ToolbarSplitButtonProps) {
  return (
    // The line is drawn over the pair: it takes no room, and an open menu's fill does not cover it.
    <span data-slot="toolbar-split-button" role="group" aria-label={label} className={cn("relative inline-flex shrink-0 items-center rounded-md bg-paper shadow-xs after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-line after:content-['']", className)}>
      <ToolbarButton label={label} icon={icon} disabled={disabled || primaryDisabled} onClick={onClick} className="rounded-e-none pointer-coarse:min-h-11 pointer-coarse:min-w-11">
        {label}
      </ToolbarButton>
      <ToolbarMenu {...menu} label={menuLabel} iconOnly icon={<ChevronDown aria-hidden="true" />} disabled={disabled || menuDisabled} align="end" className="relative rounded-s-none before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:border-s before:border-line before:content-['']" />
    </span>
  )
}

export type AppMenuProps = Pick<ToolbarMenuProps, 'label' | 'icon' | 'animated' | 'menuTint' | 'className'> & {
  /** Reuse the same groups and items as Menubar. */
  menus: readonly MenubarMenu[]
}

/** One application menu, with each menu of a desktop Menubar available as a submenu. */
export function AppMenu({ menus, icon = <Icon name="all" />, ...props }: AppMenuProps) {
  return (
    <ToolbarMenu {...props} icon={icon} iconOnly disabled={!menus.length}>
      {menus.map((menu) => {
        const label = <>{menu.icon && <Icon name={menu.icon} />}{menu.label}</>
        return menu.disabled ? <DropdownMenuItem key={menu.id} disabled>{label}</DropdownMenuItem> : (
          <DropdownMenuSub key={menu.id}>
            <DropdownMenuSubTrigger>{label}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>{menu.items}</DropdownMenuSubContent>
          </DropdownMenuSub>
        )
      })}
    </ToolbarMenu>
  )
}
