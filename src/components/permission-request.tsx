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
// - once answered (`decision`) the card is one line that says what was decided, read by screen readers as a status,
//   with «Change» when the app can take the answer back.
// The answer takes the pressed button away: the focus then goes to the card itself, so the keyboard stays where the
// person was. With motion on the card arrives as a note does, and once decided its line arrives and its mark is
// stamped, once (theme.css).
// It has no keys of its own: Enter and Escape stay the page's, so no request is answered by a key meant for
// something else.
import * as React from "react"
import { Icon, type IconName } from "../icons"
import { useWords } from "../words"
import { cn } from "../lib/utils"
import { FOCUS_TARGET } from "../internal/focus-target"
import { useDecisionStageMorph, useMotionState } from "../internal/motion"
import { Button } from "../primitives/button"
import { ToggleGroup, ToggleGroupItem } from "../primitives/toggle-group"
import { DescriptionList, type DescriptionItem } from "./description-list"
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
  onAllow?: ((scope: string | undefined) => void) | undefined
  /** The person denied it, for the chosen scope. */
  onDeny?: ((scope: string | undefined) => void) | undefined
  /** The words of the two buttons, when «Allow» and «Deny» are not exact enough. */
  allowLabel?: string | undefined
  denyLabel?: string | undefined
  /** The app is sending that answer: its button waits and the other is off. */
  busy?: "allow" | "deny" | null | undefined
  /** The answer given: the card is one line that says it (`text`: «Allowed for this analysis»). `null` or absent: it still asks. */
  decision?: { allowed: boolean; text: string } | null | undefined
  /** Take the answer back, from the line of a decided request: «Change». Absent: no button. */
  onChange?: (() => void) | undefined
  /** Morphs between the asking card and settled receipt via Motion Primitives. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

/** A request for one right, waiting for the person's answer: who asks, what would happen, how long, allow or deny. */
function PermissionRequest({ title, target, icon = "key", reason, caution, items, note, scopes, scope, defaultScope, onScopeChange, onAllow, onDeny, allowLabel, denyLabel, busy = null, decision, onChange, animated }: PermissionRequestProps) {
  const words = useWords().permission
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const id = React.useId()
  const [own, setOwn] = React.useState(defaultScope ?? scopes?.[0]?.id)
  const known = scopes?.some((item) => item.id === (scope ?? own)) ? (scope ?? own) : scopes?.[0]?.id
  // The buttons leave with the answer (and «Change» with its press): a focus that was on one goes to the card.
  const card = React.useRef<HTMLElement>(null)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const markRef = React.useRef<HTMLSpanElement>(null)
  const decided = Boolean(decision)
  useDecisionStageMorph(card, stageRef, markRef, decided, motion)
  const was = React.useRef(decided)
  React.useEffect(() => {
    if (was.current === decided) return
    was.current = decided
    const doc = card.current?.ownerDocument
    if (doc && (doc.activeElement === null || doc.activeElement === doc.body)) card.current?.focus({ preventScroll: true })
  }, [decided])
  const choose = (next: string) => {
    if (scope === undefined) setOwn(next)
    onScopeChange?.(next)
  }

  if (decision) {
    return (
      <article ref={card} tabIndex={-1} aria-labelledby={`${id}-title`} data-slot="permission-request" data-animated={motionAllowed ? "" : undefined} data-state={decision.allowed ? "allowed" : "denied"} className={cn("flex min-w-0 flex-col rounded-lg bg-paper-2 p-3", FOCUS_TARGET)}>
        <div ref={stageRef} data-slot="permission-request-decided" className="flex min-h-(--control-sm) items-center gap-2">
          <span ref={markRef} data-slot="permission-request-mark" aria-hidden="true" className="inline-flex shrink-0 text-ink-mute">
            <Icon name={decision.allowed ? "check" : "minus"} className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p id={`${id}-title`} className="truncate text-sm text-ink-soft">
              {title}
            </p>
            <p role="status" data-slot="permission-request-decision" className="text-xs text-ink-mute">
              {decision.text}
            </p>
          </div>
          {onChange === undefined ? null : (
            <Button variant="ghost" size="sm" animated={animated} onClick={onChange}>
              {words.change}
            </Button>
          )}
        </div>
      </article>
    )
  }

  return (
    // A raised surface: a shadow and no border (R4).
    <article ref={card} tabIndex={-1} aria-labelledby={`${id}-title`} aria-describedby={reason ? `${id}-reason` : undefined} data-slot="permission-request" data-animated={motionAllowed ? "" : undefined} data-state="asking" className={cn("flex min-w-0 flex-col rounded-lg bg-raised p-4 shadow-xs", FOCUS_TARGET)}>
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
        <Note tone="warning" announce={false} title={caution.title}>
          {caution.text}
        </Note>
      ) : null}
      {items && items.length > 0 ? (
        <ul role="list" aria-label={words.asks} data-slot="permission-request-items" className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-col gap-1">
              <span className={item.code ? "font-mono text-sm break-all text-ink" : "text-sm text-ink"}>{item.label}</span>
              {item.facts && item.facts.length > 0 ? <DescriptionList aria-label={item.label} items={item.facts} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {note ? <p className="text-xs text-ink-mute">{note}</p> : null}
      {scopes && scopes.length > 1 && known !== undefined ? (
        <ToggleGroup aria-label={words.scope} value={known} onValueChange={choose} animated={animated} fill>
          {scopes.map((item) => (
            <ToggleGroupItem key={item.id} value={item.id} disabled={busy !== null || (!onAllow && !onDeny)}>
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      ) : null}
      <div data-slot="permission-request-answers" className="flex flex-wrap items-center gap-2">
        <Button variant="outline" animated={animated} loading={busy === "allow"} disabled={!onAllow || busy === "deny"} onClick={() => onAllow?.(known)}>
          {allowLabel ?? words.allow}
        </Button>
        <Button variant="ghost" animated={animated} loading={busy === "deny"} disabled={!onDeny || busy === "allow"} onClick={() => onDeny?.(known)}>
          {denyLabel ?? words.deny}
        </Button>
      </div>
      </div>
    </article>
  )
}

export { PermissionRequest }
