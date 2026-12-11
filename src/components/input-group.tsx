// A one-line field with fixed parts inside it, before or after the text: words that are always there («https://»,
// «.com», a unit), an icon, or a small button that acts on what is written (copy it, show it, empty it). The whole is
// one field: one border, one height and one focus ring, around the parts and the text together (R4: no border inside
// a border). It takes the props of `Input` and has its look, so a `FormField` wires it as it wires an `Input`:
// the `id`, the note and the invalid state go to the `<input>`. A press on a part that is not a button puts the
// caret in the field, as a press on the field would.
// A choice among a few words inside the field (search in «Name» or in «Content») is `InputGroupPills`: the toolkit's
// `ToggleGroup` at the size of the group's buttons, with round ends. The parts of a side can also be given as a list
// of data (`InputGroupPart`), for a field whose buttons come from the app's state: the group draws a button for each
// entry with a `label`, and a track of pills for each entry with `pills`.
// A button beside a field, with a border of its own («Subscribe» after an e-mail), is not this: it is an `Input` and
// a `Button` in a `Cluster`.
import * as React from "react"
import { Field } from "@ark-ui/react/field"
import { Button } from "../primitives/button"
import { ToggleGroup, ToggleGroupItem } from "../primitives/toggle-group"
import { Tooltip } from "../primitives/tooltip"
import { cn, isEmptyNode } from "../lib/utils"
import { useMergedRef } from "../lib/refs"
import { FIELD_SURFACE, FIELD_TEXT, type FieldVariant } from "../lib/field"
import { FOCUS_FIELD_HAS_INPUT } from "../lib/focus"
import { resolveFieldVariant, useFieldRow } from "../internal/field-group"

/** Inside a group, and whether its field is off: the buttons of a field that is off are off too. `null` outside one. */
const InputGroupContext = React.createContext<{ disabled: boolean } | null>(null)

/** For a button of the toolkit that may stand in a group (`CopyButton`): the group around it, or `null`. */
export function useInputGroup(): { disabled: boolean } | null {
  return React.useContext(InputGroupContext)
}

export type InputGroupProps = Omit<React.ComponentProps<"input">, "children"> & {
  /** What stands before the text: an `InputGroupText`, an `InputGroupButton`, an `InputGroupPills`, a few of them, or a list of `InputGroupPart`. */
  start?: React.ReactNode | readonly InputGroupPart[]
  /** What stands after the text: the same parts. */
  end?: React.ReactNode | readonly InputGroupPart[]
  /** The pill of a list's `pills` slides to the new choice and the hints of its icon buttons fade in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
  /** `outline` (default): 3:1 border. `soft`: light borderless fill (`bg-ink/6`). `quiet`: borderless transparent (automatic inside `FieldRow`). */
  variant?: FieldVariant | undefined
}

// The ring is the field's own (`FOCUS_FIELD`, on the border), shown when the keyboard focus is in the text: a button
// of the group shows its own ring, so the two are never drawn together. Under the pointer the border goes one step
// darker, as on `Input`. Off: the whole fades once (a button inside does not fade again). Invalid: the red border, unless a `FormField` around it says what is wrong in its own box.
// The surface and the height are every field's (`lib/field.ts`); the states are read from the `<input>` inside.
// The parts and the text keep 8px between them. The text is never narrower than 80px (about eight characters): where
// the field is too narrow for its parts and that much text (pills and buttons on a phone), the parts that do not fit
// go to a row of their own inside the same field, the end ones at its end; a field whose parts fit stays one line.
const GROUP_BASE = cn(
  "min-h-(--control-md) pointer-coarse:min-h-11",
  "flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 py-px",
  FOCUS_FIELD_HAS_INPUT,
  "has-[input:disabled]:opacity-50 [&:has(input:disabled)_button]:opacity-100 [&:has(input[aria-invalid=true]):not([data-invalid]_*)]:border-destructive",
)
const GROUP_OUTLINE = cn(FIELD_SURFACE, "hover:[&:not(:has(input[aria-invalid=true]))]:border-input")
const GROUP_SOFT = "rounded-md border border-transparent bg-ink/6 hover:[&:not(:has(input[aria-invalid=true]))]:bg-ink/9 focus-within:bg-raised"
const GROUP_QUIET = "rounded-md border border-transparent bg-transparent hover:[&:not(:has(input[aria-invalid=true]))]:bg-ink/6"

