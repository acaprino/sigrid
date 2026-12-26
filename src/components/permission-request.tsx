// One scoped answer and its execution receipt. Only the server can settle an uncertain approval.
import * as React from "react"
import { useDeadline } from "../internal/approval-time"
import { ApprovalGuard, useDecision, useDecisionAnnouncement, type AnswerHandler } from '../internal/use-decision'
import { MarkdownBlocks } from './markdown-blocks'
import { ConfirmDialog } from './confirm-dialog'
import { Icon, type IconName } from "../icons"
import { useLocale, useWords } from "../words"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useDecisionStageMorph, useMotionState } from "../internal/motion"
import { Button } from "../primitives/button"
import { ToggleGroup, ToggleGroupItem } from "../primitives/toggle-group"
import { DescriptionList, type DescriptionItem } from "./description-list"
import { Note } from "./note"

export type { AnswerHandler, AnswerResult } from "../internal/use-decision"

/** One thing a request would do, or reach. */
export type PermissionItem = {
  id: string
  /** The thing itself («registry.example.com:443», «src/main.ts»). */
  label: string
  /** The label is code, a host or a path: the monospace face. */
  code?: boolean | undefined
  /** Its facts, names and values («Address», «Declared in»). */
  facts?: readonly (DescriptionItem | null | false | undefined)[] | undefined
}

/** How long an answer holds. */
export type PermissionScope = {
  id: string
  /** Short, as it is one of a few choices side by side («This analysis», «Always»). */
  label: string
}

export type PermissionDecision = {
  allowed: boolean
  text: string
  status?: 'queued' | 'running' | 'done' | 'partial' | 'failed' | 'unknown' | 'expired' | 'replaced' | 'withdrawn'
  detail?: string
  at?: number
  by?: string
  followUp?: { id: string; label: string }
}

