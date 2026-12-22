// A single-focus card for doing or deciding one thing at a time: a raised or tinted card aligned to the page margin,
// with a short eyebrow, an optional corner badge (such as a running timer), a clear heading (optionally clickable to
// open details), a body slot, and an inline row of actions aligned to the same start edge (at most one solid primary
// action per R3).
import * as React from "react"

import { Button } from "../primitives/button"
import { SilkStage } from "../primitives/silk-stage"
import { Tooltip } from "../primitives/tooltip"
import { FOCUS_RING } from "../lib/focus"
import { watchHeading } from "../internal/typography"
import { cn } from "../lib/utils"

/** Surface tone of a focus card: raised neutral card (`soft`), accent selection tint (`accent`), or neutral quiet fill (`quiet`). */
export type FocusCardTone = "accent" | "soft" | "quiet"

export type FocusCardAction = {
  id: string
  /** Short label shown inside the button. */
  label: string
  /** Icon before the label. */
  icon: React.ReactNode
  /** Primary action: solid fill. At most one per card/region (R3). */
  primary?: boolean | undefined
  /** Variant for secondary actions (`outline` default, or `ghost` for quiet tertiary actions). Ignored when `primary` is set. */
  variant?: "outline" | "ghost" | undefined
  /** Only the icon is drawn, for a last action that would not fit in the row: `label` becomes its name and its hint. */
  iconOnly?: boolean | undefined
  /** Pressed toggle state (such as an active focus timer): fills the button in the calm selection tint (R1/R3). */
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
  /** Surface tone of the card. Default `soft` (calm raised surface). */
  tone?: FocusCardTone | undefined
  /**
   * Silk in the app's colour behind the card's words (`SilkStage`): for the one card a screen opens with, the thing to do
   * now. At most one in a view, and never in a list of cards. It stands still.
   */
  silk?: boolean | undefined
  /** Short uppercase label at the top of the card (e.g. «Up next»). */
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
  /** Inline action buttons aligned to the card's start edge. */
  actions?: readonly FocusCardAction[] | undefined
  className?: string | undefined
}

const SURFACE: Record<FocusCardTone, string> = {
  soft: "bg-raised shadow-xs text-ink",
  accent: "bg-selected text-selected-ink",
  quiet: "bg-paper-2 text-ink",
}

/** Focused hero card aligned to the page margin with calm inline actions. */
function FocusCard({ "aria-label": ariaLabel, tone = "soft", silk = false, eyebrow, badge, title, onTitleClick, titleLabel, subtitle, art, children, actions, className }: FocusCardProps) {
  const hasActions = Boolean(actions && actions.length > 0)
  const onAccent = tone === "accent"

  return (
    <div data-slot="focus-card-wrap" className={cn("min-w-0", className)}>
      <section
        aria-label={ariaLabel}
        data-slot="focus-card"
        data-tone={tone}
        data-has-actions={hasActions ? "" : undefined}
        className={cn("relative rounded-lg p-6", SURFACE[tone], silk && "isolate")}
      >
        {silk ? (
          <div aria-hidden="true" data-slot="focus-card-silk" className="pointer-events-none absolute inset-0 -z-10 flex overflow-hidden rounded-lg">
            <SilkStage form="card" lit animated={false} />
          </div>
        ) : null}
        {eyebrow || badge ? (
          <div className="flex items-start justify-between gap-2">
            {eyebrow ? (
              <div className={cn("min-w-0 text-2xs font-semibold tracking-wider uppercase", onAccent ? "text-selected-ink" : "text-accent")}>
                {eyebrow}
              </div>
            ) : <span />}
            {badge ? (
              <span data-slot="focus-card-badge" className="shrink-0 rounded-full bg-paper px-3 py-1 text-xs font-semibold text-accent tabular-nums">
                {badge}
              </span>
            ) : null}
          </div>
        ) : null}
        {title ? (
          <h2 ref={watchHeading} data-slot="focus-card-title" className={cn("mt-2 flex type-title", onAccent ? "text-selected-ink" : "text-ink")}>
            {onTitleClick ? (
              <button
                type="button"
                aria-label={titleLabel}
                onClick={onTitleClick}
                className={cn("-mx-1 min-w-0 flex-1 rounded-md px-1 text-start text-inherit hover:bg-ink/4 active:bg-ink/8", FOCUS_RING)}
              >
                {title}
              </button>
            ) : (
              title
            )}
          </h2>
        ) : null}
        {subtitle ? <div className={cn("mt-1 text-xs", onAccent ? "text-selected-ink/80" : "text-ink-soft")}>{subtitle}</div> : null}
        {children}
        {art ? (
          <div aria-hidden="true" data-slot="focus-card-art">
            {art}
          </div>
        ) : null}
        {hasActions ? (
          <div data-slot="focus-card-actions" className="mt-4 flex flex-wrap items-center gap-2">
            {actions!.map((action) => (
              <FocusCardActionButton key={action.id} action={action} />
            ))}
          </div>
        ) : null}
      </section>
    </div>
  )
}

function FocusCardActionButton({ action }: { action: FocusCardAction }) {
  const variant = action.primary ? "default" : (action.variant ?? "outline")
  const button = (
    <Button
      type={action.type ?? "button"}
      form={action.form}
      variant={variant}
      size={action.iconOnly ? "icon" : undefined}
      aria-pressed={action.pressed}
      disabled={action.disabled}
      aria-label={action.ariaLabel ?? (action.iconOnly ? action.label : undefined)}
      onClick={action.onClick}
      data-primary={action.primary ? "" : undefined}
      data-pressed={action.pressed ? "" : undefined}
      className={action.pressed ? "border-transparent" : undefined}
    >
      {action.icon}
      {action.iconOnly ? null : <span>{action.label}</span>}
    </Button>
  )
  return action.iconOnly ? <Tooltip label={action.ariaLabel ?? action.label}>{button}</Tooltip> : button
}

export { FocusCard }
