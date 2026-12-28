// Review and confirm AI-suggested classifications or mappings in one card: a header with live tabular progress and a
// compact filter (`All`, `Needs review`, `Confirmed`), hairline-separated item rows pairing each source entry with its
// target picker (`Select`, or `SearchableSelect` when `searchable` or more than 12 targets), a confidence-to-«Corrected»
// `SwapLabel`, and a per-row verification `Checkbox`, plus an optional batch confirmation footer gated by `useDecision`.
// Changing a row's target clears its confirmation and any per-row server error without discarding other edits. Follows
// R3 (`outline` batch confirmation button, never solid primary), R4 (one raised surface with hairlines, or `variant="plain"`
// for safe nesting inside `Card` / `Chat.cards`), logical RTL spacing, narrow-container `@container` stacking, and
// English/Italian words from `useWords().matchReview` and `useWords().aiDocuments`.
'use client'

import * as React from 'react'
import { Note } from '../components/note'
import { SearchableSelect } from '../components/searchable-select'
import { FOCUS_TARGET } from '../internal/focus-target'
import { SwapLabel } from '../internal/swap-label'
import { useDecision, type AnswerResult } from '../internal/use-decision'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import type { ComboboxOption } from '../primitives/combobox'
import { Select, type SelectGroup, type SelectOption } from '../primitives/select'
import { ToggleGroup, ToggleGroupItem } from '../primitives/toggle-group'
import { useLocale, useWords } from '../words'
import { sameItems, useDocumentSnapshot, useReviewState } from './document-state'

/** A candidate destination category, record or target that an item can be mapped to. */
export type MatchTarget = {
  readonly value: string
  readonly label: string
  /** Optional short context shown under `label` in the target picker. */
  readonly description?: string | undefined
  /** Optional group heading for organizing targets in the picker. */
  readonly group?: string | undefined
}

/** One source item waiting for human review of its suggested mapping. */
export type MatchItem = {
  readonly id: string
  /** Primary display label of the item being classified or mapped. */
  readonly label: string
  /** Optional secondary line under `label` (merchant, path, email, summary). */
  readonly detail?: string | undefined
  /** Optional compact trailing metadata (amount, date, count). */
  readonly meta?: string | undefined
  /** Target value suggested by the model, or `null` / absent when unmatched. */
  readonly suggested?: string | null | undefined
  /** Model confidence between `0` and `1`; swaps to localized «Corrected» once edited away from `suggested`. */
  readonly confidence?: number | undefined
  /** Optional short explanation for why the model suggested this target. */
  readonly reason?: string | undefined
}

/** Current chosen target and verification state for one item. */
export type MatchAssignment = {
  readonly target: string | null
  readonly confirmed: boolean
}

/** Map of item IDs to their current target and verification state. */
export type MatchValues = Readonly<Record<string, MatchAssignment>>

