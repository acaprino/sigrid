// A plain `<button>` with `type="button"` by default and `asChild` via Ark UI's `ark.button` factory (`@ark-ui/react/factory`,
// which merges classes, styles, handlers and ref), styled on Sigrid's theme tokens with l2 corners and medium-weight labels.
// Variants: `default` (solid accent), `secondary` (subtle neutral gray, R4: no border and shadow together), `outline`
// (control border), `ghost` (plain), `destructive` (solid red) and `link`. A neutral subtle chip is `QUIET_CHIP` below,
// for an app's chips: it is not a public variant.
// Sizes: `default`, `sm` and `xs` follow the density tokens (`src/density.ts`: 36, 32 and 28px at normal density; 40, 36
// and 32px at large density); `lg` is the default height with a 16px label; the `icon-*` sizes are the same heights,
// square; `inline` is a link in a line of text or in a cell, with no padding and no height of its own. Colors come from
// the theme engine's tokens. Focus: the toolkit's ring (`lib/focus.ts`, R8).
// A button that is a switch (Details open or not, in a panel's header) says so with `aria-pressed`: on, it has the selection tint and
// its ink, as the toolbar's switch has, and deepens it by the same two steps under the pointer and while pressed. A
// button that is not one says nothing and looks as before.
// A button that opens a layer (`aria-haspopup` with `aria-expanded`, from its menu or popover) keeps the fill of the
// pointer while that layer is open, so the person sees what it belongs to.
// Motion, only with `animated` true and without prefers-reduced-motion: the button goes down a little while pressed
// (`tapScale`) and, if asked, grows under the pointer (`hoverScale`). The gestures are attached to the `<button>` that is
// already there (`pressable` in `motion-impl`), so the element is the same with animations on or off and nothing
// remounts when the Motion chunk arrives. With `animated` false the DOM is the same as before.
// The `loading` state uses no looping spinner (the owner's decision of 2026-11-20: no looping animation, as the
// attachment viewer): a busy button keeps its size and its place, is `aria-busy` and `aria-disabled` (it keeps focus,
// unlike `disabled`), ignores clicks and the pointer, and may show the caller's `loadingText` ("Saving…") in place of
// its label. With `loadingText` the label and the loading text share one grid cell (`SwapLabel`), so the width is the
// wider of the two before, during and after the wait.
// One solid button in sight (R3): while an app is made, a region that shows two `default` buttons says so in the
// console (internal/primary-actions.ts); nothing is counted in production.
// Optical padding: a button with an icon before its words has 4px less padding on the icon's side, and one with an
// icon after them 4px less on that side (`LEAD`, `TRAIL`). An icon is lighter than a word and has room of its own
// inside its box, so with equal padding the words read as pushed off the middle; the side follows the direction of
// the text. A button of words alone, or of an icon alone, stays symmetric.
// The gap of the button is between its icon, its label and its key hint: words with elements written among them
// («First load (<bdi>2 s</bdi>)») are one label (`oneLabel`), never pieces with a gap between them.
import * as React from "react"
import { ownColorAttrs } from "../internal/own-color"
import { clsx, type ClassValue } from "clsx"
import { ark } from "@ark-ui/react/factory"
import { cn, isEmptyNode } from "../lib/utils"
import { FOCUS_RING, FOCUS_RING_INSET } from "../lib/focus"
import { resolveActionDisplay, useActionDisplay } from "../internal/action-display"
import type { ActionDisplay } from "../theme-catalog"
import { useMotionSettings, useMotionState } from "../internal/motion"
import { MOTION_TIMING, movementPlays } from "../internal/motion-registry"
import { useInteractionBridge, type InteractionTone, type InteractionUndo, type SigridCommandId, type SigridCueId } from "../internal/interaction"
import { useMergedRef } from "../lib/refs"
import { SwapLabel, type SwapLabelProps } from "../internal/swap-label"
import { trackPrimary } from "../internal/primary-actions"
import { Icon } from "../icons"
import { Kbd, Shortcut } from "./kbd"
import { MorphIcon } from "./morph-icon"
import { Tooltip } from "./tooltip"
import { isGlyph } from "../internal/glyph"

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" && value !== null && "then" in value && typeof (value as { then?: unknown }).then === "function"

const PULSE_MS = 150
const REJECT_MS = 220
const CONFIRM_MS = 900
const MORPH_CONFIRM_MS = 1400
const POP_BURST_MS = 420
const DISABLED_REASON_MS = 2400
const HOLD_DEFAULT_MS = MOTION_TIMING.hold
const HOLD_MIN_MS = 250
const HOLD_MAX_MS = 5000
const HOLD_SLOP_PX = 12
const HOLD_LIFT_MS = 400
const NOOP = () => {}
const SERVER_VERSION = () => 0

/**
 * Whether a waiting button says so yet, in words or with the ring of `morph`. A short wait would only flash them, so
 * they wait `MOTION_TIMING.busy.showAfter` and, once shown, stay at least `holdFor`. It is a rule of time, not a
 * movement: the same with motion on or off. The button is `aria-busy` and ignores clicks from the first moment.
 */
function useBusyWord(busy: boolean): boolean {
  const [shown, setShown] = React.useState(false)
  const since = React.useRef(0)
  React.useEffect(() => {
    if (busy) {
      if (shown) return
      const timer = setTimeout(() => {
        since.current = Date.now()
        setShown(true)
      }, MOTION_TIMING.busy.showAfter)
      return () => clearTimeout(timer)
    }
    if (!shown) return
    const timer = setTimeout(() => setShown(false), Math.max(0, MOTION_TIMING.busy.holdFor - (Date.now() - since.current)))
    return () => clearTimeout(timer)
  }, [busy, shown])
  return shown
}

function resolveHoldMs(hold: boolean | number | undefined): number {
  if (hold === true) return HOLD_DEFAULT_MS
  if (typeof hold === "number" && Number.isFinite(hold) && hold > 0) {
    return Math.min(HOLD_MAX_MS, Math.max(HOLD_MIN_MS, Math.round(hold)))
  }
  return 0
}

function resolveMagneticPx(magnetic: boolean | number | undefined): number {
  if (magnetic === true) return MOTION_TIMING.magnetic.maxPx
  if (typeof magnetic === "number" && Number.isFinite(magnetic) && magnetic > 0) {
    return Math.min(16, Math.max(2, Math.round(magnetic)))
  }
  return 0
}

const BUTTON_BASE = clsx(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md type-button whitespace-nowrap touch-area disabled:pointer-events-none disabled:opacity-50 data-disabled:opacity-50 data-disabled:cursor-not-allowed aria-invalid:border-destructive aria-pressed:bg-selected aria-pressed:hover:[&:where(:not([data-disabled]))]:bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-selected))] aria-pressed:active:[&:where(:not([data-disabled]))]:bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-selected))] aria-pressed:text-selected-ink [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:opacity-80 hover:[&_svg]:opacity-100 focus-visible:[&_svg]:opacity-100 aria-pressed:[&_svg]:opacity-100 [&_svg:not([class*='size-'])]:size-4",
  FOCUS_RING,
)

