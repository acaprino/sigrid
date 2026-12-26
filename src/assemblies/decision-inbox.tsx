// Open decisions waiting for human input, in one raised card: a live count header at the top, hairline-separated
// decision rows below, optional metadata/tags for scope (e.g. plugin and harness), a link to the request and up to two quick answers per row.
// Answering confirms the choice briefly in place, folds the row away and opens the next folded decision while keeping
// keyboard focus anchored inside the card. Follows R3 (never renders multiple solid primary buttons in an inbox: main
// answer is `outline`, alternative is `ghost`), R4 (one raised surface with hairlines, no nested cards), RTL logical
// properties, coarse-pointer 44px hit areas, forced-colors borders and English/Italian words.
// A `tone` is a mark and a word beside the title, open or folded, never a colour alone. What happens is said once, by
// one live region: the answer given. How many are left is in the head, for who looks for it.
'use client'

import * as React from 'react'
import { Icon } from '../icons'
import { useMotionAllowed } from '../internal/motion'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { Badge } from '../primitives/badge'
import { Button } from '../primitives/button'
import { useLocale, useWords } from '../words'

/** Which of the two quick answers the person picked. */
export type DecisionAnswer = 'primary' | 'secondary'

/** One open decision shown in `DecisionInbox`. */
export type DecisionItem = {
  readonly id: string
  /** What needs to be decided («Replace legacy hook?», «Remove unused manifest?»). */
  readonly title: string
  /** Short context under the title explaining the impact. */
  readonly detail?: string | undefined
  /** Quiet context tags shown beside or under the title (plugin, harness, target). */
  readonly tags?: readonly string[] | undefined
  /** The decision needs care, or takes something away: a mark and a word beside the title («Needs care», «Risky»). */
  readonly tone?: 'default' | 'warning' | 'danger' | undefined
  /** Main recommended answer label (`outline` button). */
  readonly primary?: string | undefined
  /** Alternative answer label (`ghost` button). */
  readonly secondary?: string | undefined
  /** Starts folded to one muted line — click or press Enter to expand. */
  readonly collapsed?: boolean | undefined
}

export type DecisionInboxProps = {
  /** Decisions in priority order. One that was answered, left the list and is passed again opens again: the app's Undo. */
  decisions: readonly DecisionItem[]
  /** Open the request without answering or folding it. Works with or without quick answers. */
  onOpen?: ((decision: DecisionItem) => void) | undefined
  /** Called when the person picks an answer. A rejected promise leaves the decision open. */
  onDecide?: ((decision: DecisionItem, answer: DecisionAnswer) => void | Promise<void>) | undefined
  /** Accessible region name. Absent: localized «Decisions» / «Decisioni». */
  label?: string | undefined
  /** Quiet message shown once all decisions are answered. Absent: localized default. */
  emptyText?: string | undefined
  /** Milliseconds to show the inline confirmation before folding the answered row away. Default `900`. */
  foldDelayMs?: number | undefined
  /** Row fold and confirmation transitions follow motion preferences. Absent: follows `MotionProvider`. */
  animated?: boolean | undefined
  className?: string | undefined
}

type RowState = {
  open: boolean
  /** Opened after the first view (by the person, or as the next one once the row above was answered): it reveals in place. */
  revealed?: boolean | undefined
  answered?: string | undefined
  gone?: boolean | undefined
  /** The answer in flight: its button shows the wait and the other one is out of reach until it settles. */
  pending?: DecisionAnswer | undefined
  error?: boolean | undefined
}

