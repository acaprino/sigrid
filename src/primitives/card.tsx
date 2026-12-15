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
import { ChevronRight } from "../internal/chrome-glyphs"
import { useMotionAllowed, useMotionSettings } from "../internal/motion"
import { movementPlays } from "../internal/motion-registry"
import { trackSurface } from "../internal/surfaces"
import { FrameTintsContext } from "../internal/frame"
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
const TITLE = "min-w-0 flex-1 type-card text-ink"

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
  /**
   * Secondary content (such as a project's task list) revealed in place from the card's position when expanded.
   * Turns the card head into an accessible expand/collapse button with a turning chevron while keeping controls inside
   * the expanded region directly interactive.
   */
  expandable?: React.ReactNode
  /** Controlled expanded state for an `expandable` card. */
  expanded?: boolean | undefined
  /** Initial expanded state when uncontrolled. Default `false`. */
  defaultExpanded?: boolean | undefined
  /** Called when the user toggles an `expandable` card. */
  onExpandedChange?: ((expanded: boolean) => void) | undefined
  /**
   * Soft neutral `ink`-token light that follows a desktop pointer across the card surface when motion is enabled in
   * the `Rich` preset. Automatically off on touch, in `Calm`/`Minimal`, under `prefers-reduced-motion` and `forced-colors`.
   */
  spotlight?: boolean | undefined
  /** Motion override for `expandable` and `spotlight`. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  /** A palette role, tonal shade, `'glass'`, `'blur'`, `'frosted'` or `{ role, shade, grade, saturation, material }`. */
  tint?: ComponentTint | undefined
  children?: React.ReactNode
}

