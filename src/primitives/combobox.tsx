// Filterable single-choice combobox: the field shares Sigrid's input tokens (control height, l2 corners, field border)
// with a trailing chevron, and the popup list shares `Select`'s card (l2 corners, md elevation, 4px padding, 2px gap,
// control-height rows with 8px side padding and l1 corners). The row under the pointer or arrows gets the quiet fill;
// the chosen row carries a check in the ink.
// Behaviour: Ark UI's Combobox: typing filters, the arrows move, Enter chooses, Esc closes the list first (and only
// the list: a dialog, sheet or popover that holds the field stays, see `KeepsEscape`). The text must end as one of the
// options: on leaving, a text that is none goes back to the chosen one.
// Opening the list selects the chosen text, so what is typed searches instead of adding to a name.
// Ours: the options are filtered here by their label, ignoring case, unless the caller answers `onQuery` with a new
// list (people from a server); the list mounts in `OverlayPortal` so `@container` or scrolling sheets never clip or bury it. The list shares the popup transition.
import * as React from "react"
import { Combobox as ComboboxPrimitive, createListCollection, useComboboxContext } from "@ark-ui/react/combobox"
import { Check } from "../internal/chrome-glyphs"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { useMotionAllowed } from "../internal/motion"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"
import { PresentOverlayPortal } from "../internal/portal"
import { useWords } from "../words"
import { NO_OWN_LABEL } from "../internal/no-label"
import { FOCUS_FIELD } from "../lib/focus"
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET, type FieldVariant } from "../lib/field"
import { LIST_CARD, LIST_ROW } from "../lib/rows"

export type ComboboxOption = {
  value: string
  label: string
  /** A second line of muted text (a person's address under the name). */
  detail?: string | undefined
  disabled?: boolean | undefined
}

export type ComboboxProps<O extends ComboboxOption = ComboboxOption> = {
  /** The list enters with a movement, as a select's does. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  options: readonly O[]
  /** The chosen value, or null. */
  value: string | null
  onValueChange: (value: string | null) => void
  /**
   * The text being typed: with it the caller filters (and may fetch) and passes the new `options`; the list here is
   * then shown as given. Without it the options are filtered by their label.
   */
  onQuery?: ((text: string) => void) | undefined
  /** The id of the text box, for the field's `<label>`. */
  id?: string | undefined
  "aria-label"?: string | undefined
  "aria-describedby"?: string | undefined
  "aria-invalid"?: boolean | "true" | "false" | undefined
  placeholder?: string | undefined
  /** What the list says when nothing matches. Absent: the toolkit's words («No results»). */
  emptyText?: string | undefined
  /** The current query is still loading. While pending, earlier results cannot be selected. */
  loading?: boolean | undefined
  /** The text announced and displayed while loading. Absent: the toolkit's words. */
  loadingText?: string | undefined
  /** The current query failed. Pass its message, or `true` for the toolkit's words. */
  error?: boolean | string | undefined
  /** The name of the button that opens the list. Absent: the toolkit's words («Show the options»). */
  triggerLabel?: string | undefined
  disabled?: boolean | undefined
  invalid?: boolean | undefined
  required?: boolean | undefined
  className?: string | undefined
  /** Compact (`sm`, `--control-sm`) or default (`--control-md`) field height. */
  size?: "sm" | "default" | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

const POSITIONING = { placement: "bottom-start", sameWidth: true, gutter: 4, overflowPadding: 8, strategy: "fixed" } as const
const NO_OPTIONS: readonly never[] = []

/**
 * While the list is open, an Esc in the field closes the list, and nothing else: it is heard on `window` in the
 * capture phase and goes no further. A dialog, a sheet or a popover around the field hears Esc on `document` (Zag's
 * layers, in capture too), and the list's own layer is in place only a frame after the list opens: an Esc in that
 * frame closed the surface with the list. A sheet asked first (`closesOnEscape`, on `window` since it opened) still
 * answers first.
 */
function KeepsEscape({ root, content }: { root: React.RefObject<HTMLDivElement | null>; content: React.RefObject<HTMLDivElement | null> }) {
  const combobox = useComboboxContext()
  const latest = React.useRef(combobox)
  latest.current = combobox
  const open = combobox.open
  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return
      if (!(event.target instanceof Node) || (!root.current?.contains(event.target) && !content.current?.contains(event.target))) return
      event.preventDefault()
      event.stopPropagation()
      latest.current.setOpen(false)
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [open, root, content])
  return null
}

