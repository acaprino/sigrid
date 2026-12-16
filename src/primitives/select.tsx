// Park UI (MIT) select 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/select.ts)
// From Park's `select` recipe comes the form: its outline variant at the md size for the button (40px, l2 corners, 12px
// of side padding, a border and no fill, as the fields; 36px at `size="sm"`; R4: a border, never a shadow too; open, the
// border is the ink), and its list (l2 corners, md elevation in place
// of a border, 4px of padding, items 40px tall with l1 corners and a quiet fill on the highlighted one). The text is
// 14px, not Park's 16px (the type scale of the app). The button's border stays `border-input` (3:1, WCAG 1.4.11):
// Park's outline border is lighter.
// Behaviour: Ark UI's Select (`@ark-ui/react/select`: Root, Control, Trigger, Indicator, Positioner, Content,
// ItemGroup, ItemGroupLabel, Item, ItemText, ItemIndicator) for keyboard (arrows, type-ahead, Enter, Esc), ARIA roles
// and portaled positioning. The list uses the shared Motion entrance from the trigger, and in Rich its choices arrive
// one after the other (`popup-items`). Tab in the open list does what
// it does in a WAI-ARIA select-only combobox: it takes the highlighted option, closes the list and goes on to the
// next stop after the button (Shift+Tab, to the one before it).
// States from Park's recipe (the owner's decision of 2026-11-20): `disabled` is the toolkit's disabled look (half
// opacity, no pointer, out of the Tab order), `invalid` sets `aria-invalid` and turns the 3:1 control border into the
// destructive colour, also while the list is open (Park's `_invalid`).
// A value that is not among the options leaves the button empty (like `<option hidden>`) and cannot be chosen.
import * as React from "react"
import { Select as SelectPrimitive, createListCollection, type UseSelectContext } from "@ark-ui/react/select"
import { ChevronDown } from "../internal/chrome-glyphs"
import { Icon } from "../icons"
import { Badge } from "./badge"
import { cn } from "../lib/utils"
import { GROUP_LABEL, LIST_CARD, LIST_ROW, PHONE_SHEET_POSITIONER, PHONE_SHEET_SURFACE } from "../lib/rows"
import { FOCUS_FIELD } from "../lib/focus"
import { FIELD_HEIGHT, FIELD_HEIGHT_SM, FIELD_HOVER, FIELD_OFF_NOW, FIELD_SOFT, FIELD_SURFACE, FIELD_TEXT, PICKER_QUIET, type FieldVariant } from "../lib/field"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"
import { PresentOverlayPortal } from "../internal/portal"
import { useMotionAllowed } from "../internal/motion"
import { useArrivalStagger } from "../internal/stagger"
import { useMergedRef } from "../lib/refs"

/**
 * An option: a value and its label, with an optional quiet `description` shown under the label in the open list or card
 * grid. An app can add its own fields (`O extends SelectOption`) and draw them before the label with `renderMark` (a
 * coloured shape, for example) or above the label as a visual preview card with `renderPreview`: the mark or preview
 * is the app's, the list is the toolkit's. `style` is put on the label (a font shown in its own face, for example).
 */
export type SelectOption = {
  value: string
  label: string
  /** Optional short secondary line shown under `label` inside the open list or card grid. */
  description?: string | undefined
  /** Short, distinct labels shown as badges in the open list or card grid. The trigger keeps just the name and mark. */
  tags?: readonly string[] | undefined
  style?: React.CSSProperties | undefined
}
export type SelectGroup<O extends SelectOption = SelectOption> = { label: string; options: readonly O[] }