// The text of `Input` (14px, 16px on a phone so iOS does not zoom), with no border, corners or ring of its own: those
// are the group's.
const INPUT_CLASS = cn("min-h-(--control-xs) w-full min-w-20 flex-1 self-stretch bg-transparent outline-none disabled:cursor-not-allowed", FIELD_TEXT)

const SLOT_CLASS = "flex shrink-0 items-center gap-0.5 self-stretch text-ink-mute"

/** One choice of an `InputGroupPills`. */
export type InputGroupPillOption<Value extends string = string> = {
  value: Value
  /** A short word («Name»). */
  label: string
}

/**
 * A part of a field given as data. With `pills`: a single-choice track (`InputGroupPills`), named by `label`.
 * Without: a button (`InputGroupButton`) that shows its `icon`, or its `label` when it has none.
 * The value of a part's pills is a plain string: for a value with a type of its own, pass an `InputGroupPills`.
 */
export type InputGroupPart =
  | {
      /** Name of the choice for screen readers («Search in»). */
      label: string
      pills: readonly InputGroupPillOption[]
      /** The chosen value. */
      value: string
      onValueChange: (value: string) => void
    }
  | {
      /** The name of the action: the word shown, or the accessible name and the hint of the `icon`. */
      label: string
      icon?: React.ReactNode
      /** A switch: on or off. Absent: a plain action. */
      pressed?: boolean | undefined
      onPress?: (() => void) | undefined
      disabled?: boolean | undefined
      pills?: undefined
    }

// A list of parts is told from React nodes by its entries: a part is a plain object with a `label`, which is not
// something React can draw, so no node a caller could pass is mistaken for one.
function isParts(side: React.ReactNode | readonly InputGroupPart[]): side is readonly InputGroupPart[] {
  return Array.isArray(side) && side.length > 0 && side.every((part) => typeof part === "object" && part !== null && !React.isValidElement(part) && "label" in part)
}

function drawSide(side: React.ReactNode | readonly InputGroupPart[], animated: boolean | undefined): React.ReactNode {
  if (Array.isArray(side) && side.length === 0) return null
  if (!isParts(side)) return side
  // The place is in the key as well: two parts of a side may have the same name.
  return side.map((part, at) =>
    part.pills ? (
      <InputGroupPills key={`${at}:${part.label}`} aria-label={part.label} options={part.pills} value={part.value} onValueChange={part.onValueChange} animated={animated} />
    ) : (
      <InputGroupButton key={`${at}:${part.label}`} label={part.label} icon={part.icon} pressed={part.pressed} disabled={part.disabled} animated={animated} onClick={part.onPress} />
    ),
  )
}

function InputGroup({ start: startSide, end: endSide, animated, variant, className, disabled, ref, ...props }: InputGroupProps) {
  const row = useFieldRow()
  const resolvedVariant = resolveFieldVariant(variant, row)
  const inlineRow = row?.inRow === true && row.layout === "inline"
  const surface = resolvedVariant === "quiet" ? GROUP_QUIET : resolvedVariant === "soft" ? GROUP_SOFT : GROUP_OUTLINE
  const own = React.useRef<HTMLInputElement | null>(null)
  const setRef = useMergedRef(own, ref)
  const group = React.useMemo(() => ({ disabled: disabled === true }), [disabled])
  const has = (part: React.ReactNode) => !isEmptyNode(part)
  const start = drawSide(startSide, animated)
  const end = drawSide(endSide, animated)
  return (
    <InputGroupContext.Provider value={group}>
      <div
        data-slot="input-group"
        data-variant={resolvedVariant !== "outline" ? resolvedVariant : undefined}
        className={cn(GROUP_BASE, surface, className)}
        // A press on the words or on the room around a part is a press on the field.
        onMouseDown={(event) => {
          if ((event.target as Element).closest("input, button, a")) return
          event.preventDefault()
          own.current?.focus()
        }}
      >
        {has(start) ? (
          <div data-slot="input-group-start" className={cn(SLOT_CLASS, "ps-1")}>
            {start}
          </div>
        ) : null}
        <Field.Input
          data-slot="input"
          {...props}
          ref={setRef}
          disabled={disabled}
          className={cn(INPUT_CLASS, inlineRow && "text-end", has(start) ? "ps-0" : "ps-(--pad-sm)", has(end) ? "pe-0" : "pe-(--pad-sm)")}
        />
        {has(end) ? (
          <div data-slot="input-group-end" className={cn(SLOT_CLASS, "ms-auto pe-1")}>
            {end}
          </div>
        ) : null}
      </div>
    </InputGroupContext.Provider>
  )
}