const BUTTON_VARIANT = {
  // Solid primary fill, with contrast-verified opaque hover and touchdown tokens from the theme engine.
  default: "bg-primary text-primary-foreground hover:bg-accent-hover active:bg-accent-active [&:where([aria-haspopup][aria-expanded=true])]:bg-accent-hover",
  // Solid red fill: a destructive action is a filled red button with opaque hover and touchdown tokens.
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive-hover active:bg-destructive-active [&:where([aria-haspopup][aria-expanded=true])]:bg-destructive-hover",
  // Machined tactile outline keycap on a raised surface; sharpens edge on hover. The two steps of ink are opaque, over
  // its own sheet: a translucent fill would show the page through it, and in dark hardly change it.
  outline: "border border-line bg-raised text-ink hover:bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-raised))] hover:border-ink/20 active:bg-[color-mix(in_srgb,var(--color-ink)_8%,var(--color-raised))] [&:where([aria-haspopup][aria-expanded=true])]:bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-raised))] [:where([data-controls=strong])_&]:border-input [:where([data-controls=strong])_&]:not-aria-invalid:hover:border-ink-mute",
  // Subtle matte fill with faint etched inset hairline for crisp edge definition.
  secondary: "bg-ink/6 text-ink inset-ring inset-ring-ink/6 hover:bg-ink/10 hover:inset-ring-ink/10 active:bg-ink/14 [&:where([aria-haspopup][aria-expanded=true])]:bg-ink/10",
  // Plain: text only; a quiet fill under the pointer and deeper wash on touchdown.
  // Open, the fill is of its own ink, which is not the page's in a bar of its own colours.
  ghost: "text-ink-soft hover:bg-ink/6 hover:text-ink active:bg-ink/10 active:text-ink [&:where([aria-haspopup][aria-expanded=true])]:bg-current/6",
  // A link is underlined at rest, as a link in a text is (`md-link`): without the line it reads as plain text
  // until the pointer finds it. The line is muted, and takes the text colour under the pointer.
  link: "text-ink underline decoration-ink-mute underline-offset-2 hover:decoration-current active:text-ink-soft active:decoration-current",
} as const

// A square holds an icon alone. With a `Count` beside the icon (the bell and its notices) the button is as wide as the two,
// never less than the square: the digits grow with the person's text and would lie over the next button.
const COUNTED = "has-[>[data-slot=count]]:w-fit has-[>[data-slot=count]]:gap-1 has-[>[data-slot=count]]:px-0.5"

const BUTTON_SIZE = {
  // A control is 36px tall, with a finger too: what is pressed is 44px around it (`touch-area`, from the base classes). The heights and the side padding are the
  // density tokens (`src/density.ts`): 36/32/28px and 16/12/10px at `normal`.
  default: "h-(--control-md) min-w-(--control-md) px-(--pad-md)",
  // Compact xs and sm controls: only inside a dense row.
  xs: "h-(--control-xs) min-w-(--control-xs) px-(--pad-xs)",
  sm: "h-(--control-sm) min-w-(--control-sm) px-(--pad-sm)",
  // R7 caps a control at the default height: `lg` keeps its name for compatibility and differs from `default` only by its 16px label.
  lg: "h-(--control-md) min-w-(--control-md) px-(--pad-md) [--type-button-size:var(--text-base)] [--type-button-leading:var(--text-base--line-height)]",
  icon: `size-(--control-md) has-[>[data-slot=count]]:min-w-(--control-md) [&_svg]:opacity-100 ${COUNTED}`,
  "icon-xs": `size-(--control-xs) has-[>[data-slot=count]]:min-w-(--control-xs) [&_svg]:opacity-100 ${COUNTED}`,
  "icon-sm": `size-(--control-sm) has-[>[data-slot=count]]:min-w-(--control-sm) [&_svg]:opacity-100 ${COUNTED}`,
  // As `icon` (R7): kept for compatibility.
  "icon-lg": `size-(--control-md) has-[>[data-slot=count]]:min-w-(--control-md) [&_svg]:opacity-100 ${COUNTED}`,
  // In a line of text or a cell of a table (a `link`): no side padding and no height of a control, so the line
  // is as tall as its words (24px at least, the least target; 44px with a finger, from the base classes); its
  // words start where the line does, and it gives way, so a `Text truncate` in it is cut.
  inline: "h-auto min-h-6 max-w-full min-w-0 shrink justify-start px-0",
} as const

type ButtonVariant = keyof typeof BUTTON_VARIANT
type ButtonSize = keyof typeof BUTTON_SIZE

type ButtonVariantOptions = {
  variant?: ButtonVariant | null | undefined
  size?: ButtonSize | null | undefined
  class?: ClassValue
  className?: ClassValue
}

function buttonVariants(options?: ButtonVariantOptions): string {
  const variant = options?.variant === null ? null : (options?.variant ?? "default")
  const size = options?.size === null ? null : (options?.size ?? "default")
  return clsx(BUTTON_BASE, variant !== null && BUTTON_VARIANT[variant], size !== null && BUTTON_SIZE[size], options?.class, options?.className)
}

/**
 * The classes of a button that is off but keeps the pointer (`disabledReason`, `data-disabled`): without its answers to
 * the pointer. Taken out, not guarded with a variant: a guard would outrank a caller's own `hover:` classes.
 */
function withoutPointerStates(classes: string): string {
  return classes.split(" ").filter((name) => !name.startsWith("hover:") && !name.startsWith("active:")).join(" ")
}

/**
 * The padding on the side of an icon that sits before the words, by size: 4px under the size's own (2px for the
 * smallest, which never goes under the 6px an icon alone has around it there).
 */
const LEAD: Partial<Record<string, string>> = {
  default: "ps-[calc(var(--pad-md)-0.1875rem)]",
  sm: "ps-[calc(var(--pad-sm)-0.1875rem)]",
  xs: "ps-[calc(var(--pad-xs)-0.125rem)]",
  lg: "ps-[calc(var(--pad-md)-0.25rem)]",
}
/** The same on the side of an icon that sits after the words. */
const TRAIL: Partial<Record<string, string>> = {
  default: "pe-[calc(var(--pad-md)-0.1875rem)]",
  sm: "pe-[calc(var(--pad-sm)-0.1875rem)]",
  xs: "pe-[calc(var(--pad-xs)-0.125rem)]",
  lg: "pe-[calc(var(--pad-md)-0.25rem)]",
}

const isIcon = (node: unknown): boolean => React.isValidElement(node) && (node.type === Icon || node.type === MorphIcon || isGlyph(node.type))

const ICON_SIZE_OF: Partial<Record<ButtonSize, ButtonSize>> = {
  default: "icon",
  sm: "icon-sm",
  xs: "icon-xs",
  lg: "icon-lg",
}