export type SelectProps<O extends SelectOption = SelectOption> = {
  options: readonly O[]
  animated?: boolean | undefined
  value: string
  onValueChange: (value: string) => void
  id?: string
  "aria-label"?: string
  /** The ids of the texts that describe the select (a `FormField`'s helper or error). */
  "aria-describedby"?: string | undefined
  /** As `invalid`: what a `FormField` with an error passes to its control. */
  "aria-invalid"?: boolean | "true" | "false" | undefined
  className?: string
  size?: "sm" | "default"
  /** Grouped options, with a non-selectable heading (Ark UI's `Select.ItemGroup`), after `options`. */
  groups?: readonly SelectGroup<O>[] | undefined
  /** The button text when the value is not among the options (default: empty, as before). */
  placeholder?: string | undefined
  /** The mark drawn before an option's label in the button and list (`aria-hidden`), or null for none. Absent: no mark. */
  renderMark?: ((option: O) => React.ReactNode) | undefined
  /**
   * Visual preview drawn above each option's label inside the open popup, turning the list into a 2-column card grid
   * (`data-layout="cards"`) while keeping the closed trigger compact. The preview box is decorative (`aria-hidden`,
   * `inert`, `data-primary-free`, `data-surface-free`). Absent: standard list rows.
   */
  renderPreview?: ((option: O) => React.ReactNode) | undefined
  /** The value cannot be changed: half opacity, no pointer, not reachable with Tab. */
  disabled?: boolean | undefined
  /** The selected value is submitted under this name in a native form. */
  name?: string | undefined
  /** A value must be chosen before a native form can submit. */
  required?: boolean | undefined
  /** The value is not accepted: `aria-invalid` and the control border in the destructive colour. */
  invalid?: boolean | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
  /**
   * The side on which a `quiet` select stands on the line of what is around it, as `Button`'s `edge`: the button moves
   * out by its padding and its transparent border there, so a quiet select that opens a page's or a sheet's header
   * starts where the title and the rows under it do (its chevron, at the end, ends where they end), and its fill under
   * the pointer reaches past that line. A select with a border or a fill keeps its box on the line: ignored there.
   */
  edge?: "start" | "end" | "both" | undefined
}

/** The row of every list (`LIST_ROW`), with room at its end for the check of the chosen one. */
const ITEM_CLASS = cn(LIST_ROW, "pe-8 max-md:pointer-coarse:text-base data-highlighted:outline-solid data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ring")
const CARD_ITEM_CLASS =
  "group relative flex min-w-0 cursor-default flex-col overflow-hidden rounded-md border border-line bg-popover text-start text-sm text-ink select-none outline-hidden [[data-motion]_&]:motion-safe:transition-[border-color] [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move) data-highlighted:border-ring data-highlighted:outline-solid data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ring data-[state=checked]:border-accent-mark data-[disabled]:pointer-events-none data-[disabled]:opacity-50 pointer-coarse:min-h-11"
const CARD_GRID_ONE = "grid grid-cols-1 gap-2"
const CARD_GRID_TWO = "grid grid-cols-1 @xs:grid-cols-2 gap-2"

const POSITIONING = { placement: "bottom-start", gutter: 4, overflowPadding: 8 } as const

/**
 * Tab in the open list (a WAI-ARIA select-only combobox): the highlighted option is chosen and the focus goes back to
 * the button, from where the key goes on as Tab does, to the next stop (or the one before, with Shift). Zag keeps Tab
 * inside the list, so the key is not passed on to it. The focus leaving for the next stop closes the list (Zag's
 * focus outside), which leaves the focus there.
 */
function tabOut(event: React.KeyboardEvent<HTMLDivElement>, api: UseSelectContext<unknown>, trigger: HTMLButtonElement | null) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || !trigger) return
  const highlighted = api.highlightedValue
  if (highlighted !== null && !api.value.includes(highlighted)) api.setValue([highlighted])
  event.stopPropagation()
  trigger.focus({ preventScroll: true })
  // On a touch device Zag does not hear the focus leave (it listens for no focus outside there), so the list and its
  // veil would stay open: once the key has taken the focus to the next stop, the list is closed here, and the focus
  // Zag gives back to the button on closing goes on to where the key took it.
  const doc = trigger.ownerDocument
  if ((doc.defaultView?.navigator.maxTouchPoints ?? 0) === 0) return
  const content = event.currentTarget
  const landed = (next: FocusEvent) => {
    doc.removeEventListener("focusin", landed, true)
    const target = next.target
    if (!(target instanceof HTMLElement) || target === trigger || content.contains(target)) return
    api.setOpen(false)
    const win = doc.defaultView ?? window
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => {
      if (doc.activeElement === trigger && target.isConnected) target.focus({ preventScroll: true })
    }))
  }
  doc.addEventListener("focusin", landed, true)
  // The key took the focus nowhere (the last stop of the page): the listener does not wait for a later focus.
  doc.defaultView?.setTimeout(() => doc.removeEventListener("focusin", landed, true), 0)
}

