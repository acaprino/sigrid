// A request for one right, waiting for the person's answer: who asks and what («npm wants to reach 2 hosts»), on what,
// why, exactly what would happen (each thing with its facts), how long the answer holds, and the two answers. It is
// what an app shows when a tool, an agent or a file wants to do something it may not do yet: reach a host outside,
// run a command, write somewhere, spend something.
// One card for one request, so several can wait one under the other (a drawer, an inspector) and each is answered by
// itself. What it decides, so every app asks alike:
// - the answers are two, in one place: «Allow» (`outline`) and «Deny» (`ghost`), never a solid button, since a
//   request is not the screen's primary action and several may be in sight (R3); neither moves (R14);
// - how long the answer holds is one choice above them (`scopes`: «This time», «Always»), which goes with either
//   answer: allow always, or deny always. One scope, or none, shows no choice;
// - a request that needs care says why in words, in a warning note (`caution`), never by colour alone;
// - while the app sends the answer (`busy`) that button waits and the other is off;
// - one press sends one answer. A promise from the handler holds the card until it settles: a `{ problem }` is written
//   on the card and the answers come back. A yes that fails without a word is uncertain («To check»), so the answers
//   stay closed until the app writes how it went. A no that fails can be sent again;
// - a request may expire (`expiresAt`): it says when, warns once before, then closes by itself. «Renew» (`onRenew`) is a
//   third button with its own place, so it never comes under a finger that was on «Allow»;
// - what cannot be undone is held (`holdToAllow`), and a press that is not held opens a `ConfirmDialog` instead: one
//   gate for each answer, reachable with every way of pressing;
// - once answered (`decision`) the card is one line, its receipt, that says what was decided and how it went
//   (`status`), with «Change» when the app can take the answer back. An answer is not an outcome: the check mark
//   is for what is done. The receipt opens on what was asked, so what was approved can be read again.
// What happens to it (a problem, the warning, the outcome) is said once by its own live region, or by the chat's when
// it is a part of a `Chat`. While it waits its buttons keep the focus (`aria-disabled`).
// The answer takes the pressed button away: the focus then goes to the card itself, so the keyboard stays where the
// person was. With motion on the card arrives as a note does, and once decided its line arrives and its mark is
// stamped, once (theme.css).
// It has no keys of its own: Enter and Escape stay the page's, so no request is answered by a key meant for
// something else.
import { useRequestFields, type RequestField, type RequestValues } from "./request-fields"
import * as React from "react"
import { Icon, type IconName } from "../icons"
import { useLocale, useWords } from "../words"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { expiryClock, useExpiry } from "../internal/approval-time"
import { useDecisionStageMorph, useMotionState } from "../internal/motion"
import { useRequestHost } from "../internal/request-host"
import { useDecision, type AnswerHandler } from "../internal/use-decision"
import { Button } from "../primitives/button"
import { ToggleGroup, ToggleGroupItem } from "../primitives/toggle-group"
import { ConfirmDialog } from "./confirm-dialog"
import { DescriptionList, type DescriptionItem } from "./description-list"
import { MarkdownBlocks } from "./markdown-blocks"
import { Note } from "./note"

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

/** How an answered request went. Absent, the receipt says only the app's own `text`. */
export type PermissionStatus = "queued" | "running" | "done" | "partial" | "failed" | "unknown" | "expired" | "replaced" | "withdrawn"

/** The answer given to a request, and how it went. */
export type PermissionDecision = {
  /** What the person answered. `false` for a request that expired, was replaced or was withdrawn. */
  allowed: boolean
  /** The short detail, in the app's words («Allowed for this analysis»). With a `status` it follows the status's own word; empty, it is left out. */
  text: string
  /** How it went: the card writes the word, in the language in use. A yes that is still under way is `queued` or `running`. */
  status?: PermissionStatus | undefined
  /** The whole outcome, as Markdown: what changed, what did not, what to do. In sight at once for `partial`, `failed` and `unknown`. */
  detail?: string | undefined
  /** When it was answered, in epoch ms, and by whom. */
  at?: number | undefined
  by?: string | undefined
  /** One thing to do after («Check», «Undo»): its `id` goes to `onFollowUp`. */
  followUp?: { id: string; label: string } | undefined
}