function extractActionLabel(node: React.ReactNode): { label: string; shortcut?: string | undefined } {
  const words: string[] = []
  let shortcut: string | undefined
  const walk = (item: React.ReactNode): void => {
    if (item == null || typeof item === "boolean") return
    if (typeof item === "string" || typeof item === "number") {
      words.push(String(item))
      return
    }
    if (Array.isArray(item)) {
      for (const child of item) walk(child)
      return
    }
    if (!React.isValidElement<{ children?: React.ReactNode; keys?: readonly string[]; separator?: React.ReactNode }>(item)) return
    if (item.type === Kbd) {
      const text = extractActionLabel(item.props.children).label
      if (text) shortcut = text
      return
    }
    if (item.type === Shortcut && Array.isArray(item.props.keys)) {
      const sep = typeof item.props.separator === "string" ? item.props.separator : "+"
      shortcut = item.props.keys.join(sep === "+" ? " " : ` ${sep} `)
      return
    }
    if (isIcon(item)) return
    // Two texts in one cell (`ConfirmButton`): the one shown names the button.
    if (item.type === SwapLabel) {
      const { first, second, showSecond } = item.props as SwapLabelProps
      walk(showSecond ? second : first)
      return
    }
    walk(item.props.children)
  }
  walk(node)
  return { label: words.join("").replace(/\s+/g, " ").trim(), shortcut }
}

const EXPAND_PAD: Partial<Record<string, string>> = {
  default: "w-auto gap-0 px-2.5",
  lg: "w-auto gap-0 px-2.5",
  sm: "w-auto gap-0 px-2",
  xs: "w-auto gap-0 px-1.5",
  icon: "w-auto gap-0 px-2.5",
  "icon-lg": "w-auto gap-0 px-2.5",
  "icon-sm": "w-auto gap-0 px-2",
  "icon-xs": "w-auto gap-0 px-1.5",
}

/** The elements written inside a sentence (`<bdi>`, `<b>`, `<code>`…): with the words around them, one label. */
const PHRASING = new Set(["abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var"])

const isText = (node: React.ReactNode) => typeof node === "string" || typeof node === "number"
/** An element that only holds an icon (a wrapper that animates it) is an icon beside the words, never part of them. */
const isPhrasing = (node: React.ReactNode) => React.isValidElement<{ children?: React.ReactNode }>(node) && typeof node.type === "string" && PHRASING.has(node.type) && !isIcon(node.props.children)

/**
 * The words of a button and the elements written among them («First load (<bdi>2 s</bdi>)») in one label, so the gap
 * of the button separates its icon, its label and its key hint, and never cuts a sentence in pieces. Only a run that
 * mixes words and such elements is wrapped: words alone, or an icon, a `Kbd`, a `Count` beside them, are as they were.
 */
function oneLabel(content: React.ReactNode): React.ReactNode {
  if (content == null || typeof content === "string" || typeof content === "number" || typeof content === "boolean") {
    return content
  }
  const parts = React.Children.toArray(content)
  if (parts.length < 2) return content
  const out: React.ReactNode[] = []
  let run: React.ReactNode[] = []
  let wrapped = false
  const flush = () => {
    if (run.some(isText) && run.some(isPhrasing)) {
      out.push(<span key={`label-${out.length}`} data-slot="button-text">{run}</span>)
      wrapped = true
    } else out.push(...run)
    run = []
  }
  for (const part of parts) {
    if (isText(part) || isPhrasing(part)) run.push(part)
    else {
      flush()
      out.push(part)
    }
  }
  flush()
  return wrapped ? out : content
}

const NO_EDGES = { lead: false, trail: false } as const

/** Whether what a button holds starts or ends with an icon and has something else beside it (words, a key hint). */
function iconEdges(content: React.ReactNode): { lead: boolean; trail: boolean } {
  if (content == null || typeof content === "string" || typeof content === "number" || typeof content === "boolean") {
    return NO_EDGES
  }
  const parts = React.Children.toArray(content)
  if (parts.length < 2 || parts.every(isIcon)) return NO_EDGES
  return { lead: isIcon(parts[0]), trail: isIcon(parts[parts.length - 1]) }
}

