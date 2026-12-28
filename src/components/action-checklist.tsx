// Editable action checklist for reviewing, toggling and optionally extending a set of proposed steps before confirming.
// Renders on one raised card (`bg-raised shadow-xs`, R4) by default, or flat without a card surface (`variant="plain"`)
// when nested inside a `Card` or `Form`. Hairline-separated rows keep `Checkbox` controls accessible by click and Space,
// while `locked` items stay fixed to their initial checked state with their `lockedReason` shown in quiet text. Optional
// inline `allowAdd` appends checked items with stable unique IDs, and an optional `outline` Confirm button (R3: never
// solid primary) is gated through `useDecision` so slow async handlers cannot double-submit and `{ problem }` or
// rejections render an inline error `Note` without discarding the person's selections.
import * as React from 'react'
import { Icon } from '../icons'
import { FOCUS_TARGET } from '../internal/focus-target'
import { useDecision, type AnswerResult } from '../internal/use-decision'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { Input } from '../primitives/input'
import { useWords } from '../words'
import { Note } from './note'

/** One selectable or locked step inside `ActionChecklist`. */
export type ChecklistItem = {
  readonly id: string
  readonly label: string
  readonly detail?: string | undefined
  readonly meta?: string | undefined
  /** Initial checked state (`true` when omitted). Locked items remain fixed to this state. */
  readonly checked?: boolean | undefined
  /** When `true`, the item cannot be toggled and displays `lockedReason` if supplied. */
  readonly locked?: boolean | undefined
  /** Quiet explanation displayed beneath a `locked` item. */
  readonly lockedReason?: string | undefined
}