export type PermissionRequestProps = {
  /** Editable facts. Only Allow sends the complete values, after the scope. */
  fields?: readonly RequestField[] | undefined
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
  /**
   * The person allowed it, for the chosen scope (its `id`; `undefined` when the card has no scopes). Return the promise
   * of the send: the card waits for it. Write `decision` before it settles, `queued` when the outcome comes another way.
   */
  onAllow?: AnswerHandler<[scope: string | undefined, values?: RequestValues]> | undefined
  /** The person denied it, for the chosen scope. It may return a promise, as `onAllow`. */
  onDeny?: AnswerHandler<[scope: string | undefined]> | undefined
  /** The words of the two buttons, when «Allow» and «Deny» are not exact enough. */
  allowLabel?: string | undefined
  denyLabel?: string | undefined
  /** The app is sending that answer: its button waits and the other is off. */
  busy?: "allow" | "deny" | null | undefined
  /** When it can no longer be answered, in epoch ms of this device's clock (convert the time left the server gives). Absent: it does not expire. */
  expiresAt?: number | undefined
  /** Ask for more time, before the end or after it: the app reads the facts again and passes a new `expiresAt`. A short expiry needs it. */
  onRenew?: AnswerHandler<[]> | undefined
  /**
   * The answer that allows must be held, for what cannot be undone, costs money or reaches other people. Pair it with
   * `caution` and an `allowLabel` of a verb and its object. It holds once: `scopes` are not shown.
   */
  holdToAllow?: boolean | undefined
  /** The answer given: the card is one line that says it. `null` or absent: it still asks. */
  decision?: PermissionDecision | null | undefined
  /** The person pressed the `followUp` of the decision. The app must accept the same press twice. */
  onFollowUp?: AnswerHandler<[id: string]> | undefined
  /** Take the answer back, from the line of a decided request: «Change». Absent: no button. */
  onChange?: (() => void) | undefined
  /** Morphs between the asking card and settled receipt via Motion Primitives. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

type Press = "allow" | "deny" | "renew" | "followUp"
/** Only a yes starts something: when it fails without a word, it may have been done. */
const COMMITS = (press: Press) => press === "allow"

/** A button that waits for something else, kept in reach of the focus. */
const OFF = { "aria-disabled": true, "data-disabled": "" } as const

/** The mark of each outcome, in the tone of what the person has to do about it. */
const OUTCOME: Record<PermissionStatus, { icon: IconName; tone: string }> = {
  queued: { icon: "clock", tone: "text-ink-mute" },
  running: { icon: "refresh", tone: "text-ink-mute" },
  done: { icon: "check", tone: "text-ink-mute" },
  partial: { icon: "alert", tone: "text-warning" },
  failed: { icon: "error", tone: "text-destructive" },
  unknown: { icon: "help", tone: "text-warning" },
  expired: { icon: "history", tone: "text-ink-mute" },
  replaced: { icon: "swap", tone: "text-ink-mute" },
  withdrawn: { icon: "minus", tone: "text-ink-mute" },
}
/** The outcomes whose detail is in sight without opening the receipt. */
const TELLS = new Set<PermissionStatus | undefined>(["partial", "failed", "unknown"])

/** The things asked for, each with its facts: the same rows in the question and in its receipt. */
function Asked({ items, label }: { items: readonly PermissionItem[]; label: string }) {
  return (
    <ul role="list" aria-label={label} data-slot="permission-request-items" className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="flex min-w-0 flex-col gap-1">
          <span className={item.code ? "font-mono text-sm break-all text-ink" : "text-sm text-ink"}>{item.label}</span>
          {item.facts && item.facts.length > 0 ? <DescriptionList aria-label={item.label} items={item.facts} /> : null}
        </li>
      ))}
    </ul>
  )
}

