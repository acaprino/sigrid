// A surface that holds a group of content that stands apart from the page: the one thing to do now, the item being
// sorted, a card of a board, a summary beside a message. One clean raised surface (R4): `bg-raised` with the smallest
// layered shadow and no border, never a sunken grey fill. The large corner, as every surface that holds controls.
// Not every group is a card («Lines and space, not boxes», docs/design-laws.md): a group is told first by the space
// around it (`Column`, `Section`), then by a line (`Separator`); a card is for the few groups that are a thing of
// their own, and never nested inside another card or filled with sunken grey trays.
// Its inside is a pile (`Column`'s steps): what is in it is laid out with no class of the app's own, and a class or a
// style passed in spite of the types never reaches the page.
import * as React from "react"
import { cn } from "../lib/utils"
import { trackSurface } from "../internal/surfaces"
import type { LayoutAttributes, Space } from "./layout"

const GAP: Record<Space, string> = { xs: "gap-1", sm: "gap-2", md: "gap-3", lg: "gap-4", xl: "gap-6", "2xl": "gap-8", "3xl": "gap-12", "4xl": "gap-16" }
const PAD: Record<Space, string> = { xs: "p-1", sm: "p-2", md: "p-3", lg: "p-4", xl: "p-6", "2xl": "p-8", "3xl": "p-12", "4xl": "p-16" }

export type CardProps = LayoutAttributes & {
  /** The space inside its edges (default `lg`, 16px). */
  pad?: Space | undefined
  /** The space between its parts (default `md`, 12px). */
  gap?: Space | undefined
  /** The element it is: a `div` (the default), a section (name it with `aria-label`), an article, a list item. */
  as?: "div" | "section" | "article" | "li" | undefined
  children?: React.ReactNode
}

/** A group of content on a raised surface of its own, with the smallest layered shadow and no border. */
function Card({ pad = "lg", gap = "md", as = "div", children, ...props }: CardProps) {
  const Tag = as
  const ref = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    return trackSurface(el)
  }, [])
  const { className: _class, style: _style, ...rest } = props as CardProps & { className?: unknown; style?: unknown }
  return (
    <Tag
      ref={ref as React.Ref<never>}
      {...rest}
      data-slot="card"
      data-variant="raised"
      data-pad={pad}
      className={cn("flex min-w-0 flex-col rounded-lg bg-raised shadow-xs", PAD[pad], GAP[gap])}
    >
      {children}
    </Tag>
  )
}

export { Card }
