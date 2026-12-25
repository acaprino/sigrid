// A compact filter bar and a structured rule builder popover for lists and tables. `FilterBar` keeps search, quick
// choices, the advanced filter popover and the «Clear filters» action in stable positions (R14) at matching heights;
// `FilterPopover` edits a controlled list of `{ field, operator, value, valueEnd? }` rules in a raised popover
// (`shadow-lg`, R4), supports two-ended `between` ranges on number/date fields, manages focus on rule removal, uses a
// `secondary` Apply button (avoiding a second solid primary button, R3) and shows the applied count in tabular figures
// (`Count`, R5). No filter logic runs here: the app filters its own data from `rules`.
import * as React from "react"
import { Button } from "../primitives/button"
import { Count } from "../primitives/count"
import { Input } from "../primitives/input"
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover"
import { Select, type SelectOption } from "../primitives/select"
import { Separator } from "../primitives/separator"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { useWords, type Words } from "../words"
import { useMotion, useSteadyMotion } from "../internal/motion"
import { QUICK_EXIT_HOLD_MS, useHeldList } from "../internal/staged-list"
import { SearchField } from "./search-field"

/** The comparison a filter rule makes against a field. */
export type FilterOperator = "is" | "isNot" | "contains" | "gt" | "lt" | "between"

const DEFAULT_OPERATORS: Readonly<Record<FilterField["kind"], readonly FilterOperator[]>> = {
  text: ["contains", "is", "isNot"],
  select: ["is", "isNot"],
  number: ["is", "gt", "lt", "between"],
  date: ["is", "gt", "lt", "between"],
}

/** One filterable column or property offered by `FilterPopover`. */
export type FilterField = {
  id: string
  label: string
  kind: "text" | "select" | "number" | "date"
  /** Allowed operators for this field. Absent: the defaults for `kind`. */
  operators?: readonly FilterOperator[] | undefined
  /** Choices when `kind` is `select`. */
  options?: readonly SelectOption[] | undefined
}

/** One active filter condition: a field, an operator, its value and (for `between`) its upper bound. */
export type FilterRule = {
  id: string
  field: string
  operator: FilterOperator
  value: string
  /** Upper bound when `operator` is `between` on a `number` or `date` field. */
  valueEnd?: string | undefined
}

function operatorLabel(operator: FilterOperator, words: Words["filters"]): string {
  switch (operator) {
    case "is":
      return words.opIs
    case "isNot":
      return words.opIsNot
    case "contains":
      return words.opContains
    case "gt":
      return words.opGt
    case "lt":
      return words.opLt
    case "between":
      return words.opBetween
  }
}

export type FilterBarSearch = {
  value: string
  onChange: (value: string) => void
  /** Accessible name of the search field («Filter issues»). */
  label: string
  placeholder?: string | undefined
}

export type FilterBarProps = {
  /** Search box at the start of the bar. */
  search?: FilterBarSearch | undefined
  /** Always-visible quick controls beside the search (tabs, selects, date range). */
  quick?: React.ReactNode
  /** Below 40rem, fold the quick filters behind their current summary. Controls keep their values. */
  quickSummary?: string | undefined
  /** Advanced filter trigger (typically `FilterPopover`). */
  filters?: React.ReactNode
  /** Trailing actions at the end of the bar (sort, export). Avoid a second solid primary button (R3). */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /** How many filters are active: when greater than zero and `onClearAll` is given, shows «Clear filters». */
  appliedCount?: number | undefined
  /** Clears all active filters at once. */
  onClearAll?: (() => void) | undefined
  className?: string | undefined
}

