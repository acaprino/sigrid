// A single-focus card for doing or deciding one thing at a time: a tinted rounded surface with a short eyebrow, an
// optional corner badge (such as a running timer), a large heading (optionally clickable to open details), a body
// slot, and a centered row of round actions overhanging its lower edge (the center primary action larger and solid,
// the side actions raised circles with their label underneath).
import * as React from "react"

import { trackPrimary } from "../internal/primary-actions"
import { FOCUS_RING } from "../lib/focus"
import { cn } from "../lib/utils"

/** Surface tone of a focus card: accent selection tint, soft accent tint, or neutral quiet fill. */
export type FocusCardTone = "accent" | "soft" | "quiet"

export type FocusCardAction = {
  id: string
  /** Short label shown beneath the round button and announced as its accessible name. */
  label: string
  /** Icon inside the round button. */
  icon: React.ReactNode
  /** Center primary action: larger solid primary circle. At most one per card (R3). */
  primary?: boolean | undefined
  /** Pressed toggle state (such as an active focus timer): fills the side circle in the calm selection tint (R1/R3). */
  pressed?: boolean | undefined
  /** Disabled state: dimmed and non-interactive. */
  disabled?: boolean | undefined
  /** Button type; use `"submit"` with `form` to submit a form inside the card. */
  type?: "button" | "submit" | undefined
  /** Form id this button submits when `type="submit"`. */
  form?: string | undefined
  /** Accessible name when different from `label`. */
  ariaLabel?: string | undefined
  onClick?: (() => void) | undefined
}

export type FocusCardProps = {
  /** Accessible name of the card region. */
  "aria-label"?: string | undefined
  /** Surface tone of the card. Default `soft`. */
  tone?: FocusCardTone | undefined
  /** Short uppercase label at the top of the card (e.g. «2 · Decide · 1 of 4»). */
  eyebrow?: React.ReactNode
  /** Optional pill badge in the top-end corner (e.g. a countdown clock). */
  badge?: React.ReactNode
  /** Main heading of the item in focus. */
  title?: React.ReactNode
  /** When set, the title is a button that opens the item's details. */
  onTitleClick?: (() => void) | undefined
  /** Accessible label for the clickable title when different from the title text. */
  titleLabel?: string | undefined
  /** Supporting line under the title (metadata, place, time). */
  subtitle?: React.ReactNode
  /** Optional decorative illustration shown at the foot of the card body (`aria-hidden`). */
  art?: React.ReactNode
  /** Content inside the card (an input field, chip strips, extra details). */
  children?: React.ReactNode
  /** Up to three round action buttons overhanging the bottom edge of the card. */
  actions?: readonly FocusCardAction[] | undefined
  className?: string | undefined
}

/** Focused hero card with overhanging circular actions. */
function FocusCard({ "aria-label": ariaLabel, tone = "soft", eyebrow, badge, title, onTitleClick, titleLabel, subtitle, art, children, actions, className }: FocusCardProps) {
  const hasActions = Boolean(actions && actions.length > 0)

  return (
    <div data-slot="focus-card-wrap" className={cn("mx-3 mt-2", className)}>
      <section aria-label={ariaLabel} data-slot="focus-card" data-tone={tone} data-has-actions={hasActions ? "" : undefined} className="relative text-ink">
        {eyebrow || badge ? (
          <div className="flex items-start justify-between gap-2">
            {eyebrow ? <div className="min-w-0 text-2xs font-semibold tracking-wider uppercase text-accent">{eyebrow}</div> : <span />}
            {badge ? (
              <span data-slot="focus-card-badge" className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-accent tabular-nums">
                {badge}
              </span>
            ) : null}
          </div>
        ) : null}
        {title ? (
          <h2 data-slot="focus-card-title" className="mt-2.5 mb-2 font-heading text-2xl leading-tight text-ink">
            {onTitleClick ? (
              <button
                type="button"
                aria-label={titleLabel}
                onClick={onTitleClick}
                className={cn("block w-full rounded-md text-start text-ink hover:bg-ink/4 active:bg-ink/8", FOCUS_RING)}
              >
                {title}
              </button>
            ) : (
              title
            )}
          </h2>
        ) : null}
        {subtitle ? <div className="text-xs text-ink-soft">{subtitle}</div> : null}
        {children}
        {art ? (
          <div aria-hidden="true" data-slot="focus-card-art">
            {art}
          </div>
        ) : null}
      </section>
      {hasActions ? (
        <div data-slot="focus-card-actions" className="relative flex items-start justify-center gap-5">
          {actions!.map((action) => (
            <FocusCardActionButton key={action.id} action={action} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function FocusCardActionButton({ action }: { action: FocusCardAction }) {
  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (!action.primary || !ref.current) return
    return trackPrimary(ref.current)
  }, [action.primary])
  return (
    <div className="flex flex-col items-center gap-1.5 text-2xs text-ink-mute">
      <button
        ref={ref}
        type={action.type ?? "button"}
        form={action.form}
        disabled={action.disabled}
        aria-label={action.ariaLabel ?? action.label}
        aria-pressed={action.pressed}
        onClick={action.onClick}
        data-slot="focus-card-action"
        data-primary={action.primary ? "" : undefined}
        data-pressed={action.pressed ? "" : undefined}
        className={cn(
          "grid place-items-center rounded-full disabled:pointer-events-none disabled:opacity-45",
          FOCUS_RING,
          action.primary
            ? "bg-primary text-primary-foreground shadow-lg hover:bg-accent-hover active:bg-accent-active"
            : action.pressed
              ? "bg-selected text-selected-ink shadow-md hover:bg-selected active:bg-selected"
              : "bg-raised text-ink shadow-md hover:bg-paper-2 active:bg-selected active:text-selected-ink",
        )}
      >
        {action.icon}
      </button>
      <span>{action.label}</span>
    </div>
  )
}

export { FocusCard }