function OptionItem<O extends SelectOption>({
  o,
  renderMark,
  renderPreview,
}: {
  o: O
  renderMark?: ((option: O) => React.ReactNode) | undefined
  renderPreview?: ((option: O) => React.ReactNode) | undefined
}) {
  const tags = o.tags?.length ? (
    <span className={cn("flex min-w-0 flex-wrap gap-1", renderPreview ? "mt-1" : "ms-auto justify-end")}>
      {o.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
    </span>
  ) : null
  if (renderPreview) {
    return (
      <SelectPrimitive.Item item={o} data-slot="select-item" data-card="" className={CARD_ITEM_CLASS}>
        <div
          data-slot="select-item-preview"
          data-primary-free=""
          data-surface-free=""
          aria-hidden="true"
          inert
          className="flex min-h-16 w-full min-w-0 items-center justify-center overflow-hidden border-b border-line bg-paper p-2"
        >
          {renderPreview(o)}
        </div>
        <div className="flex min-w-0 flex-1 items-start gap-2 px-3 py-2 [[data-motion]_&]:motion-safe:transition-colors [[data-motion]_&]:motion-safe:duration-(--motion-t-colour) [[data-motion]_&]:motion-safe:ease-(--motion-ease-move) group-data-highlighted:bg-selected/60 group-data-highlighted:text-ink group-active:bg-selected group-active:text-selected-ink group-data-[state=checked]:bg-selected! group-data-[state=checked]:text-selected-ink!">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <SelectPrimitive.ItemText style={o.style} title={o.label} className="truncate text-xs leading-4 font-medium">
              {o.label}
            </SelectPrimitive.ItemText>
            {o.description ? (
              <span
                title={o.description}
                className="line-clamp-2 text-2xs leading-4 text-ink-mute group-active:text-selected-ink group-data-[state=checked]:text-selected-ink"
              >
                {o.description}
              </span>
            ) : null}
            {tags}
          </div>
          <SelectPrimitive.ItemIndicator className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
            <Icon name="check" className="size-3.5" />
          </SelectPrimitive.ItemIndicator>
        </div>
      </SelectPrimitive.Item>
    )
  }
  return (
    <SelectPrimitive.Item item={o} data-slot="select-item" className={cn(ITEM_CLASS, o.description && "h-auto py-2", tags && "flex-wrap")}>
      {renderMark ? renderMark(o) : null}
      {o.description ? (
        <span className="flex min-w-0 flex-1 flex-col">
          <SelectPrimitive.ItemText style={o.style} title={o.label} className="truncate">
            {o.label}
          </SelectPrimitive.ItemText>
          <span title={o.description} className="truncate text-2xs leading-4 text-ink-mute">{o.description}</span>
        </span>
      ) : (
        <SelectPrimitive.ItemText style={o.style} title={o.label} className="min-w-0 truncate">{o.label}</SelectPrimitive.ItemText>
      )}
      {tags}
      <SelectPrimitive.ItemIndicator className="absolute end-2 flex size-4 items-center justify-center">
        <Icon name="check" className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function Select<O extends SelectOption = SelectOption>({ options, value, onValueChange, id, className, size = "default", variant, edge, groups, placeholder, renderMark, renderPreview, disabled = false, name, required, invalid: invalidProp = false, animated, ...aria }: SelectProps<O>) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === "inline"
  const surface = resolvedVariant === "quiet" ? PICKER_QUIET : resolvedVariant === "soft" ? FIELD_SOFT : FIELD_SURFACE
  // `edge` is for a select with nothing drawn at rest: one with a border or a fill keeps its box on the line.
  const edgeOn = resolvedVariant === "quiet" ? edge : undefined
  const invalid = invalidProp || aria["aria-invalid"] === true || aria["aria-invalid"] === "true"
  const trigger = React.useRef<HTMLButtonElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const motion = useMotionAllowed(animated)
  const contentRefs = useMergedRef<HTMLDivElement>(contentRef, useArrivalStagger(motion))
  const all = React.useMemo(() => (groups ? [...options, ...groups.flatMap((g) => g.options)] : [...options]), [options, groups])
  const collection = React.useMemo(
    () => createListCollection<O>({ items: all, itemToValue: (o) => o.value, itemToString: (o) => o.label }),
    [all],
  )
  const chosen = React.useMemo(() => (all.some((o) => o.value === value) ? [value] : []), [all, value])
  const selectedOption = all.find((o) => o.value === value)
  const label = selectedOption?.label ?? placeholder ?? ""
  const ids = React.useMemo(() => (id ? { trigger: id } : undefined), [id])
  const nativeForm = name !== undefined || required === true

  // Without an internal `Select.Label`, wire an external `<label for={id}>` via `aria-labelledby` (buttons are not
  // native labelable controls) or remove Ark's dangling `aria-labelledby` so `aria-label` names trigger and listbox.
  // Also omit `aria-invalid="false"` when valid so callers checking attribute presence match native fields.
  React.useLayoutEffect(() => {
    const trig = trigger.current
    if (trig) {
      if (aria["aria-label"]) {
        trig.removeAttribute("aria-labelledby")
        contentRef.current?.removeAttribute("aria-labelledby")
      } else if (id) {
        const external = trig.ownerDocument.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`)
        if (external) {
          if (!external.id) external.id = `${id}-label`
          trig.setAttribute("aria-labelledby", external.id)
          contentRef.current?.setAttribute("aria-labelledby", external.id)
        } else {
          const cur = trig.getAttribute("aria-labelledby")
          if (cur && !trig.ownerDocument.getElementById(cur)) trig.removeAttribute("aria-labelledby")
        }
      }
      if (!invalid) trig.removeAttribute("aria-invalid")
    }
  })

  return (
    <SelectPrimitive.Root<O>
      className="max-w-full min-w-0"
      collection={collection}
      value={chosen}
      disabled={disabled}
      invalid={invalid || undefined}
      name={name}
      required={required}
      ids={ids}
      lazyMount
      unmountOnExit
      immediate
      positioning={POSITIONING}
      onValueChange={(details) => {
        const next = details.value[0] ?? (nativeForm ? "" : undefined)
        if (typeof next === "string" && next !== value) onValueChange(next)
      }}
    >
      <SelectPrimitive.Control className={size === "sm" ? "inline-flex min-w-0 max-w-full" : "w-full min-w-0"}>
        {nativeForm ? <SelectPrimitive.HiddenSelect /> : null}
        <SelectPrimitive.Trigger
          ref={trigger}
          tabIndex={disabled ? -1 : undefined}
          aria-label={aria["aria-label"]}
          aria-describedby={aria["aria-describedby"]}
          aria-invalid={invalid || undefined}
          data-slot="select-trigger"
          data-variant={resolvedVariant !== "outline" ? resolvedVariant : undefined}
          data-edge={edgeOn === "both" ? "start end" : edgeOn}
          // The field's surface, text, hover and invalid border (`lib/field.ts`); open, the border is the ink.
          className={cn(
            "flex w-full items-center min-w-0 gap-2 pe-(--pad-xs) ps-(--pad-sm) touch-area active:bg-ink/6",
            inlineRow ? "justify-end text-end" : "justify-between text-start",
            inlineRow && row?.quietGroup && "pe-0",
            // `edge`: out by the padding and the transparent border on that side, so the words (or the chevron) stand on the line.
            (edgeOn === "start" || edgeOn === "both") && "-ms-[calc(var(--pad-sm)_+_1px)]",
            (edgeOn === "end" || edgeOn === "both") && (inlineRow && row?.quietGroup ? "-me-px" : "-me-[calc(var(--pad-xs)_+_1px)]"),
            surface,
            FIELD_TEXT,
            resolvedVariant === "outline" && FIELD_HOVER,
            "not-aria-invalid:data-[state=open]:border-ring",
            disabled && FIELD_OFF_NOW,
            FOCUS_FIELD,
            size === "sm" ? cn(FIELD_HEIGHT_SM, "w-auto") : FIELD_HEIGHT,
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {renderMark && selectedOption ? renderMark(selectedOption) : null}
            {/* Nothing chosen: the placeholder in the muted ink of a field's placeholder, so it is not read as a value. */}
            <span data-slot="select-value" style={selectedOption?.style} className={cn("truncate", !selectedOption && "text-muted-foreground")}>
              {label}
            </span>
          </span>
          {/* In a row whose `end` holds an accessory, that accessory stands where the chevron would. */}
          {inlineRow && row?.hasEnd ? null : (
            <SelectPrimitive.Indicator className="shrink-0 text-ink-mute" aria-hidden>
              <ChevronDown className="size-4" />
            </SelectPrimitive.Indicator>
          )}
        </SelectPrimitive.Trigger>
      </SelectPrimitive.Control>
      <PresentOverlayPortal>
        <SelectPrimitive.Positioner data-slot="select-positioner" className={cn("outline-none", PHONE_SHEET_POSITIONER)}>
          <SelectPrimitive.Context>
            {(api) => (
              <SelectPrimitive.Content
                ref={contentRefs}
                data-slot="select-content"
                data-picker-surface=""
                data-surface-motion={motion ? "popup" : undefined}
                data-anchor-side={motion ? "bottom" : undefined}
                data-layout={renderPreview ? "cards" : undefined}
                inert={!api.open || undefined}
                aria-label={aria["aria-label"]}
                onKeyDownCapture={(event) => tabOut(event, api, trigger.current)}
                className={cn(
                  LIST_CARD,
                  (renderPreview || all.some((option) => option.tags?.length)) && "max-h-[min(--spacing(96),var(--available-height,--spacing(96)))]",
                  renderPreview
                    ? "@container overflow-x-hidden p-2 w-[min(var(--available-width,26rem),26rem)] max-w-[min(var(--available-width,100%),30rem)]"
                    : "min-w-[min(var(--available-width,100%),max(var(--reference-width,0px),10rem))]",
                  PHONE_SHEET_SURFACE,
                  "max-md:pointer-coarse:p-2",
                )}
              >
                {renderPreview ? (
                  options.length ? (
                    <div className={options.length === 1 ? CARD_GRID_ONE : CARD_GRID_TWO}>
                      {options.map((o) => (
                        <OptionItem key={o.value} o={o} renderMark={renderMark} renderPreview={renderPreview} />
                      ))}
                    </div>
                  ) : null
                ) : (
                  options.map((o) => <OptionItem key={o.value} o={o} renderMark={renderMark} />)
                )}
                {groups?.map((g) =>
                  g.options.length ? (
                    <SelectPrimitive.ItemGroup key={g.label} data-slot="select-group" className={renderPreview ? "mt-2 first:mt-0" : "mt-1 first:mt-0"}>
                      <SelectPrimitive.ItemGroupLabel data-slot="select-group-label" className={cn("flex h-(--row-height) items-center text-ink-mute", renderPreview ? "px-0" : "px-2", GROUP_LABEL)}>
                        {g.label}
                      </SelectPrimitive.ItemGroupLabel>
                      {renderPreview ? (
                        <div className={g.options.length === 1 ? CARD_GRID_ONE : CARD_GRID_TWO}>
                          {g.options.map((o) => (
                            <OptionItem key={o.value} o={o} renderMark={renderMark} renderPreview={renderPreview} />
                          ))}
                        </div>
                      ) : (
                        g.options.map((o) => <OptionItem key={o.value} o={o} renderMark={renderMark} />)
                      )}
                    </SelectPrimitive.ItemGroup>
                  ) : null,
                )}
              </SelectPrimitive.Content>
            )}
          </SelectPrimitive.Context>
        </SelectPrimitive.Positioner>
      </PresentOverlayPortal>
    </SelectPrimitive.Root>
  )
}

export { Select }
