// SmoothUI (MIT) empty 4.0.0 — adapted for @acaprino/sigrid (https://smoothui.dev/r/base-nova/empty.json)
// From SmoothUI we keep the structure (container, optional icon, title, sentence, action) and the `data-slot`s
// (`empty`, `empty-icon`, `empty-title`, `empty-description`, `empty-action`). With `fill` it is the whole of a view
// that has nothing to show: as tall as its region (in a `Column fill`, as what its other parts leave), centred in it,
// with a page's margins, so an app writes no class for it. Adapted: words only, no
// illustration by default (the icon stays optional and nobody passes it); `theme.css` tokens (`text-ink`,
// `text-ink-soft`, `bg-paper-2`) instead of `foreground`/`muted-foreground`; the title is a `<div>` and not an `<h3>`:
// empty states sit inside views that already have their own titles, and the title can be markup from the caller
// (the Stack accepts any `ReactNode`, even a `<p>`), which would not be valid inside an `<h3>` or a `<p>`.
// One need, one look: it says that there is nothing here. Something that failed (a view that could not load) is a
// `Note` with `tone="error"`, with «Retry» when it can be tried again.
// Spacing and size are chosen by whoever uses it with `className`/`titleClassName` (tailwind-merge). The title is 16px
// (the toolkit's title size, R7); the optional icon is a plain 16px muted icon, not a tile (R6, R7). No animation.
import { watchHeading } from "../internal/typography"
import { OptionalDetails, type DisclosureDetails } from "./disclosure"
import type * as React from "react"
import { cn } from "../lib/utils"

export type EmptyProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The title of the empty state (text or markup). */
  title: React.ReactNode
  /** A sentence below the title. */
  description?: React.ReactNode
  /** Optional secondary information. Keep the primary task and any recovery action visible. */
  details?: DisclosureDetails | undefined
  /** An action below the text (a button). */
  action?: React.ReactNode
  /** An icon above the title (decorative, `aria-hidden`). */
  icon?: React.ReactNode
  /** An illustration above the title (decorative, `aria-hidden`). */
  art?: React.ReactNode
  /** Classes for the title, in place of the default ones where they overlap. */
  titleClassName?: string | undefined
  /** The whole of a view: as tall as the region it is in, centred in it, with the margins of a page (24px). */
  fill?: boolean | undefined
}

/**
 * The empty state of a view or a list («nothing here»): a title, a sentence if needed and an action. Also the end of a
 * task of several steps that went well: the title says what happened with its particulars («240 € sent to Sam Lee»),
 * the sentence what happens next, the action moves on. A task of several steps never ends on a notice alone. A failure
 * is a `Note` with `tone="error"`, never an empty state.
 */
function Empty({ action, art, className, description, details, icon, title, titleClassName, fill = false, ...props }: EmptyProps) {
  return (
    <div data-slot="empty" data-fill={fill || undefined} className={cn("flex w-full flex-col items-center justify-center gap-2 text-center", fill && "h-full flex-1 p-6", className)} {...props}>
      {art ? (
        <div aria-hidden="true" data-slot="empty-art" className="mb-1 flex items-center justify-center text-accent">
          {art}
        </div>
      ) : null}
      {icon ? (
        <div aria-hidden="true" data-slot="empty-icon" className="mb-1 flex items-center justify-center text-ink-mute [&_svg]:size-4">
          {icon}
        </div>
      ) : null}
      <div ref={watchHeading} data-slot="empty-title" className={cn("type-headline wrap-anywhere text-ink", titleClassName)}>
        {title}
      </div>
      {description ? (
        // A sentence is a paragraph; markup (a `Note` with its actions) is a block, which a paragraph cannot hold.
        typeof description === "string" || typeof description === "number" ? (
          <p data-slot="empty-description" className="max-w-sm text-sm text-ink-mute">
            {description}
          </p>
        ) : (
          <div data-slot="empty-description" className="max-w-sm text-sm text-ink-mute">
            {description}
          </div>
        )
      ) : null}
      {details ? <OptionalDetails details={details} className="w-full max-w-sm text-start text-sm" /> : null}
      {action ? (
        <div data-slot="empty-action" className="mt-2">
          {action}
        </div>
      ) : null}
    </div>
  )
}

export { Empty }
