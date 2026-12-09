// A raised gallery tile that shows a visual preview over a clickable footer row: templates, plugins, themes, documents,
// component catalogues. One crisp raised surface (`bg-raised shadow-xs`, R4) with no sunken grey box inside; a single
// hairline (`border-t border-line`) separates the preview area from the title strip («Lines and space, not boxes»).
// When `href` or `onClick` is given, the footer link/button stretches across the whole card (`before:inset-0`) so a
// click anywhere opens the destination while keeping a single accessible stop and a clean focus ring around the card.
// The preview area is decorative (`aria-hidden`, `inert`), marked `data-primary-free` and `data-surface-free` so live
// samples inside a gallery never trigger screen-level primary-action or nested-card guards.
import * as React from "react"
import { Icon } from "../icons"
import { cn } from "../lib/utils"
import { trackSurface } from "../internal/surfaces"
import type { LayoutAttributes } from "../primitives/layout"

export type PreviewCardProps = Omit<LayoutAttributes, "title"> & {
  /** The title in the footer strip, and the accessible name of the card's link or button. */
  title: React.ReactNode
  /** Optional short note under the title. */
  description?: React.ReactNode
  /** Decorative visual preview rendered above the hairline. */
  preview: React.ReactNode
  /** Destination URL: turns the whole card into a link with a trailing chevron. */
  href?: string | undefined
  /** Click handler: paired with `href` for client routing, or used alone for a button card. */
  onClick?: React.MouseEventHandler<HTMLElement> | undefined
  /** Element id placed on the interactive link or button (for focus restoration). */
  linkId?: string | undefined
  /** Optional preview identifier written to `data-demo-preview` on the preview stage. */
  previewId?: string | undefined
  /** Outer element: `div` (default), `li` (inside `<Grid as="ul">`), or `article`. */
  as?: "div" | "li" | "article" | undefined
}

const FOOTER_BASE = "flex min-h-(--control-md) w-full min-w-0 items-center justify-between gap-2 border-t border-line px-3 py-2 text-start text-sm leading-5 font-medium text-ink pointer-coarse:min-h-11"
const FOOTER_INTERACTIVE = "hover:bg-ink/4 active:bg-ink/7 outline-hidden before:absolute before:inset-0 before:rounded-[inherit] focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid"

/** A raised card pairing a centered visual preview with a hairline-separated title row. */
function PreviewCard({ title, description, preview, href, onClick, linkId, previewId, as = "div", ...props }: PreviewCardProps) {
  const Tag = as
  const ref = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    return trackSurface(el)
  }, [])
  const { className: _class, style: _style, ...rest } = props as Omit<LayoutAttributes, "title"> & { className?: unknown; style?: unknown }

  const footerContent = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate">{title}</span>
        {description ? <span className="line-clamp-2 text-xs font-normal text-ink-mute">{description}</span> : null}
      </span>
      {href !== undefined || onClick ? <Icon name="chevron" className="shrink-0 text-ink-mute rtl:rotate-180" /> : null}
    </>
  )

  return (
    <Tag
      ref={ref as React.Ref<never>}
      {...rest}
      data-slot="preview-card"
      className="relative flex h-full min-h-full min-w-0 flex-col overflow-hidden rounded-lg bg-raised shadow-xs"
    >
      <div
        data-slot="preview-card-stage"
        data-demo-preview={previewId}
        data-primary-free=""
        data-surface-free=""
        aria-hidden="true"
        inert
        className="flex min-h-44 min-w-0 flex-1 items-center justify-center p-4 [&>*]:min-w-0 [&>*]:max-w-full"
      >
        {preview}
      </div>
      {href !== undefined ? (
        <a id={linkId} href={href} onClick={onClick} data-slot="preview-card-action" className={cn(FOOTER_BASE, FOOTER_INTERACTIVE)}>
          {footerContent}
        </a>
      ) : onClick ? (
        <button id={linkId} type="button" onClick={onClick} data-slot="preview-card-action" className={cn(FOOTER_BASE, FOOTER_INTERACTIVE)}>
          {footerContent}
        </button>
      ) : (
        <div data-slot="preview-card-action" className={FOOTER_BASE}>
          {footerContent}
        </div>
      )}
    </Tag>
  )
}

export { PreviewCard }