export type MatchReviewProps = {
  /** Card heading. Absent: localized «Review matches» / «Controlla abbinamenti». */
  readonly title?: string | undefined
  /** Accessible region name when different from `title`. */
  readonly label?: string | undefined
  /** Items to classify or map, in display order. */
  readonly items: readonly MatchItem[]
  /** Allowed destination targets. Switches pickers to `SearchableSelect` above 12 targets. */
  readonly targets: readonly MatchTarget[]
  /** Controlled assignments by item ID. Missing entries fall back to each item's suggestion. */
  readonly value?: MatchValues | undefined
  /** Called with the complete assignments map whenever any row target or confirmation changes. */
  readonly onValueChange?: ((next: MatchValues) => void) | undefined
  /**
   * Batch confirmation handler. Omit for an inline review without a submit footer. Returning `{ problem, fields }`
   * (synchronously or via Promise) shows a banner error and per-row alerts while preserving all user edits.
   */
  readonly onConfirm?: ((values: MatchValues) => void | AnswerResult | Promise<void | AnswerResult>) | undefined
  /** Override the footer confirm button label. Absent: localized «Confirm matches» / «Conferma abbinamenti». */
  readonly confirmLabel?: string | undefined
  /** Allow explicitly leaving rows unmatched (`target: null`) and confirming them as unmatched. */
  readonly allowUnmatched?: boolean | undefined
  /** Always use `SearchableSelect` for row pickers even with 12 or fewer targets. */
  readonly searchable?: boolean | undefined
  /** `'raised'` (default): standalone card. `'plain'`: omits the outer card surface when nested inside a `Card` (R4). */
  readonly variant?: 'raised' | 'plain' | undefined
  /** Motion override for controls. Absent: follows `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

type MatchFilter = 'all' | 'needsReview' | 'confirmed'

type ProblemDetail = {
  readonly text: string
  readonly fields?: Readonly<Record<string, string>> | undefined
}

const UNMATCHED_PREFIX = '__sigrid_unmatched__'
const SEARCHABLE_THRESHOLD = 12
/** Confirmation errors or network rejections keep edits in place so the person can correct and submit again. */
const REPEATABLE = () => false

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && typeof (value as { then?: unknown }).then === 'function'

function extractProblem(value: unknown): ProblemDetail | null {
  const problem = typeof value === 'object' && value !== null ? (value as { problem?: unknown }).problem : undefined
  if (typeof problem !== 'string' || problem === '') return null
  const rawFields = (value as { fields?: unknown }).fields
  if (!rawFields || typeof rawFields !== 'object') return { text: problem }
  const entries = Object.entries(rawFields).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  return { text: problem, fields: Object.fromEntries(entries) }
}

function defaultTargetOf(item: MatchItem, validTargets: ReadonlySet<string>): string | null {
  if (typeof item.suggested === 'string' && validTargets.has(item.suggested)) {
    return item.suggested
  }
  return null
}

/** Human-in-the-loop review card for AI-suggested classifications, mappings and batch confirmation. */
export function MatchReview({
  title,
  label,
  items,
  targets,
  value,
  onValueChange,
  onConfirm,
  confirmLabel,
  allowUnmatched = false,
  searchable = false,
  variant = 'raised',
  animated,
  className,
}: MatchReviewProps): React.ReactElement {
  const allWords = useWords()
  const words = allWords.matchReview
  const aiWords = allWords.aiDocuments
  const locale = useLocale()
  const baseId = React.useId()
  const rootRef = React.useRef<HTMLElement>(null)
  const restoreFocusRef = React.useRef(false)

  const uniqueTargets = React.useMemo(() => {
    const seen = new Set<string>()
    const list: MatchTarget[] = []
    for (const target of targets) {
      if (seen.has(target.value)) continue
      seen.add(target.value)
      list.push(target)
    }
    return list
  }, [targets])

  const validTargets = React.useMemo(() => new Set(uniqueTargets.map((target) => target.value)), [uniqueTargets])
  const targetValues = React.useMemo(() => uniqueTargets.map((target) => target.value), [uniqueTargets])

  const unmatchedToken = React.useMemo(() => {
    let token = UNMATCHED_PREFIX
    while (validTargets.has(token)) token += '_'
    return token
  }, [validTargets])

  const snapshot = useDocumentSnapshot({ items, targetValues }, (a, b) =>
    sameItems(
      a.items,
      b.items,
      (x, y) =>
        x.id === y.id &&
        x.label === y.label &&
        x.detail === y.detail &&
        x.meta === y.meta &&
        Object.is(x.suggested ?? null, y.suggested ?? null) &&
        Object.is(x.confidence, y.confidence) &&
        x.reason === y.reason,
    ) && sameItems(a.targetValues, b.targetValues, (x, y) => x === y),
  )

  const [stored, setStored] = useReviewState<MatchValues>(snapshot, () => ({}), value)
  const [filter, setFilter] = React.useState<MatchFilter>('all')
  const [syncProblem, setSyncProblem] = React.useState<ProblemDetail | null>(null)
  const [clearedFields, setClearedFields] = React.useState<ReadonlySet<string>>(() => new Set())
  const [prevSnapshot, setPrevSnapshot] = React.useState(snapshot)
  if (prevSnapshot !== snapshot) {
    setPrevSnapshot(snapshot)
    setFilter('all')
    setSyncProblem(null)
    setClearedFields(new Set())
  }

  const decision = useDecision<'confirm'>(snapshot, REPEATABLE)
  const isPending = decision.pending !== null && syncProblem === null
  const activeProblem: ProblemDetail | null = isPending ? null : (syncProblem ?? decision.problem)
  const problemText = activeProblem ? (activeProblem.text || words.failed) : null

  const values: MatchValues = React.useMemo(() => {
    const entries: [string, MatchAssignment][] = items.map((item) => {
      const saved = Object.prototype.hasOwnProperty.call(stored, item.id) ? stored[item.id] : undefined
      if (saved !== undefined) {
        const normalizedTarget = saved.target !== null && validTargets.has(saved.target) ? saved.target : null
        return [item.id, { target: normalizedTarget, confirmed: saved.confirmed }]
      }
      return [item.id, { target: defaultTargetOf(item, validTargets), confirmed: false }]
    })
    return Object.fromEntries(entries)
  }, [items, stored, validTargets])

  const effectiveFilter: MatchFilter = items.length > 1 ? filter : 'all'

  // If server validation reports an error on a row currently hidden by the active filter, show all rows so the alert is visible.
  const [lastProblem, setLastProblem] = React.useState<ProblemDetail | null>(null)
  if (lastProblem !== activeProblem) {
    setLastProblem(activeProblem)
    const errorFields = activeProblem?.fields
    if (errorFields && effectiveFilter !== 'all') {
      const hasHiddenError = items.some((item) => {
        const message = Object.prototype.hasOwnProperty.call(errorFields, item.id) ? errorFields[item.id] : undefined
        if (typeof message !== 'string' || message.trim() === '') return false
        const confirmed = values[item.id]?.confirmed === true
        return effectiveFilter === 'needsReview' ? confirmed : !confirmed
      })
      if (hasHiddenError) setFilter('all')
    }
  }

  const percentFormatter = React.useMemo(() => new Intl.NumberFormat(locale, { style: 'percent' }), [locale])

  const useSearchable = searchable || uniqueTargets.length > SEARCHABLE_THRESHOLD

  const { selectOptions, selectGroups } = React.useMemo(() => {
    const ungrouped: SelectOption[] = allowUnmatched ? [{ value: unmatchedToken, label: words.unmatched }] : []
    const groupMap = new Map<string, SelectOption[]>()
    for (const target of uniqueTargets) {
      const option: SelectOption = {
        value: target.value,
        label: target.label,
        ...(target.description !== undefined ? { description: target.description } : {}),
      }
      if (target.group && target.group.trim() !== '') {
        let bucket = groupMap.get(target.group)
        if (!bucket) {
          bucket = []
          groupMap.set(target.group, bucket)
        }
        bucket.push(option)
      } else {
        ungrouped.push(option)
      }
    }
    const groups: SelectGroup<SelectOption>[] = Array.from(groupMap.entries(), ([groupLabel, options]) => ({
      label: groupLabel,
      options,
    }))
    return { selectOptions: ungrouped, selectGroups: groups }
  }, [allowUnmatched, unmatchedToken, uniqueTargets, words.unmatched])

  const searchableOptions = React.useMemo<readonly ComboboxOption[]>(() => {
    const list: ComboboxOption[] = allowUnmatched ? [{ value: unmatchedToken, label: words.unmatched }] : []
    for (const target of uniqueTargets) {
      const detail = [target.group, target.description].filter((part) => part && part.trim() !== '').join(' · ')
      list.push({
        value: target.value,
        label: target.label,
        ...(detail !== '' ? { detail } : {}),
      })
    }
    return list
  }, [allowUnmatched, unmatchedToken, uniqueTargets, words.unmatched])

  const confirmedCount = items.filter((item) => values[item.id]?.confirmed === true).length
  const unconfirmedEligibleCount = items.filter((item) => {
    const entry = values[item.id]
    return entry !== undefined && !entry.confirmed && (allowUnmatched || entry.target !== null)
  }).length
  const showBatchConfirm = items.length > 1 && unconfirmedEligibleCount > 0

  const visibleItems = React.useMemo(() => {
    if (effectiveFilter === 'all') return items
    return items.filter((item) => {
      const confirmed = values[item.id]?.confirmed === true
      return effectiveFilter === 'confirmed' ? confirmed : !confirmed
    })
  }, [effectiveFilter, items, values])

  React.useLayoutEffect(() => {
    if (!restoreFocusRef.current) return
    restoreFocusRef.current = false
    const root = rootRef.current
    if (!root) return
    const doc = root.ownerDocument
    if (doc.activeElement && doc.activeElement !== doc.body) return
    const nextControl =
      root.querySelector<HTMLElement>(
        '[data-slot="match-review-row"] input:not(:disabled), [data-slot="match-review-row"] button:not(:disabled), [data-slot="match-review-empty"] button:not(:disabled)',
      ) ?? root
    nextControl.focus({ preventScroll: true })
  }, [visibleItems])

  const commitValues = (next: MatchValues) => {
    setStored(next)
    onValueChange?.(next)
  }

  const handleTargetChange = (itemId: string, selectedValue: string) => {
    if (isPending) return
    const nextTarget = allowUnmatched && selectedValue === unmatchedToken ? null : selectedValue
    const next: MatchValues = {
      ...values,
      [itemId]: { target: nextTarget, confirmed: false },
    }
    commitValues(next)
    setClearedFields((prev) => {
      if (prev.has(itemId)) return prev
      const updated = new Set(prev)
      updated.add(itemId)
      return updated
    })
  }

  const handleConfirmRowChange = (itemId: string, confirmed: boolean) => {
    if (isPending) return
    const current = values[itemId]
    if (!current) return
    if (confirmed && !allowUnmatched && current.target === null) return
    if (effectiveFilter !== 'all') restoreFocusRef.current = true
    const next: MatchValues = {
      ...values,
      [itemId]: { ...current, confirmed },
    }
    commitValues(next)
  }

  const handleMarkAllConfirmed = () => {
    if (isPending || unconfirmedEligibleCount === 0) return
    if (effectiveFilter !== 'all') restoreFocusRef.current = true
    const next: MatchValues = Object.fromEntries(
      items.map((item) => {
        const current = values[item.id] ?? { target: defaultTargetOf(item, validTargets), confirmed: false }
        const canConfirm = allowUnmatched || current.target !== null
        return [item.id, canConfirm ? { ...current, confirmed: true } : current]
      }),
    )
    commitValues(next)
  }

  const handleConfirm = () => {
    if (!onConfirm || isPending || items.length === 0) return
    decision.run('confirm', () => {
      setClearedFields(new Set())
      setSyncProblem(null)
      const result = onConfirm(values)
      if (isPromiseLike(result)) {
        return result
      }
      const syncErr = extractProblem(result)
      setSyncProblem(syncErr)
      // Return a resolved promise for sync validation errors so `useDecision` resets its lock to 0 immediately for retry.
      return syncErr ? Promise.resolve(result) : undefined
    })
  }

  const heading = title ?? words.defaultTitle
  const customLabel = label && label.trim() !== '' ? label : undefined
  const pickerPlaceholder = allowUnmatched ? words.unmatched : allWords.searchableSelect.choose
  const problemFields = activeProblem?.fields

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      data-slot="match-review"
      data-variant={variant}
      aria-label={customLabel}
      aria-labelledby={customLabel ? undefined : `${baseId}-title`}
      className={cn(
        '@container w-full min-w-0 overflow-hidden text-ink',
        variant === 'raised' && 'rounded-lg bg-raised shadow-xs',
        FOCUS_TARGET,
        className,
      )}
    >
      <header
        data-slot="match-review-head"
        className={cn(
          'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line',
          variant === 'raised' ? 'px-4 py-3' : 'px-0 pb-3',
        )}
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p
            id={`${baseId}-title`}
            data-slot="match-review-title"
            dir="auto"
            className="m-0 min-w-0 text-start text-sm font-medium text-ink wrap-anywhere"
          >
            {heading}
          </p>
          <span
            role="status"
            data-slot="match-review-progress"
            className="font-numeric text-xs text-ink-mute tabular-nums"
          >
            {words.progress(confirmedCount, items.length)}
          </span>
        </div>

        {items.length > 1 ? (
          <ToggleGroup<MatchFilter>
            aria-label={allWords.filters.label}
            value={effectiveFilter}
            onValueChange={setFilter}
            animated={animated}
            className="max-w-full"
          >
            <ToggleGroupItem value="all" className="px-(--pad-sm) text-xs">
              {words.all}
            </ToggleGroupItem>
            <ToggleGroupItem value="needsReview" className="px-(--pad-sm) text-xs">
              {words.needsReview}
            </ToggleGroupItem>
            <ToggleGroupItem value="confirmed" className="px-(--pad-sm) text-xs">
              {words.confirmed}
            </ToggleGroupItem>
          </ToggleGroup>
        ) : null}
      </header>

      {visibleItems.length > 0 ? (
        <ul role="list" data-slot="match-review-list" className="m-0 list-none divide-y divide-line p-0">
          {visibleItems.map((item, index) => {
            const suggestedTarget = defaultTargetOf(item, validTargets)
            const assignment = values[item.id] ?? { target: suggestedTarget, confirmed: false }
            const corrected = assignment.target !== suggestedTarget
            const hasUnknownSuggestion =
              typeof item.suggested === 'string' && item.suggested !== '' && suggestedTarget === null
            const confidence =
              !hasUnknownSuggestion &&
              typeof item.confidence === 'number' &&
              Number.isFinite(item.confidence) &&
              item.confidence >= 0 &&
              item.confidence <= 1
                ? item.confidence
                : undefined
            const rawRowError =
              problemFields && !clearedFields.has(item.id) && Object.prototype.hasOwnProperty.call(problemFields, item.id)
                ? problemFields[item.id]
                : undefined
            const rowError = typeof rawRowError === 'string' && rawRowError.trim() !== '' ? rawRowError : undefined
            const rowReasonId = item.reason ? `${baseId}-reason-${index}` : undefined
            const rowErrorId = rowError ? `${baseId}-error-${index}` : undefined
            const describedBy = [rowReasonId, rowErrorId].filter(Boolean).join(' ') || undefined

            return (
              <li
                key={item.id}
                data-slot="match-review-row"
                data-item-id={item.id}
                data-confirmed={assignment.confirmed ? '' : undefined}
                data-corrected={corrected ? '' : undefined}
                className={cn('flex min-w-0 flex-col gap-2 py-3', variant === 'raised' ? 'px-4' : 'px-0')}
              >
                <div className="flex min-w-0 flex-col gap-2 @md:flex-row @md:items-start @md:justify-between @md:gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span
                        data-slot="match-review-item-label"
                        dir="auto"
                        className="min-w-0 text-start text-sm font-medium text-ink wrap-anywhere"
                      >
                        {item.label}
                      </span>
                      {item.meta ? (
                        <span
                          data-slot="match-review-item-meta"
                          dir="auto"
                          className="font-numeric shrink-0 text-xs text-ink-mute tabular-nums"
                        >
                          {item.meta}
                        </span>
                      ) : null}
                    </div>
                    {item.detail ? (
                      <p
                        data-slot="match-review-item-detail"
                        dir="auto"
                        className="m-0 text-start text-xs text-ink-soft wrap-anywhere"
                      >
                        {item.detail}
                      </p>
                    ) : null}
                    {item.reason ? (
                      <p
                        id={rowReasonId}
                        data-slot="match-review-item-reason"
                        dir="auto"
                        className="m-0 text-start text-xs text-ink-mute wrap-anywhere"
                      >
                        {item.reason}
                      </p>
                    ) : null}
                  </div>

                  <div data-slot="match-review-picker" className="w-full min-w-0 @md:w-56 @md:shrink-0">
                    {useSearchable ? (
                      <SearchableSelect
                        options={searchableOptions}
                        value={allowUnmatched ? (assignment.target ?? unmatchedToken) : assignment.target}
                        onValueChange={(nextValue) => handleTargetChange(item.id, nextValue)}
                        placeholder={pickerPlaceholder}
                        aria-label={item.label}
                        aria-describedby={describedBy}
                        invalid={rowError !== undefined}
                        disabled={isPending}
                        animated={animated}
                      />
                    ) : (
                      <Select
                        options={selectOptions}
                        groups={selectGroups.length > 0 ? selectGroups : undefined}
                        value={assignment.target ?? unmatchedToken}
                        onValueChange={(nextValue) => handleTargetChange(item.id, nextValue)}
                        placeholder={pickerPlaceholder}
                        aria-label={item.label}
                        aria-describedby={describedBy}
                        invalid={rowError !== undefined}
                        disabled={isPending}
                        animated={animated}
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {confidence !== undefined ? (
                    <span
                      data-slot="match-review-confidence"
                      className="font-numeric min-w-0 text-xs text-ink-soft tabular-nums"
                    >
                      <SwapLabel
                        first={`${aiWords.confidence} · ${percentFormatter.format(confidence)}`}
                        second={aiWords.corrected}
                        showSecond={corrected}
                        align="start"
                      />
                    </span>
                  ) : corrected ? (
                    <span data-slot="match-review-confidence" className="min-w-0 text-xs text-ink-soft">
                      {aiWords.corrected}
                    </span>
                  ) : null}
                  <div data-slot="match-review-confirm" className="ms-auto shrink-0">
                    <Checkbox
                      checked={assignment.confirmed}
                      disabled={isPending || (!allowUnmatched && assignment.target === null)}
                      animated={animated}
                      label={
                        <>
                          {words.confirmRow} <span className="sr-only">{item.label}</span>
                        </>
                      }
                      onCheckedChange={(checked) => handleConfirmRowChange(item.id, checked === true)}
                    />
                  </div>
                </div>

                {rowError ? (
                  <p
                    id={rowErrorId}
                    role="alert"
                    data-slot="match-review-row-error"
                    className="m-0 rounded-md bg-destructive-soft px-3 py-2 text-start text-xs text-destructive wrap-anywhere"
                  >
                    {rowError}
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : (
        <div
          data-slot="match-review-empty"
          className={cn(
            'flex flex-wrap items-center justify-between gap-2 text-sm text-ink-mute',
            variant === 'raised' ? 'px-4 py-4' : 'px-0 py-4',
          )}
        >
          <p className="m-0">
            {items.length === 0
              ? allWords.combobox.empty
              : effectiveFilter === 'needsReview'
                ? words.allConfirmed
                : words.noneConfirmed}
          </p>
          {items.length > 0 && effectiveFilter !== 'all' ? (
            <Button
              data-slot="match-review-show-all"
              variant="ghost"
              size="sm"
              animated={animated}
              onClick={() => setFilter('all')}
            >
              {words.showAll}
            </Button>
          ) : null}
        </div>
      )}

      {onConfirm || showBatchConfirm ? (
        <footer
          data-slot="match-review-foot"
          className={cn(
            'flex flex-col gap-3 border-t border-line',
            variant === 'raised' ? 'px-4 py-3' : 'px-0 pt-3',
          )}
        >
          {problemText ? <Note tone="error" title={problemText} /> : null}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {showBatchConfirm ? (
              <Button
                data-slot="match-review-mark-all"
                variant="ghost"
                size="sm"
                disabled={isPending}
                animated={animated}
                onClick={handleMarkAllConfirmed}
              >
                {words.markAllConfirmed}
              </Button>
            ) : null}
            {onConfirm ? (
              <Button
                data-slot="match-review-submit"
                variant="outline"
                size="sm"
                className="ms-auto"
                loading={isPending}
                disabled={items.length === 0}
                animated={animated}
                onClick={handleConfirm}
              >
                {confirmLabel ?? words.confirmAll}
              </Button>
            ) : null}
          </div>
        </footer>
      ) : null}
    </section>
  )
}
