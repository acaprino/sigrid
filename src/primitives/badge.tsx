// Park UI (MIT) badge 102769c — recipe translated to Tailwind for @acaprino/sigrid (https://github.com/chakra-ui/park-ui/blob/102769c/packages/preset/src/recipes/badge.ts)
// From Park's `badge` recipe comes the form (its md size: 20px tall, 12px medium text, 8px of side padding, l2 corners,
// tabular numbers) and the variants under our names: `default` is its solid, `secondary` its subtle, `outline` its
// outline, all in the neutral gray (R2: labels never take the accent; R5: a badge is for a label, never a count).
// Icons are 14px (R7). A plain `<span>` with `data-slot` and `data-variant`, and `asChild` via Ark UI's `ark.span`
// factory (`@ark-ui/react/factory`). The badge does not animate.
// `tone` (the owner, 2026-11-24) is a status as a label: the status colour on its soft ground, with a 6px dot before the
// word. It is a meaning, not a colour the user gave (R10's 8px dots), and not the accent (R2); the word is always there.
import * as React from "react"
import { hasOwnColor, ownColorAttrs } from "../internal/own-color"
import { clsx, type ClassValue } from "clsx"
import { ark } from "@ark-ui/react/factory"
import { cn } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"

const BADGE_BASE = clsx(
  "inline-flex h-5.5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border border-transparent px-2.5 text-2xs leading-normal font-medium whitespace-nowrap tabular-nums aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-3.5",
  FOCUS_RING,
  // A badge that is pressed (a link, a button) has the 44px area of a control with a finger (theme.css), which its
  // box must not cut.
  "pointer-coarse:[a&]:overflow-visible pointer-coarse:[button&]:overflow-visible",
)

const BADGE_VARIANT = {
  // Park's solid, in the neutral gray: the ink as a fill (R2: a label is never in the accent).
  default: "bg-ink text-paper [a&]:hover:bg-ink-soft [a&]:active:bg-ink-mute",
  secondary:
    "bg-ink/6 text-ink inset-ring inset-ring-ink/8 [a&]:hover:bg-ink/10 [a&]:active:bg-ink/14",
  destructive:
    "bg-destructive text-destructive-foreground [a&]:hover:bg-destructive-hover [a&]:active:bg-destructive-active",
  outline:
    "border-line bg-raised text-foreground [a&]:hover:bg-ink/4 [a&]:hover:text-ink [a&]:active:bg-ink/9 [a&]:active:text-ink",
  ghost: "[a&]:hover:bg-ink/6 [a&]:hover:text-ink [a&]:active:bg-ink/10 [a&]:active:text-ink",
  link: "text-ink underline decoration-ink-mute underline-offset-2 [a&]:hover:decoration-current [a&]:active:text-ink-soft",
} as const

type BadgeVariant = keyof typeof BADGE_VARIANT

type BadgeVariantOptions = {
  variant?: BadgeVariant | null | undefined
  class?: ClassValue
  className?: ClassValue
}

function badgeVariants(options?: BadgeVariantOptions): string {
  const variant = options?.variant === null ? null : (options?.variant ?? "default")
  return clsx(BADGE_BASE, variant !== null && BADGE_VARIANT[variant], options?.class, options?.className)
}

/** The status a badge can say: each is the status text colour on its soft ground. `danger` is the destructive red. */
export type BadgeTone = "success" | "warning" | "danger" | "info" | "spot"

const TONE: Record<BadgeTone, string> = {
  success: "bg-success-soft text-success inset-ring inset-ring-current/20",
  warning: "bg-warning-soft text-warning inset-ring inset-ring-current/20",
  danger: "bg-destructive-soft text-destructive inset-ring inset-ring-current/20",
  info: "bg-info-soft text-info inset-ring inset-ring-current/20",
  // The theme's second colour: what asks for attention now and is not a status (what is due, what is running, what is new).
  spot: "bg-spot-soft text-spot-ink inset-ring inset-ring-current/20",
}

/** The 6px dot before the word of a toned badge, in the tone's colour: drawn by the badge itself, so it is there with `asChild` too. */
/** The fill and its text for a badge with a colour of its own: the accent's tokens, which the part reads from that colour. */
const OWN = "bg-primary text-primary-foreground shadow-(--primary-edge)"

const TONE_DOT = "before:size-1.5 before:shrink-0 before:rounded-full before:bg-current before:content-['']"

function Badge({
  className,
  variant = "default",
  tone,
  color,
  asChild = false,
  children,
  style,
  ...props
}: React.ComponentProps<"span"> & {
    variant?: BadgeVariant | null | undefined
    asChild?: boolean
    /**
     * A status as a label: its colour on its soft ground, and a 6px dot before the word. It takes the place of the
     * variant's colours. Always with a word: the colour is never the only signal. Absent: the variant as it is.
     */
    tone?: BadgeTone | undefined
    /**
     * A colour of its own for the fill, in place of the variant's and the tone's: a tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), following the active theme tone (`calm`/`balanced`/`vivid`), or any `#rrggbb` solved to WCAG 4.5:1 and APCA 65.
     * Absent, or not a colour: the variant, or the tone.
     */
    color?: string | undefined
  }) {
  const { style: colorStyle, ...colorData } = ownColorAttrs(color)
  const coloured = hasOwnColor(colorData)
  const own = {
    "data-slot": "badge",
    "data-variant": variant,
    ...(tone && !coloured ? { "data-tone": tone } : {}),
    ...colorData,
    ...(colorStyle || style ? { style: { ...colorStyle, ...style } } : {}),
    className: coloured
      ? cn(badgeVariants({ variant: null }), OWN, className)
      : tone
        ? cn(badgeVariants({ variant: null }), TONE[tone], TONE_DOT, className)
        : cn(badgeVariants({ variant }), className),
  }
  // With `asChild` the child takes classes, attributes and handlers (merged by Ark's factory);
  // without a child element nothing is rendered.
  if (asChild) {
    return (
      <ark.span asChild {...own} {...props}>
        {children}
      </ark.span>
    )
  }

  return (
    <span {...own} {...props}>
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
