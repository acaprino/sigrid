// A compact receipt for an autonomous action that has already been carried out: what happened, its outcome (`done`,
// `partial`, `failed`, or `undone`) shown with both a semantic icon and a localized word (never colour alone),
// optional actor and timestamp, optional expandable facts (`Disclosure` + `DescriptionList`), an optional link to
// open the affected item (`ghost`), and an optional Undo (`outline`, hidden once `undone`).
// Host-owned only: this component renders confirmed outcomes and safe Undo directly from host/app code (standalone
// or inside `Chat.cards`) and is never exposed in `SIGRID_GENERATIVE`, so a model can never forge a completed-action
// receipt or an Undo control.
// Defaults to the quiet recessed surface (`variant="quiet"`, `bg-paper-2`) matching settled `PermissionRequest`
// receipts; `variant="raised"` lifts it onto a standalone card (`bg-raised shadow-xs`), and `variant="plain"` omits
// the surface for nesting inside a `Card` or `Chat.cards` (R4). Uses zero solid primary buttons (R3) and gates
// `onUndo` with `useDecision` so rapid double-clicks trigger Undo once while failures show an inline error `Note`
// and re-enable Undo for retry.
import * as React from 'react'
import { Icon, type IconName } from '../icons'
import { FOCUS_TARGET } from '../internal/focus-target'
import { useRequestHost } from '../internal/request-host'
import { useDecision, type AnswerResult } from '../internal/use-decision'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { useLocale, useWords } from '../words'
import { DescriptionList, type DescriptionItem } from './description-list'
import { Disclosure } from './disclosure'
import { Note } from './note'

/** Confirmed outcome of an autonomous action shown by `ActionReceipt`. */
export type ActionReceiptStatus = 'done' | 'partial' | 'failed' | 'undone'

