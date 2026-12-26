// Multi-label input field on Ark UI's TagsInput (`@ark-ui/react/tags-input`): control-height field with l2 corners and
// side padding, 8px spacing between chips, and 28px chips with l1 corners and a 20px remove button.
// Ark gives: Enter and the comma that close a label, a pasted «a, b, c» split into labels, the text left in the box
// added when the field is left, the arrows that walk the chips from the box (Delete or Backspace removes the one
// reached), the remove button of each chip with its name, the announcements to screen readers, one Tab stop for the
// whole field. Ours: the chip is the neutral `Badge` with a dot in the color of its name (`tag-color.ts`, R10); the words are about
// «labels», in English; a label already there is not added again whatever its case; Backspace in the empty box removes
// the last label at once (Ark would first select it and remove it at the second press); a chip is not edited in place;
// a comma that arrives with other text in one go (an autocorrection, a keyboard's suggestion) closes the labels before
// it and leaves the rest in the box (Ark would add the text it had before that event).
// With `suggestions` the box is also a combobox (Ark UI's Combobox, on the same text box): while the user writes, the
// labels that match and are not in the field yet are listed under it; the arrows move, Enter or a click adds the one
// reached, Esc closes the list only. Any other text is still a label of its own (Enter, the comma, leaving the box).
// The suggestion list shares the anchored popup transition when enabled.
import { useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { ComboboxPrimitive as Combobox, createListCollection } from '../primitives/combobox'
import { FieldErrorContext } from './form-field'
import { TagsInput, useTagsInputContext, type TagsInputRootProps } from '@ark-ui/react/tags-input'
import { Icon } from '../icons'
import { Badge } from '../primitives/badge'
import { Tooltip } from '../primitives/tooltip'
import { cn } from '../lib/utils'
import { useMotionAllowed } from '../internal/motion'
import { resolveFieldVariant, useFieldRow } from '../internal/field-group'
import { PresentOverlayPortal } from '../internal/portal'
import { NO_OWN_LABEL } from '../internal/no-label'
import { useStagger } from '../internal/stagger'
import { FOCUS_RING, FOCUS_WITHIN_FIELD } from '../lib/focus'
import { FIELD_HOVER_DATA, FIELD_SOFT_DATA, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET_DATA, type FieldVariant } from '../lib/field'
import { LIST_CARD, LIST_ROW } from '../lib/rows'
import { TAG_PILL, tagColorAttrs } from '../internal/tag-color'
import { useWords, type Words } from '../words'

export type ChipsInputProps = {
  /** The id of the writing input, for the field's label. */
  id?: string | undefined
  'aria-label'?: string | undefined
  /** The ids of the helper or error texts that describe the field. */
  'aria-describedby'?: string | undefined
  /** The state of the whole field, independently of any invalid chip. */
  'aria-invalid'?: boolean | 'true' | 'false' | undefined
  /** A native form needs at least one committed chip before it can submit. */
  required?: boolean | undefined
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  /**
   * Labels to offer while the user writes (the ones used elsewhere, people from an address book). The ones already in
   * the field are left out. Filtered here by the text typed, ignoring case, unless `onQuery` is given.
   */
  suggestions?: readonly string[] | undefined
  /** The text being typed: with it the caller filters (and may fetch) and passes the new `suggestions`. */
  onQuery?: ((text: string) => void) | undefined
  /**
   * A click on the text box (or on the field's name) opens the list of suggestions before anything is typed, as a
   * select's does: for a short list people pick from (the labels of a workspace). Off by default: a long list (an
   * address book) waits for the first letters. Only with `suggestions`.
   */
  openOnClick?: boolean | undefined
  /** The name of the list of suggestions for screen readers. Absent: the toolkit's words («Suggestions»). */
  suggestionsLabel?: string | undefined
  /**
   * What a chip shows in place of its value (a person's name in place of the whole address). The value stays what the
   * caller holds and what a chip is told apart by; a suggestion shows the name and, after it, the value in the muted
   * ink, and is found by either.
   */
  display?: ((value: string) => string) | undefined
  /**
   * True for a value that is not valid (an address without its domain): its chip has the destructive border and text,
   * and screen readers hear so after its name; the chips that are not valid are also named in a line under the field
   * («“luca@example” is not valid.», in the toolkit's words), announced: in the error box of a `FormField` around it
   * (unless the caller gives that one an `error`), or in a line of its own. The field does not refuse the value: the
   * caller decides what to do with it.
   */
  invalid?: ((value: string) => boolean) | undefined
  /**
   * The characters that close a label, each one a single character. Default: the comma. Enter always closes one. A
   * separator typed, pasted or arriving with other text splits it the same way (`[',', ';', ' ']` for addresses).
   */
  separators?: readonly string[] | undefined
  /** The 8px dot in the colour of the label's name (R10), on by default. Off for chips that are not coloured labels (people, addresses). */
  dot?: boolean | undefined
  /** The list of suggestions enters with a movement, as a select's does. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

const COMMA = [','] as const
/** The separators as one pattern: any of the single characters given, the comma when none is usable. */
function separatorPattern(separators: readonly string[] = COMMA): RegExp {
  const chars = separators.filter((c) => [...c].length === 1)
  return new RegExp(`[${(chars.length ? chars : COMMA).map((c) => c.replace(/[\\\]\[^-]/g, '\\$&')).join('')}]`)
}

/** No spaces at the sides, no empties, no duplicates (ignoring case): the first one written stays. */
function clean(tags: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of tags) {
    const tag = raw.trim()
    if (!tag || seen.has(tag.toLowerCase())) continue
    seen.add(tag.toLowerCase())
    out.push(tag)
  }
  return out
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((tag, i) => tag === b[i])

/** What Ark's parts are called and what it announces, from the toolkit's words. */
function tagWords(words: Words, display?: (value: string) => string): NonNullable<TagsInputRootProps['translations']> {
  const w = words.labels
  // A chip is named by what it shows.
  const named = (say: (label: string) => string) => (value: string) => say(display?.(value) ?? value)
  return {
    deleteTagTriggerLabel: named(w.remove),
    tagAdded: named(w.added),
    tagsPasted: (tags) => w.pasted(tags.length),
    tagDeleted: named(w.removed),
    tagSelected: named(w.selected),
    noTagsSelected: w.noneSelected,
    inputLabel: w.count,
    clearTriggerLabel: w.removeAll,
  }
}

/**
 * With suggestions the typed text is kept here, for both of Ark's machines: the box tells it when it changes the text itself.
 * `listed`: a suggestion is on the screen.
 */
type Typed = { set: (text: string) => void; close: () => void; listed: boolean }
type FieldState = Pick<ChipsInputProps, 'aria-label' | 'aria-describedby' | 'aria-invalid' | 'required'>

function Box({ value, onChange, typed, display, invalid, field, split, dot = true, animated, variant }: Pick<ChipsInputProps, 'value' | 'onChange' | 'display' | 'invalid' | 'dot' | 'animated' | 'variant'> & { field: FieldState; typed?: Typed | undefined; split: RegExp }) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === 'inline'
  const stackRow = row?.inRow === true && row.layout === 'stack'
  const fillRow = row?.inRow === true && row.layout === 'fill'
  const surface = resolvedVariant === 'quiet' ? PICKER_QUIET_DATA : resolvedVariant === 'soft' ? FIELD_SOFT_DATA : cn(FIELD_SURFACE, FIELD_HOVER_DATA)
  const tags = useTagsInputContext()
  const words = useWords().labels
  const removeName = words.remove
  const allowed = useMotionAllowed(animated)
  const [shown, setShown] = useState(false)
  const [control, setControl] = useState<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const needsTag = field.required === true && value.length === 0
  useLayoutEffect(() => {
    inputRef.current?.setCustomValidity(needsTag ? words.required : '')
  }, [needsTag, words.required])
  useStagger(control, allowed, '[data-slot="chip"]')
  useEffect(() => setShown(true), [])
  /** The last key was an Esc kept from the sheet. */
  const held = useRef(false)
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return
    const reached = value.some((tag, index) => tags.getItemState({ index, value: tag }).highlighted)
    // Esc with a chip reached goes back to the box (Ark, right after this handler): it stops here, so it does not also
    // close the sheet that holds the field. With no chip reached Esc is the sheet's, as in any other field; and so is
    // a second Esc in a row (after Delete Ark keeps the next chip reached, and its Esc does not let go of it).
    const again = held.current
    held.current = e.key === 'Escape' && reached
    if (held.current && !again) return e.stopPropagation()
    const box = e.currentTarget
    if (e.key === 'Enter' && box.value.trim() && !reached && !(typed?.listed && box.getAttribute('aria-activedescendant'))) {
      // Ark adds the label too, but empties the box only at the next frame, with the first letters of the next label.
      e.preventDefault()
      tags.addValue(box.value.trim())
      tags.setInputValue('')
      typed?.set('')
      typed?.close()
      box.value = ''
      return
    }
    if (e.key !== 'Backspace' || e.currentTarget.value !== '' || value.length === 0) return
    // A chip reached with the arrows is Ark's to remove; otherwise the last label goes, at the first press.
    if (reached) return
    e.preventDefault()
    onChange(value.slice(0, -1))
  }
  const onInput = (e: FormEvent<HTMLInputElement>) => {
    const text = e.currentTarget.value
    // A pasted list is Ark's (`addOnPaste`).
    if ((e.nativeEvent as InputEvent).inputType === 'insertFromPaste' || !split.test(text)) return
    const parts = text.split(split)
    const rest = parts.pop() ?? ''
    // Before Ark reads the box (its handler comes after this one): what it finds is the text still being written.
    const box = e.currentTarget
    box.value = rest
    const next = clean([...value, ...parts])
    if (!same(next, value)) onChange(next)
    // After this event has been handled (the combobox writes the text it read into the shared state). What was typed in
    // the meantime stays: writing `rest` back would erase the first letters of the next label.
    if (typed) setTimeout(() => {
      const now = box.value
      const left = now.startsWith(text) ? rest + now.slice(text.length) : now.startsWith(rest) ? now : rest
      typed.set(left)
      box.value = left
    })
  }
  // The text written and left in the box becomes a label when the focus goes elsewhere (Tab, a click on a button or on the
  // page): Ark does it only for the focus or the press it hears outside, and not at all under the combobox. A press on a
  // suggestion keeps the focus in the box, and one that lands on the list is not leaving.
  const onBlur = (e: FocusEvent<HTMLInputElement>) => {
    if ((e.relatedTarget as Element | null)?.closest?.('[data-slot="chips-suggestions"]')) return
    const text = e.currentTarget.value.trim()
    if (!text) return
    const next = clean([...value, ...text.split(split)])
    if (!same(next, value)) onChange(next)
    // Ark's text and the box's own: the first is what Enter and the list read, the second what is on the screen.
    tags.setInputValue('')
    e.currentTarget.value = ''
  }
  const input = (
    <TagsInput.Input
      ref={inputRef}
      aria-label={field['aria-label']}
      aria-describedby={field['aria-describedby']}
      aria-required={field.required || undefined}
      required={needsTag || undefined}
      onKeyDown={onKeyDown}
      onInput={onInput}
      onBlur={onBlur}
      // Beside its name (an inline row) the box is as wide as what it holds, its text or its placeholder, and is read from
      // the end, packed with the chips at the row's end as a field's value is; under or beside a name read from the start
      // (stack, fill) it takes the rest of the line.
      className={cn('min-w-12 bg-transparent px-1 py-0.5 outline-none', inlineRow ? 'field-sizing-content flex-initial text-end' : 'flex-1', FIELD_TEXT)}
    />
  )
  return (
    <TagsInput.Control
      ref={setControl}
      data-slot="chips-control"
      data-variant={resolvedVariant !== 'outline' ? resolvedVariant : undefined}
      data-entering={(allowed && shown) || undefined}
      className={cn(
        surface,
        // design-check-ignore-next-line dimension-value: vertical padding centers a row of 28px chips (less where the control is under 32px) inside --control-md with 1px top/bottom borders (30px occupied)
        'flex min-h-(--control-md) w-full flex-wrap items-center gap-2 px-2 py-[calc((var(--control-md)_-_30px)/2)] pointer-coarse:min-h-11 pointer-coarse:py-2',
        stackRow && (row?.quietGroup ? 'px-0' : 'px-2'),
        // Beside its name the text typed starts where the text of the fields above and below it does: their side padding, less the 4px the text box has of its own.
        // design-check-ignore-next-line dimension-value: the field padding (`--pad-sm`) less the inner text box's own 4px
        fillRow && 'ps-[calc(var(--pad-sm)_-_0.25rem)]',
        // Beside its name the chips and the box sit at the row's end, and the text ends where an Input's text does in the
        // rows above and below it: the field padding, less the 4px the text box has of its own.
        inlineRow && 'justify-end',
        // design-check-ignore-next-line dimension-value: the field padding (`--pad-sm`) less the inner text box's own 4px
        inlineRow && 'pe-[calc(var(--pad-sm)_-_0.25rem)]',
        FOCUS_WITHIN_FIELD,
      )}
    >
      {value.map((tag, index) => {
        const name = display?.(tag) ?? tag
        const wrong = invalid?.(tag) === true
        return (
        // A chip is never wider than the field: a long one (an address beside a row's «Cc») shrinks and cuts its name,
        // whole under the pointer and in the name of its remove button.
        <TagsInput.Item key={tag} index={index} value={tag} className="inline-flex min-w-0 max-w-full">
          <TagsInput.ItemPreview asChild>
            <Badge
              variant="secondary"
              data-slot="chip"
              data-invalid={wrong || undefined}
              {...tagColorAttrs(tag)}
              // A neutral chip with an 8px dot in the label's colour (R10: data colours as dots, never as a filled
              // block). The chip reached with the arrows from the box: the focus ring, since focus itself stays in the box.
              // A value that is not valid: the destructive border and text on its soft fill, said in words too (below).
              className={cn(
                TAG_PILL,
                // design-check-ignore-next-line dimension-value: 28px, or the control less its border and 1px on each side where the control is lower (Margin's 26px)
                'h-[min(1.75rem,calc(var(--control-md)_-_0.25rem))] min-w-0 max-w-full shrink gap-2 overflow-visible rounded-sm pe-1 text-xs pointer-coarse:min-h-9 data-highlighted:outline-solid data-highlighted:outline-2 data-highlighted:outline-offset-2 data-highlighted:outline-ring',
                wrong ? 'border-destructive bg-destructive-soft text-destructive' : 'bg-ink/6 text-ink',
              )}
            >
              {dot ? <span aria-hidden="true" data-slot="chip-dot" data-color-sample="" className="size-2 shrink-0 rounded-full bg-(--tag-ink)" /> : null}
              <TagsInput.ItemText data-slot="chip-text" title={name} className="min-w-0 truncate">{name}</TagsInput.ItemText>
              {wrong ? <span className="sr-only">, {words.invalid}</span> : null}
              <Tooltip label={removeName(name)}>
                <TagsInput.ItemDeleteTrigger className={cn("relative flex size-5 shrink-0 items-center justify-center rounded-sm text-ink-mute after:absolute after:-inset-1 after:content-[''] pointer-coarse:after:-inset-3 hover:bg-ink/9 hover:text-ink active:bg-ink/14 active:text-ink", FOCUS_RING)}>
                  <Icon name="close" className="size-3.5" />
                </TagsInput.ItemDeleteTrigger>
              </Tooltip>
            </Badge>
          </TagsInput.ItemPreview>
        </TagsInput.Item>
        )
      })}
      {/* Ark holds the list open while nothing matches (see its `Content`): the box must not say so, to a screen reader or to
          the arrows, which do not walk the chips from the box of an open list. */}
      {typed ? <Combobox.Input asChild aria-expanded={typed.listed}>{input}</Combobox.Input> : input}
    </TagsInput.Control>
  )
}

