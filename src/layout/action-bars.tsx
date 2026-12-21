// Action bars for three working contexts: a vertical tool palette, a tabbed ribbon and a temporary selection.
// ToolbarButton, ToolbarMenu and ToolbarSplitButton keep their usual actions, states and hints in each.
import * as React from 'react'
import { Icon } from '../icons'
import { ActionDisplayProvider } from '../internal/action-display'
import { tintAttrs } from '../internal/tint'
import { cn } from '../lib/utils'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../primitives/tabs'
import { Toolbar, ToolbarButton, ToolbarSizeContext, ToolbarSpacer, useToolbarRoving, type ToolbarProps } from './toolbar'

export type ToolRailProps = Omit<ToolbarProps, 'wrap'>

/** Up/Down, Home and End move between tools, including closed menus. Enter or Space opens a menu. */
export function ToolRail({ size = 'md', tint, children, className, onKeyDown, ...props }: ToolRailProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const roving = useToolbarRoving(root, { vertical: true, onKeyDown })
  return (
    <div
      ref={root}
      role="toolbar"
      aria-orientation="vertical"
      data-slot="tool-rail"
      {...roving}
      {...props}
      {...tintAttrs(tint, { region: 'toolbar' })}
      className={cn(
        'flex max-h-full w-fit shrink-0 flex-col items-center gap-1 overflow-y-auto overscroll-y-contain rounded-lg border border-line bg-raised p-1 shadow-sm [scrollbar-width:none] pointer-coarse:gap-2',
        className,
      )}
    >
      <ActionDisplayProvider value="icons">
        <ToolbarSizeContext.Provider value={size}>{children}</ToolbarSizeContext.Provider>
      </ActionDisplayProvider>
    </div>
  )
}

export type RibbonTab = {
  id: string
  label: string
  disabled?: boolean
  /** Toolbar buttons, menus, groups and separators belonging to this tab. */
  tools: React.ReactNode
}

export type RibbonProps = Omit<ToolbarProps, 'children'> & {
  tabs: readonly RibbonTab[]
  value: string
  onValueChange: (id: string) => void
  animated?: boolean
  /** A persistent action beside the tab list, independent of the selected tools. */
  end?: React.ReactNode
}

/** A controlled, scrollable tab list. If the selected tab disappears, show the first available toolbar. */
export function Ribbon({ tabs, value, onValueChange, animated, end, className, 'aria-label': label, ...bar }: RibbonProps) {
  const selected = tabs.find((tab) => tab.id === value && !tab.disabled) ?? tabs.find((tab) => !tab.disabled)
  return (
    <div data-slot="ribbon" className={cn('min-w-0 flex-1', className)}>
      <Tabs value={selected?.id ?? value} onValueChange={onValueChange} animated={animated} className="gap-1">
        <div className="flex min-w-0 items-center gap-2">
          <TabsList aria-label={label} scroll className="min-w-0 flex-1">
            {tabs.map((tab) => <TabsTrigger key={tab.id} value={tab.id} disabled={tab.disabled}>{tab.label}</TabsTrigger>)}
          </TabsList>
          {end}
        </div>
        {tabs.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} className="min-w-0 rounded-md bg-paper-2 p-1">
            <Toolbar aria-label={tab.label} {...bar}>{tab.tools}</Toolbar>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

export type SelectionToolbarProps = ToolbarProps & {
  /** Localised summary such as “3 files selected”. Null hides the bar. */
  summary: string | null
  clearLabel: string
  onClear: () => void
  /** Focus destination after clearing the selection from the toolbar. */
  returnFocus?: React.RefObject<HTMLElement | null>
}

/** Contextual actions with a live selection summary and Escape to clear while focus is in the bar. */
export function SelectionToolbar({ summary, clearLabel, onClear, returnFocus, children, className, onKeyDown, ...bar }: SelectionToolbarProps) {
  if (summary === null) return null
  const clear = () => {
    onClear()
    returnFocus?.current?.focus({ preventScroll: true })
  }
  return (
    <div
      data-slot="selection-toolbar"
      className={cn('flex min-w-0 flex-1 rounded-lg border border-line bg-raised p-1 shadow-sm', className)}
    >
      <Toolbar
        {...bar}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
          if (!event.currentTarget.contains(event.target as Node)) return
          event.preventDefault()
          event.stopPropagation()
          clear()
        }}
      >
        <ToolbarButton label={clearLabel} icon={<Icon name="close" />} onClick={clear} />
        <span role="status" aria-atomic="true" className="min-w-0 truncate px-1 text-sm font-medium tabular-nums">{summary}</span>
        <ToolbarSpacer />
        {children}
      </Toolbar>
    </div>
  )
}
