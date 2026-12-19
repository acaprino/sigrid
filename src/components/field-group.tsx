// Grouped form rows (`FieldGroup` + `FieldRow`) and subtree field defaults (`FieldDefaults`).
// `FieldGroup` has two surface styles:
// - `raised` (default): one raised card (`bg-raised shadow-xs`, R4) divided by 1px hairlines (`divide-line`) — ideal on
//   a page or narrow mobile cover sheet (Apple Reminders / Things).
// - `quiet`: flush hairline-separated rows with no outer card or shadow (Linear / `SettingRow` style) — ideal inside an
//   inspector, side sheet, dialog, or `Card` where another raised box would add visual weight.
// Every `FieldRow` wires `id`, `aria-describedby`, `aria-invalid`, `required`, and error recoil like `FormField`, and
// defaults nested controls to `variant="quiet"` while suppressing duplicate leading icons (such as `DateField`'s).
// `FieldDefaults` sets a default `FieldVariant` (`outline`, `soft`, or `quiet`) for any subtree of `FormField`s and
// standalone fields/pickers without adding wrapper DOM or repeating props.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import type { FieldVariant } from "../lib/field"
import { GROUP_LABEL } from "../lib/rows"
import { FieldProblemContext, FieldRowContext, useFieldProblem, useFieldRow, type FieldContextValue } from "../internal/field-group"
import { Disclosure } from "./disclosure"
import { useInteractionBridge } from "../internal/interaction"
import { useMotionAllowed } from "../internal/motion"
import { trackSurface } from "../internal/surfaces"

const RECOIL_MS = 220

type Wired = {
  id?: string | undefined
  "aria-describedby"?: string | undefined
  "aria-invalid"?: boolean | "true" | "false" | undefined
  required?: boolean | undefined
}

export type FieldDefaultsProps = {
  /** Default visual variant inherited by every field, picker and `FormField` inside this subtree unless overridden locally. */
  variant: FieldVariant
  children?: React.ReactNode
}

/** Sets a default field `variant` (`outline`, `soft`, or `quiet`) across a form or section without adding wrapper DOM. */
function FieldDefaults({ variant, children }: FieldDefaultsProps) {
  const parent = useFieldRow()
  const value = React.useMemo<FieldContextValue>(() => ({ ...parent, variant }), [parent, variant])
  return <FieldRowContext.Provider value={value}>{children}</FieldRowContext.Provider>
}

export type FieldGroupProps = {
  /** Fold optional rows under their label. A validation error reveals the fields until corrected. */
  collapsible?: boolean | undefined
  /** A fact about the current values, shown beside the label while folded. */
  summary?: React.ReactNode
  /** Start a foldable group open. */
  defaultOpen?: boolean | undefined
  /** Optional quiet overline heading above the group. */
  label?: React.ReactNode
  /** Optional 16px leading icon beside the group heading (R6). */
  icon?: React.ReactNode
  /** Optional trailing accessory aligned to the end of the group header. */
  end?: React.ReactNode
  /**
   * `raised` (default): one raised card (`bg-raised shadow-xs`) with inset hairline rows.
   * `quiet`: flush hairline rows with no outer card or shadow, safe inside a `Card`, `Sheet`, `Dialog`, or inspector.
   */
  variant?: "raised" | "quiet" | undefined
  /** Default variant for controls inside this group's rows (default `quiet`). */
  fieldVariant?: FieldVariant | undefined
  /** Accessible group name when no visible `label` is rendered. */
  "aria-label"?: string | undefined
  className?: string | undefined
  children?: React.ReactNode
}

// An error is counted once for its lifetime, even under StrictMode. Leave the group open after the last
// correction so typing the first valid character never removes the field the person is editing.
function FoldedFields({ label, icon, end, summary, defaultOpen, children }: FieldGroupProps) {
  const parent = React.useContext(FieldProblemContext)
  const [open, setOpen] = React.useState(defaultOpen ?? false)
  const [errors, change] = React.useReducer((count: number, by: number) => count + by, 0)
  const report = React.useCallback(() => {
    const clear = parent?.()
    setOpen(true)
    change(1)
    return () => { change(-1); clear?.() }
  }, [parent])
  return (
    <FieldProblemContext.Provider value={report}>
      <Disclosure label={<>{icon}{label}</>} summary={summary} summaryWhen="closed" open={open} onOpenChange={setOpen} disabled={errors > 0}>
        {end ? <div className="flex items-center justify-end pb-2">{end}</div> : null}
        {children}
      </Disclosure>
    </FieldProblemContext.Provider>
  )
}

