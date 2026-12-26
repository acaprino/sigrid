// A panel: the inner layout of a region of the frame (the content, the inspector), as Imago's `im-panel` and Xiox's
// list are laid out. A header with the title, a line beside it that says how much is there («70 items · 8 selected»)
// and the tools of the whole panel at its end (a filter, a switch); under it a row of tools (a search, «Fold all»);
// then the body, which alone scrolls; and a foot that stays in sight (the actions on what is in the panel). With tools
// at the end of the header, the row of tools keeps 8px from them.
// Every part is optional but the title. The panel paints nothing: it lies on the surface of the region that holds it
// (the page, or the sheet of `AppShell frame="sheet"`), and only the foot has a line above it (R4). It is a region
// named by its title, so a screen reader can jump to it.
import { OptionalDetails, type DisclosureDetails } from "../components/disclosure"
import * as React from "react"
import { FOOT_TOASTS_ROOM } from "../internal/overlay"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import { cn } from "../lib/utils"

export type PanelProps = {
  /** The name of the panel: its heading and the name of its region. */
  title: string
  /** Beside the title, quieter: how much is there, what is chosen. */
  subtitle?: React.ReactNode
  /** At the end of the header: the tools of the whole panel (a filter, a switch). */
  actions?: React.ReactNode
  /** Show secondary actions on hover and keyboard focus. Touch devices keep them visible. */
  contextualActions?: boolean | undefined
  /** A row under the header: a search, a «Fold all». */
  tools?: React.ReactNode
  /** Optional secondary information. Keep the primary task and any recovery action visible. */
  details?: DisclosureDetails | undefined
  /** Under the body, always in sight: the actions on what the panel holds, the primary one last. */
  footer?: React.ReactNode
  /** Hide the visible header row when an outer `PageHead` already titles the view (keeps `title` as the region's `aria-label`). */
  hideHeader?: boolean | undefined
  /** The level of the heading: 2 (the default), or 3 for a panel inside a region that has its own heading. */
  level?: 2 | 3 | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  className?: string | undefined
  /** The body: it scrolls by itself. */
  children?: React.ReactNode
}

/** A titled region with a header, a row of tools, a body that scrolls and a foot that stays. */
function Panel({ title, subtitle, actions, contextualActions, tools, details, footer, hideHeader = false, level = 2, tint, className, children }: PanelProps) {
  const id = React.useId()
  const Heading = level === 3 ? "h3" : "h2"
  return (
    <section
      data-slot="panel"
      aria-labelledby={hideHeader ? undefined : id}
      aria-label={hideHeader ? title : undefined}
      {...tintAttrs(tint)}
      className={cn("flex h-full min-h-0 flex-col", className)}
    >
      {!hideHeader ? (
        <div data-slot="panel-header" className="flex min-h-(--row-height) shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-(--panel-pad) py-(--panel-head-pad)">
          <Heading id={id} data-slot="panel-title" className="min-w-0 shrink wrap-anywhere type-panel text-ink">
            {title}
          </Heading>
          {subtitle ? (
            <span data-slot="panel-subtitle" className="min-w-0 flex-auto wrap-anywhere text-xs text-ink-mute">
              {subtitle}
            </span>
          ) : (
            <span aria-hidden="true" className="flex-1" />
          )}
          {actions ? (
            <div data-slot="panel-actions" data-contextual-actions={contextualActions ? "parent" : undefined} className="ms-auto flex min-w-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      ) : null}
      {tools ? (
        // Under the tools of the header, 8px as between two controls of a row: a control as tall as the header's row
        // (every one at compact density, where the row is a control tall) would touch the tools under it.
        <div data-slot="panel-tools" className={cn("flex shrink-0 flex-wrap items-center gap-2 px-(--panel-pad) pb-(--panel-tools-pad) [&>[data-slot=search-field]]:w-auto [&>[data-slot=search-field]]:min-w-44 [&>[data-slot=search-field]]:flex-1", actions || hideHeader ? "pt-(--panel-tools-gap)" : null)}>
          {tools}
        </div>
      ) : null}
      <div data-slot="panel-body" className="relative min-h-0 flex-1 overflow-y-auto overscroll-held scroll-py-1">
        {details ? <OptionalDetails details={details} className="px-(--panel-pad) pb-2" /> : null}
        {children}
      </div>
      {footer ? (
        // While notices show, the foot makes room for them so they cover none of its buttons.
        <div data-slot="panel-footer" className={cn("flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-4 pt-2", FOOT_TOASTS_ROOM)}>
          {footer}
        </div>
      ) : null}
    </section>
  )
}

export { Panel }