/** A request for one right, waiting for the person's answer: who asks, what would happen, how long, allow or deny. */
function PermissionRequest({
  title,
  target,
  icon = "key",
  reason,
  caution,
  items,
  note,
  fields,
  scopes: givenScopes,
  scope,
  defaultScope,
  onScopeChange,
  onAllow,
  onDeny,
  allowLabel,
  denyLabel,
  busy = null,
  expiresAt,
  onRenew,
  holdToAllow = false,
  decision,
  onFollowUp,
  onChange,
  animated,
}: PermissionRequestProps) {
  const words = useWords().permission
  const locale = useLocale()
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const id = React.useId()
  const scopes = holdToAllow ? undefined : givenScopes
  const [own, setOwn] = React.useState(defaultScope ?? scopes?.[0]?.id)
  const known = scopes?.some((item) => item.id === (scope ?? own)) ? (scope ?? own) : scopes?.[0]?.id
  const [open, setOpen] = React.useState(false)
  const [confirming, setConfirming] = React.useState(false)
  const card = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const markRef = React.useRef<HTMLSpanElement>(null)
  const decided = Boolean(decision)
  useDecisionStageMorph(card, stageRef, markRef, decided, motion)

  const { pending, problem, uncertain, run } = useDecision<Press>(decided, COMMITS)
  const sending = pending ?? busy
  const expiry = useExpiry(expiresAt, !decided)
  // An answer on its way is waited for: the server is the judge of whether it came in time.
  const expired = expiry !== null && expiry.over && sending === null && !uncertain
  const locked = sending !== null || uncertain || expired
  const { editor, values } = useRequestFields(fields, decided, locked || !onAllow, problem?.fields, animated)
  const { announce, spoken, marks } = useRequestHost(!decided && !expired)

  const problemText = problem ? problem.text || words.failed : null
  const clock = expiry && expiresAt !== undefined ? expiryClock(expiresAt, expiry.now, locale) : ""
  const timeText = expiry === null ? null : expired ? words.status.expired : expiry.over ? words.expiresAt(clock) : expiry.left ? words.expiresIn(expiry.left.count, expiry.left.unit, clock) : words.expiresNow(clock)
  const outcome = decision ? [decision.status ? words.status[decision.status] : "", decision.text].filter(Boolean).join(" · ") : null
  const quiet = decision?.status === "queued" || decision?.status === "running"

  // Said once each, as they happen, with the title before them. Nothing is said of what was already so when it came.
  const warned = expiry !== null && expiry.warned
  const said = React.useRef({ problemText, uncertain, expired, warned, outcome })
  React.useEffect(() => {
    const before = said.current
    said.current = { problemText, uncertain, expired, warned, outcome }
    const news = [
      outcome !== null && outcome !== before.outcome && !quiet ? outcome : null,
      problemText !== before.problemText ? problemText : null,
      uncertain && !before.uncertain ? words.uncertain : null,
      expired && !before.expired ? words.status.expired : null,
      warned && !before.warned && !expired ? timeText : null,
    ].filter(Boolean)
    if (news.length > 0) announce(words.news(title, news.join(". ")))
  }, [announce, expired, outcome, problemText, quiet, timeText, title, uncertain, warned, words])

  // The buttons leave with the answer (and «Change» with its press): a focus that was on one goes to the card. When it
  // closes by itself the focus comes to the card only if it was inside.
  const held = React.useRef(false)
  if (card.current) held.current = card.current.contains(card.current.ownerDocument.activeElement)
  const was = React.useRef(decided)
  React.useEffect(() => {
    const flipped = was.current !== decided
    was.current = decided
    const active = card.current?.ownerDocument.activeElement
    if (!flipped && !held.current) return
    if (card.current && (!active || active === active.ownerDocument.body || active.matches(":disabled"))) card.current.focus({ preventScroll: true })
  }, [decided, expired, uncertain])

  const choose = (next: string) => {
    if (scope === undefined) setOwn(next)
    onScopeChange?.(next)
  }
  const answer = (press: "allow" | "deny", send: PermissionRequestProps["onAllow"]) => {
    if (locked || !send || (expiresAt !== undefined && Date.now() >= expiresAt)) return
    run(press, () => press === "allow" && values ? send(known, values) : send(known))
  }

  const shell = {
    ref: card,
    tabIndex: -1,
    "aria-labelledby": `${id}-title`,
    "data-slot": "permission-request",
    "data-animated": motionAllowed ? "" : undefined,
    ...marks,
  } as const
  const region = spoken === null ? null : (
    <span key="spoken" aria-live="polite" data-slot="permission-request-sr" className="sr-only">
      {spoken}
    </span>
  )

  if (decision) {
    const mark = decision.status ? OUTCOME[decision.status] : { icon: decision.allowed ? "check" : "minus", tone: "text-ink-mute" } as const
    const heldFor = scope === undefined ? undefined : givenScopes?.find((item) => item.id === scope)?.label
    const facts = [
      heldFor ? { name: words.scope, value: heldFor } : null,
      decision.by ? { name: words.answeredBy, value: decision.by } : null,
      decision.at === undefined ? null : { name: words.answeredAt, value: expiryClock(decision.at, Date.now(), locale) },
    ].filter((fact) => fact !== null)
    const detailInSight = Boolean(decision.detail) && TELLS.has(decision.status)
    const opens = Boolean(target || reason || caution || (items && items.length > 0) || facts.length > 0 || (decision.detail && !detailInSight))
    const followUp = onFollowUp ? decision.followUp : undefined
    return (
      <article {...shell} data-state={decision.allowed ? "allowed" : "denied"} data-status={decision.status} className={cn("flex min-w-0 flex-col gap-2 rounded-lg bg-paper-2 p-3", FOCUS_TARGET)}>
        <div ref={stageRef} data-slot="permission-request-decided" className="flex min-h-(--control-sm) items-center gap-2">
          <span ref={markRef} data-slot="permission-request-mark" aria-hidden="true" className={cn("inline-flex shrink-0", mark.tone)}>
            <Icon name={mark.icon} className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p id={`${id}-title`} className={cn("text-sm text-ink-soft", open ? "wrap-anywhere" : "truncate")}>
              {title}
            </p>
            {/* Read as a status where it stands. The live region says it when it changes. */}
            <p role="status" aria-live="off" data-slot="permission-request-decision" className="text-xs text-ink-mute wrap-anywhere">
              {outcome}
            </p>
          </div>
          {onChange === undefined ? null : (
            <Button variant="ghost" size="sm" animated={animated} onClick={onChange}>
              {words.change}
            </Button>
          )}
          {opens ? (
            <Button data-slot="permission-request-receipt-toggle" variant="ghost" size="icon-sm" aria-label={words.receipt} aria-describedby={`${id}-title`} aria-expanded={open} aria-controls={open ? `${id}-receipt` : undefined} animated={animated} onClick={() => setOpen((now) => !now)}>
              <Icon name="chevronDown" className={cn(open && "rotate-180")} />
            </Button>
          ) : null}
        </div>
        {detailInSight ? <MarkdownBlocks text={decision.detail!} animated={animated} /> : null}
        {open && opens ? (
          <div id={`${id}-receipt`} data-slot="permission-request-receipt" className="flex min-w-0 flex-col gap-3 border-t border-line pt-3">
            {target ? <p className="text-xs text-ink-mute wrap-anywhere">{target}</p> : null}
            {reason ? <p className="text-sm text-ink-soft wrap-anywhere">{reason}</p> : null}
            {caution ? (
              <Note tone="warning" announce={false} title={caution.title}>
                {caution.text}
              </Note>
            ) : null}
            {items && items.length > 0 ? <Asked items={items} label={words.asks} /> : null}
            {facts.length > 0 ? <DescriptionList items={facts} /> : null}
            {decision.detail && !detailInSight ? <MarkdownBlocks text={decision.detail} animated={animated} /> : null}
          </div>
        ) : null}
        {problemText ? <Note tone="error" announce={false} title={problemText} /> : null}
        {followUp ? (
          <div data-slot="permission-request-follow-up">
            <Button variant="outline" size="sm" animated={animated} loading={pending === "followUp"} aria-describedby={`${id}-title`} onClick={() => run("followUp", () => onFollowUp?.(followUp.id))}>
              {followUp.label}
            </Button>
          </div>
        ) : null}
        {region}
      </article>
    )
  }

  const about = [reason ? `${id}-reason` : "", caution ? `${id}-caution` : "", timeText ? `${id}-expiry` : ""].filter(Boolean).join(" ")
  return (
    // A raised surface: a shadow and no border (R4).
    <article {...shell} aria-describedby={about || undefined} data-state="asking" data-status={expired ? "expired" : uncertain ? "unknown" : undefined} className={cn("flex min-w-0 flex-col rounded-lg bg-raised p-4 shadow-xs", FOCUS_TARGET)}>
      <div ref={stageRef} data-slot="permission-request-asking" className="flex min-w-0 flex-col gap-3">
        <div className="flex items-start gap-2">
          <Icon name={icon} aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-mute" />
          <div className="min-w-0 flex-1">
            <p id={`${id}-title`} className="text-sm font-semibold text-ink">
              {title}
            </p>
            {target ? <p className="text-xs text-ink-mute">{target}</p> : null}
          </div>
        </div>
        {reason ? (
          <p id={`${id}-reason`} data-slot="permission-request-reason" className="text-sm text-ink-soft">
            {reason}
          </p>
        ) : null}
        {caution ? (
          <Note id={`${id}-caution`} tone="warning" announce={false} title={caution.title}>
            {caution.text}
          </Note>
        ) : null}
        {items && items.length > 0 ? <Asked items={items} label={words.asks} /> : null}
        {note ? <p className="text-xs text-ink-mute">{note}</p> : null}
        {editor}
        {timeText !== null ? (
          <p data-slot="permission-request-expiry" className={cn("flex items-center gap-1 text-xs", warned || expired ? "text-warning" : "text-ink-mute")}>
            <Icon name={warned || expired ? "alert" : "clock"} aria-hidden="true" className="size-3.5 shrink-0" />
            {/* What changes with time is for the eye. A screen reader finds the hour, which does not. */}
            <span aria-hidden="true" suppressHydrationWarning>
              {timeText}
            </span>
            <span id={`${id}-expiry`} className="sr-only" suppressHydrationWarning>
              {expired ? words.status.expired : words.expiresAt(clock)}
            </span>
          </p>
        ) : null}
        {uncertain ? <Note tone="warning" announce={false} title={words.uncertain} /> : null}
        {problemText ? <Note tone="error" announce={false} title={problemText} /> : null}
        {scopes && scopes.length > 1 && known !== undefined ? (
          <ToggleGroup aria-label={words.scope} value={known} onValueChange={choose} animated={animated} fill>
            {scopes.map((item) => (
              <ToggleGroupItem key={item.id} value={item.id} disabled={locked || (!onAllow && !onDeny)}>
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : null}
        {holdToAllow ? (
          <p id={`${id}-hold`} className="text-xs text-ink-mute">
            {words.hold}
          </p>
        ) : null}
        <div data-slot="permission-request-answers" className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            animated={animated}
            loading={sending === "allow"}
            disabled={!onAllow}
            aria-describedby={[`${id}-title`, caution ? `${id}-caution` : "", timeText ? `${id}-expiry` : "", holdToAllow ? `${id}-hold` : ""].filter(Boolean).join(" ")}
            {...(locked && sending !== "allow" ? OFF : null)}
            {...(holdToAllow ? { hold: true, holdText: words.holding, onHoldMissed: () => setConfirming(!locked) } : null)}
            onClick={() => answer("allow", onAllow)}
          >
            {allowLabel ?? words.allow}
          </Button>
          <Button variant="ghost" animated={animated} loading={sending === "deny"} disabled={!onDeny} aria-describedby={`${id}-title`} {...(locked && sending !== "deny" ? OFF : null)} onClick={() => answer("deny", onDeny)}>
            {denyLabel ?? words.deny}
          </Button>
          {onRenew && expiry !== null && !uncertain ? (
            <Button
              data-slot="permission-request-renew"
              variant="ghost"
              animated={animated}
              loading={pending === "renew"}
              aria-describedby={`${id}-title ${id}-expiry`}
              {...(sending !== null && pending !== "renew" ? OFF : null)}
              onClick={() => {
                if (sending === null) run("renew", onRenew)
              }}
            >
              {words.renew}
            </Button>
          ) : null}
        </div>
      </div>
      {holdToAllow ? (
        <ConfirmDialog
          open={confirming && !locked}
          onOpenChange={setConfirming}
          title={title}
          description={caution ? [caution.title, caution.text].filter(Boolean).join(". ") : reason}
          confirmLabel={allowLabel ?? words.allow}
          animated={animated}
          onConfirm={() => {
            setConfirming(false)
            answer("allow", onAllow)
          }}
        />
      ) : null}
      {region}
    </article>
  )
}

export { PermissionRequest }