/** The text box. Ark gives back the chosen text on leaving an open list, not after Esc closed it. */
function BoxInput(props: React.ComponentProps<typeof ComboboxPrimitive.Input>) {
  const { open, inputValue, valueAsString, setInputValue } = useComboboxContext()
  return <ComboboxPrimitive.Input {...props} onBlur={() => { if (!open && inputValue !== valueAsString) setInputValue(valueAsString) }} />
}

/** An option row shared by the inline box and the searchable select. */
export function ComboboxOptionRow({ option, slot }: { option: ComboboxOption; slot: string }) {
  return (
    <ComboboxPrimitive.Item item={option} data-slot={slot} className={cn(LIST_ROW, "justify-between max-md:pointer-coarse:text-base")}>
      <span className="flex min-w-0 flex-col">
        <ComboboxPrimitive.ItemText title={option.label} className="truncate">{option.label}</ComboboxPrimitive.ItemText>
        {option.detail ? <span title={option.detail} className="truncate text-xs text-ink-mute">{option.detail}</span> : null}
      </span>
      <ComboboxPrimitive.ItemIndicator className="shrink-0 text-ink">
        <Check aria-hidden="true" className="size-4" />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  )
}

function Combobox<O extends ComboboxOption = ComboboxOption>({
  options,
  value,
  onValueChange,
  onQuery,
  id,
  placeholder,
  emptyText,
  loading = false,
  loadingText,
  error,
  triggerLabel,
  disabled,
  invalid: invalidProp = false,
  required,
  animated,
  className,
  size = "default",
  variant,
  ...aria
}: ComboboxProps<O>) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === "inline"
  const surface = resolvedVariant === "quiet" ? PICKER_QUIET : resolvedVariant === "soft" ? FIELD_SOFT : FIELD_SURFACE
  const words = useWords()
  // The list comes from the side of its field, as a select's and a menu's do.
  const root = React.useRef<HTMLDivElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const motion = useMotionAllowed(animated)
  const invalid = invalidProp || aria["aria-invalid"] === true || aria["aria-invalid"] === "true"
  const [open, setOpen] = React.useState(false)
  // What was typed since the list opened: empty again when it closes, so the next opening shows every option.
  const [query, setQuery] = React.useState("")
  const shown = React.useMemo(() => {
    const text = query.trim().toLowerCase()
    if (onQuery || text === "") return options
    return options.filter((o) => o.label.toLowerCase().includes(text))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `onQuery` matters only as present or absent
  }, [options, query, onQuery !== undefined])
  const errorMessage = error === true ? words.combobox.error : error || undefined
  const available = loading || errorMessage ? NO_OPTIONS : shown
  const message = loading ? loadingText ?? words.combobox.loading : errorMessage ?? (shown.length === 0 ? emptyText ?? words.combobox.empty : undefined)
  const collection = React.useMemo(
    () => createListCollection<O>({ items: [...available], itemToValue: (o) => o.value, itemToString: (o) => o.label, isItemDisabled: (o) => o.disabled === true }),
    [available],
  )
  // The list has the name of its box: the caller's, or the visible label's of the field around it.
  const generated = React.useId()
  const [labelId, setLabelId] = React.useState<string>()
  React.useLayoutEffect(() => {
    if (!open) return
    const label = root.current?.querySelector("input")?.labels?.[0]
    if (label && !label.id) label.id = `${generated}-label`
    setLabelId(label?.id)
  }, [open, generated])
  // Ark puts the caret at the end of the chosen label in the frame after the list opens, from a layout effect: this frame
  // is asked for later, so it comes after. A text that changed meanwhile is being typed.
  const typed = React.useRef(false)
  React.useEffect(() => {
    const input = root.current?.querySelector("input")
    const text = input?.value
    if (!open || typed.current || !input || !text) return
    const frame = requestAnimationFrame(() => {
      if (input.ownerDocument.activeElement === input && input.value === text) input.select()
    })
    return () => cancelAnimationFrame(frame)
  }, [open])
  const ids = React.useMemo(() => (id ? { input: id } : undefined), [id])
  const chosen = React.useMemo(() => (value === null ? [] : [value]), [value])
  return (
    <ComboboxPrimitive.Root<O>
      ref={root}
      data-slot="combobox"
      collection={collection}
      highlightedValue={available.length === 0 ? null : undefined}
      value={chosen}
      onValueChange={(details) => {
        const next = details.value[0] ?? null
        if (next !== value) onValueChange(next)
      }}
      onInputValueChange={(details) => {
        // Ark writes the chosen label into the box too: that is not a search.
        if (details.reason !== "input-change") return
        setQuery(details.inputValue)
        onQuery?.(details.inputValue)
      }}
      onOpenChange={(details) => {
        setOpen(details.open)
        typed.current = details.reason === "input-change"
        if (details.open) return
        setQuery("")
        onQuery?.("")
      }}
      inputBehavior="autohighlight"
      openOnClick
      positioning={POSITIONING}
      lazyMount
      unmountOnExit
      {...(ids ? { ids } : {})}
      {...(placeholder !== undefined ? { placeholder } : {})}
      {...(disabled !== undefined ? { disabled } : {})}
      {...(required !== undefined ? { required } : {})}
      invalid={invalid}
      className={cn("flex w-full min-w-0 flex-col", className)}
    >
      <KeepsEscape root={root} content={contentRef} />
      <div role="status" className="sr-only">{open ? message : undefined}</div>
      <ComboboxPrimitive.Control data-slot="combobox-control" className="relative">
        <BoxInput
          data-slot="combobox-input"
          data-variant={resolvedVariant !== "outline" ? resolvedVariant : undefined}
          aria-label={aria["aria-label"]}
          aria-describedby={aria["aria-describedby"]}
          // `Input`'s field (`lib/field.ts`), with room at its end for the chevron. Ark puts `aria-invalid` on the box.
          className={cn(
            surface,
            size === "sm" ? FIELD_HEIGHT_SM : FIELD_HEIGHT,
            size === "sm"
              ? "w-full min-w-0 truncate py-1 pe-(--control-sm) ps-(--pad-sm) pointer-coarse:pe-11"
              : "w-full min-w-0 truncate py-1 pe-(--control-md) ps-(--pad-sm) pointer-coarse:pe-11",
            inlineRow && "text-end",
            FIELD_TEXT,
            FIELD_OFF,
            FOCUS_FIELD,
            resolvedVariant === "outline" && FIELD_HOVER,
          )}
        />
        <ComboboxPrimitive.Trigger
          data-slot="combobox-trigger"
          aria-label={triggerLabel ?? words.combobox.trigger}
          // Out of the Tab order: the box opens the list with the arrows, and this button is for the pointer.
          tabIndex={-1}
          className={cn(
            "absolute inset-y-0 end-0 flex items-center justify-center rounded-e-md text-ink-mute hover:text-ink active:bg-ink/6 active:text-ink disabled:pointer-events-none disabled:opacity-50",
            size === "sm" ? "w-(--control-sm) pointer-coarse:w-11" : "w-(--control-md) pointer-coarse:w-11",
          )}
        >
          <Icon name="chevronDown" className="size-4" />
        </ComboboxPrimitive.Trigger>
      </ComboboxPrimitive.Control>
      <PresentOverlayPortal>
        <ComboboxPrimitive.Positioner>
          <ComboboxPrimitive.Content
            ref={contentRef}
            data-slot="combobox-content"
            data-anchor-side="bottom"
            data-surface-motion={motion ? "popup" : undefined}
            data-picker-surface=""
            aria-busy={loading || undefined}
            aria-label={aria["aria-label"]}
            aria-labelledby={aria["aria-label"] === undefined ? labelId ?? NO_OWN_LABEL : NO_OWN_LABEL}
            className={LIST_CARD}
          >
            {message !== undefined ? (
              <ComboboxPrimitive.Empty aria-hidden="true" data-slot="combobox-empty" className={cn("flex min-h-(--row-height) items-center px-2", !loading && errorMessage ? "text-destructive" : "text-ink-mute")}>
                {message}
              </ComboboxPrimitive.Empty>
            ) : null}
            {available.map((option) => <ComboboxOptionRow key={option.value} option={option} slot="combobox-item" />)}
          </ComboboxPrimitive.Content>
        </ComboboxPrimitive.Positioner>
      </PresentOverlayPortal>
    </ComboboxPrimitive.Root>
  )
}

// The labels field (`components/ChipsInput.tsx`) builds its list of suggestions on the same primitive: it takes it from
// here, so this is the one file that rests on Ark's Combobox.
export { Combobox, ComboboxPrimitive, createListCollection }