export type ButtonProps = React.ComponentProps<"button"> & {
    variant?: ButtonVariant | null | undefined
    /** Reserve `inline` for text or a table cell. It has no side padding. For a full-width action keep a padded size, or use ItemRow or Disclosure for a row. */
    size?: ButtonSize | null | undefined
    /** Renders the child in place of the `<button>` (for a link that looks like a button). */
    asChild?: boolean
    /** Corner form: `default` (the active theme's button radius) or `pill` (full capsule for secondary chip-like actions). */
    shape?: "default" | "pill" | undefined
    /**
     * A colour of its own, in place of the accent: the fill of the solid button (`default`), with black or white text,
     * whichever reads. A tint of the toolkit's colour system by its name (`red`, `amber`, `blue`…, `HUE_NAMES`) or by its colour of the palette (`COLORS`), drawn in its Vivid scale, or any other `#rrggbb`, drawn as given. The other variants have no accent to replace. Absent, or not a colour: the accent.
     */
    color?: string | undefined
    /** The button goes down a little while pressed (off by default, never with prefers-reduced-motion). */
    animated?: boolean | undefined
    /** Scale under the pointer, with `animated`. Default 1: still. */
    hoverScale?: number | undefined
    /** Override the default press scale (0.96 with at most 2px of travel per edge). */
    tapScale?: number | undefined
    /**
     * Gentle desktop pointer attraction (`magnetic` movement, active in Rich motion, off on touch, Calm/Minimal and
     * reduced motion): `true` pulls up to 10 px toward the pointer, or pass a custom max distance (2–16 px).
     */
    magnetic?: boolean | number | undefined
    /**
     * Label revealed smoothly beside the button's icon on hover or keyboard focus (`button-expand` movement). Keeps
     * the button compact at rest on desktop fine pointers and always visible on touch screens.
     */
    expandLabel?: React.ReactNode
    /**
     * Waiting for the result of its action: the button keeps its size, is `aria-busy="true"` and `aria-disabled="true"`,
     * keeps focus and ignores clicks. No spinner and no looping animation.
     */
    loading?: boolean | undefined
    /**
     * The label while `loading` ("Saving…"), written by the caller. The button reserves the room of the wider of the two
     * texts, so it does not change size when the wait starts or ends. Absent: the label stays.
     */
    loadingText?: React.ReactNode
    /**
     * Binds the button to a command declared with `useCommand`: clicking runs it through the interaction bridge,
     * `disabled`, `aria-pressed` and busy state follow the command automatically, and keyboard/palette runs pulse the button.
     */
    command?: SigridCommandId | undefined
    /**
     * Action handler wired to the interaction bridge (sync or async): blocks duplicate clicks while awaiting a promise,
     * enters the busy state automatically, emits `start`/`commit`/`reject`, and shows subtle feedback on completion or error.
     * Returning or resolving to `false` refuses the action, as does throwing or rejecting. Return the write's promise.
     */
    onAction?: ((event: React.MouseEvent<HTMLButtonElement>) => unknown) | undefined
    /** Named target cue signaled on the interaction bridge when `onAction` commits (e.g. a `<Count cue="..." />`). */
    cue?: SigridCueId | undefined
    /** Reversible undo handler emitted when `onAction` commits so a shell can offer Undo and bind Z (R12). */
    undo?: InteractionUndo | undefined
    /** Semantic tone emitted by `onAction`. Absent: `delete` for destructive buttons, `toggle` when `aria-pressed` is set, else `commit`. */
    tone?: InteractionTone | undefined
    /**
     * Brief confirmation label ("Saved") swapped into the button's fixed-width cell after `onAction` or `command` commits.
     * Reserves width via `SwapLabel` so neighbouring controls never shift.
     */
    confirmText?: React.ReactNode
    /**
     * Hold-to-confirm gesture for destructive or high-stakes actions: press and hold with pointer or Space/Enter for the
     * duration (`true` = 900 ms, or milliseconds clamped to 250–5000 ms). Releasing early cancels without acting.
     */
    hold?: boolean | number | undefined
    /**
     * With `hold`: the button was pressed and the hold did not reach its end. That is a plain click, a short key press
     * and the one press a screen reader or a voice command can send. Offer the same action another way (a
     * `ConfirmDialog`). Moving the pointer away on purpose is not one.
     */
    onHoldMissed?: (() => void) | undefined
    /**
     * Optional label swapped into the button's fixed-width cell while a `hold` gesture is in progress
     * (e.g. `"Keep holding…"`). Reserves width via `SwapLabel` so the button never shifts.
     */
    holdText?: React.ReactNode
    /**
     * Opt-in async morphing feedback: smoothly compresses the button's visual capsule into a centered circle with a
     * progress arc while `loading` or `onAction` is pending, then transitions to a success checkmark (and optional
     * `confirmText`) without changing the button's outer layout box (R14). Static under reduced motion.
     */
    morph?: boolean | undefined
    /**
     * Opt-in tactile reaction pop and radial burst when `aria-pressed` flips to `true` (or on activation when not a
     * toggle), emitting a `toggle` cue for audio/haptics. Pairs with `<Icon name="love" filled={...} />` and `<Count rolling />`.
     */
    pop?: boolean | undefined
    /**
     * Glass over media. `true` follows the active scheme, `'dark'` and `'light'` lock its polarity, and
     * `'frosted'` diffuses more of the backdrop. Respects reduced transparency and forced colours.
     */
    glass?: boolean | "light" | "dark" | "clear" | "blur" | "frosted" | undefined
    /**
     * Why the button cannot be pressed now («Save the project first»). With `disabled` and a reason, the button stays in
     * the Tab order and under the pointer (`aria-disabled`, not `disabled`); pressing, focusing or hovering reveals an
     * anchored explanation pill above the button and announces it without firing the action. Without `disabled` it is ignored.
     * A reason that starts or stops applying (a timer that stops, a task done elsewhere) keeps the focus on the button.
     */
    disabledReason?: string | undefined
    /**
     * Clear semantic action icon for this button (e.g. `<Icon name="check" />` for Done, `<Icon name="close" />` for
     * Remove). When paired with text `children`, display follows Sigrid's `ActionDisplay` setting (`'icons'` renders a
     * square icon button with an accessible name and `Tooltip`; `'both'` renders icon + label; `'labels'` renders the
     * label alone). Destructive and `hold` buttons keep their verb label under inherited `'icons'` mode (R3) unless
     * explicitly overridden via `actionDisplay`.
     */
    icon?: React.ReactNode
    /**
     * Per-button override for how an `icon` + label button displays (`'icons'`, `'both'`, or `'labels'`), taking
     * precedence over the user preference and theme default.
     */
    actionDisplay?: ActionDisplay | undefined
    /**
     * The side on which what the button holds (its icon, its words) stands on the line of what is around it: the
     * button moves out by its own padding there, so a quiet button at the edge of a page or of a card starts where the
     * title and the text do, and its fill under the pointer reaches past that line. For a `ghost` or `link` button
     * with nothing drawn at rest; a button with a fill or a border keeps its box on the line, so leave it off there.
     */
    edge?: "start" | "end" | "both" | undefined
  }