export type ActionChecklistProps = {
  /** Optional heading displayed at the start of the header beside the selected count. */
  readonly title?: string | undefined
  /** Accessible name for the checklist region when `title` is absent or needs override. */
  readonly label?: string | undefined
  /** Ordered checklist items to review. */
  readonly items: readonly ChecklistItem[]
  /** Controlled list of checked item IDs. Locked items still enforce their initial checked state. */
  readonly checkedIds?: readonly string[] | undefined
  /** Called with the updated checked item IDs whenever an item is toggled or added. */
  readonly onCheckedIdsChange?: ((ids: string[]) => void) | undefined
  /** Called with the labels of currently checked user-added items whenever they change. */
  readonly onAddedChange?: ((added: readonly string[]) => void) | undefined
  /**
   * Optional confirmation handler receiving the checked IDs and the labels of checked user-added items.
   * Return a promise to lock duplicate clicks; return `{ problem }` to display an inline error note.
   */
  readonly onConfirm?:
    | ((checkedIds: readonly string[], added: readonly string[]) => void | AnswerResult | Promise<void | AnswerResult>)
    | undefined
  /** Override for the footer confirmation button label. */
  readonly confirmLabel?: string | undefined
  /** Show an inline text field and ghost Add button so the person can append extra checked steps. */
  readonly allowAdd?: boolean | undefined
  /** Placeholder text for the inline add input when `allowAdd` is enabled. */
  readonly addPlaceholder?: string | undefined
  /** `'raised'` (default): standalone card surface. `'plain'`: omits card surface when nested inside a `Card` or `Form` (R4). */
  readonly variant?: 'raised' | 'plain' | undefined
  /** Marks unlocked checkboxes as invalid (`aria-invalid`) when embedded inside an outer form validation flow. */
  readonly invalid?: boolean | undefined
  /** Shows a quiet ink required indicator beside `title` when at least one checked step is required by an outer form. */
  readonly required?: boolean | undefined
  /** Disables toggling, adding and confirming across the entire checklist. */
  readonly disabled?: boolean | undefined
  /** Motion override forwarded to child controls. Absent: follows `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

type AddedItem = {
  readonly id: string
  readonly label: string
}

const REPEATABLE = () => false

function isSyncProblem(value: unknown): value is { readonly problem: string } {
  if (typeof value !== 'object' || value === null) return false
  if (typeof (value as { then?: unknown }).then === 'function') return false
  const problem = (value as { problem?: unknown }).problem
  return typeof problem === 'string' && problem !== ''
}

/** Editable checklist card with locked-item protection, inline item addition and double-submit-safe confirmation. */
export function ActionChecklist({
  title,
  label,
  items,
  checkedIds,
  onCheckedIdsChange,
  onAddedChange,
  onConfirm,
  confirmLabel,
  allowAdd = false,
  addPlaceholder,
  variant = 'raised',
  invalid = false,
  required = false,
  disabled = false,
  animated,
  className,
}: ActionChecklistProps): React.ReactElement {
  const words = useWords().actionChecklist
  const id = React.useId()
  const titleId = `${id}-title`
  const rootRef = React.useRef<HTMLElement>(null)
  const addInputRef = React.useRef<HTMLInputElement>(null)
  const restoreAddFocusRef = React.useRef(false)

  const [toggled, setToggled] = React.useState<Readonly<Record<string, boolean>>>({})
  const [addedItems, setAddedItems] = React.useState<readonly AddedItem[]>([])
  const [draft, setDraft] = React.useState('')
  const nextAddId = React.useRef(0)

  const [syncProblem, setSyncProblem] = React.useState<string | null>(null)
  const [syncEpoch, setSyncEpoch] = React.useState(0)
  const { pending, problem, run } = useDecision<'confirm'>(syncEpoch, REPEATABLE)
  const sending = pending === 'confirm'

  const addedIdSet = React.useMemo(() => new Set(addedItems.map((entry) => entry.id)), [addedItems])

  React.useLayoutEffect(() => {
    if (!restoreAddFocusRef.current) return
    restoreAddFocusRef.current = false
    const root = rootRef.current
    if (!root) return
    const active = root.ownerDocument.activeElement
    if (active && active !== root.ownerDocument.body && !active.matches(':disabled')) return
    const target = addInputRef.current && !addInputRef.current.disabled ? addInputRef.current : root
    target.focus({ preventScroll: true })
  }, [addedItems.length])

  const allItems = React.useMemo<readonly ChecklistItem[]>(
    () => [
      ...items,
      ...addedItems.map((entry): ChecklistItem => ({ id: entry.id, label: entry.label, checked: true })),
    ],
    [items, addedItems],
  )

  const effectiveCheckedIds = React.useMemo(() => {
    const controlledSet = checkedIds !== undefined ? new Set(checkedIds) : null
    const out: string[] = []
    for (const item of allItems) {
      const initial = item.checked !== false
      const isChecked =
        item.locked === true
          ? initial
          : controlledSet !== null
            ? controlledSet.has(item.id)
            : Object.prototype.hasOwnProperty.call(toggled, item.id)
              ? Boolean(toggled[item.id])
              : initial
      if (isChecked) out.push(item.id)
    }
    return out
  }, [allItems, checkedIds, toggled])

  const checkedSet = React.useMemo(() => new Set(effectiveCheckedIds), [effectiveCheckedIds])

  const toggleItem = (item: ChecklistItem, nextChecked: boolean) => {
    if (disabled || sending || item.locked === true) return
    const nextSet = new Set(effectiveCheckedIds)
    if (nextChecked) nextSet.add(item.id)
    else nextSet.delete(item.id)
    const nextIds = allItems
      .filter((entry) => (entry.locked === true ? entry.checked !== false : nextSet.has(entry.id)))
      .map((entry) => entry.id)
    if (checkedIds === undefined) {
      setToggled((prev) => ({ ...prev, [item.id]: nextChecked }))
    }
    onCheckedIdsChange?.(nextIds)
    if (onAddedChange && addedItems.length > 0) {
      const nextIdSet = new Set(nextIds)
      onAddedChange(addedItems.filter((entry) => nextIdSet.has(entry.id)).map((entry) => entry.label))
    }
  }

  const handleAdd = () => {
    if (disabled || sending) return
    const trimmed = draft.trim()
    if (trimmed === '') return
    const existingIds = new Set(allItems.map((item) => item.id))
    let generatedId = `added-${++nextAddId.current}`
    while (existingIds.has(generatedId)) {
      generatedId = `added-${++nextAddId.current}`
    }
    const created: AddedItem = { id: generatedId, label: trimmed }
    const nextAdded = [...addedItems, created]
    const nextIds = [...effectiveCheckedIds, generatedId]
    restoreAddFocusRef.current = true
    setAddedItems(nextAdded)
    setDraft('')
    onCheckedIdsChange?.(nextIds)
    if (onAddedChange) {
      const nextIdSet = new Set(nextIds)
      onAddedChange(nextAdded.filter((entry) => nextIdSet.has(entry.id)).map((entry) => entry.label))
    }
  }

  const handleRemoveAdded = (itemId: string) => {
    if (disabled || sending) return
    restoreAddFocusRef.current = true
    const nextAdded = addedItems.filter((entry) => entry.id !== itemId)
    const nextIds = effectiveCheckedIds.filter((entry) => entry !== itemId)
    setAddedItems(nextAdded)
    setToggled((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, itemId)) return prev
      const next = { ...prev }
      delete next[itemId]
      return next
    })
    onCheckedIdsChange?.(nextIds)
    if (onAddedChange) {
      const nextIdSet = new Set(nextIds)
      onAddedChange(nextAdded.filter((entry) => nextIdSet.has(entry.id)).map((entry) => entry.label))
    }
  }

  const handleConfirm = () => {
    if (!onConfirm || disabled || sending) return
    const addedLabels = addedItems.filter((entry) => checkedSet.has(entry.id)).map((entry) => entry.label)
    run('confirm', () => {
      setSyncProblem(null)
      const result = onConfirm(effectiveCheckedIds, addedLabels)
      if (isSyncProblem(result)) {
        setSyncProblem(result.problem)
        setSyncEpoch((prev) => prev + 1)
        return undefined
      }
      return result
    })
  }

  const problemText = syncProblem ?? (problem ? problem.text || words.failed : null)
  const regionName = label && label.trim() !== '' ? { 'aria-label': label } : title ? { 'aria-labelledby': titleId } : { 'aria-label': words.defaultLabel }

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      data-slot="action-checklist"
      data-variant={variant}
      data-required={required ? '' : undefined}
      {...regionName}
      className={cn(
        'flex w-full min-w-0 flex-col gap-3 text-ink',
        variant === 'raised' && 'rounded-lg bg-raised p-4 shadow-xs',
        FOCUS_TARGET,
        className,
      )}
    >
      <header
        data-slot="action-checklist-head"
        className={cn(
          'flex flex-wrap items-baseline justify-between gap-2',
          allItems.length > 0 && 'border-b border-line pb-3',
        )}
      >
        {title ? (
          <p id={titleId} data-slot="action-checklist-title" dir="auto" className="m-0 min-w-0 text-sm font-medium text-ink wrap-anywhere">
            {title}
            {required ? <span aria-hidden="true" className="ms-0.5 text-ink">*</span> : null}
          </p>
        ) : null}
        <span data-slot="action-checklist-count" className="font-numeric ms-auto shrink-0 text-xs text-ink-mute tabular-nums">
          {words.selectedCount(effectiveCheckedIds.length, allItems.length)}
        </span>
      </header>

      {allItems.length > 0 ? (
        <ul role="list" data-slot="action-checklist-list" className="m-0 flex min-w-0 list-none flex-col divide-y divide-line p-0">
          {allItems.map((item, index) => {
            const isChecked = checkedSet.has(item.id)
            const isAdded = addedIdSet.has(item.id)
            const rowDisabled = disabled || item.locked === true
            const rowId = `${id}-item-${index}`
            const detailId = item.detail ? `${rowId}-detail` : undefined
            const lockedId = item.locked && item.lockedReason ? `${rowId}-locked` : undefined
            const describedBy = [detailId, lockedId].filter((value): value is string => value !== undefined).join(' ') || undefined

            return (
              <li
                key={item.id}
                data-slot="action-checklist-row"
                data-locked={item.locked ? '' : undefined}
                data-added={isAdded ? '' : undefined}
                className="flex min-w-0 items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <Checkbox
                    checked={isChecked}
                    disabled={rowDisabled}
                    {...(invalid && !rowDisabled ? { 'aria-invalid': true as const } : {})}
                    {...(sending && !rowDisabled ? { 'aria-disabled': true as const } : {})}
                    {...(describedBy ? { 'aria-describedby': describedBy } : {})}
                    animated={animated}
                    onCheckedChange={(next) => toggleItem(item, next === true)}
                    label={
                      <span dir="auto" className={cn('font-medium wrap-anywhere', item.locked ? 'text-ink-soft' : 'text-ink')}>
                        {item.label}
                      </span>
                    }
                  />
                  {item.detail ? (
                    <p id={detailId} data-slot="action-checklist-detail" dir="auto" className="m-0 ps-6 text-xs text-ink-mute wrap-anywhere">
                      {item.detail}
                    </p>
                  ) : null}
                  {item.locked && item.lockedReason ? (
                    <p id={lockedId} data-slot="action-checklist-locked-reason" dir="auto" className="m-0 flex items-center gap-1 ps-6 text-xs text-ink-mute wrap-anywhere">
                      <Icon name="lock" className="size-3 shrink-0" />
                      <span>{item.lockedReason}</span>
                    </p>
                  ) : null}
                </div>
                {item.meta ? (
                  <span data-slot="action-checklist-meta" dir="auto" className="font-numeric ms-auto shrink-0 pt-0.5 text-end text-xs text-ink-mute tabular-nums">
                    {item.meta}
                  </span>
                ) : null}
                {isAdded ? (
                  <Button
                    data-slot="action-checklist-remove"
                    variant="ghost"
                    size="icon-xs"
                    disabled={disabled || sending}
                    animated={animated}
                    aria-label={words.removeItem(item.label)}
                    onClick={() => handleRemoveAdded(item.id)}
                  >
                    <Icon name="close" />
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      {allowAdd ? (
        <div data-slot="action-checklist-add" className="flex min-w-0 flex-wrap items-center gap-2 border-t border-line pt-3">
          <div className="min-w-0 flex-1">
            <Input
              ref={addInputRef}
              aria-label={words.addLabel}
              value={draft}
              disabled={disabled}
              readOnly={sending}
              placeholder={addPlaceholder ?? words.addPlaceholder}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
                event.preventDefault()
                if (!event.repeat) handleAdd()
              }}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={<Icon name="plus" />}
            disabled={disabled || sending || draft.trim() === ''}
            animated={animated}
            onClick={handleAdd}
          >
            {words.addLabel}
          </Button>
        </div>
      ) : null}

      {problemText ? <Note tone="error" title={problemText} /> : null}

      {onConfirm ? (
        <footer data-slot="action-checklist-actions" className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
          <Button
            variant="outline"
            size="sm"
            disabled={disabled}
            loading={sending}
            animated={animated}
            onClick={handleConfirm}
          >
            {confirmLabel ?? words.confirm}
          </Button>
        </footer>
      ) : null}
    </section>
  )
}