/** A container that groups related `FieldRow` controls with 1px hairlines, either as a raised card or flush quiet rows. */
function FieldGroup({ label, icon, end, collapsible, summary, defaultOpen, variant = "raised", fieldVariant = "quiet", "aria-label": ariaLabel, className, children }: FieldGroupProps) {
  const fold = collapsible && !isEmptyNode(label)
  if (fold) {
    return (
      <FoldedFields label={label} icon={icon} end={end} summary={summary} defaultOpen={defaultOpen}>
        <FieldRows variant={variant} fieldVariant={fieldVariant} aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)} className={className}>
          {children}
        </FieldRows>
      </FoldedFields>
    )
  }
  return <FieldRows label={label} icon={icon} end={end} variant={variant} fieldVariant={fieldVariant} aria-label={ariaLabel} className={className}>{children}</FieldRows>
}

function FieldRows({ label, icon, end, variant = "raised", fieldVariant = "quiet", "aria-label": ariaLabel, className, children }: FieldGroupProps) {
  const labelId = React.useId()
  const cardRef = React.useRef<HTMLDivElement>(null)
  const quiet = variant === "quiet"
  React.useEffect(() => {
    const el = cardRef.current
    if (!el || quiet) return
    return trackSurface(el)
  }, [quiet])
  const hasLabel = !isEmptyNode(label)
  const hasIcon = !isEmptyNode(icon)
  const hasEnd = !isEmptyNode(end)
  // A quiet group inside another quiet group (the fields under a `Disclosure` that is a row of the outer group) is a
  // run of its rows: a hairline above it, under the row that opens it, and none below, where the outer group's own
  // hairline closes both.
  const outer = useFieldRow()
  const nested = quiet && outer?.quietGroup === true
  const groupContext = React.useMemo<FieldContextValue>(() => ({ variant: fieldVariant, quietGroup: quiet }), [fieldVariant, quiet])

  return (
    <div data-slot="field-group-section" className="flex min-w-0 flex-col gap-2">
      {hasLabel || hasEnd ? (
        <div data-slot="field-group-header" className={cn("flex min-w-0 items-center justify-between gap-2 text-ink-mute", quiet ? "px-0" : "px-(--pad-sm)")}>
          {hasLabel ? (
            <span id={labelId} className={cn("flex min-w-0 items-center gap-2", GROUP_LABEL)}>
              {hasIcon ? <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">{icon}</span> : null}
              <span className="truncate">{label}</span>
            </span>
          ) : (
            <span />
          )}
          {hasEnd ? <span className="flex shrink-0 items-center">{end}</span> : null}
        </div>
      ) : null}
      <FieldRowContext.Provider value={groupContext}>
        <div
          ref={cardRef}
          role="group"
          aria-labelledby={hasLabel ? labelId : undefined}
          aria-label={hasLabel ? undefined : ariaLabel}
          data-slot="field-group"
          data-variant={variant}
          className={cn(
            "flex min-w-0 flex-col divide-y divide-line",
            quiet ? cn(nested ? "border-t" : "border-b", "border-line bg-transparent") : "rounded-lg bg-raised shadow-xs",
            className,
          )}
        >
          {children}
        </div>
      </FieldRowContext.Provider>
    </div>
  )
}

export type FieldRowProps = {
  /** The visible label for the control in this row. */
  label: React.ReactNode
  /** Optional 16px leading `Icon` (R6). When set, controls such as `DateField` suppress their duplicate inner icon. */
  icon?: React.ReactNode
  /** Muted helper text rendered below the row when valid. */
  help?: React.ReactNode
  /** Error message rendered in the soft destructive box below the row (`role="alert"`). */
  error?: React.ReactNode
  /**
   * Optional trailing accessory beside the control (for example a quiet clear button). In the `inline` layout it takes
   * the place of the control's trailing chevron, so the marks at the end of a group's rows stay in one column. In a
   * `quiet` group give an icon button `edge="end"`, so that its glyph stands where the other rows' chevrons stand; in a
   * raised group, where the pickers keep their end padding, leave it without `edge`: its glyph is then within 2px of them.
   */
  end?: React.ReactNode
  /**
   * `inline` (default): label at start and quiet control aligned to the end, for pickers, switches, toggles and short values.
   * `stack`: compact muted label above a full-width quiet control, for `Textarea`, `ChipsInput` or long text fields.
   * `fill`: the label at the start, muted and of one width down the group, and the control filling the rest of the row,
   * read from the start: the lines of a message (From, To, Subject), read down one column of fields.
   */
  layout?: "inline" | "stack" | "fill" | undefined
  /** Override the field variant for this row's control (defaults to the enclosing `FieldGroup`'s `fieldVariant`, `quiet`). */
  variant?: FieldVariant | undefined
  required?: boolean | undefined
  /** Explicit id wired to the control when the caller needs to reference it. */
  id?: string | undefined
  /** Enables or disables error recoil motion over `MotionProvider`. Absent: inherits `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
  /** The single control wired to this row's label, description and invalid state. */
  children: React.ReactElement<Wired>
}

const shown = (text: React.ReactNode) => !isEmptyNode(text)

/** One hairline-separated row inside `FieldGroup`, automatically wiring accessibility and quiet control styling. */
function FieldRow({ label, icon, help, error, end, layout = "inline", variant, required, id, animated, className, children }: FieldRowProps) {
  const parent = useFieldRow()
  const quietGroup = parent?.quietGroup === true
  const resolvedVariant = variant ?? parent?.variant ?? "quiet"
  const own = React.useId()
  const controlId = id ?? children.props.id ?? own
  const hasError = shown(error)
  useFieldProblem(hasError)
  const hasHelp = !hasError && shown(help)
  const hasIcon = shown(icon)
  const hasEnd = shown(end)
  const labelId = `${controlId}-label`
  const noteId = `${controlId}-note`
  const described = [children.props["aria-describedby"], hasError || hasHelp ? noteId : undefined].filter(Boolean).join(" ")
  const bridge = useInteractionBridge()
  const motionAllowed = useMotionAllowed(animated)
  const [recoiling, setRecoiling] = React.useState(false)
  const prevError = React.useRef<{ mounted: boolean; has: boolean; value: React.ReactNode }>({ mounted: false, has: hasError, value: error })
  const recoilTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => () => {
    if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
  }, [])

  React.useEffect(() => {
    const prev = prevError.current
    prevError.current = { mounted: true, has: hasError, value: error }
    if (!prev.mounted) return
    if (!hasError) {
      if (recoilTimer.current !== null) {
        clearTimeout(recoilTimer.current)
        recoilTimer.current = null
      }
      setRecoiling(false)
      return
    }
    if (!prev.has || prev.value !== error) {
      if (recoilTimer.current !== null) clearTimeout(recoilTimer.current)
      setRecoiling(true)
      bridge?.emit({
        kind: "reject",
        source: "program",
        tone: "reject",
        ...(typeof label === "string" ? { label } : {}),
        error,
      })
      recoilTimer.current = setTimeout(() => {
        recoilTimer.current = null
        setRecoiling(false)
      }, RECOIL_MS)
    }
  }, [hasError, error, bridge, label])

  const rowContext = React.useMemo<FieldContextValue>(
    () => ({ variant: resolvedVariant, inRow: true, quietGroup, layout, hasIcon, hasEnd: layout === "inline" && hasEnd }),
    [resolvedVariant, quietGroup, layout, hasIcon, hasEnd],
  )
  const control = React.cloneElement(children, {
    id: controlId,
    ...(described ? { "aria-describedby": described } : {}),
    ...(hasError ? { "aria-invalid": true } : {}),
    ...(required ? { required: true } : {}),
  })

  const note = hasError ? (
    <p data-slot="field-error" id={noteId} role="alert" className={cn("mb-2 rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive", quietGroup ? "mx-0" : "mx-(--pad-sm)")}>
      {error}
    </p>
  ) : hasHelp ? (
    <p data-slot="field-help" id={noteId} className={cn("mb-2 text-xs text-muted-foreground", quietGroup ? "mx-0" : "mx-(--pad-sm)")}>
      {help}
    </p>
  ) : null

  return (
    <FieldRowContext.Provider value={rowContext}>
      <div
        data-slot="field-row"
        data-layout={layout}
        data-invalid={hasError || undefined}
        data-error-recoil={recoiling ? "" : undefined}
        data-error-motion={recoiling && motionAllowed ? "" : undefined}
        className={cn(
          "flex min-w-0 flex-col [&[data-invalid]_[aria-invalid=true]]:border-input",
          "[&[data-invalid]_[data-variant=quiet][aria-invalid=true]]:border-transparent [&[data-invalid]_[data-variant=quiet]_[aria-invalid=true]]:border-transparent",
          "[&[data-invalid]_[data-variant=soft][aria-invalid=true]]:border-transparent [&[data-invalid]_[data-variant=soft]_[aria-invalid=true]]:border-transparent",
          className,
        )}
      >
        {layout === "stack" ? (
          <div className="flex min-w-0 flex-col gap-1 py-2">
            <div className={cn("flex min-w-0 items-center justify-between gap-2", quietGroup ? "px-0" : "px-(--pad-sm)")}>
              <label id={labelId} data-slot="field-row-label" htmlFor={controlId} className="flex min-w-0 items-center gap-2 text-start text-xs font-medium text-ink-soft select-none">
                {hasIcon ? <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-ink-mute">{icon}</span> : null}
                <span className="truncate">{label}</span>
                {required ? <span aria-hidden="true" className="text-ink">*</span> : null}
              </label>
              {hasEnd ? <span className="flex shrink-0 items-center">{end}</span> : null}
            </div>
            <div data-slot="field-row-control" className={cn("min-w-0", quietGroup ? "px-0" : "px-1")}>
              {control}
            </div>
          </div>
        ) : layout === "fill" ? (
          <div className={cn("flex min-h-(--row-height) min-w-0 items-start gap-x-3 py-1 pointer-coarse:min-h-11", quietGroup ? "px-0" : "px-(--pad-sm)")}>
            {/* The names are a margin beside one column of fields: as wide as each other, as tall as a field's first line. */}
            <label id={labelId} data-slot="field-row-label" htmlFor={controlId} className="flex min-h-(--control-md) w-16 shrink-0 items-center gap-2 text-start text-sm text-ink-mute select-none pointer-coarse:min-h-11">
              {hasIcon ? <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">{icon}</span> : null}
              <span className="truncate">{label}</span>
              {required ? <span aria-hidden="true" className="text-ink">*</span> : null}
            </label>
            <div data-slot="field-row-control" className="flex min-w-0 flex-1 items-start gap-1">
              <div className="min-w-0 flex-1">{control}</div>
              {hasEnd ? <span className="flex min-h-(--control-md) shrink-0 items-center pointer-coarse:min-h-11">{end}</span> : null}
            </div>
          </div>
        ) : (
          <div className={cn("flex min-h-(--row-height) min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1 pointer-coarse:min-h-11", quietGroup ? "px-0" : "px-(--pad-sm)")}>
            <label id={labelId} data-slot="field-row-label" htmlFor={controlId} className="flex shrink-0 items-center gap-2 text-start text-sm font-medium text-ink-soft select-none">
              {hasIcon ? <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-ink-mute">{icon}</span> : null}
              <span>{label}</span>
              {required ? <span aria-hidden="true" className="text-ink">*</span> : null}
            </label>
            {/* No gap before `end`: the button's own room is the gap, and its glyph stands in the chevrons' column. A
                segment group cannot shrink: it is measured as wide as it is, so a line without room for it and the label
                takes it under the label, at the end, instead of letting it run over the label. */}
            <div data-slot="field-row-control" className="flex min-w-0 flex-1 items-center justify-end has-[>[data-slot=toggle-group]]:basis-auto">
              {control}
              {hasEnd ? <span data-slot="field-row-end" className="flex shrink-0 items-center">{end}</span> : null}
            </div>
          </div>
        )}
        {note}
      </div>
    </FieldRowContext.Provider>
  )
}

export { FieldDefaults, FieldGroup, FieldRow }
