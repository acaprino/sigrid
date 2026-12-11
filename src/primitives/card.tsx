// A surface that holds a group of content that stands apart from the page: the one thing to do now, the item being
// sorted, a card of a board, a summary beside a message. One clean raised surface (R4): `bg-raised` with the smallest
// layered shadow and no border, never a sunken grey fill. The large corner, as every surface that holds controls.
// Not every group is a card («Lines and space, not boxes», docs/design-laws.md): a group is told first by the space
// around it (`Column`, `Section`), then by a line (`Separator`); a card is for the few groups that are a thing of
// their own, and never nested inside another card or filled with sunken grey trays.
// Its inside is a pile (`Column`'s steps): what is in it is laid out with no class of the app's own, and a class or a
// style passed in spite of the types never reaches the page.
// A card that is a thing of the app (a meal, a trip, an article: the cards of a feed on a phone) has three parts more,
// each drawn by the card so that every card of the feed reads the same way:
// - `media`: its picture (a `Picture`), running to the card's edges with no margin, over the rest (`mediaSide="top"`) or
//   beside it for the whole height (`"start"`). The card's corner cuts it; it has no corner or line of its own.
// - `title`, `description`, `end`: its head. The title is the largest text of the card, the description the quiet line
//   under it, `end` what stands at the end of the title's line (a `Badge`, an amount, a time). The rest of the card is
//   smaller than the title and never competes with it: a card with a head keeps the text sizes of a pointer under a
//   finger too, since it is glanced at among others and read on the page it opens.
// - `onClick` or `href`: the whole card is pressed, and opens what it shows. The title is the button or the link, so the
//   card has one name and one stop for the keyboard; what else is in the card is then read, not pressed.
import * as React from "react"
import { cn } from "../lib/utils"
import { trackSurface } from "../internal/surfaces"
import { tintAttrs, type ComponentTint } from "../internal/tint"
import type { LayoutAttributes, Space } from "./layout"
import { CardMediaContext } from "./picture"

const GAP: Record<Space, string> = { xs: "gap-1", sm: "gap-2", md: "gap-3", lg: "gap-4", xl: "gap-6", "2xl": "gap-8", "3xl": "gap-12", "4xl": "gap-16" }
const PAD: Record<Space, string> = { xs: "p-1", sm: "p-2", md: "p-3", lg: "p-4", xl: "p-6", "2xl": "p-8", "3xl": "p-12", "4xl": "p-16" }

// The press of the whole card: the title's button covers it, the ring is drawn on the card's own edge.
const PRESS = "text-start outline-hidden before:absolute before:inset-0 before:rounded-[inherit] hover:before:bg-ink/4 active:before:bg-ink/7 focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring focus-visible:before:outline-solid"

// The head of a card is small and tight, so a card holds much and a screen holds two or three of them: the title 16px,
// told from the lines under it by its weight (the theme's heading weight, and never less than semibold), the
// description 12px on two lines at most. With a finger the card's text keeps these sizes (theme.css, `data-head`).
// Those sizes, and the room inside a card when the caller names none, follow the active theme's room dial (`--card-*`
// in theme.css): 16px inside and a 16px title by default, more room and an 18px title in an airy theme.
const TITLE = "min-w-0 flex-1 text-(length:--card-title-size) leading-(--card-title-leading) font-heading [font-weight:max(var(--font-heading-weight,500),600)] text-ink"

export type CardProps = Omit<LayoutAttributes, "title" | "onClick"> & {
  /**
   * Surface form: `raised` (the default raised card above the page) or `section` (a flat transparent section separated
   * by a top hairline with no shadow or corner radius, for reading/log screens under `kinetic`).
   */
  variant?: "raised" | "section" | undefined
  /** The space inside its edges. Absent: the theme's room dial (`--card-pad`; 16px by default). */
  pad?: Space | undefined
  /** The space between its parts. Absent: the theme's room dial (`--card-gap`; 12px by default). */
  gap?: Space | undefined
  /** The element it is: a `div` (the default), a section (name it with `aria-label`), an article, a list item. */
  as?: "div" | "section" | "article" | "li" | undefined
  /** Its picture (a `Picture`): it runs to the card's edges, and the card's corner cuts it. */
  media?: React.ReactNode
  /** Where the picture is: over the rest (`top`, the default) or beside it at the start, for the whole height (`start`). */
  mediaSide?: "top" | "start" | undefined
  /** Its title: the largest text of the card, and the name of the card when it is pressed. */
  title?: React.ReactNode
  /** The level of the title's heading (default 3). */
  level?: 2 | 3 | 4 | undefined
  /** The quiet line under the title: what the thing is, in a line or two. */
  description?: React.ReactNode
  /** At the end of the title's line: a `Badge`, an amount, a time. */
  end?: React.ReactNode
  /** The whole card is a link to this address. It needs a `title`, which is the link. */
  href?: string | undefined
  /** The whole card is pressed. It needs a `title`, which is the button; with `href`, the link's own click. */
  onClick?: React.MouseEventHandler<HTMLElement> | undefined
  /** Chromatic variant derived strictly from the active Palette & Harmony (`'lighter'`, `'classic'`, `'soft'`, `'darker'`, a `PaletteRole`, or `{ role, shade, grade, saturation }`). */
  tint?: ComponentTint | undefined
  children?: React.ReactNode
}