export type InputGroupTextProps = {
  /** The words («https://», «kg»), or an `Icon` that says what the field holds. */
  children: React.ReactNode
  className?: string | undefined
}

/** Words or an icon that are part of the field and are not pressed. Muted, in the field's own text size. */
function InputGroupText({ children, className }: InputGroupTextProps) {
  return (
    // Its padding is on the field's side only: towards the text the group's own 8px is the room.
    <span data-slot="input-group-text" className={cn("flex items-center px-(--pad-xs) whitespace-nowrap select-none [&_svg]:size-4 [[data-slot=input-group-start]_&]:pe-0 [[data-slot=input-group-end]_&]:ps-0", FIELD_TEXT, className)}>
      {children}
    </span>
  )
}

export type InputGroupButtonProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** The name of the action. With an `icon` it is the accessible name and the hint; without one it is the word shown. */
  label: string
  /**
   * The drawing, 16px (an `Icon`). With it the button shows the icon alone: only for a drawing everyone reads the same
   * way (search, close, copy, empty). Any other action shows its word.
   */
  icon?: React.ReactNode
  /** A switch (show the password): on or off. Absent: a plain action. */
  pressed?: boolean | undefined
  /** The hint fades in (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/**
 * A small quiet button inside the field (copy, show, empty). Never the solid action of the screen (R3): it has no
 * fill and no border. It is off when its field is.
 */
function InputGroupButton({ label, icon, pressed, animated, disabled, className, ...props }: InputGroupButtonProps) {
  const group = useInputGroup()
  const off = disabled || group?.disabled === true
  if (isEmptyNode(icon)) {
    return (
      <Button variant="ghost" size="xs" data-slot="input-group-button" aria-pressed={pressed} disabled={off} className={className} {...props}>
        {label}
      </Button>
    )
  }
  return (
    <Tooltip label={label} animated={animated}>
      <Button variant="ghost" size="icon-xs" data-slot="input-group-button" aria-label={label} aria-pressed={pressed} disabled={off} className={className} {...props}>
        {icon}
      </Button>
    </Tooltip>
  )
}

export type InputGroupPillsProps<Value extends string> = {
  /** Name of the choice for screen readers («Search in»). */
  "aria-label": string
  /** The choices in order: two to four short words. */
  options: readonly InputGroupPillOption<Value>[]
  /** The chosen value. */
  value: Value
  onValueChange: (value: Value) => void
  /** The pill slides to the new choice (off by default, never with prefers-reduced-motion). */
  animated?: boolean | undefined
}

/**
 * A choice among a few words inside the field: the `ToggleGroup` with round ends, as tall as the group's buttons. One
 * tab stop, the arrows move, the chosen one stays pressed. It is off when its field is. Words only: an action with
 * an icon is an `InputGroupButton` beside it.
 */
function InputGroupPills<Value extends string>({ options, value, onValueChange, animated, ...props }: InputGroupPillsProps<Value>) {
  const off = useInputGroup()?.disabled === true
  return (
    <ToggleGroup value={value} onValueChange={onValueChange} animated={animated} className="rounded-full" {...props}>
      {options.map((option) => (
        // Round under a theme with bold tabs too, where an item would take the corners of that theme's segments.
        <ToggleGroupItem key={option.value} value={option.value} disabled={off}
          className="h-(--control-xs) min-w-(--control-xs) rounded-full px-(--pad-xs) [[data-tabs=bold]_&]:rounded-full" highlightClassName="rounded-full">
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export { InputGroup, InputGroupButton, InputGroupPills, InputGroupText }