/**
 * A list of labels as chips with an input: add with Enter or comma (also by pasting «a, b, c» or by leaving the
 * input), remove with the chip's button, and with Backspace on an empty input the last one is removed. In an inline
 * `FieldRow` the chips and the input sit at the row's end, as a picker's value does; in a `stack` or `fill` row they
 * are read from the start.
 */
export function ChipsInput({ id: givenId, value, onChange, placeholder, suggestions, onQuery, openOnClick, suggestionsLabel, display, invalid, separators, dot, animated, variant, ...given }: ChipsInputProps) {
  const generatedId = useId()
  const id = givenId ?? generatedId
  const ids = useMemo(() => ({ input: id }), [id])
  const fieldInvalid = given['aria-invalid'] === true || given['aria-invalid'] === 'true'
  const words = useWords()
  const translations = useMemo(() => tagWords(words, display), [words, display])
  const separatorsKey = separators?.join('\n')
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the content, not on the array's identity
  const split = useMemo(() => separatorPattern(separators), [separatorsKey])
  // The chips that are not valid are named in words under the field, not by their colour alone: in the error box of
  // the `FormField` around it, when there is one (the caller's own `error` goes first), or in a line of its own.
  const report = useContext(FieldErrorContext)
  const wrong = invalid ? value.filter((tag) => invalid(tag)).map((tag) => display?.(tag) ?? tag) : []
  const note = wrong.length > 0 ? words.labels.invalidNamed(wrong) : null
  // Before the first paint, so a field mounted with a chip that is not valid shows its error from the start.
  useLayoutEffect(() => {
    report?.(note)
  }, [report, note])
  useLayoutEffect(() => () => report?.(null), [report])
  const noteId = `${id}-invalid`
  const ownNote = report === null && note !== null ? note : null
  const field: FieldState = ownNote ? { ...given, 'aria-describedby': [given['aria-describedby'], noteId].filter(Boolean).join(' ') } : given
  const noteLine = ownNote ? (
    <p id={noteId} data-slot="chips-invalid" role="alert" className="mt-2 rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">
      {ownNote}
    </p>
  ) : null
  if (suggestions !== undefined) return <SuggestingChips id={id} value={value} onChange={onChange} placeholder={placeholder} suggestions={suggestions} onQuery={onQuery} openOnClick={openOnClick} suggestionsLabel={suggestionsLabel} display={display} invalid={invalid} field={field} fieldInvalid={fieldInvalid} dot={dot} animated={animated} variant={variant} split={split} note={noteLine} />
  return (
    <TagsInput.Root
      ids={ids}
      value={value}
      onValueChange={(details) => {
        const next = clean(details.value)
        if (!same(next, value)) onChange(next)
      }}
      editable={false}
      addOnPaste
      invalid={fieldInvalid}
      delimiter={split}
      translations={translations}
      {...(placeholder === undefined ? {} : { placeholder })}
      className="min-w-0"
    >
      <Box value={value} onChange={onChange} display={display} invalid={invalid} field={field} dot={dot} split={split} animated={animated} variant={variant} />
      {noteLine}
    </TagsInput.Root>
  )
}