function Button({
  className,
  variant = "default",
  size = "default",
  shape,
  icon,
  actionDisplay,
  asChild = false,
  animated,
  hoverScale,
  tapScale,
  magnetic,
  expandLabel,
  loading = false,
  loadingText,
  command,
  onAction,
  cue,
  undo,
  tone,
  confirmText,
  hold,
  holdText,
  onHoldMissed,
  morph = false,
  pop = false,
  glass,
  disabledReason,
  edge,
  color,
  type = "button",
  ref: outer,
  children,
  onClick,
  onPointerEnter,
  onPointerMove,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onLostPointerCapture,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: ButtonProps) {
  const { allowed: motionAllowed, motion } = useMotionState(animated)
  const inheritedDisplay = useActionDisplay()
  const holdMs = resolveHoldMs(hold)
  const magneticPx = resolveMagneticPx(magnetic)
  const hasExpandLabel = expandLabel !== undefined && !asChild
  const needsMotionSettings = morph || pop || magneticPx > 0 || hasExpandLabel
  const motionSettings = useMotionSettings(needsMotionSettings)
  const bridge = useInteractionBridge()
  const [el, setEl] = React.useState<HTMLElement | null>(null)
  const [actionBusy, setActionBusy] = React.useState(false)
  const [holding, setHolding] = React.useState(false)
  const [feedback, setFeedback] = React.useState<"pulse" | "commit" | "reject" | null>(null)
  const [confirmed, setConfirmed] = React.useState(false)
  const [popping, setPopping] = React.useState(false)
  const [reasonShown, setReasonShown] = React.useState(false)
  const inFlightRef = React.useRef(false)
  const mountedRef = React.useRef(true)
  const timers = React.useRef<{
    feedback: ReturnType<typeof setTimeout> | null
    confirm: ReturnType<typeof setTimeout> | null
    hold: ReturnType<typeof setTimeout> | null
    pop: ReturnType<typeof setTimeout> | null
    reason: ReturnType<typeof setTimeout> | null
  }>({ feedback: null, confirm: null, hold: null, pop: null, reason: null })
  const holdingInput = React.useRef<{ pointerId: number; captured: boolean } | { key: string } | null>(null)
  // The click a finger leaves behind when it lifts after a hold that ended well: not a missed one.
  const heldUntil = React.useRef(0)
  const completedHold = React.useRef<{ event: MouseEvent; source: "pointer" | "keyboard" } | null>(null)
  const confirmConfig = React.useRef({ hasConfirm: confirmText !== undefined || morph, morph })
  React.useLayoutEffect(() => {
    confirmConfig.current.hasConfirm = confirmText !== undefined || morph
    confirmConfig.current.morph = morph
  }, [confirmText, morph])

  const cancelHold = React.useCallback(() => {
    if (timers.current.hold !== null) {
      clearTimeout(timers.current.hold)
      timers.current.hold = null
    }
    const active = holdingInput.current
    if (active && "pointerId" in active && active.captured) {
      try {
        element.current?.releasePointerCapture?.(active.pointerId)
      } catch {
        // Ignore capture release errors when pointer already ended or element detached.
      }
    }
    holdingInput.current = null
    setHolding(false)
  }, [])

  React.useEffect(() => {
    mountedRef.current = true
    const t = timers.current
    return () => {
      mountedRef.current = false
      if (t.feedback !== null) clearTimeout(t.feedback)
      if (t.confirm !== null) clearTimeout(t.confirm)
      if (t.hold !== null) clearTimeout(t.hold)
      if (t.pop !== null) clearTimeout(t.pop)
      if (t.reason !== null) clearTimeout(t.reason)
    }
  }, [])

  const triggerFeedback = React.useCallback((kind: "pulse" | "commit" | "reject", durationMs: number) => {
    if (timers.current.feedback !== null) clearTimeout(timers.current.feedback)
    setFeedback(kind)
    timers.current.feedback = setTimeout(() => {
      timers.current.feedback = null
      setFeedback(null)
    }, durationMs)
  }, [])

  const triggerConfirm = React.useCallback(() => {
    if (timers.current.confirm !== null) clearTimeout(timers.current.confirm)
    setConfirmed(true)
    timers.current.confirm = setTimeout(() => {
      timers.current.confirm = null
      setConfirmed(false)
    }, confirmConfig.current.morph ? MORPH_CONFIRM_MS : CONFIRM_MS)
  }, [])

  const triggerPop = React.useCallback(() => {
    if (timers.current.pop !== null) clearTimeout(timers.current.pop)
    setPopping(false)
    // Restart cleanly if tapped rapidly in succession.
    queueMicrotask(() => {
      if (!mountedRef.current) return
      setPopping(true)
      timers.current.pop = setTimeout(() => {
        timers.current.pop = null
        if (mountedRef.current) setPopping(false)
      }, POP_BURST_MS)
    })
  }, [])

  const ariaLabel = props["aria-label"]
  const showDisabledReason = React.useCallback((source: "pointer" | "keyboard") => {
    if (timers.current.reason !== null) clearTimeout(timers.current.reason)
    setReasonShown(true)
    triggerFeedback("reject", REJECT_MS)
    bridge?.emit({
      kind: "reject",
      source,
      tone: "reject",
      ...(typeof ariaLabel === "string" ? { label: ariaLabel } : typeof children === "string" ? { label: children } : {}),
    })
    timers.current.reason = setTimeout(() => {
      timers.current.reason = null
      if (mountedRef.current) setReasonShown(false)
    }, DISABLED_REASON_MS)
  }, [ariaLabel, bridge, children, triggerFeedback])

  const hideDisabledReason = React.useCallback(() => {
    if (timers.current.reason !== null) {
      clearTimeout(timers.current.reason)
      timers.current.reason = null
    }
    setReasonShown(false)
  }, [])

  const clearConfirmation = React.useCallback(() => {
    if (timers.current.confirm === null) return
    clearTimeout(timers.current.confirm)
    timers.current.confirm = null
    setConfirmed(false)
  }, [])

  const subscribeCommands = React.useCallback(
    (notify: () => void) => (bridge && command ? bridge.subscribeCommands(notify) : NOOP),
    [bridge, command],
  )
  const commandsVersion = React.useCallback(
    () => (bridge && command ? bridge.commandsVersion() : 0),
    [bridge, command],
  )
  React.useSyncExternalStore(subscribeCommands, commandsVersion, SERVER_VERSION)
  const snapshot = bridge && command ? bridge.command(command) : undefined

  React.useEffect(() => {
    if (!bridge || !command) return
    return bridge.registerCommandControl(command)
  }, [bridge, command])

  React.useEffect(() => {
    if (!bridge || !command) return
    return bridge.subscribeCommandPulse(command, () => triggerFeedback("pulse", PULSE_MS))
  }, [bridge, command, triggerFeedback])

  React.useEffect(() => {
    if (!bridge || !command) return
    return bridge.subscribe((event) => {
      if (event.commandId !== command) return
      if (event.kind === "start") {
        clearConfirmation()
      } else if (event.kind === "commit") {
        // Keep the synthetic keyboard/palette press pulse visible instead of overwriting it on synchronous commits.
        if (event.source !== "keyboard" && event.source !== "palette") triggerFeedback("commit", PULSE_MS)
        if (confirmConfig.current.hasConfirm) triggerConfirm()
      } else if (event.kind === "reject") {
        triggerFeedback("reject", REJECT_MS)
      }
    })
  }, [bridge, command, clearConfirmation, triggerFeedback, triggerConfirm])

  // One ref for the caller and for the gestures; without `animated` the state is never set and nothing re-renders.
  const gestures = React.useCallback(
    (node: HTMLButtonElement | null) => {
      if (motion) setEl(node)
    },
    [motion]
  )
  const element = React.useRef<HTMLButtonElement | null>(null)
  // A disabled reason that starts or stops applying wraps the button in its hint or takes it out, so React draws the
  // button anew: the focus the old one had at that moment goes to the new one once the change is in place.
  const focusLeft = React.useRef(false)
  const keepFocus = React.useCallback((node: HTMLButtonElement | null) => {
    if (!node) return
    return () => {
      if (node.ownerDocument.activeElement === node) focusLeft.current = true
    }
  }, [])
  const isDisabled = props.disabled ?? (command && snapshot ? !snapshot.when : undefined)
  const explained = isDisabled === true && typeof disabledReason === "string" && disabledReason.trim() !== ""
  const ref = useMergedRef(keepFocus, gestures, element, outer)
  React.useEffect(() => {
    if (!motion || !el) return
    return motion.pressable(el, { ...(hoverScale === undefined ? {} : { hoverScale }), ...(tapScale === undefined ? {} : { tapScale }) })
  }, [motion, el, hoverScale, tapScale])

  const isBusy = loading || actionBusy || (snapshot?.busy ?? false)
  const busyWord = useBusyWord(isBusy)
  const pressed = props["aria-pressed"] ?? (snapshot?.checked !== undefined ? snapshot.checked : undefined)
  const pressedOn = pressed === true || pressed === "true"
  const prevPressed = React.useRef(pressedOn)
  React.useEffect(() => {
    const was = prevPressed.current
    prevPressed.current = pressedOn
    if (pop && !was && pressedOn) {
      triggerPop()
    }
  }, [pop, pressedOn, triggerPop])

  React.useEffect(() => {
    if (!explained) hideDisabledReason()
  }, [explained, hideDisabledReason])

  const content = children === undefined && snapshot ? snapshot.label : children
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  const hasLabel = !isEmptyNode(content)
  const adaptiveDisplay = hasIcon && hasLabel && !asChild && !hasExpandLabel
  const resolvedDisplay = adaptiveDisplay
    ? resolveActionDisplay(actionDisplay, inheritedDisplay, { protectLabel: variant === "destructive" || holdMs > 0 })
    : undefined
  const iconOnlyAction = resolvedDisplay === "icons"
  const showSemanticIcon = hasIcon && resolvedDisplay !== "labels"
  const effectiveSize = iconOnlyAction && size ? (ICON_SIZE_OF[size] ?? size) : size
  const extractedAction = iconOnlyAction ? extractActionLabel(content) : null
  const morphActive = morph && !asChild && !hasExpandLabel
  const morphState: "idle" | "busy" | "done" = busyWord ? "busy" : confirmed && !isBusy ? "done" : "idle"
  const morphMotion = morphActive && motionAllowed && movementPlays("button-morph", motionSettings)
  const popMotion = pop && !asChild && motionAllowed && movementPlays("pop-burst", motionSettings)
  const glassAttr = glass === true ? "" : glass || undefined
  const actionLabel =
    props["aria-label"] ??
    (extractedAction?.label || undefined) ??
    (typeof content === "string" ? content : typeof expandLabel === "string" ? expandLabel : undefined)
  const iconSecondLabel =
    holding && holdText !== undefined
      ? holdText
      : busyWord && loadingText !== undefined
        ? loadingText
        : !isBusy && confirmed && confirmText !== undefined
          ? confirmText
          : undefined
  const iconTooltipLabel = iconOnlyAction
    ? (typeof iconSecondLabel === "string" ? iconSecondLabel : (actionLabel ?? ""))
    : ""
  const iconTooltipShortcut = iconOnlyAction && iconSecondLabel === undefined ? (extractedAction?.shortcut ?? snapshot?.shortcut) : undefined
  const hasActionTooltip = iconOnlyAction && !explained && iconTooltipLabel !== ""
  React.useLayoutEffect(() => {
    if (!focusLeft.current) return
    focusLeft.current = false
    const node = element.current
    const active = node?.ownerDocument.activeElement
    if (node?.isConnected && (!active || active === node.ownerDocument.body)) node.focus({ preventScroll: true })
  }, [explained, hasActionTooltip])
  // The one solid action of a region (R3): counted while the app is made (internal/primary-actions.ts), and counted
  // again when a reason or action tooltip redraws the button, so the node counted is the one on the page.
  React.useEffect(() => {
    if (variant !== "default" || !element.current) return
    return trackPrimary(element.current)
  }, [variant, explained, hasActionTooltip])
  // With `asChild` the icon and the words are the child's own.
  const held = asChild && React.isValidElement<{ children?: React.ReactNode }>(content) ? content.props.children : content
  const rawEdges = variant === "link" || hasExpandLabel || iconOnlyAction ? NO_EDGES : iconEdges(held)
  const edges = showSemanticIcon && !iconOnlyAction && hasLabel && variant !== "link" && !hasExpandLabel
    ? { lead: true, trail: rawEdges.trail }
    : rawEdges
  const magneticOn = magneticPx > 0 && motionAllowed && !isBusy && !isDisabled && movementPlays("magnetic", motionSettings)
  const expandMotion = hasExpandLabel && motionAllowed && movementPlays("button-expand", motionSettings)

  React.useEffect(() => {
    if (isBusy || isDisabled || holdMs === 0) cancelHold()
  }, [isBusy, isDisabled, holdMs, cancelHold])

  React.useEffect(() => {
    const node = el ?? element.current
    if (!magneticOn || !motion || !node) return
    return motion.attachMagnetic(node, magneticPx)
  }, [magneticOn, motion, el, magneticPx])

  const { style: colorStyle, ...colorData } = ownColorAttrs(color)
  const look = buttonVariants({ variant, size: effectiveSize })
  const own = {
    ...colorData,
    "data-slot": "button",
    "data-variant": variant,
    "data-size": effectiveSize,
    "data-action-display": resolvedDisplay,
    "data-shape": shape === "pill" ? "pill" : undefined,
    "data-command": command,
    "data-icon-side": edges.lead && edges.trail ? "both" : edges.lead ? "start" : edges.trail ? "end" : undefined,
    "data-edge": edge === "both" ? "start end" : edge,
    "data-hold": holdMs > 0 ? "" : undefined,
    "data-holding": holding ? "" : undefined,
    "data-confirmed": confirmed ? "" : undefined,
    "data-morph": morphActive ? "" : undefined,
    "data-morph-state": morphActive ? morphState : undefined,
    "data-morph-motion": morphMotion ? "" : undefined,
    "data-morph-has-text": morphActive && !iconOnlyAction && confirmText !== undefined ? "" : undefined,
    "data-pop": pop && !asChild ? "" : undefined,
    "data-pop-burst": pop && popping ? "" : undefined,
    "data-pop-motion": popMotion ? "" : undefined,
    "data-glass": glassAttr,
    "data-magnetic": magneticOn ? "" : undefined,
    "data-expandable": hasExpandLabel ? "" : undefined,
    "data-expandable-motion": expandMotion ? "" : undefined,
    "data-interaction": feedback ?? undefined,
    "data-interaction-motion": feedback && motionAllowed ? "" : undefined,
    className: cn(
      explained || (props as Record<string, unknown>)["data-disabled"] !== undefined ? withoutPointerStates(look) : look,
      edges.lead && LEAD[effectiveSize ?? "default"],
      edges.trail && TRAIL[effectiveSize ?? "default"],
      hasExpandLabel && (EXPAND_PAD[effectiveSize ?? "default"] ?? "w-auto gap-0 px-2.5"),
      // Out by its padding it meets the edge of a sheet or a scrolling area, which would cut a ring around it.
      edge && variant === "ghost" && FOCUS_RING_INSET,
      className,
      (holdMs > 0 || morphActive || (pop && !asChild)) && "relative",
      morphActive && "isolate",
      isBusy && BUSY,
      isBusy && !morphActive && (iconOnlyAction || loadingText === undefined) && WAITING,
    ),
  }

  const runAction = (
    event: React.MouseEvent<HTMLButtonElement>,
    source: "pointer" | "keyboard",
  ) => {
    const origin = event.currentTarget.getBoundingClientRect()
    if (command && bridge) {
      bridge.runCommand(command, source, origin)
      return
    }
    if (!onAction) return
    if (inFlightRef.current) return
    clearConfirmation()
    const resolvedTone: InteractionTone =
      tone ?? (variant === "destructive" ? "delete" : pressed !== undefined ? "toggle" : "commit")
    const base = {
      source,
      tone: resolvedTone,
      ...(actionLabel ? { label: actionLabel } : {}),
      ...(cue ? { cue } : {}),
      ...(origin ? { origin } : {}),
    }
    const reject = (error?: unknown) => {
      bridge?.emit({ ...base, kind: "reject", tone: "reject", error })
      if (mountedRef.current) triggerFeedback("reject", REJECT_MS)
    }
    const complete = (value: unknown) => {
      if (value === false) {
        reject()
        return
      }
      bridge?.emit({ ...base, kind: "commit", ...(undo ? { undo } : {}) })
      if (mountedRef.current) {
        triggerFeedback("commit", PULSE_MS)
        if (confirmConfig.current.hasConfirm) triggerConfirm()
      }
    }
    bridge?.emit({ ...base, kind: "start" })
    let result: unknown
    let pending: Promise<unknown> | undefined
    try {
      result = onAction(event)
      if (isPromiseLike(result)) pending = Promise.resolve(result)
    } catch (error) {
      reject(error)
      return
    }
    if (pending) {
      inFlightRef.current = true
      setActionBusy(true)
      const release = () => {
        inFlightRef.current = false
        if (mountedRef.current) setActionBusy(false)
      }
      pending.then(
        (value) => {
          release()
          complete(value)
        },
        (error: unknown) => {
          release()
          reject(error)
        },
      )
      return
    }
    complete(result)
  }

  const startHold = (target: HTMLButtonElement, input: { pointerId: number; captured: boolean } | { key: string }) => {
    // `data-disabled`: off but still in reach of the focus, as the parts that hold a button for a while mark it.
    if (holdMs === 0 || isBusy || isDisabled || (props as Record<string, unknown>)["data-disabled"] !== undefined || timers.current.hold !== null) return
    if ("pointerId" in input) {
      try {
        target.setPointerCapture?.(input.pointerId)
        input.captured = true
      } catch {
        input.captured = false
      }
    }
    holdingInput.current = input
    const source = "pointerId" in input ? "pointer" : "keyboard"
    setHolding(true)
    timers.current.hold = setTimeout(() => {
      timers.current.hold = null
      const doneInput = holdingInput.current
      if (doneInput && "pointerId" in doneInput && doneInput.captured) {
        try {
          target.releasePointerCapture?.(doneInput.pointerId)
        } catch {
          // Ignore if capture was already released.
        }
      }
      holdingInput.current = null
      if (doneInput && "pointerId" in doneInput) heldUntil.current = Infinity
      if (!mountedRef.current || !target.isConnected) return
      setHolding(false)
      const origin = target.getBoundingClientRect()
      bridge?.emit({
        kind: "detent",
        source,
        tone: "detent",
        ...(actionLabel ? { label: actionLabel } : {}),
        origin,
      })
      const Click = target.ownerDocument.defaultView?.MouseEvent ?? MouseEvent
      const click = new Click("click", { bubbles: true, cancelable: true, composed: true, detail: source === "pointer" ? 1 : 0 })
      completedHold.current = { event: click, source }
      try {
        target.dispatchEvent(click)
      } finally {
        completedHold.current = null
      }
    }, holdMs)
  }

  const cancelPointerHold = (id: number) => {
    const input = holdingInput.current
    if (input && "pointerId" in input && input.pointerId === id) cancelHold()
  }

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isBusy) {
      event.preventDefault()
      return
    }
    const completion = completedHold.current?.event === event.nativeEvent ? completedHold.current : null
    if (holdMs > 0 && !completion) {
      // Hold-to-confirm buttons never act on a plain tap/click; only completed holds commit.
      event.preventDefault()
      return
    }
    const source: "pointer" | "keyboard" = completion?.source ?? (event.detail === 0 ? "keyboard" : "pointer")
    // Some web views focus the containing pane or body on click. Give an opening layer its return target.
    if (source === "pointer" && !event.defaultPrevented) {
      const button = event.currentTarget
      const active = button.ownerDocument.activeElement
      if (active !== button && active?.contains(button)) button.focus({ preventScroll: true })
    }
    onClick?.(event)
    if (event.defaultPrevented) return
    if (pop && !onAction && !command) {
      if (pressed === undefined) triggerPop()
      bridge?.emit({
        kind: "commit",
        source,
        tone: pressed !== undefined ? "toggle" : "commit",
        ...(actionLabel ? { label: actionLabel } : {}),
        ...(cue ? { cue } : {}),
      })
    }
    runAction(event, source)
  }

  const pointerHandlers = {
    ...(onPointerEnter ? { onPointerEnter } : {}),
    ...(holdMs > 0
      ? {
          onPointerMove: (event: React.PointerEvent<HTMLButtonElement>) => {
            onPointerMove?.(event)
            const active = holdingInput.current
            if (active && "pointerId" in active && active.pointerId === event.pointerId) {
              const rect = event.currentTarget.getBoundingClientRect()
              if (
                rect.width > 0 &&
                rect.height > 0 &&
                (event.clientX < rect.left - HOLD_SLOP_PX ||
                  event.clientX > rect.right + HOLD_SLOP_PX ||
                  event.clientY < rect.top - HOLD_SLOP_PX ||
                  event.clientY > rect.bottom + HOLD_SLOP_PX)
              ) {
                cancelPointerHold(event.pointerId)
                heldUntil.current = Infinity
              }
            }
          },
          onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
            onPointerDown?.(event)
            if (event.defaultPrevented || event.button !== 0) return
            heldUntil.current = 0
            startHold(event.currentTarget, { pointerId: event.pointerId, captured: false })
          },
          onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => {
            onPointerUp?.(event)
            if (heldUntil.current === Infinity) heldUntil.current = Date.now() + HOLD_LIFT_MS
            cancelPointerHold(event.pointerId)
          },
          onLostPointerCapture: (event: React.PointerEvent<HTMLButtonElement>) => {
            onLostPointerCapture?.(event)
            cancelPointerHold(event.pointerId)
          },
          onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
            onKeyDown?.(event)
            if (event.defaultPrevented || event.repeat) return
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault()
              startHold(event.currentTarget, { key: event.key })
            }
          },
          onKeyUp: (event: React.KeyboardEvent<HTMLButtonElement>) => {
            onKeyUp?.(event)
            const input = holdingInput.current
            if (input && "key" in input && input.key === event.key) {
              cancelHold()
              if (!isBusy) onHoldMissed?.()
            }
          },
          onPointerLeave: (event: React.PointerEvent<HTMLButtonElement>) => {
            onPointerLeave?.(event)
            const active = holdingInput.current
            if (active && "pointerId" in active && !active.captured) cancelPointerHold(event.pointerId)
          },
          onPointerCancel: (event: React.PointerEvent<HTMLButtonElement>) => {
            onPointerCancel?.(event)
            heldUntil.current = 0
            cancelPointerHold(event.pointerId)
          },
        }
      : {
          ...(onPointerMove ? { onPointerMove } : {}),
          ...(onPointerDown ? { onPointerDown } : {}),
          ...(onPointerUp ? { onPointerUp } : {}),
          ...(onLostPointerCapture ? { onLostPointerCapture } : {}),
          ...(onKeyDown ? { onKeyDown } : {}),
          ...(onKeyUp ? { onKeyUp } : {}),
          ...(onPointerLeave ? { onPointerLeave } : {}),
          ...(onPointerCancel ? { onPointerCancel } : {}),
        }),
    ...(holdMs > 0 || explained || onBlur
      ? {
          onBlur: (event: React.FocusEvent<HTMLButtonElement>) => {
            onBlur?.(event)
            if (holdMs > 0) cancelHold()
            if (explained) hideDisabledReason()
          },
        }
      : {}),
  }

  // While busy a click (or the Enter and Space that become one, or a form's implicit submit) does nothing.
  // Disabled with a reason: still reached and hovered, and pressing pops an anchored explanation pill above the button.
  const interactionProps = explained
    ? {
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
          event.preventDefault()
          showDisabledReason(event.detail === 0 ? "keyboard" : "pointer")
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event)
          if (event.key === "Escape" && reasonShown) {
            event.stopPropagation()
            hideDisabledReason()
          }
        },
      }
    : isBusy
    ? {
        "aria-busy": true as const,
        "aria-disabled": true as const,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault(),
      }
    : onClick || command || onAction || holdMs > 0 || pop
      ? { onClick: handleClick }
      : {}

  const mergedProps = {
    ...props,
    ...(colorStyle || holdMs > 0 ? { style: { ...colorStyle, ...props.style, ...(holdMs > 0 ? { "--hold-ms": `${holdMs}ms` } : {}) } } : {}),
    ...(holdMs > 0 && !explained ? {
      onClickCapture: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (completedHold.current?.event !== event.nativeEvent) {
          event.preventDefault()
          event.stopPropagation()
          if (!isBusy && Date.now() >= heldUntil.current) onHoldMissed?.()
        } else props.onClickCapture?.(event)
      },
    } : {}),
    ...pointerHandlers,
    ...(isDisabled !== undefined && !explained ? { disabled: isDisabled } : {}),
    ...(explained ? { disabled: undefined, "aria-disabled": true as const, "data-disabled": "", "aria-description": disabledReason } : {}),
    ...(iconOnlyAction && props["aria-label"] === undefined && actionLabel ? { "aria-label": actionLabel } : {}),
    ...(pressed !== undefined ? { "aria-pressed": pressed } : {}),
  }

  const wrapExplained = (node: React.ReactElement) =>
    explained ? (
      <>
        <Tooltip
          side="top"
          label={disabledReason}
          feedback={reasonShown ? disabledReason : undefined}
          icon={<Icon name="info" />}
          animated={animated}
          className="rounded-full"
        >
          {node}
        </Tooltip>
        <span role="status" data-slot="button-disabled-status" className="sr-only">
          {reasonShown ? disabledReason : ""}
        </span>
      </>
    ) : hasActionTooltip ? (
      <Tooltip
        label={iconTooltipLabel}
        shortcut={iconTooltipShortcut}
        animated={animated}
      >
        {node}
      </Tooltip>
    ) : (
      node
    )

  // With `asChild` the child takes classes, attributes and handlers (merged by Ark's factory, with the ref composed);
  // without a child element nothing is rendered. Its words are put in one label as a button's own are.
  if (asChild) {
    const child = React.isValidElement<{ children?: React.ReactNode }>(content) ? content : null
    const label = child ? oneLabel(held) : held
    return wrapExplained(
      <ark.button asChild ref={ref} {...own} {...mergedProps} {...interactionProps}>
        {child && label !== held ? React.cloneElement(child, undefined, label) : content}
      </ark.button>,
    )
  }

  const hasSwap = !iconOnlyAction && (loadingText !== undefined || confirmText !== undefined || (holdMs > 0 && holdText !== undefined))
  const secondLabel =
    holding && holdText !== undefined
      ? holdText
      : busyWord && loadingText !== undefined
        ? loadingText
        : (confirmText ?? loadingText ?? holdText)
  const showSecond =
    holding && holdText !== undefined
      ? true
      : busyWord
        ? loadingText !== undefined
        : !isBusy && confirmed && confirmText !== undefined
  const label = iconOnlyAction
    ? icon
    : showSemanticIcon
      ? (
        <>
          {icon}
          {oneLabel(content)}
        </>
      )
      : oneLabel(content)
  const popBurst = pop ? (
    <span aria-hidden="true" data-slot="button-pop-burst" className="pointer-events-none">
      <svg viewBox="0 0 36 36" fill="none" className="size-9 overflow-visible">
        <circle data-burst-ring="" cx="18" cy="18" r="10" stroke="currentColor" strokeWidth="1.5" />
        <circle data-burst-dot="1" cx="18" cy="4" r="1.75" fill="currentColor" />
        <circle data-burst-dot="2" cx="30" cy="11" r="1.5" fill="currentColor" />
        <circle data-burst-dot="3" cx="30" cy="25" r="1.75" fill="currentColor" />
        <circle data-burst-dot="4" cx="18" cy="32" r="1.5" fill="currentColor" />
        <circle data-burst-dot="5" cx="6" cy="25" r="1.75" fill="currentColor" />
        <circle data-burst-dot="6" cx="6" cy="11" r="1.5" fill="currentColor" />
      </svg>
    </span>
  ) : null

  const body = morphActive ? (
    <>
      <span aria-hidden="true" data-slot="button-morph-surface"><span /><span /></span>
      {/* Never hidden from assistive tech: it is the button's name while the wait and the done mark cover it. */}
      <span data-slot="button-morph-idle" className="inline-flex items-center justify-center gap-2">
        {label}
      </span>
      <span aria-hidden={morphState !== "busy" || undefined} data-slot="button-morph-spinner">
        <svg viewBox="0 0 20 20" fill="none" className="size-4" aria-hidden="true">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
          <path d="M10 3a7 7 0 0 1 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      <span role="status" data-slot="button-morph-done" className="inline-flex items-center justify-center gap-1.5">
        {morphState === "done" ? (
          <>
            <svg viewBox="0 0 20 20" fill="none" className="size-4 shrink-0" aria-hidden="true" data-slot="button-morph-check">
              <path d="M4.5 10.5 8.25 14.25 15.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {!iconOnlyAction && confirmText !== undefined ? <span>{oneLabel(confirmText)}</span> : null}
          </>
        ) : null}
      </span>
    </>
  ) : hasExpandLabel ? (
    <>
      {label}
      <span data-slot="button-expand-track">
        <span data-slot="button-expand-inner">
          <span data-slot="button-expand-label">{oneLabel(expandLabel)}</span>
        </span>
      </span>
    </>
  ) : !hasSwap ? (
    <>
      {popBurst}
      {label}
    </>
  ) : (
    <>
      {popBurst}
      <SwapLabel slot="button-label" first={label} second={oneLabel(secondLabel)} showSecond={showSecond} />
    </>
  )
  return wrapExplained(
    <button ref={ref} {...own} type={type} {...mergedProps} {...interactionProps}>
      {body}
    </button>,
  )
}

