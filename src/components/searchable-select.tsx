// A select with a stable button and a search field in its popup. The interaction follows Ariakit's Searchable
// Combobox Select example (https://ariakit.com/examples/select-combobox), implemented with Ark UI's combobox.
import * as React from 'react'
import { ComboboxOptionRow, ComboboxPrimitive, createListCollection, type ComboboxOption } from './combobox'
import { Icon } from '../icons'
import { Input } from '../primitives/input'
import { useEntrance } from '../internal/motion'
import { PresentOverlayPortal } from '../internal/portal'
import { FIELD_HOVER, FIELD_OFF, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET } from '../lib/field'
import { FOCUS_FIELD } from '../lib/focus'
import { useMergedRef } from '../lib/refs'
import { LIST_CARD } from '../lib/rows'
import { cn } from '../lib/utils'
import { useWords } from '../words'

export type SearchableSelectProps<O extends ComboboxOption = ComboboxOption> = {
  options: readonly O[]
  /** The selected value, or null until the user chooses one. */
  value: string | null
  onValueChange: (value: string) => void
  /** The button's id, for an external label such as `FormField`. */
  id?: string | undefined
  /** Name used when submitting a native form. */
  name?: string | undefined
  'aria-label'?: string | undefined
  'aria-describedby'?: string | undefined
  'aria-invalid'?: boolean | 'true' | 'false' | undefined
  /** The button text before a choice. Absent: the toolkit's words. */
  placeholder?: string | undefined
  /** The name and placeholder of the search input. Absent: the toolkit's words. */
  searchLabel?: string | undefined
  /** The message shown for an empty list. Absent: the toolkit's words. */
  emptyText?: string | undefined
  disabled?: boolean | undefined
  required?: boolean | undefined
  invalid?: boolean | undefined
  /** The list enters with the select's movement. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
  /** Compact inline button (`sm`, `--control-sm`) or default full-width field (`default`, `--control-md`). */
  size?: 'sm' | 'default' | undefined
  /** `outline` (the default): the field's border. `quiet`: borderless at rest with a quiet fill on hover, for inline rows and toolbars. */
  variant?: 'outline' | 'quiet' | undefined
}