const POSITIONING = { placement: 'bottom-start', sameWidth: true, gutter: 4, overflowPadding: 8, strategy: 'fixed' } as const

/** The labels field with a list of suggestions under it: the two Ark machines share the text box and what is typed. */
function SuggestingChips({ id, value, onChange, placeholder, suggestions, onQuery, openOnClick = false, suggestionsLabel, display, invalid, field, fieldInvalid, dot, split, animated, variant, note }: Omit<ChipsInputProps, keyof FieldState | 'id' | 'placeholder' | 'suggestions' | 'separators'> & { id: string; placeholder: string | undefined; suggestions: readonly string[]; field: FieldState; fieldInvalid: boolean; split: RegExp; note: ReactNode }) {
  // The list comes from the side of the field it is under, as a select's and a menu's do.
  const motion = useMotionAllowed(animated)
  const ids = useMemo(() => ({ input: id }), [id])
  const words = useWords()
  const translations = useMemo(() => tagWords(words, display), [words, display])
  const [pending, setPending] = useState('')
  const [open, setOpen] = useState(false)
  // Callers rebuild the lists on every render: the collection follows their content, so the list keeps the row
  // reached with the arrows while the form around it re-renders.
  const valueKey = value.join('\n')
  const suggestionsKey = suggestions.join('\n')
  const filtering = onQuery === undefined
  const items = useMemo(() => {
    const taken = new Set(value.map((tag) => tag.toLowerCase()))
    const text = pending.trim().toLowerCase()
    return clean([...suggestions])
      .map((tag) => ({ value: tag, label: display?.(tag) ?? tag }))
      // Found by the name shown or by the value under it.
      .filter((item) => !taken.has(item.value.toLowerCase()) && (!filtering || text === '' || item.value.toLowerCase().includes(text) || item.label.toLowerCase().includes(text)))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the content, not on the arrays' identity
  }, [valueKey, suggestionsKey, pending, filtering, display])
  const collection = useMemo(() => createListCollection({ items }), [items])
  // Both machines write the typed text; whichever does it first, the caller is asked once per change.
  const query = useRef(onQuery)
  query.current = onQuery
  useEffect(() => {
    query.current?.(pending)
  }, [pending])
  const listed = open && items.length > 0
  const typed = useMemo<Typed>(() => ({ set: setPending, close: () => setOpen(false), listed }), [listed])
  const add = (tags: string[]) => {
    const next = clean([...value, ...tags])
    if (!same(next, value)) onChange(next)
  }
  return (
    <Combobox.Root
      ids={ids}
      collection={collection}
      value={[]}
      onValueChange={(details) => {
        add(details.value)
        setPending('')
      }}
      inputValue={pending}
      onInputValueChange={(details) => setPending(details.inputValue)}
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      allowCustomValue
      invalid={fieldInvalid}
      selectionBehavior="clear"
      openOnClick={openOnClick}
      positioning={POSITIONING}
      lazyMount
      unmountOnExit
      className="min-w-0"
    >
      <TagsInput.Root
        ids={ids}
        value={value}
        onValueChange={(details) => {
          const next = clean(details.value)
          if (!same(next, value)) onChange(next)
        }}
        inputValue={pending}
        onInputValueChange={(details) => setPending(details.inputValue)}
        editable={false}
        addOnPaste
        invalid={fieldInvalid}
        delimiter={split}
        onInteractOutside={(event) => {
          // Clicking a portaled suggestion keeps focus in the input; do not let TagsInput drop to idle and ignore subsequent Enter keys.
          if ((event.detail.target as Element | null)?.closest?.('[data-slot="chips-suggestions"]')) event.preventDefault()
        }}
        translations={translations}
        {...(placeholder === undefined ? {} : { placeholder })}
        className="min-w-0"
      >
        <Combobox.Control>
          <Box value={value} onChange={onChange} typed={typed} display={display} invalid={invalid} field={field} dot={dot} split={split} animated={animated} variant={variant} />
        </Combobox.Control>
        {note}
      </TagsInput.Root>
      {/* The list exists whenever Ark has it open, hidden while nothing matches: Ark attaches its Esc and its
          outside-press handling when it opens. Not in a portal: it stays inside the sheet that holds the field. */}
      {/* Always given to Ark, which draws it only while open (`lazyMount`, `unmountOnExit`) and keeps it until it has
          left (theme.css): a list taken out here at once could not be seen closing. */}
      <PresentOverlayPortal>
        <Combobox.Positioner>
          <Combobox.Content
            data-slot="chips-suggestions"
            data-anchor-side="bottom"
            data-surface-motion={motion ? 'popup' : undefined}
            data-picker-surface=""
            aria-labelledby={NO_OWN_LABEL}
            aria-label={suggestionsLabel ?? words.labels.suggestions}
            hidden={items.length === 0}
            // Esc closes the list (Ark hears it first): it must not go on to the sheet that holds the field.
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.stopPropagation()
            }}
            className={LIST_CARD}
          >
            {items.map((item) => (
              <Combobox.Item key={item.value} item={item} data-slot="chips-suggestion" className={LIST_ROW}>
                <Combobox.ItemText title={item.label} className="truncate">{item.label}</Combobox.ItemText>
                {/* The value under a name: after it, in the muted ink. */}
                {item.label === item.value ? null : (
                  <span data-slot="chips-suggestion-value" title={item.value} className="truncate text-ink-mute">
                    {item.value}
                  </span>
                )}
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Positioner>
      </PresentOverlayPortal>
    </Combobox.Root>
  )
}