/** A group of content on a raised surface of its own (`raised`), or a flat hairline-separated section (`section`). */
function Card({ variant = "raised", pad, gap, as = "div", media, mediaSide = "top", title, level = 3, description, end, href, onClick, tint, children, ...props }: CardProps) {
  const Tag = as
  const ref = React.useRef<HTMLElement>(null)
  const raised = variant !== "section"
  React.useEffect(() => {
    const el = ref.current
    if (!el || !raised) return
    return trackSurface(el)
  }, [raised])
  const { className: _class, style: _style, ...rest } = props as LayoutAttributes & { className?: unknown; style?: unknown }
  const Title = `h${level}` as "h2" | "h3" | "h4"
  const pressed = title != null && (href !== undefined || onClick !== undefined)
  const head =
    title != null || description != null || end != null ? (
      <div data-slot="card-head" className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          {title != null ? (
            <Title data-slot="card-title" className={TITLE}>
              {href !== undefined ? (
                <a href={href} onClick={onClick} data-slot="card-action" className={PRESS}>{title}</a>
              ) : onClick ? (
                <button type="button" onClick={onClick} data-slot="card-action" className={PRESS}>{title}</button>
              ) : (
                title
              )}
            </Title>
          ) : null}
          {end != null ? <div data-slot="card-end" className="ms-auto flex shrink-0 items-center gap-2 text-xs text-ink-mute">{end}</div> : null}
        </div>
        {description != null ? <p data-slot="card-description" className="m-0 line-clamp-2 text-(length:--card-description-size) leading-(--card-description-leading) text-ink-mute">{description}</p> : null}
      </div>
    ) : null
  const surface = raised
    ? cn("min-w-0 rounded-lg bg-raised shadow-xs", pressed && "relative")
    : cn("min-w-0 rounded-none border-t border-line bg-transparent shadow-none", pressed && "relative")
  const paddingClass = pad ? PAD[pad] : raised ? "p-(--card-pad)" : "px-0.5 pt-4 pb-0"
  const tintProps = tintAttrs(tint, { region: raised ? "card" : undefined })
  if (media == null) {
    return (
      <Tag ref={ref as React.Ref<never>} {...rest} {...tintProps} data-slot="card" data-variant={variant} data-pad={pad ?? "auto"} data-head={head ? "" : undefined} data-pressed={pressed ? "" : undefined} className={cn(surface, "flex flex-col", paddingClass, gap ? GAP[gap] : "gap-(--card-gap)")}>
        {head}
        {children}
      </Tag>
    )
  }
  return (
    <Tag
      ref={ref as React.Ref<never>}
      {...rest}
      {...tintProps}
      data-slot="card"
      data-variant={variant}
      data-pad={pad ?? "auto"}
      data-media={mediaSide}
      data-head={head ? "" : undefined}
      data-pressed={pressed ? "" : undefined}
      className={cn(surface, "flex overflow-hidden", mediaSide === "top" ? "flex-col" : "flex-row")}
    >
      <div data-slot="card-media" className={cn("shrink-0", mediaSide === "start" && "relative w-1/3 max-w-40 self-stretch")}>
        <CardMediaContext.Provider value={mediaSide}>{media}</CardMediaContext.Provider>
      </div>
      <div data-slot="card-body" className={cn("flex min-w-0 flex-1 flex-col", paddingClass, gap ? GAP[gap] : "gap-(--card-gap)")}>
        {head}
        {children}
      </div>
    </Tag>
  )
}

export { Card }