/** A busy button: no pointer (no hover, no press, no click). */
const BUSY = "pointer-events-none"
/**
 * A busy button with no `loadingText`: with nothing to swap the label for, the button steps back a little, so the
 * press is seen to have been taken. Lighter than `disabled` (half): it is still the action in hand, not one out of reach.
 */
const WAITING = "opacity-70"

/**
 * The neutral quiet chip (a row of quick choices in an app), on top of the `ghost`
 * variant. R2 keeps the accent for the primary action, the selection, today and focus: chips are neutral, so the fill is
 * the subtle fill (the ink at 6%) with the ink as text; the pressed chip is the caller's selection tint.
 */
const QUIET_CHIP = "bg-ink/6 font-semibold text-ink hover:bg-ink/9 hover:text-ink active:bg-ink/12"

/**
 * A quiet icon button that is the toolkit's own chrome, not an action of the screen (the close of a window, the button
 * that empties a field, the handle that drags a row): a `ghost` icon button, one step quieter at rest (the muted ink),
 * with the ink and the quiet fill under the pointer and while pressed, as every ghost button. Its class, on top of
 * `variant="ghost"` and an `icon-*` size.
 */
const QUIET_ICON = "text-ink-mute"

export { Button, buttonVariants, QUIET_CHIP, QUIET_ICON }
