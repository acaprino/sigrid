// A choice of a settings page (docs/patterns.md, «Sidebar and page»): its name, and a line under it if it needs one, at
// the start; its control at the end (a `Switch`, a `ToggleGroup`, a `Select`); a hairline under it, so a page of them
// reads as one list. The choice takes effect at once: no Save. A row that opens more (a page of its own, «Advanced»)
// has no control: the whole row is the button, with a chevron at its end.
// It is at least 48px tall, and 44px with a finger at any density. Where the control does not fit beside the words it goes
// under them, never over them. The control names itself (`aria-label` with the
// row's name): the row only lays it out.
import { OptionalDetails, type DisclosureDetails } from "./disclosure"
import type * as React from "react"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { FOCUS_RING_INSET } from "../lib/focus"

export type SettingRowProps = {
  /** Optional secondary information. Keep the primary task and any recovery action visible. */
  details?: DisclosureDetails | undefined
  /** The name of the choice («Reminders»). */
  label: React.ReactNode
  /** A line under the name: what it does, what it is set to. */
  description?: React.ReactNode
  /** The control at the end. Absent with `onClick`: the row opens more. */
  control?: React.ReactNode
  /** The row is a button that opens more, with a chevron at its end, and holds no control. */
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined
}

// 48px: room for a name and the line under it. (Taller than the 44px a finger needs, so no rule for a finger.)
const ROW = "flex min-h-12 w-full min-w-0 items-center justify-between gap-4 border-b border-line py-(--row-lines-pad) text-start text-sm text-ink"
// A row with a control wraps: where the words and the control do not fit side by side (a narrow window, a wide control: a
// group of radios, a badge and a button), the control goes under the words instead of running into them. The words keep
// at least 10rem before it does.
const WRAPS = "flex-wrap gap-y-2"
const WORDS_KEEP = "flex-1 basis-40"

/** One choice of a settings page: the name at the start, the control at the end. */
function SettingRow({ label, description, control, onClick, details }: SettingRowProps) {
  const words = (
    <span data-slot="setting-row-words" className={cn("flex min-w-0 flex-col", control ? WORDS_KEEP : undefined)}>
      <span>{label}</span>
      {description ? <span className="text-xs text-ink-mute">{description}</span> : null}
    </span>
  )
  const row = onClick && !control ? (
    // A row that opens more answers the pointer as a quiet control does: the fill reaches a little past its words, to the row's edges.
    <button type="button" data-slot="setting-row" onClick={onClick} className={cn(ROW, "-mx-(--pad-xs) w-auto cursor-default rounded-md px-(--pad-xs) hover:bg-ink/6 active:bg-ink/9", FOCUS_RING_INSET)}>
      {words}
      <Icon name="chevron" className="size-4 text-ink-mute rtl:rotate-180" />
    </button>
  ) : (
    <div data-slot="setting-row" className={cn(ROW, WRAPS)}>
      {words}
      {control}
    </div>
  )
  if (!details) return row
  return (
    <div data-slot="setting-row-group" className="flex min-w-0 flex-col gap-1 border-b border-line pb-2 [&>[data-slot=setting-row]]:border-0">
      {row}
      <OptionalDetails details={details} />
    </div>
  )
}

export { SettingRow }
