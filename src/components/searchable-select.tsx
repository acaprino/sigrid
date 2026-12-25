// A select with a stable button and a search field in its popup. The interaction follows Ariakit's Searchable
// Combobox Select example (https://ariakit.com/examples/select-combobox), implemented with Ark UI's combobox.
// In Rich the options arrive one after the other as the popup opens (`popup-items`), and stay still while filtered.
import * as React from 'react'
import { ComboboxOptionRow, ComboboxPrimitive, createListCollection, type ComboboxOption } from '../primitives/combobox'
import { Icon } from '../icons'
import { Input } from '../primitives/input'
import { useMotionAllowed } from '../internal/motion'
import { useArrivalStagger } from '../internal/stagger'
import { useMergedRef } from '../lib/refs'
import { resolveFieldVariant, useFieldRow } from '../internal/field-group'
import { PresentOverlayPortal } from '../internal/portal'
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_PRESS, PICKER_QUIET, type FieldVariant } from '../lib/field'
import { FOCUS_FIELD } from '../lib/focus'
import { LIST_CARD, PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from '../lib/rows'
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
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

const POSITIONING = { placement: 'bottom-start', sameWidth: true, gutter: 4, overflowPadding: 8, strategy: 'fixed' } as const
const POSITIONING_SM = { placement: 'bottom-start', gutter: 4, overflowPadding: 8, strategy: 'fixed' } as const
function SearchableSelect<O extends ComboboxOption = ComboboxOption>({
  options, value, onValueChange, id, name, placeholder, searchLabel, emptyText, disabled = false, required = false,
  invalid = false, animated, className, size = 'default', variant, 'aria-label': label, 'aria-describedby': description, 'aria-invalid': ariaInvalid,
}: SearchableSelectProps<O>) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === 'inline'
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET : resolvedVariant === 'soft' ? FIELD_SOFT : FIELD_SURFACE
  const words = useWords()
  const generated = React.useId()
  const triggerId = id ?? `${generated}-trigger`
  const listId = `${generated}-list`
  const valueId = `${generated}-value`
  const popupLabelId = `${generated}-popup-label`
  const requiredId = `${generated}-required`
  const trigger = React.useRef<HTMLButtonElement>(null)
  /** True while a forward Tab moves focus through the trigger on its way to the next control. */
  const passing = React.useRef(false)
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
  const motion = useMotionAllowed(animated)
  const contentRefs = useMergedRef<HTMLDivElement>(content, useArrivalStagger(motion))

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
        data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
        aria-label={label ?? buttonText}
        aria-labelledby={label ? undefined : externalLabel}
        aria-describedby={describedBy || undefined}
        aria-invalid={invalid || ariaInvalid === true || ariaInvalid === 'true' || rejected || undefined}
        className={cn(
          'flex w-full min-w-0 items-center gap-2 pe-(--pad-xs) ps-(--pad-sm) touch-area',
          inlineRow ? 'justify-end text-end' : 'justify-between text-start',
          inlineRow && row?.quietGroup && 'pe-0',
          surface,
          PICKER_PRESS[resolvedVariant],
          FIELD_TEXT,
          resolvedVariant === 'outline' && FIELD_HOVER,
          FIELD_OFF,
          FOCUS_FIELD,
          'not-aria-invalid:data-[state=open]:border-ring',
          size === 'sm' ? cn(FIELD_HEIGHT_SM, 'w-auto') : FIELD_HEIGHT,
          className,
        )}
      >
        <span id={valueId} className={cn('truncate', !chosen && 'text-ink-mute')}>{buttonText}</span>
        {/* In a row whose `end` holds an accessory, that accessory stands where the chevron would. */}
        {inlineRow && row?.hasEnd ? null : <Icon name="chevronDown" aria-hidden="true" className="size-4 shrink-0 text-ink-mute" />}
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
        <ComboboxPrimitive.Positioner data-slot="searchable-select-positioner" className={PHONE_SHEET_POSITIONER}>
          <ComboboxPrimitive.Content
            ref={contentRefs}
            data-slot="searchable-select-content"
            data-anchor-side="bottom"
            data-surface-motion={motion ? 'popup' : undefined}
            data-picker-surface=""
            className={cn(
              LIST_CARD,
              size === 'sm' ? 'min-w-[min(var(--available-width,100%),max(var(--reference-width,0px),12rem))]' : 'w-(--reference-width)',
              'overflow-hidden rounded-lg',
              PHONE_SHEET_SURFACE,
              'max-md:pointer-coarse:gap-2 max-md:pointer-coarse:p-2',
            )}
            onKeyDown={(event) => {
              // The input handles choosing first. Even with nothing highlighted, Enter belongs to this popup.
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault()
              // Tab leaves the popup as it leaves a Select: the browser goes on from the trigger to the next control
              // (the popup is in a portal, so its own next stop would be the end of the page), and focus landing
              // outside closes the list. Closing it here instead would call focus back to the trigger a frame later.
              if (event.key === 'Tab' && !event.shiftKey) {
                passing.current = true
                trigger.current?.focus()
                passing.current = false
              }
              // Shift+Tab goes back to the trigger, which is not the stop before the portal: the search field's
              // blur then closes the list.
              if (event.key === 'Tab' && event.shiftKey) {
                event.preventDefault()
                trigger.current?.focus()
              }
            }}
          >
            <ComboboxPrimitive.Input asChild aria-label={search} aria-controls={listId} placeholder={search}>
              <Input
                variant="outline"
                data-slot="searchable-select-search"
                className="shrink-0"
                // The popup suppresses pointer focus on options. A tap inside text should place its caret.
                onPointerDown={(event) => event.stopPropagation()}
                onKeyDownCapture={(event) => {
                  // Keep native caret navigation in the editable search input.
                  if (event.key === 'Home' || event.key === 'End') event.stopPropagation()
                }}
                onBlur={(event) => {
                  // Shift+Tab stops on the trigger, so the list closes here. A forward Tab only passes through it.
                  if (event.relatedTarget !== trigger.current || passing.current) return
                  setOpen(false)
                  setQuery('')
                }}
              />
            </ComboboxPrimitive.Input>
            {/* Out of the Tab order: a scrolling box is a stop of its own in Chromium, and the search field moves through it. */}
            <ComboboxPrimitive.List id={listId} tabIndex={-1} className="min-h-0 overflow-y-auto overscroll-contain">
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