const POSITIONING = { placement: 'bottom-start', sameWidth: true, gutter: 4, overflowPadding: 8, strategy: 'fixed' } as const
const POSITIONING_SM = { placement: 'bottom-start', gutter: 4, overflowPadding: 8, strategy: 'fixed' } as const
function SearchableSelect<O extends ComboboxOption = ComboboxOption>({
  options, value, onValueChange, id, name, placeholder, searchLabel, emptyText, disabled = false, required = false,
  invalid = false, animated, className, size = 'default', variant = 'outline', 'aria-label': label, 'aria-describedby': description, 'aria-invalid': ariaInvalid,
}: SearchableSelectProps<O>) {
  const words = useWords()
  const generated = React.useId()
  const triggerId = id ?? `${generated}-trigger`
  const listId = `${generated}-list`
  const valueId = `${generated}-value`
  const popupLabelId = `${generated}-popup-label`
  const requiredId = `${generated}-required`
  const trigger = React.useRef<HTMLButtonElement>(null)
  const root = React.useRef<HTMLDivElement>(null)
  const content = React.useRef<HTMLDivElement>(null)
  const [externalLabel, setExternalLabel] = React.useState<string>()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [missing, setMissing] = React.useState(false)
  const shown = React.useMemo(() => {
    const text = query.trim().toLowerCase()
    if (text === '') return options
    return options.filter((option) => `${option.label} ${option.detail ?? ''}`.toLowerCase().includes(text))
  }, [options, query])
  const collection = React.useMemo(() => createListCollection<O>({
    items: [...shown], itemToValue: (option) => option.value, itemToString: (option) => option.label,
    isItemDisabled: (option) => option.disabled === true,
  }), [shown])
  const chosen = options.find((option) => option.value === value)
  const selected = React.useMemo(() => chosen ? [chosen.value] : [], [chosen])
  const buttonText = chosen?.label ?? placeholder ?? words.searchableSelect.choose
  const search = searchLabel ?? words.searchableSelect.search
  const describedBy = [description, required ? requiredId : undefined, label || externalLabel ? valueId : undefined].filter(Boolean).join(' ')
  const expanded = open && !disabled
  const enter = useEntrance<HTMLDivElement>(animated, (motion, el) => motion.enterPopup(el, trigger.current), expanded)
  const mergedContentRef = useMergedRef(content, enter)

  React.useLayoutEffect(() => {
    // Buttons are labelable. Reuse the label for the dialog and listbox as well as the button.
    const htmlLabel = trigger.current?.labels?.[0]
    if (htmlLabel && !htmlLabel.id) htmlLabel.id = `${generated}-label`
    setExternalLabel(htmlLabel?.id)
  }, [generated, triggerId])

  React.useLayoutEffect(() => {
    if (!expanded) return
    const element = root.current
    const view = element?.ownerDocument.defaultView
    const escape = (event: KeyboardEvent) => {
      // Zag attaches its layer on the following frame. Catch Escape here during that first frame as well.
      const path = event.composedPath()
      const inSelf = (element !== null && path.includes(element)) || (content.current !== null && path.includes(content.current))
      if (event.key !== 'Escape' || event.defaultPrevented || !inSelf) return
      event.stopPropagation()
      if (event.isComposing) return
      event.preventDefault()
      setOpen(false)
      setQuery('')
    }
    view?.addEventListener('keydown', escape, true)
    return () => view?.removeEventListener('keydown', escape, true)
  }, [expanded])

  React.useEffect(() => {
    if (!disabled) return
    setOpen(false)
    setQuery('')
  }, [disabled])

  const popupLabel = label ? popupLabelId : externalLabel ?? popupLabelId
  const rejected = required && missing && !chosen

  return (
    <ComboboxPrimitive.Root<O>
      ref={root}
      data-slot="searchable-select"
      collection={collection}
      highlightedValue={shown.length === 0 ? null : undefined}
      composite={false}
      disabled={disabled}
      ids={{ trigger: triggerId, label: popupLabel }}
      inputBehavior="autohighlight"
      inputValue={query}
      open={expanded}
      positioning={size === 'sm' ? POSITIONING_SM : POSITIONING}
      selectionBehavior="clear"
      value={selected}
      lazyMount
      unmountOnExit
      onInputValueChange={({ inputValue, reason }) => { if (reason === 'input-change') setQuery(inputValue) }}
      onOpenChange={({ open: next }) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
      onValueChange={({ value: next }) => {
        const selectedValue = next[0]
        if (selectedValue !== undefined && selectedValue !== value) onValueChange(selectedValue)
      }}
      className={size === 'sm' ? 'relative inline-flex max-w-full min-w-0' : 'relative w-full min-w-0'}
    >
      <ComboboxPrimitive.Trigger
        ref={trigger}
        focusable
        data-slot="searchable-select-trigger"
        data-variant={variant === 'quiet' ? variant : undefined}
        aria-label={label ?? buttonText}
        aria-labelledby={label ? undefined : externalLabel}
        aria-describedby={describedBy || undefined}
        aria-invalid={invalid || ariaInvalid === true || ariaInvalid === 'true' || rejected || undefined}
        className={cn(
          'flex w-full min-w-0 items-center justify-between gap-2 pe-(--pad-xs) ps-(--pad-sm) text-start touch-area active:bg-ink/6',
          variant === 'quiet' ? PICKER_QUIET : FIELD_SURFACE,
          FIELD_TEXT,
          variant !== 'quiet' && FIELD_HOVER,
          FIELD_OFF,
          FOCUS_FIELD,
          'not-aria-invalid:data-[state=open]:border-ring',
          size === 'sm' ? 'h-(--control-sm) w-auto' : 'h-(--control-md)',
          className,
        )}
      >
        <span id={valueId} className={cn('truncate', !chosen && 'text-ink-mute')}>{buttonText}</span>
        <Icon name="chevronDown" aria-hidden="true" className="size-4 shrink-0 text-ink-mute" />
      </ComboboxPrimitive.Trigger>
      {popupLabel === popupLabelId ? <span id={popupLabelId} className="sr-only">{label ?? search}</span> : null}
      {required ? <span id={requiredId} className="sr-only" role={rejected ? 'alert' : undefined}>{words.searchableSelect.required}</span> : null}
      {name || required ? (
        <select
          name={name}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none sr-only"
          value={chosen?.value ?? ''}
          disabled={disabled}
          required={required}
          onChange={({ currentTarget }) => {
            if (currentTarget.value) onValueChange(currentTarget.value)
          }}
          onInvalid={(event) => {
            event.preventDefault()
            setMissing(true)
            trigger.current?.focus()
          }}
        >
          <option value="" />
          {options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select>
      ) : null}
      <PresentOverlayPortal>
        <ComboboxPrimitive.Positioner>
          <ComboboxPrimitive.Content
            ref={mergedContentRef}
            data-slot="searchable-select-content"
            data-picker-surface=""
            className={cn(
              LIST_CARD,
              size === 'sm' ? 'min-w-[min(var(--available-width,100vw),max(var(--reference-width,0px),12rem))]' : 'w-(--reference-width)',
              'overflow-hidden rounded-lg',
            )}
            onKeyDown={(event) => {
              // The input handles choosing first. Even with nothing highlighted, Enter belongs to this popup.
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault()
            }}
          >
            <ComboboxPrimitive.Input asChild aria-label={search} aria-controls={listId} placeholder={search}>
              <Input
                data-slot="searchable-select-search"
                className="shrink-0"
                // The popup suppresses pointer focus on options. A tap inside text should place its caret.
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDownCapture={(event) => {
                  // Keep native caret navigation in the editable search input.
                  if (event.key === 'Home' || event.key === 'End') event.stopPropagation()
                }}
                onBlur={(event) => {
                  if (event.relatedTarget !== trigger.current) return
                  setOpen(false)
                  setQuery('')
                }}
              />
            </ComboboxPrimitive.Input>
            <ComboboxPrimitive.List id={listId} className="min-h-0 overflow-y-auto overscroll-contain">
              {shown.map((option) => (
                <ComboboxOptionRow key={option.value} option={option} slot="searchable-select-option" />
              ))}
            </ComboboxPrimitive.List>
            <p role="status" className={shown.length === 0 ? 'flex min-h-(--row-height) items-center px-2 text-ink-mute' : 'sr-only'}>
              {shown.length === 0 ? emptyText ?? words.combobox.empty : null}
            </p>
          </ComboboxPrimitive.Content>
        </ComboboxPrimitive.Positioner>
      </PresentOverlayPortal>
    </ComboboxPrimitive.Root>
  )
}

export { SearchableSelect }