export type ActionReceiptProps = {
  /** What was done, in the host's own words («Moved 14 invoices to Q4 Archive»). */
  readonly title: string
  /** Confirmed outcome of the action: `'done'` by default. When `'undone'`, the Undo button is omitted. */
  readonly status?: ActionReceiptStatus | undefined
  /** Optional short detail explaining what changed or what was skipped. */
  readonly detail?: string | undefined
  /** Optional key-value facts tucked behind a closed `Disclosure` («Details»). */
  readonly facts?: readonly DescriptionItem[] | undefined
  /** When the action completed, in epoch milliseconds; formatted with the active locale. */
  readonly at?: number | undefined
  /** Who or what performed the action (an agent, automation, or teammate). */
  readonly by?: string | undefined
  /** Opens the affected item or audit entry without affecting Undo state. */
  readonly onOpen?: (() => void) | undefined
  /** Custom label for the Open button. Absent: localized «Open». */
  readonly openLabel?: string | undefined
  /**
   * Reverses the action when reversible. Hidden while `status === 'undone'`. Return a promise to lock duplicate
   * presses while in flight; rejecting or resolving to `{ problem }` shows an inline error `Note` and re-enables Undo.
   */
  readonly onUndo?: (() => void | AnswerResult | Promise<void | AnswerResult>) | undefined
  /** Custom label for the Undo button. Absent: localized «Undo». */
  readonly undoLabel?: string | undefined
  /** Surface weight: `'quiet'` (`bg-paper-2`, default), `'raised'` (`bg-raised shadow-xs`), or `'plain'` (flush, R4). */
  readonly variant?: 'quiet' | 'raised' | 'plain' | undefined
  /** Controls disclosure and button motion. Absent: inherits `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

/** A failed Undo leaves the action reversible, so the person can try again. */
const REPEATABLE = () => false

const STATUS_META: Record<ActionReceiptStatus, { readonly icon: IconName; readonly tone: string }> = {
  done: { icon: 'checkCircle', tone: 'text-success' },
  partial: { icon: 'alert', tone: 'text-warning' },
  failed: { icon: 'error', tone: 'text-destructive' },
  undone: { icon: 'undo', tone: 'text-ink-mute' },
}

/** Host-owned receipt for a confirmed autonomous action, with semantic status, expandable facts and safe async Undo. */
export function ActionReceipt({
  title,
  status = 'done',
  detail,
  facts,
  at,
  by,
  onOpen,
  openLabel,
  onUndo,
  undoLabel,
  variant = 'quiet',
  animated,
  className,
}: ActionReceiptProps): React.ReactElement {
  const words = useWords().actionReceipt
  const locale = useLocale()
  const id = React.useId()
  const cardRef = React.useRef<HTMLElement>(null)

  const knownStatus: ActionReceiptStatus =
    status === 'done' || status === 'partial' || status === 'failed' || status === 'undone' ? status : 'done'
  const knownVariant = variant === 'raised' || variant === 'plain' ? variant : 'quiet'
  const meta = STATUS_META[knownStatus]
  const statusWord = words.statuses[knownStatus]

  const { pending, problem, run } = useDecision<'undo'>(knownStatus, REPEATABLE)
  const { announce, spoken, marks } = useRequestHost(false)
  const problemText = problem ? problem.text || words.undoFailed : null

  const timestamp = React.useMemo(() => {
    if (at === undefined || !Number.isFinite(at)) return null
    const date = new Date(at)
    if (Number.isNaN(date.getTime())) return null
    return {
      iso: date.toISOString(),
      label: new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(date),
    }
  }, [at, locale])

  const showOpen = onOpen !== undefined
  const showUndo = onUndo !== undefined && knownStatus !== 'undone'
  const hasFacts = facts !== undefined && facts.length > 0

  // Announce status transitions once (e.g. done -> undone) without speaking initial render state.
  const prevStatusRef = React.useRef(knownStatus)
  React.useEffect(() => {
    if (prevStatusRef.current === knownStatus) return
    prevStatusRef.current = knownStatus
    announce(words.news(title, statusWord))
  }, [announce, knownStatus, statusWord, title, words])

  // Undo unmounts when status settles to 'undone': keep keyboard focus anchored on the card instead of body.
  const heldRef = React.useRef(false)
  if (cardRef.current) heldRef.current = cardRef.current.contains(cardRef.current.ownerDocument.activeElement)
  const hadUndoRef = React.useRef(showUndo)
  React.useEffect(() => {
    const undoRemoved = hadUndoRef.current && !showUndo
    hadUndoRef.current = showUndo
    if (!undoRemoved || !heldRef.current) return
    const card = cardRef.current
    if (!card) return
    const active = card.ownerDocument.activeElement
    if (!active || active === active.ownerDocument.body || active.matches(':disabled')) {
      card.focus({ preventScroll: true })
    }
  }, [showUndo])

  const handleUndo = () => {
    if (!onUndo || pending === 'undo') return
    run('undo', () => {
      const result = onUndo()
      if (result !== null && typeof result === 'object' && 'problem' in result && !('then' in result)) {
        return Promise.resolve(result)
      }
      return result
    })
  }

  return (
    <article
      ref={cardRef}
      tabIndex={-1}
      {...marks}
      aria-labelledby={`${id}-title`}
      data-slot="action-receipt"
      data-status={knownStatus}
      data-variant={knownVariant}
      className={cn(
        'flex min-w-0 flex-col gap-2 text-ink',
        knownVariant === 'quiet' && 'rounded-lg bg-paper-2 p-3',
        knownVariant === 'raised' && 'rounded-lg bg-raised p-3 shadow-xs',
        FOCUS_TARGET,
        className,
      )}
    >
      {spoken !== null ? (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      ) : null}
      <div data-slot="action-receipt-head" className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 grow basis-48 items-start gap-2">
          <span
            data-slot="action-receipt-mark"
            aria-hidden="true"
            className={cn('mt-0.5 inline-flex shrink-0', meta.tone)}
          >
            <Icon name={meta.icon} className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p
              id={`${id}-title`}
              data-slot="action-receipt-title"
              dir="auto"
              className={cn(
                'm-0 text-sm font-medium wrap-anywhere',
                knownStatus === 'undone' ? 'text-ink-soft' : 'text-ink',
              )}
            >
              {title}
            </p>
            <p
              data-slot="action-receipt-meta"
              className="m-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-ink-mute"
            >
              <span
                data-slot="action-receipt-status"
                className={cn(
                  'font-medium',
                  knownStatus === 'partial' || knownStatus === 'failed' ? meta.tone : 'text-ink-soft',
                )}
              >
                {statusWord}
              </span>
              {by ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span data-slot="action-receipt-by" dir="auto" className="min-w-0 wrap-anywhere">
                    {by}
                  </span>
                </>
              ) : null}
              {timestamp ? (
                <>
                  <span aria-hidden="true">·</span>
                  <time
                    data-slot="action-receipt-time"
                    dateTime={timestamp.iso}
                    suppressHydrationWarning
                    className="font-numeric tabular-nums whitespace-nowrap"
                  >
                    {timestamp.label}
                  </time>
                </>
              ) : null}
            </p>
            {detail ? (
              <p
                data-slot="action-receipt-detail"
                dir="auto"
                className="m-0 pt-0.5 text-xs text-ink-soft wrap-anywhere"
              >
                {detail}
              </p>
            ) : null}
          </div>
        </div>

        {showOpen || showUndo ? (
          <div data-slot="action-receipt-actions" className="flex shrink-0 flex-wrap items-center gap-2">
            {showOpen ? (
              <Button
                data-slot="action-receipt-open"
                variant="ghost"
                size="sm"
                animated={animated}
                aria-describedby={`${id}-title`}
                onClick={onOpen}
              >
                {openLabel ?? words.open}
              </Button>
            ) : null}
            {showUndo ? (
              <Button
                data-slot="action-receipt-undo"
                variant="outline"
                size="sm"
                animated={animated}
                loading={pending === 'undo'}
                aria-describedby={`${id}-title`}
                onClick={handleUndo}
              >
                {undoLabel ?? words.undo}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {problemText ? <Note tone="error" title={problemText} /> : null}

      {hasFacts ? (
        <div data-slot="action-receipt-facts" className="border-t border-line pt-2">
          <Disclosure
            label={words.details}
            summary={String(facts.length)}
            summaryWhen="closed"
            animated={animated}
          >
            <DescriptionList items={facts} />
          </Disclosure>
        </div>
      ) : null}
    </article>
  )
}