/** A wrapping filter bar: search, quick controls, structured filters, clear-all and trailing actions. */
export function FilterBar({ search, quick, quickSummary, filters, actions, contextualActions, appliedCount = 0, onClearAll, className }: FilterBarProps) {
  const words = useWords()
  return (
    <div data-slot="filter-bar" className={cn("@container/filter-bar flex min-w-0 flex-wrap items-center justify-between gap-2", className)}>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {search ? (
          <SearchField
            value={search.value}
            onValueChange={search.onChange}
            aria-label={search.label}
            placeholder={search.placeholder ?? search.label}
            className="w-full @[40rem]/filter-bar:w-64"
          />
        ) : null}
        {quick && quickSummary ? <QuickFilters summary={quickSummary}>{quick}</QuickFilters> : quick}
        {filters}
        {appliedCount > 0 && onClearAll ? (
          <Button variant="ghost" onClick={onClearAll} data-slot="filter-bar-clear">
            <Icon name="clearFilter" className="size-4" />
            {words.filters.clearAll}
          </Button>
        ) : null}
      </div>
      {actions ? <div data-contextual-actions={contextualActions ? "parent" : undefined} className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

function QuickFilters({ summary, children }: { summary: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const id = React.useId()
  return (
    <>
      <Button variant="outline" aria-controls={id} aria-expanded={open} className="min-w-0 max-w-full @[40rem]/filter-bar:hidden"
        onClick={() => setOpen(!open)}>
        <span className="truncate">{summary}</span>
        <Icon name="chevron" className={cn("size-3.5", open ? "rotate-90" : "rtl:-scale-x-100")} />
      </Button>
      <div id={id} data-slot="filter-quick" className={cn("min-w-0 flex-wrap items-center gap-2 @[40rem]/filter-bar:contents", open ? "flex" : "hidden")}>
        {children}
      </div>
    </>
  )
}

export type FilterPopoverProps = {
  /** The fields a rule can filter on. */
  fields: readonly FilterField[]
  /** Currently applied filter rules. */
  rules: readonly FilterRule[]
  /** Called with the edited rules when the user presses Apply (or clears all). */
  onApply: (rules: FilterRule[]) => void
  /** Count shown on the trigger button. Absent: `rules.length`. */
  appliedCount?: number | undefined
  disabled?: boolean | undefined
  animated?: boolean | undefined
  /** Alignment of the popover relative to the trigger. Default `start`. */
  align?: "start" | "center" | "end" | undefined
  className?: string | undefined
}

/** A button with an applied-filter count that opens a popover to add, edit and apply compound filter rules. */
export function FilterPopover({ fields, rules, onApply, appliedCount, disabled = false, animated, align = "start", className }: FilterPopoverProps) {
  const words = useWords()
  const said = words.filters
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<FilterRule[]>(() => [...rules])
  const seq = React.useRef(0)
  const listRef = React.useRef<HTMLDivElement>(null)
  // A removed rule leaves with Motion (`ListRow`), the list staying while its last rule leaves. The rules become
  // Motion's once the focus is not among them (`useSteadyMotion`).
  const motion = useSteadyMotion(useMotion(animated), listRef.current)
  const [listed, emptied] = useHeldList(draft.length > 0, motion !== null)
  const addRef = React.useRef<HTMLButtonElement>(null)
  const removedIndex = React.useRef<number | null>(null)

  React.useEffect(() => {
    const idx = removedIndex.current
    if (idx === null) return
    removedIndex.current = null
    const rows = listRef.current?.querySelectorAll<HTMLElement>('[data-slot="filter-rule"]') ?? []
    const row = rows[Math.min(idx, rows.length - 1)]
    const target = row?.querySelector<HTMLElement>('button[data-slot="filter-rule-remove"]') ?? addRef.current
    target?.focus()
  }, [draft])

  const handleOpenChange = (next: boolean) => {
    if (next) setDraft(rules.map((r) => ({ ...r })))
    setOpen(next)
  }

  const fieldById = React.useMemo(() => new Map(fields.map((f) => [f.id, f])), [fields])
  const fieldOptions = React.useMemo<SelectOption[]>(() => fields.map((f) => ({ value: f.id, label: f.label })), [fields])

  const operatorsOf = (field: FilterField | undefined): readonly FilterOperator[] =>
    field?.operators?.length ? field.operators : DEFAULT_OPERATORS[field?.kind ?? "text"]

  const addRule = () => {
    const first = fields[0]
    if (!first) return
    const op = operatorsOf(first)[0] ?? "is"
    const value = first.kind === "select" ? (first.options?.[0]?.value ?? "") : ""
    seq.current += 1
    setDraft((prev) => [...prev, { id: `rule-${seq.current}-${Date.now()}`, field: first.id, operator: op, value }])
  }

  const updateRule = (id: string, patch: Partial<FilterRule>) => {
    setDraft((prev) =>
      prev.map((rule) => {
        if (rule.id !== id) return rule
        if (patch.field && patch.field !== rule.field) {
          const nextField = fieldById.get(patch.field)
          const ops = operatorsOf(nextField)
          const operator = ops.includes(rule.operator) ? rule.operator : (ops[0] ?? "is")
          const value = nextField?.kind === "select" ? (nextField.options?.[0]?.value ?? "") : ""
          return { id: rule.id, field: patch.field, operator, value }
        }
        const next: FilterRule = { ...rule, ...patch }
        if (next.operator !== "between") delete next.valueEnd
        return next
      }),
    )
  }

  const removeRule = (id: string, index: number) => {
    removedIndex.current = index
    setDraft((prev) => prev.filter((rule) => rule.id !== id))
  }

  const apply = () => {
    onApply(draft)
    setOpen(false)
  }

  const clear = () => {
    setDraft([])
    onApply([])
    setOpen(false)
  }

  const count = appliedCount ?? rules.length
  const ruleRows = draft.map((rule, index) => {
    const knownField = fieldById.get(rule.field)
    const field = knownField ?? fields[0]
    const ops = operatorsOf(field)
    const opOptions: SelectOption[] = ops.map((op) => ({ value: op, label: operatorLabel(op, said) }))
    const inputType = field?.kind === "number" ? "number" : field?.kind === "date" ? "date" : "text"
    const isBetween = rule.operator === "between" && field?.kind !== "select"
    const rowContent = (
      <>
        <Select
          size="sm"
          aria-label={said.field}
          options={fieldOptions}
          value={knownField ? rule.field : ""}
          placeholder={knownField ? undefined : rule.field}
          onValueChange={(value) => updateRule(rule.id, { field: value })}
          className="min-w-28 flex-1"
        />
        <Select
          size="sm"
          aria-label={said.operator}
          options={opOptions}
          value={rule.operator}
          onValueChange={(value) => updateRule(rule.id, { operator: value as FilterOperator })}
          className="min-w-28 flex-1"
        />
        {field?.kind === "select" && field.options?.length ? (
          <Select
            size="sm"
            aria-label={said.value}
            options={[...field.options]}
            value={rule.value}
            onValueChange={(value) => updateRule(rule.id, { value })}
            className="min-w-28 flex-1"
          />
        ) : isBetween ? (
          <div className="flex min-w-44 flex-1 items-center gap-2">
            <Input
              type={inputType}
              aria-label={said.from}
              placeholder={said.from}
              value={rule.value}
              onChange={(e) => updateRule(rule.id, { value: e.target.value })}
              className="h-(--control-sm) min-w-0 flex-1"
            />
            <span aria-hidden="true" className="text-xs text-ink-mute">
              –
            </span>
            <Input
              type={inputType}
              aria-label={said.to}
              placeholder={said.to}
              value={rule.valueEnd ?? ""}
              onChange={(e) => updateRule(rule.id, { valueEnd: e.target.value })}
              className="h-(--control-sm) min-w-0 flex-1"
            />
          </div>
        ) : (
          <Input
            type={inputType}
            aria-label={said.value}
            placeholder={said.value}
            value={rule.value}
            onChange={(e) => updateRule(rule.id, { value: e.target.value })}
            className="h-(--control-sm) min-w-28 flex-1"
          />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          data-slot="filter-rule-remove"
          aria-label={said.remove}
          onClick={() => removeRule(rule.id, index)}
        >
          <Icon name="close" className="size-4" />
        </Button>
      </>
    )
    const live = (
      <div key={rule.id} role="group" aria-label={said.rule(index + 1)} data-slot="filter-rule" className="flex flex-wrap items-center gap-2">
        {rowContent}
      </div>
    )
    return motion ? (
      <motion.ListRow key={rule.id} as="div" enter={false} order={0} hold={QUICK_EXIT_HOLD_MS} gap={8} leaves={open} restores={false}>
        {(row) => (row ? live : <div data-slot="filter-rule-snapshot" className="flex flex-wrap items-center gap-2">{rowContent}</div>)}
      </motion.ListRow>
    ) : live
  })

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="outline" disabled={disabled} data-part="filter-popover-trigger" className={className}>
          <Icon name="filter" className="size-4" />
          <span>{said.label}</span>
          <Count value={count} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align={align} width="lg" animated={animated} data-slot="filter-popover-content" className="flex flex-col gap-3">
        {!listed ? (
          <p className="py-2 text-sm text-ink-mute">{said.empty}</p>
        ) : (
          <div ref={listRef} className="flex flex-col gap-2">
            {motion ? <motion.Presence onExitComplete={emptied}>{ruleRows}</motion.Presence> : ruleRows}
          </div>
        )}
        <Separator decorative />
        <div className="flex items-center justify-between gap-2">
          <Button ref={addRef} variant="ghost" size="sm" disabled={fields.length === 0} onClick={addRule}>
            <Icon name="plus" className="size-4" />
            {said.add}
          </Button>
          <div className="flex items-center gap-2">
            {draft.length > 0 || count > 0 ? (
              <Button variant="ghost" size="sm" onClick={clear}>
                {said.clearAll}
              </Button>
            ) : null}
            {/* Secondary rather than solid primary so opening a non-modal filter popover never adds a second primary CTA on the page (R3). */}
            <Button variant="secondary" size="sm" onClick={apply}>
              {said.apply}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