/** A group of content on a raised surface of its own (`raised`), or a flat hairline-separated section (`section`). */
function Card({
  variant = "raised",
  pad,
  gap,
  as = "div",
  media,
  mediaSide = "top",
  title,
  level = 3,
  description,
  end,
  href,
  onClick,
  expandable,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  spotlight = false,
  animated,
  tint,
  children,
  ...props
}: CardProps) {
  const Tag = as
  const ref = React.useRef<HTMLElement>(null)
  const raised = variant !== "section"
  const frameTints = React.useContext(FrameTintsContext)
  const hasExpandable = expandable !== undefined
  const needsMotion = hasExpandable || spotlight
  const motionAllowed = useMotionAllowed(needsMotion ? animated : false)
  const motionSettings = useMotionSettings(needsMotion)
  const [ownExpanded, setOwnExpanded] = React.useState(defaultExpanded)
  const isExpanded = hasExpandable ? (expandedProp ?? ownExpanded) : false
  const [expandTouched, setExpandTouched] = React.useState(false)
  const [prevExpanded, setPrevExpanded] = React.useState(isExpanded)
  if (prevExpanded !== isExpanded) {
    setPrevExpanded(isExpanded)
    if (!expandTouched) setExpandTouched(true)
  }
  const expandMotion = hasExpandable && motionAllowed && expandTouched && movementPlays("card-expand", motionSettings)
  const spotlightOn = spotlight && motionAllowed && movementPlays("spotlight", motionSettings)
  const spotlightRect = React.useRef<DOMRect | null>(null)
  const spotlightFrame = React.useRef<number | null>(null)
  const spotlightPending = React.useRef<{ el: HTMLElement; x: number; y: number } | null>(null)
  const uid = React.useId()
  const titleId = hasExpandable ? `${uid}-title` : undefined
  const panelId = hasExpandable ? `${uid}-panel` : undefined

  React.useEffect(() => {
    const el = ref.current
    if (!el || !raised) return
    return trackSurface(el)
  }, [raised])

  React.useEffect(() => {
    const el = ref.current
    if (!el || spotlightOn) return
    if (spotlightFrame.current !== null) {
      cancelAnimationFrame(spotlightFrame.current)
      spotlightFrame.current = null
    }
    spotlightPending.current = null
    spotlightRect.current = null
    el.removeAttribute("data-spotlight-active")
    el.style.removeProperty("--spotlight-x")
    el.style.removeProperty("--spotlight-y")
  }, [spotlightOn])

  React.useEffect(
    () => () => {
      if (spotlightFrame.current !== null) cancelAnimationFrame(spotlightFrame.current)
    },
    [],
  )

  const {
    className: _class,
    style: _style,
    onPointerEnter: userPointerEnter,
    onPointerMove: userPointerMove,
    onPointerLeave: userPointerLeave,
    onPointerCancel: userPointerCancel,
    ...rest
  } = props as LayoutAttributes & { className?: unknown; style?: unknown }

  const applySpotlight = (el: HTMLElement, x: number, y: number) => {
    el.style.setProperty("--spotlight-x", `${x}px`)
    el.style.setProperty("--spotlight-y", `${y}px`)
    el.setAttribute("data-spotlight-active", "")
  }
  const handlePointerEnter: React.PointerEventHandler<HTMLElement> | undefined =
    spotlightOn || userPointerEnter
      ? (event) => {
          userPointerEnter?.(event)
          if (spotlightOn && event.pointerType !== "touch") {
            spotlightRect.current = event.currentTarget.getBoundingClientRect()
          }
        }
      : undefined
  const handlePointerMove: React.PointerEventHandler<HTMLElement> | undefined =
    spotlightOn || userPointerMove
      ? (event) => {
          userPointerMove?.(event)
          if (!spotlightOn || event.pointerType === "touch") return
          const el = event.currentTarget
          const rect = spotlightRect.current ?? (spotlightRect.current = el.getBoundingClientRect())
          const x = Math.round(event.clientX - rect.left)
          const y = Math.round(event.clientY - rect.top)
          if (spotlightFrame.current === null) {
            applySpotlight(el, x, y)
            spotlightFrame.current = requestAnimationFrame(() => {
              spotlightFrame.current = null
              const next = spotlightPending.current
              spotlightPending.current = null
              if (next) applySpotlight(next.el, next.x, next.y)
            })
          } else {
            spotlightPending.current = { el, x, y }
          }
        }
      : undefined
  const clearSpotlight = (el: HTMLElement) => {
    if (spotlightFrame.current !== null) {
      cancelAnimationFrame(spotlightFrame.current)
      spotlightFrame.current = null
    }
    spotlightPending.current = null
    spotlightRect.current = null
    el.removeAttribute("data-spotlight-active")
  }
  const handlePointerLeave: React.PointerEventHandler<HTMLElement> | undefined =
    spotlightOn || userPointerLeave
      ? (event) => {
          userPointerLeave?.(event)
          if (spotlightOn) clearSpotlight(event.currentTarget)
        }
      : undefined
  const handlePointerCancel: React.PointerEventHandler<HTMLElement> | undefined =
    spotlightOn || userPointerCancel
      ? (event) => {
          userPointerCancel?.(event)
          if (spotlightOn) clearSpotlight(event.currentTarget)
        }
      : undefined

  const Title = `h${level}` as "h2" | "h3" | "h4"
  const pressed = !hasExpandable && title != null && (href !== undefined || onClick !== undefined)
  const toggleExpanded: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    onClick?.(event)
    if (event.defaultPrevented) return
    const next = !isExpanded
    setExpandTouched(true)
    if (expandedProp === undefined) setOwnExpanded(next)
    onExpandedChange?.(next)
  }

  const head =
    title != null || description != null || end != null || hasExpandable ? (
      <div data-slot="card-head" className={cn("flex min-w-0 flex-col gap-0.5", hasExpandable && "relative")}>
        <div className="flex min-w-0 items-center gap-2">
          {title != null ? (
            <Title id={titleId} data-slot="card-title" className={TITLE}>
              {hasExpandable ? (
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  onClick={toggleExpanded}
                  data-slot="card-expand-trigger"
                  className={cn(PRESS, "-m-1 rounded-md p-1 pointer-coarse:min-h-(--touch-target)")}
                >
                  {title}
                </button>
              ) : href !== undefined ? (
                <a href={href} onClick={onClick} data-slot="card-action" className={PRESS}>{title}</a>
              ) : onClick ? (
                <button type="button" onClick={onClick} data-slot="card-action" className={PRESS}>{title}</button>
              ) : (
                title
              )}
            </Title>
          ) : null}
          {end != null || hasExpandable ? (
            <div data-slot="card-end" className="ms-auto flex shrink-0 items-center gap-2 text-xs text-ink-mute">
              {end}
              {hasExpandable ? (
                <span aria-hidden="true" data-slot="card-chevron" data-expanded={isExpanded ? "" : undefined} className="inline-flex size-4 shrink-0 items-center justify-center text-ink-mute">
                  <ChevronRight className="size-3.5" />
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {description != null ? <p data-slot="card-description" className="m-0 line-clamp-2 text-(length:--card-description-size) leading-(--card-description-leading) text-ink-mute">{description}</p> : null}
      </div>
    ) : null

  const expandableRegion = hasExpandable ? (
    <div
      id={panelId}
      role="region"
      aria-labelledby={titleId}
      aria-hidden={!isExpanded || undefined}
      inert={!isExpanded || undefined}
      hidden={!isExpanded && !expandMotion ? true : undefined}
      data-slot="card-expandable"
      data-state={isExpanded ? "open" : "closed"}
      data-expandable-motion={expandMotion ? "" : undefined}
    >
      <div data-slot="card-expandable-inner">
        <div data-slot="card-expandable-content" className="mt-3 flex min-w-0 flex-col gap-2 border-t border-line pt-3">
          {expandable}
        </div>
      </div>
    </div>
  ) : null

  const surface = raised
    ? cn("min-w-0 rounded-lg bg-raised shadow-xs", (pressed || spotlightOn) && "relative", isExpanded && "shadow-sm")
    : cn("min-w-0 rounded-none border-t border-line bg-transparent shadow-none", (pressed || spotlightOn) && "relative")
  const paddingClass = pad ? PAD[pad] : raised ? "p-(--card-pad)" : "px-0.5 pt-4 pb-0"
  const gapClass = gap ? GAP[gap] : "gap-(--card-gap)"
  const tintProps = tintAttrs(tint ?? (raised ? frameTints?.card : undefined), { region: raised ? "card" : undefined })
  const sharedAttrs = {
    ...rest,
    ...tintProps,
    onPointerEnter: handlePointerEnter,
    onPointerMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
    onPointerCancel: handlePointerCancel,
    "data-slot": "card" as const,
    "data-variant": variant,
    "data-pad": pad ?? "auto",
    "data-head": head ? "" : undefined,
    "data-pressed": pressed ? "" : undefined,
    "data-expandable": hasExpandable ? "" : undefined,
    "data-expanded": isExpanded ? "" : undefined,
    "data-expandable-motion": expandMotion ? "" : undefined,
    "data-spotlight": spotlightOn ? "" : undefined,
  }
  const innerContent = hasExpandable ? (
    <>
      <div data-slot="card-summary" className={cn("flex min-w-0 flex-col", gapClass)}>
        {head}
        {children}
      </div>
      {expandableRegion}
    </>
  ) : (
    <>
      {head}
      {children}
    </>
  )

  if (media == null) {
    return (
      <Tag ref={ref as React.Ref<never>} {...sharedAttrs} className={cn(surface, "flex flex-col", paddingClass, !hasExpandable && gapClass)}>
        {innerContent}
      </Tag>
    )
  }
  return (
    <Tag
      ref={ref as React.Ref<never>}
      {...sharedAttrs}
      data-media={mediaSide}
      className={cn(surface, "flex overflow-hidden", mediaSide === "top" ? "flex-col" : "flex-row")}
    >
      <div data-slot="card-media" className={cn("shrink-0", mediaSide === "start" && "relative w-1/3 max-w-40 self-stretch")}>
        <CardMediaContext.Provider value={mediaSide}>{media}</CardMediaContext.Provider>
      </div>
      <div data-slot="card-body" className={cn("flex min-w-0 flex-1 flex-col", paddingClass, !hasExpandable && gapClass)}>
        {innerContent}
      </div>
    </Tag>
  )
}

export { Card }
