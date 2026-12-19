// One row that opens in place: what most people do not need on most visits stays behind it, and the first view holds
// the rest (progressive disclosure). The row is named for what it holds («Add a coupon»; «More options» only for a
// mix). What is inside stays in the page while closed, so what was written there is kept, and the page does not move
// the reader anywhere: it grows under the row. Ark UI's `Collapsible` gives the behaviour (a button with
// `aria-expanded` that names its panel); the form is the toolkit's: a quiet row with the chevron in the icon slot,
// 44px with a finger. Never inside another `Disclosure` that is itself inside one: two levels at most.
// Never put behind it what people need before they commit: a price, a required field, what a delete removes.
// The arrow is the one of every row that opens (a branch of the tree, a group of the sidebar): 14px in a 16px slot,
// a quarter turn when open. With motion on it turns (`Turn`) when the reader pressed the row, and only then: a row
// the app opens or closes by itself (a reasoning that ends) changes at once.
// The panel glides open and shut the same way (`internal/reveal.ts`, theme.css).
// As a row of a quiet `FieldGroup` (the less-used fields of a form, under the ones always seen) it is as tall as the
// group's other rows, and the fields it opens are a run of the group's rows (`FieldGroup` nested).
import * as React from "react"
import { Collapsible } from "@ark-ui/react/collapsible"
import { Icon } from "../icons"
import { cn, isEmptyNode } from "../lib/utils"
import { FOCUS_RING } from "../lib/focus"
import { useMotionState } from "../internal/motion"
import { useReveal } from "../internal/reveal"
import { useFieldRow } from "../internal/field-group"

export type DisclosureProps = {
  /** What the row holds, in the words people would look for («Add a coupon», «Advanced»). */
  label: React.ReactNode
  /** A fact about what is inside, at the end of the row while it tells something («3 set», «Off»). */
  summary?: React.ReactNode
  /** Keep a saved choice at the end of the closed row, removing it while the controls are visible. */
  summaryWhen?: "always" | "closed" | undefined
  /** Open at first, for a row that keeps its own state. Default closed. */
  defaultOpen?: boolean | undefined
  /** Open or closed, when the app keeps it. */
  open?: boolean | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
  disabled?: boolean | undefined
  /** The arrow turns when the reader opens or closes the row. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
  /** What opens under the row. */
  children: React.ReactNode
}

/** The row of everything that opens in place: quiet, the arrow's slot at the start, 44px with a finger. */
const DISCLOSURE_ROW = "flex min-h-(--control-sm) min-w-0 items-center gap-2 text-start text-sm font-medium text-ink-soft pointer-coarse:min-h-11"
/** In a quiet field group: a field's height (at least the row's, less the 4px above and below), then the same 4px under it. */
const IN_GROUP_ROW = "mb-1 min-h-[max(var(--control-md),calc(var(--row-height)-0.5rem))] pointer-coarse:min-h-[max(2.75rem,calc(var(--row-height)-0.5rem))]"
/** The 16px slot of the arrow; a row that does not open keeps it, empty, so the rows line up. */
const DISCLOSURE_SLOT = "inline-flex size-4 shrink-0 items-center justify-center"

function Disclosure({ label, summary, summaryWhen = "always", defaultOpen = false, open, onOpenChange, disabled, animated, className, children }: DisclosureProps) {
  const { motion, allowed } = useMotionState(animated)
  // A row of a quiet field group: as tall as the group's rows (a field, 4px above and below it), the press area at the
  // same place open or closed; open, the fields it holds follow at once, their first hairline under the row.
  const inGroup = useFieldRow()?.quietGroup === true
  const [own, setOwn] = React.useState(defaultOpen)
  const isOpen = open ?? own
  // Whether the last change was the reader's press: a change that was not is drawn at once (a new arrow, with no
  // turn; a panel that does not glide).
  const reveal = useReveal(isOpen)
  const arrow = <Icon name="chevron" className="size-3.5" />
  return (
    <Collapsible.Root
      data-slot="disclosure"
      open={isOpen}
      disabled={disabled}
      className={cn("flex min-w-0 flex-col", inGroup && "pt-1", className)}
    >
      <Collapsible.Trigger
        data-slot="disclosure-row"
        disabled={disabled}
        aria-expanded={isOpen}
        onClick={(event) => {
          event.stopPropagation()
          if (disabled) return
          const next = !isOpen
          if (event.detail > 0) reveal.pressed()
          setOwn(next)
          onOpenChange?.(next)
        }}
        className={cn(DISCLOSURE_ROW, inGroup && IN_GROUP_ROW, "-mx-(--pad-xs) max-w-full self-start rounded-md px-(--pad-xs) hover:bg-ink/6 hover:text-ink active:bg-ink/9 disabled:pointer-events-none disabled:opacity-50", summaryWhen === "closed" && "w-full", FOCUS_RING)}
      >
        <span aria-hidden="true" data-slot="disclosure-chevron" className={DISCLOSURE_SLOT}>
          {motion ? (
            <motion.Turn key={reveal.changes} open={isOpen}>
              {arrow}
            </motion.Turn>
          ) : (
            <span className={cn("inline-flex", isOpen && "rotate-90")}>{arrow}</span>
          )}
        </span>
        <span data-slot="disclosure-label" className="flex min-w-0 items-center gap-2">
          {label}
        </span>
        {isEmptyNode(summary) || (isOpen && summaryWhen === "closed") ? null : (
          <span data-slot="disclosure-summary" className={cn("min-w-0 text-2xs font-normal text-pretty text-ink-mute tabular-nums", summaryWhen === "closed" ? "ms-auto max-w-1/2 truncate" : "ms-2")}>
            {summary}
          </span>
        )}
      </Collapsible.Trigger>
      <Collapsible.Content
        data-slot="disclosure-panel"
        data-state={isOpen ? "open" : "closed"}
        hidden={!isOpen}
        inert={!isOpen}
        {...(allowed && reveal.attrs)}
        className={cn(inGroup ? "pt-0" : "pt-2", "data-[state=closed]:hidden")}
      >
        {children}
      </Collapsible.Content>
    </Collapsible.Root>
  )
}

export { DISCLOSURE_ROW, DISCLOSURE_SLOT, Disclosure }
