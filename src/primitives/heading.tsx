// The title of a part of a screen, at the size DESIGN.md gives it (Typography): a page 24px, a section 20px, a card 18px,
// a small title 16px (a dialog, a message in a card), all in the ink and in the titles' font, each one a typographic
// role (`type-title`, `type-heading`, `type-subheading`, `type-headline`) whose size, interlinea, tracking, weight and
// case the theme's type scale tunes (`data-type-scale`; unset, the interface font at 600 unless the app sets an
// override with `applyHeadingFont`); or the small label over a group (`type-label`: 12px,
// medium, muted, in capitals with calm tracking as `GROUP_LABEL` (the label over a group of a menu, of the sidebar, of a `FieldGroup`), always in the interface font: «Now», «In the stack»). The level of the element is the screen's outline, chosen apart from the size.
// An icon before it (R6) sits in a muted 16px slot. It takes no class or style: an app that titles a part with it
// writes none (the owner's rule of 2026-11-23). With `truncate` it is one line, cut where its place ends. A title of
// several lines is balanced (no word alone on the last one), and one that opens with a quotation mark hangs the mark
// into the margin by half its width, so its edge reads straight (internal/hang.ts).
import type * as React from "react"
import { cn } from "../lib/utils"
import type { LayoutAttributes } from "./layout"
import { useMergedRef } from "../lib/refs"
import { watchEllipsis, watchHeading } from "../internal/typography"
import { hangOf } from "../internal/hang"
import { GROUP_LABEL } from "../lib/rows"
import { FOCUS_TARGET } from "../internal/focus-target"

const SIZE = {
  display: "font-heading type-display text-ink wrap-anywhere",
  page: "type-title text-ink",
  section: "type-heading text-ink",
  card: "type-subheading text-ink",
  small: "type-headline text-ink",
  label: `${GROUP_LABEL} text-ink-mute`,
} as const

/** The level each size takes when none is given. */
const LEVEL = { display: 1, page: 1, section: 2, card: 3, small: 3, label: 3 } as const

export type HeadingProps = Omit<LayoutAttributes, "title"> & {
  /** `display` cover title, `page` 24px, `section` 20px (the default), `card` 18px, `small` 16px; `label` the small muted label over a group, in capitals (`GROUP_LABEL`). */
  size?: keyof typeof SIZE | undefined
  /** The level of the heading in the screen's outline (1 to 6). Absent: 1 for a page, 2 for a section, 3 for the others. */
  level?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  /** An icon before the words (an `Icon`), muted. */
  icon?: React.ReactNode
  /** One line with an ellipsis. A clipped standalone title opens in place on focus or tap. Inside a control, the control must offer the full value. */
  truncate?: boolean | undefined
  children?: React.ReactNode
  /** The element, for a page that puts the focus on its title when it opens (give it `tabIndex={-1}`: it then takes the focus without a ring, `FOCUS_TARGET`). */
  ref?: React.Ref<HTMLHeadingElement> | undefined
}

/** A title of a page, a section, a card or a group: one size for each, from the type scale. */
function Heading({ size = "section", level, icon, truncate = false, children, ref, ...props }: HeadingProps) {
  const titleRef = useMergedRef<HTMLHeadingElement>(ref, truncate ? watchEllipsis : watchHeading)
  const Tag = `h${level ?? LEVEL[size]}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  // A class or a style passed in spite of the types is dropped.
  const { className: _class, style: _style, ...rest } = props as HeadingProps & { className?: unknown; style?: unknown }
  return (
    <Tag
      {...rest}
      ref={titleRef}
      title={truncate && typeof children === "string" ? children : undefined}
      data-slot="heading"
      data-size={size}
      // Only a title that starts at its own edge and is shown whole: an icon is the edge of one, a cut one is clipped.
      data-hang={!icon && !truncate && typeof children === "string" ? hangOf(children) : undefined}
      className={cn(
        "min-w-0", SIZE[size],
        truncate ? "w-fit max-w-full truncate" : "text-balance",
        icon && (truncate ? "relative ps-6" : "flex items-center gap-2"),
        rest.tabIndex === -1 && FOCUS_TARGET,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          data-slot="heading-icon"
          className={cn(
            "inline-flex size-4 shrink-0 items-center justify-center text-ink-mute [&_svg]:size-4",
            // The heading owns the ellipsis and focus. Keep the icon on its first line when opened.
            truncate && "absolute start-0 top-[0.5lh] -translate-y-1/2",
          )}
        >
          {icon}
        </span>
      ) : null}
      {children}
    </Tag>
  )
}

export { Heading }