/** Triage inbox for open decisions with optional quick answers: confirms in place, folds away, and unfolds the next item. */
function DecisionInbox({
  decisions,
  onOpen,
  onDecide,
  label,
  emptyText,
  foldDelayMs = 900,
  animated,
  className,
}: DecisionInboxProps) {
  const words = useWords().decisionInbox
  const locale = useLocale()
  const motionAllowed = useMotionAllowed(animated)

  const [rows, setRows] = React.useState<Record<string, RowState>>(() =>
    Object.fromEntries(decisions.map((decision) => [decision.id, { open: !decision.collapsed }])),
  )
  const [announcement, setAnnouncement] = React.useState('')
  // An answered decision that left the list and comes back was taken back by the app: it opens again.
  const ids = decisions.map((decision) => decision.id)
  const [known, setKnown] = React.useState<readonly string[]>(ids)
  if (ids.length !== known.length || ids.some((id, index) => id !== known[index])) {
    setKnown(ids)
    const before = new Set(known)
    const returned = decisions.filter((decision) => !before.has(decision.id) && rows[decision.id]?.answered)
    if (returned.length > 0) {
      setRows((prev) => ({ ...prev, ...Object.fromEntries(returned.map((decision) => [decision.id, { open: !decision.collapsed }])) }))
      setAnnouncement('')
    }
  }
  const rootRef = React.useRef<HTMLElement>(null)
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())
  const pendingRef = React.useRef(new Set<string>())
  const focusRequest = React.useRef<{ previous: HTMLElement; id?: string | undefined } | null>(null)
  React.useLayoutEffect(() => {
    const request = focusRequest.current
    const root = rootRef.current
    focusRequest.current = null
    if (!request || !root) return
    const doc = root.ownerDocument
    if (doc.activeElement !== request.previous && doc.activeElement !== doc.body) return
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-slot="decision-inbox-row"]:not([data-answered])'))
    const row = request.id ? items.find((item) => item.dataset['decisionId'] === request.id) : items[0]
    const target = row?.querySelector<HTMLButtonElement>('button:not(:disabled)') ?? root
    target.focus()
  }, [rows])

  React.useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const stateOf = (decision: DecisionItem): RowState => rows[decision.id] ?? { open: !decision.collapsed }

  const openCount = decisions.filter((decision) => !stateOf(decision).answered).length
  const formattedCount = new Intl.NumberFormat(locale).format(openCount)
  const allClear = openCount === 0

  // A pointer press opens the row in place; the keyboard opens it at once, as every other disclosure does.
  const expandRow = (id: string, trigger: HTMLButtonElement, byPointer: boolean) => {
    if (trigger === trigger.ownerDocument.activeElement) focusRequest.current = { previous: trigger, id }
    setRows((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { open: false }), open: true, revealed: byPointer },
    }))
  }

  const foldRow = (decidedId: string) => {
    // A decision taken back before its fold is no longer answered: it stays.
    setRows((prev) => (prev[decidedId]?.answered ? { ...prev, [decidedId]: { ...prev[decidedId], gone: true } } : prev))
  }

  const confirmAnswer = (decision: DecisionItem, answer: DecisionAnswer, source: HTMLButtonElement) => {
    const chosenText = answer === 'primary' ? decision.primary : decision.secondary
    if (!chosenText) return
    const active = source.ownerDocument.activeElement
    const row = source.closest('[data-slot="decision-inbox-row"]')
    if (active instanceof HTMLElement && row?.contains(active)) focusRequest.current = { previous: active }
    setRows((prev) => {
      const next = { ...prev, [decision.id]: { open: true, answered: chosenText } }
      const nextFolded = decisions.find((item) => !(next[item.id] ?? { open: !item.collapsed }).open)
      if (nextFolded) next[nextFolded.id] = { open: true, revealed: true }
      return next
    })
    setAnnouncement(words.decided(decision.title, chosenText))

    const existingTimer = timersRef.current.get(decision.id)
    if (existingTimer !== undefined) clearTimeout(existingTimer)

    if (foldDelayMs <= 0) {
      foldRow(decision.id)
      return
    }
    const timer = setTimeout(() => {
      timersRef.current.delete(decision.id)
      foldRow(decision.id)
    }, foldDelayMs)
    timersRef.current.set(decision.id, timer)
  }

  const decide = (decision: DecisionItem, answer: DecisionAnswer, source: HTMLButtonElement) => {
    if (pendingRef.current.has(decision.id)) return false
    const fail = () => {
      setRows((prev) => ({ ...prev, [decision.id]: { open: true, error: true } }))
      return false
    }
    try {
      const response = onDecide?.(decision, answer)
      if (response === undefined) {
        confirmAnswer(decision, answer, source)
        return
      }
      pendingRef.current.add(decision.id)
      setRows((prev) => ({ ...prev, [decision.id]: { open: true, pending: answer } }))
      return response.then(() => confirmAnswer(decision, answer, source), fail).finally(() => pendingRef.current.delete(decision.id))
    } catch {
      return fail()
    }
  }

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      data-slot="decision-inbox"
      data-clear={allClear ? '' : undefined}
      data-animated={motionAllowed ? '' : undefined}
      aria-label={label ?? words.label}
      className={cn(
        'w-full min-w-0 overflow-hidden rounded-lg bg-raised text-ink shadow-xs',
        FOCUS_TARGET,
        className,
      )}
    >
      <header
        data-slot="decision-inbox-head"
        className="flex min-h-11 items-center gap-2 border-b border-line px-4 py-2 text-sm font-medium text-ink"
      >
        {allClear ? (
          <>
            <Icon name="checkCircle" aria-hidden="true" className="size-4 shrink-0 text-success" />
            <span>{words.allCaughtUp}</span>
          </>
        ) : (
          <>
            <Icon name="alert" aria-hidden="true" className="size-4 shrink-0 text-warning" />
            <span className="font-numeric">{words.needsInput(formattedCount, openCount)}</span>
          </>
        )}
      </header>

      <div data-slot="decision-inbox-body" className="min-w-0">
        {decisions.map((decision) => {
          const row = stateOf(decision)
          const isOpen = row.open
          const isGone = row.gone === true
          const tone = decision.tone === 'warning' || decision.tone === 'danger' ? decision.tone : null
          return (
            <div
              key={decision.id}
              data-decision-id={decision.id}
              data-slot="decision-inbox-row"
              data-open={isOpen ? '' : undefined}
              data-answered={row.answered ? '' : undefined}
              data-gone={isGone ? '' : undefined}
              inert={isGone}
              aria-busy={row.pending ? true : undefined}
              className="min-w-0"
            >
              <div data-slot="decision-inbox-row-inner" className="min-h-0 overflow-hidden">
                <div
                  data-slot="decision-inbox-item"
                  className={cn('min-w-0', isOpen ? 'px-4 pt-4 pb-4' : 'p-0')}
                >
                  {isOpen ? (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p data-slot="decision-inbox-title" dir="auto" className="min-w-0 text-start text-sm font-medium text-ink wrap-anywhere">
                        {decision.title}
                      </p>
                      {tone ? (
                        <Badge data-slot="decision-inbox-tone" variant="secondary" tone={tone}>
                          <Icon name="alert" aria-hidden="true" />
                          {words[tone]}
                        </Badge>
                      ) : null}
                      {decision.tags && decision.tags.length > 0 ? (
                        <div data-slot="decision-inbox-tags" className="flex flex-wrap items-center gap-1">
                          {decision.tags.map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-slot="decision-inbox-folded"
                      dir="auto"
                      title={decision.title}
                      aria-label={tone ? `${words.expand(decision.title)}, ${words[tone]}` : words.expand(decision.title)}
                      onClick={(event) => expandRow(decision.id, event.currentTarget, event.detail > 0)}
                      className={cn(
                        'flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-start text-sm text-ink-mute hover:bg-ink/4 hover:text-ink active:bg-ink/9',
                        EASE_COLOURS,
                        FOCUS_RING_INSET,
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{decision.title}</span>
                      {tone ? (
                        <span className={cn('inline-flex shrink-0 items-center gap-1 text-2xs', tone === 'danger' ? 'text-destructive' : 'text-warning')}>
                          <Icon name="alert" aria-hidden="true" className="size-3.5" />
                          {words[tone]}
                        </span>
                      ) : null}
                      {decision.tags && decision.tags.length > 0 ? (
                        <span className="max-w-2/5 min-w-0 shrink truncate text-2xs text-ink-mute">{decision.tags.join(' · ')}</span>
                      ) : null}
                    </button>
                  )}

                  {isOpen ? (
                    // The clip of the reveal is 4px wider than the content, so the focus ring of an answer is whole.
                    <div data-slot="decision-inbox-content" data-reveal={motionAllowed && row.revealed ? '' : undefined} className="-m-1 min-w-0 p-1">
                      {decision.detail ? (
                        <p data-slot="decision-inbox-detail" dir="auto" className="mt-1 text-start text-sm text-ink-soft whitespace-pre-line wrap-anywhere">
                          {decision.detail}
                        </p>
                      ) : null}
                      {row.error ? <p role="alert" className="mt-1 text-sm text-destructive">{words.answerFailed}</p> : null}

                      {row.answered || onOpen || decision.primary || decision.secondary ? (
                        <div data-slot="decision-inbox-actions" className="mt-3 flex min-h-8 flex-wrap items-center gap-2">
                          {row.answered ? (
                            <span
                              data-slot="decision-inbox-done"
                              className="inline-flex min-h-8 max-w-full items-center gap-2 rounded-md bg-success-soft px-3 py-1 text-xs font-medium text-success"
                            >
                              <Icon name="checkCircle" aria-hidden="true" className="size-3.5 shrink-0" />
                              <span dir="auto" className="min-w-0 wrap-anywhere">
                                {row.answered}
                              </span>
                            </span>
                          ) : (
                            <>
                              {onOpen ? (
                                <Button data-slot="decision-inbox-open" variant="ghost" size="sm" animated={animated}
                                  aria-label={words.openItem(decision.title)} disabled={Boolean(row.pending)} onClick={() => onOpen(decision)}>
                                  {words.open}
                                </Button>
                              ) : null}
                              {decision.primary ? <Button
                                data-slot="decision-inbox-primary"
                                variant="outline"
                                size="sm"
                                animated={animated}
                                disabled={row.pending === 'secondary'}
                                onAction={(event) => decide(decision, 'primary', event.currentTarget)}
                              >
                                {decision.primary}
                              </Button> : null}
                              {decision.secondary ? <Button
                                data-slot="decision-inbox-secondary"
                                variant="ghost"
                                size="sm"
                                animated={animated}
                                disabled={row.pending === 'primary'}
                                onAction={(event) => decide(decision, 'secondary', event.currentTarget)}
                              >
                                {decision.secondary}
                              </Button> : null}
                            </>
                          )}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })}

        {allClear ? (
          <p data-slot="decision-inbox-empty" className="m-0 px-4 py-4 text-sm text-ink-mute">
            {emptyText ?? words.empty}
          </p>
        ) : null}
      </div>

      <span data-slot="decision-inbox-sr" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  )
}

export { DecisionInbox }
