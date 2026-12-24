// Cover links, aligned collections and a stage for a picture or a live feed. Media never supplies the accessible name of a control.
import * as React from "react"
import { cn } from "../lib/utils"
import { FOCUS_RING, FOCUS_RING_INSET } from "../lib/focus"
import { moveMs, useMotion, useMotionAllowed, useSteadyMotion } from "../internal/motion"
import { Icon } from "../icons"
import { useWords } from "../words"
import { Check as CheckIcon } from "../internal/chrome-glyphs"
import { Button } from "../primitives/button"
import { Grid } from "../primitives/layout"
import { CardMediaContext, PICTURE_RATIO, Picture, type PictureProps } from "../primitives/picture"

export type MediaCardProps = Omit<PictureProps, "size" | "eager"> & {
  title: string
  description?: string | undefined
  href?: string | undefined
  onClick?: React.MouseEventHandler<HTMLElement> | undefined
  /** A compact row keeps the same target when a collection switches to list view. */
  row?: boolean | undefined
  /**
   * Where the words are: `over` the picture on a dark band (the default), or `below` it on the page, for small tiles
   * whose picture would be hidden by its own words (three across a phone).
   */
  captionAt?: "over" | "below" | undefined
  /** The thing is done (a meal logged, a lesson finished): a mark on the picture, with its word for screen readers. */
  done?: boolean | undefined
}

// The edge `Picture` draws on itself: here the picture fills a host that has none, so the host draws it.
const IMAGE_EDGE = "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:outline-1 after:-outline-offset-1 after:outline-(--image-outline)"

function MediaCard({ title, description, href, onClick, row, captionAt = "over", done = false, ratio = "tall", alt, src, fit, focus }: MediaCardProps) {
  const words = useWords().progress
  const below = captionAt === "below" && !row
  const Tag = href ? "a" : onClick ? "button" : "div"
  // The ring in the page's colour keeps the disc's edge over a white plate as over a dark one.
  const mark = done ? (
    <span data-slot="media-card-done" className={cn("flex size-6 items-center justify-center rounded-full bg-ink text-paper ring-2 ring-paper", row ? "order-last me-3 shrink-0" : "absolute end-2", below ? "bottom-2" : !row && "top-2")}>
      <CheckIcon aria-hidden="true" className="size-4" /><span className="sr-only">{words.complete}</span>
    </span>
  ) : null
  return (
    <Tag data-slot="media-card" data-caption-at={below ? "below" : undefined} href={href} type={Tag === "button" ? "button" : undefined} onClick={onClick}
      className={cn("relative flex w-full min-w-0 overflow-hidden rounded-md text-start", FOCUS_RING_INSET,
        "focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:rounded-[inherit] focus-visible:after:border-2 focus-visible:after:border-ring focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-paper",
        row ? "items-center gap-3 bg-paper text-ink" : below ? "flex-col gap-2 text-ink" : cn("items-end bg-paper-2 text-picture-ink-light focus-visible:after:outline-0", IMAGE_EDGE), !row && !below && PICTURE_RATIO[ratio],
        (href || onClick) && "cursor-pointer hover:underline underline-offset-2")}>
      <CardMediaContext.Provider value={row || below ? null : "start"}>
        {below ? <span className="relative block w-full"><Picture src={src} alt={alt} ratio={ratio} fit={fit} focus={focus} />{mark}</span>
          : <Picture src={src} alt={alt} size={row ? "md" : undefined} fit={fit} focus={focus} />}
      </CardMediaContext.Provider>
      {below ? null : mark}
      <span className={cn("relative flex w-full min-w-0 flex-col gap-1 wrap-anywhere", !row && !below && "bg-picture-ink-dark/75 p-3")}>
        <span className="text-sm leading-5 font-semibold">{title}</span>
        {description && <span className={cn("text-xs leading-4", (row || below) && "text-ink-soft")}>{description}</span>}
      </span>
    </Tag>
  )
}

export type MediaGridProps = {
  "aria-label": string
  items: readonly (MediaCardProps & { id: string })[]
  layout?: "grid" | "list" | "mosaic" | "masonry" | undefined
  maxColumns?: number | undefined
  animated?: boolean | undefined
}

/** A list in reading order. Measure the actual captions too, since text can grow beyond a cover's preferred ratio. */
function MediaGrid({ items, layout = "grid", maxColumns = 4, animated, "aria-label": label }: MediaGridProps) {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null)
  // A cell glides to its new place (Motion's layout projection) only when the order, the layout or the columns change;
  // the cells become Motion's once the focus is not among them (`useSteadyMotion`).
  const motion = useSteadyMotion(useMotion(animated), root)
  const order = React.useMemo(() => [items, layout, maxColumns], [items, layout, maxColumns])
  React.useLayoutEffect(() => {
    const list = root?.firstElementChild as HTMLElement | null
    if (!list || layout !== "masonry") return
    const cells = Array.from(list.children) as HTMLElement[]
    const measure = () => {
      const heights = cells.map(cell => cell.firstElementChild?.getBoundingClientRect().height ?? 0)
      cells.forEach((cell, i) => { cell.style.gridRowEnd = "span " + Math.ceil((heights[i] ?? 0) + 12) })
    }
    list.style.gridAutoRows = "1px"
    list.style.rowGap = "0"
    measure()
    const observer = new ResizeObserver(measure)
    for (const cell of cells) if (cell.firstElementChild) observer.observe(cell.firstElementChild)
    return () => {
      observer.disconnect()
      list.style.gridAutoRows = ""
      list.style.rowGap = ""
      cells.forEach(cell => { cell.style.gridRowEnd = "" })
    }
  }, [root, layout, items, maxColumns, motion])
  const Li = motion ? motion.m.li : "li"
  const glide = motion ? { ...motion.glide("reorder"), layoutDependency: order } : null
  const cells = items.map(({ id, ...card }, i) => {
    const feature = layout === "mosaic" && i % 5 === 0
    return (
      <Li key={id} {...glide} data-span={feature ? 2 : undefined} className={cn("min-w-0", layout === "mosaic" && "flex items-stretch")}>
        <MediaCard {...card} row={layout === "list"} ratio={feature ? "wide" : card.ratio} />
      </Li>
    )
  })
  return (
    <div ref={setRoot} data-slot="media-grid" data-layout={layout} className="relative min-w-0">
      <Grid as="ul" aria-label={label} min="xs" maxColumns={layout === "list" ? 1 : maxColumns}>
        {motion ? <motion.MotionRoot>{cells}</motion.MotionRoot> : cells}
      </Grid>
    </div>
  )
}