export type PermissionRequestProps = {
  /** Who asks and what, whole, in the app's words («npm wants to reach 2 hosts»): the name of the card. */
  title: string
  /** On what, under the title («Project Daodan», «Stripe, live mode»). */
  target?: string | undefined
  /** The icon before the title: one of Sigrid's names. `key` by default. */
  icon?: IconName | undefined
  /** Why it asks, in the asker's own words. */
  reason?: string | undefined
  /** The request needs care: what the person should know before answering, in a warning note. */
  caution?: { title: string; text?: string | undefined } | undefined
  /** Exactly what would happen: the things asked for, each with its facts. */
  items?: readonly PermissionItem[] | undefined
  /** A line under the things («The connection waits for your answer»). */
  note?: string | undefined
  /** How long the answer may hold, as a choice above the answers. One, or none: no choice is shown. */
  scopes?: readonly PermissionScope[] | undefined
  /** The chosen scope, when the app keeps it. */
  scope?: string | undefined
  /** The scope chosen at first, for a card that keeps its own. Absent: the first. */
  defaultScope?: string | undefined
  onScopeChange?: ((scope: string) => void) | undefined
  /** The person allowed it, for the chosen scope (its `id`; `undefined` when the card has no scopes). */
  onAllow?: AnswerHandler<[scope: string | undefined]> | undefined
  /** The person denied it, for the chosen scope. */
  onDeny?: AnswerHandler<[scope: string | undefined]> | undefined
  /** The words of the two buttons, when «Allow» and «Deny» are not exact enough. */
  allowLabel?: string | undefined
  denyLabel?: string | undefined
  /** The app is sending that answer: its button waits and the other is off. */
  busy?: "allow" | "deny" | null | undefined
  /** The answer given: the card is one line that says it (`text`: «Allowed for this analysis»). `null` or absent: it still asks. */
  decision?: PermissionDecision | null | undefined
  /** Device-clock epoch in milliseconds. Use onRenew to revalidate and extend a short deadline. */
  expiresAt?: number
  onRenew?: AnswerHandler<[]>
  onFollowUp?: AnswerHandler<[id: string]>
  /** For irreversible actions, supply caution and a verb with an object in allowLabel. */
  holdToAllow?: boolean
  /** Take the answer back, from the line of a decided request: «Change». Absent: no button. */
  onChange?: (() => void) | undefined
  /** Morphs between the asking card and settled receipt via Motion Primitives. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

/** A single request. A successful submission is only an answer when the host supplies a decision. */
function PermissionRequest({
  title, target, icon = 'key', reason, caution, items, note, scopes, scope, defaultScope, onScopeChange,
  onAllow, onDeny, allowLabel, denyLabel, busy, decision, onChange, animated,
  expiresAt, onRenew, onFollowUp, holdToAllow,
}: PermissionRequestProps) {
  const allWords = useWords()
  const words = allWords.permission
  const locale = useLocale()
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const id = React.useId()
  const [own, setOwn] = React.useState(defaultScope ?? scopes?.[0]?.id)
  const [expanded, setExpanded] = React.useState(false)
  const [confirm, setConfirm] = React.useState(false)
  const known = holdToAllow ? undefined : scopes?.find(item => item.id === (scope ?? own))?.id ?? scopes?.[0]?.id
  const chosen = scope === undefined ? undefined : scopes?.find(item => item.id === scope)?.label
  const card = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const mark = React.useRef<HTMLSpanElement>(null)
  const answer = useDecision(Boolean(decision), allWords.decisionInbox.answerFailed)
  const time = useDeadline(decision ? undefined : expiresAt)
  const fixed = React.useMemo(() => expiresAt === undefined ? '' :
    new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(expiresAt), [expiresAt, locale])
  const sending = busy || answer.pending
  const awaitingAnswer = sending === 'allow' || sending === 'deny'
  const uncertain = !decision && answer.uncertain
  const guard = React.useContext(ApprovalGuard)
  const unconfirmed = !decision && (sending === 'allow' || uncertain)
  React.useLayoutEffect(() => {
    if (!guard || !unconfirmed) return
    guard(id, true)
    return () => guard(id, false)
  }, [guard, id, unconfirmed])
  const expired = !decision && time?.expired && !awaitingAnswer && !uncertain
  const settled = Boolean(decision || expired)
  const status = decision?.status ?? (expired ? 'expired' : undefined)
  const outcome = [status && words[status], decision?.text].filter(Boolean).join(' · ')
  const immediate = status === 'failed' || status === 'partial' || status === 'unknown'
  const success = decision?.allowed && (!status || status === 'done')
  const symbol: IconName = success ? 'check' : status === 'failed' ? 'error' : status === 'partial' ? 'alert' :
    status === 'unknown' ? 'help' : status === 'queued' || status === 'expired' ? 'clock' :
    status === 'running' ? 'refresh' : status === 'replaced' ? 'swap' : 'minus'
  const lock = Boolean(sending || uncertain)
  const titleId = id + '-title'
  const description = [reason && id + '-reason', caution && id + '-caution', fixed && id + '-expiry'].filter(Boolean).join(' ')
  const warn = !settled && !awaitingAnswer && !uncertain && time?.warn
  const local = useDecisionAnnouncement(title, status === 'queued' || status === 'running' ? '' : outcome,
    answer.problem, warn ? words.warning : undefined, expiresAt)
  const focused = React.useRef(false)
  useDecisionStageMorph(card, stage, mark, settled, motion)
  React.useLayoutEffect(() => {
    if (!settled) setExpanded(false)
    if (settled || lock) setConfirm(false)
    const root = card.current
    if (root && (focused.current || confirm) && root.ownerDocument.activeElement === root.ownerDocument.body) {
      root.focus({ preventScroll: true })
    }
  }, [settled, lock, decision?.followUp, confirm])

  const canApprove = !holdToAllow || Boolean(allowLabel?.trim() && caution?.title.trim())
  function submit(allow: boolean) {
    const handler = allow ? onAllow : onDeny
    // Recheck synchronously too. A suspended tab may receive input before its expiry timer runs.
    if (!handler || (allow && !canApprove) || lock || decision || (expiresAt !== undefined && Date.now() >= expiresAt)) return
    setConfirm(false)
    answer.submit(allow ? 'allow' : 'deny', () => handler(known), allow ? allWords.chat.unconfirmed : undefined)
  }

  const facts = <>
    {target && <p className="text-xs text-ink-mute">{target}</p>}
    {reason && <p id={id + '-reason'} data-slot="permission-request-reason" className="text-sm text-ink-soft">{reason}</p>}
    {caution && <Note id={id + '-caution'} tone="warning" announce={false} title={caution.title}>{caution.text}</Note>}
    {!!items?.length && (
      <ul role="list" aria-label={words.asks} data-slot="permission-request-items" className="flex flex-col gap-3">
        {items.map(item => (
          <li key={item.id} className="flex min-w-0 flex-col gap-1">
            <span className={item.code ? 'font-mono text-sm break-all text-ink' : 'text-sm text-ink'}>{item.label}</span>
            {!!item.facts?.length && <DescriptionList aria-label={item.label} items={item.facts} />}
          </li>
        ))}
      </ul>
    )}
    {note && <p className="text-xs text-ink-mute">{note}</p>}
  </>

  const renew = onRenew && !awaitingAnswer && !uncertain && (!decision || status === 'expired') && (
    <Button variant="ghost" size="sm" animated={animated} aria-describedby={titleId}
      loading={answer.pending === 'renew'} onClick={() => answer.submit('renew', onRenew)}>
      {words.renew}
    </Button>
  )
  const detail = decision?.detail && <MarkdownBlocks text={decision.detail} animated={animated} />
  const followUp = decision?.followUp
  return (
    <article ref={card} tabIndex={-1} aria-labelledby={titleId} aria-describedby={!settled && description || undefined}
      onFocusCapture={() => { focused.current = true }}
      onBlurCapture={event => { if (event.relatedTarget) focused.current = event.currentTarget.contains(event.relatedTarget) }}
      data-slot="permission-request" data-animated={motionAllowed ? '' : undefined}
      data-state={status ?? (decision ? (decision.allowed ? 'allowed' : 'denied') : uncertain ? 'unknown' : 'asking')}
      className={cn('flex min-w-0 flex-col rounded-lg wrap-anywhere', FOCUS_TARGET,
        settled ? 'bg-paper-2 p-3' : 'bg-raised p-4 shadow-xs')}>
      {local !== null && <span className="sr-only" aria-live="polite" aria-atomic="true">{local}</span>}
      {/* Keep renewal away from the answering row, even when expiry collapses the request. */}
      {(renew || (!settled && fixed)) && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          {renew}
          {!settled && fixed && <span id={id + '-expiry'} className="sr-only">{words.expires(fixed)}</span>}
          {time && !time.expired && <span aria-hidden="true" className="tabular-nums">{words.remaining(time.minutes, fixed)}</span>}
        </div>
      )}
      {settled ? (
        <div ref={stage} data-slot="permission-request-decided" className="flex min-w-0 flex-col gap-2">
          <div className="flex min-h-(--control-sm) flex-wrap items-center gap-2">
            <span ref={mark} data-slot="permission-request-mark" aria-hidden="true"
              className={cn('inline-flex shrink-0', status === 'failed' ? 'text-destructive' :
                status === 'partial' ? 'text-warning' : status === 'unknown' ? 'text-ink' : 'text-ink-mute')}>
              <Icon name={symbol} className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p id={titleId} className={cn('text-sm text-ink-soft', !expanded && 'truncate')}>{title}</p>
              <p role="status" aria-live="off" data-slot="permission-request-decision" className="text-xs text-ink-mute">
                {outcome}
              </p>
            </div>
            <Button variant="ghost" size="icon-sm" animated={animated} aria-describedby={titleId}
              aria-expanded={expanded} aria-label={expanded ? words.hide : words.details} onClick={() => setExpanded(!expanded)}>
              <Icon name={expanded ? 'minus' : 'chevronDown'} />
            </Button>
            {onChange && decision && !status && (
              <Button variant="ghost" size="sm" animated={animated} aria-describedby={titleId} onClick={onChange}>
                {words.change}
              </Button>
            )}
          </div>
          {immediate && detail}
          {expanded && (
            <div data-slot="permission-request-receipt" className="flex min-w-0 flex-col gap-2">
              {facts}
              {chosen && !holdToAllow && <p className="text-sm">{words.scope} · {chosen}</p>}
              {decision?.by && <p className="text-sm">{decision.by}</p>}
              {decision?.at !== undefined && <time className="text-xs text-ink-mute" dateTime={new Date(decision.at).toISOString()}>
                {new Date(decision.at).toLocaleString(locale)}
              </time>}
              {fixed && <p className="text-xs text-ink-mute">{words.expires(fixed)}</p>}
              {!immediate && detail}
            </div>
          )}
          {followUp && onFollowUp && (
            <Button variant="outline" size="sm" className="h-auto min-h-(--control-sm) max-w-full self-start whitespace-normal wrap-anywhere" animated={animated} aria-describedby={titleId}
              loading={answer.pending === 'follow'} aria-disabled={lock || undefined}
              onClick={() => answer.submit('follow', () => onFollowUp(followUp.id))}>{followUp.label}</Button>
          )}
        </div>
      ) : (
        <div ref={stage} data-slot="permission-request-asking" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-start gap-2">
            <Icon name={icon} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-mute" />
            <p id={titleId} className="min-w-0 flex-1 text-sm font-semibold text-ink">{title}</p>
          </div>
          {facts}
          {warn && <p className="text-sm text-warning">{words.warning}</p>}
          {!holdToAllow && scopes && scopes.length > 1 && known !== undefined && (
            <ToggleGroup aria-label={words.scope} value={known} animated={animated} fill onValueChange={next => {
              if (lock) return
              if (scope === undefined) setOwn(next)
              onScopeChange?.(next)
            }}>
              {scopes.map(item => (
                <ToggleGroupItem key={item.id} value={item.id} aria-describedby={titleId}
                  aria-disabled={lock || undefined} disabled={!onAllow && !onDeny}>{item.label}</ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          {holdToAllow && <p id={id + '-hold'} className="text-xs text-ink-mute">{words.hold}</p>}
          <div data-slot="permission-request-answers" className="flex flex-wrap items-center gap-2">
            <Button variant="outline" animated={animated} hold={holdToAllow && !lock} holdText={holdToAllow ? words.holding : undefined}
              aria-describedby={[titleId, description, holdToAllow && id + '-hold'].filter(Boolean).join(' ')}
              loading={sending === 'allow'} aria-disabled={lock || undefined} disabled={!onAllow || !canApprove}
              data-disabled={lock && sending !== 'allow' ? '' : undefined}
              className="h-auto min-h-(--control-md) max-w-full whitespace-normal wrap-anywhere"
              onShortPress={() => { if (!lock) setConfirm(true) }} onClick={() => submit(true)}>
              {allowLabel ?? words.allow}
            </Button>
            <Button variant="ghost" animated={animated} aria-describedby={titleId}
              data-disabled={lock && sending !== 'deny' ? '' : undefined}
              loading={sending === 'deny'} aria-disabled={lock || undefined} disabled={!onDeny} onClick={() => submit(false)}>
              {denyLabel ?? words.deny}
            </Button>
          </div>
          {confirm && <ConfirmDialog open onOpenChange={setConfirm} outline title={title} animated={animated}
            description={[caution?.title, caution?.text].filter(Boolean).join(' ')}
            confirmLabel={allowLabel ?? words.allow} onConfirm={() => submit(true)} />}
        </div>
      )}
      {answer.problem && <p data-slot="permission-problem" className="mt-2 text-sm text-destructive">{answer.problem}</p>}
    </article>
  )
}

export { PermissionRequest }