export type MediaShelfProps = {
  "aria-label": string
  children: React.ReactNode
  animated?: boolean | undefined
}

/** A non-overlapping row of cards with scroll snapping and explicit paging in either writing direction. */
function MediaShelf({ children, animated, "aria-label": label }: MediaShelfProps) {
  const ref = React.useRef<HTMLUListElement>(null)
  const back = React.useRef<HTMLButtonElement>(null)
  const next = React.useRef<HTMLButtonElement>(null)
  const words = useWords().carousel
  const allowed = useMotionAllowed(animated)
  const pendingFocus = React.useRef<'back' | 'next' | 'list' | null>(null)
  const [edges, setEdges] = React.useState({ first: true, last: true })
  React.useLayoutEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (target) (target === 'list' ? ref : target === 'next' ? next : back).current?.focus({ preventScroll: true })
  }, [edges])
  React.useLayoutEffect(() => {
    const list = ref.current!
    const update = () => {
      const offset = Math.abs(list.scrollLeft)
      const first = offset < 1
      const last = offset + list.clientWidth >= list.scrollWidth - 1
      const active = list.ownerDocument.activeElement
      if (first && last && (active === back.current || active === next.current)) pendingFocus.current = 'list'
      if (first && !last && active === back.current) pendingFocus.current = 'next'
      if (last && !first && active === next.current) pendingFocus.current = 'back'
      setEdges(old => old.first === first && old.last === last ? old : { first, last })
    }
    const observer = new ResizeObserver(update)
    observer.observe(list)
    list.addEventListener("scroll", update)
    update()
    return () => { observer.disconnect(); list.removeEventListener("scroll", update) }
  }, [children])
  function move(direction: number) {
    const list = ref.current!
    const sign = getComputedStyle(list).direction === "rtl" ? -1 : 1
    list.scrollBy({ left: sign * direction * list.clientWidth, behavior: allowed && moveMs("media-expand") ? "smooth" : "instant" })
  }
  return (
    <div role="group" aria-label={label} data-slot="media-shelf" className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="type-headline">{label}</span>
        <div className="flex gap-1">
          <Button ref={back} variant="ghost" aria-label={words.previous} disabled={edges.first} onAction={() => move(-1)}><Icon name="back" /></Button>
          <Button ref={next} variant="ghost" aria-label={words.next} disabled={edges.last} onAction={() => move(1)}><Icon name="chevron" className="rtl:-scale-x-100" /></Button>
        </div>
      </div>
      <ul role="list" aria-label={label} ref={ref} tabIndex={-1} className={cn("flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2", FOCUS_RING)}>
        {React.Children.map(children, child => child != null && <li className="w-40 max-w-[80%] shrink-0 snap-start">{child}</li>)}
      </ul>
    </div>
  )
}

export type MediaStageProps = (Omit<PictureProps, "size" | "ratio" | "eager"> | { media: React.ReactElement; src?: never; alt?: never; fit?: never; focus?: never }) & {
  /** A map, a live viewfinder or artwork in place of the picture. Supply its own accessible controls. */
  media?: React.ReactNode
  tools?: React.ReactNode
  title?: string | undefined
  children?: React.ReactNode
  fill?: boolean | undefined
}

/** Two independently reachable edges of a visual preview. Leave the middle free even when controls wrap. */
function MediaStage({ src, alt, fit, focus, media, tools, title, children, fill }: MediaStageProps) {
  return (
    <div role={title ? "group" : undefined} aria-label={title} data-slot="media-stage" className={cn("relative isolate flex min-h-64 min-w-0 flex-col overflow-hidden rounded-lg bg-paper-2", fill ? "h-full overflow-y-auto" : "w-full min-h-[min(70svh,32rem)]")}>
      {!media && <div className={cn("absolute inset-0 -z-10 rounded-[inherit]", IMAGE_EDGE)}>
        <CardMediaContext.Provider value="start"><Picture src={src} alt={alt ?? ""} fit={fit} focus={focus} /></CardMediaContext.Provider>
      </div>}
      {tools && <div className="flex flex-wrap items-center justify-between gap-2 bg-picture-ink-dark/75 p-3 text-picture-ink-light">{tools}</div>}
      {media ? <div className="relative min-h-24 flex-1">{media}</div> : <div className="pointer-events-none min-h-24 flex-1" />}
      {(title || children) && <div className="flex flex-wrap items-center justify-between gap-3 bg-picture-ink-dark/75 p-4 text-picture-ink-light">
        {title && <span className="type-heading wrap-anywhere">{title}</span>}{children}
      </div>}
    </div>
  )
}

export { MediaCard, MediaGrid, MediaShelf, MediaStage }
