// The picture a screen of an app is about, edge to edge at its head: the dish of the next meal, the place of today's
// booking, the record that is playing. Its name lies over the foot of the picture with the one or two things to do with
// it, and the rest of the screen rises over it as a sheet (`children`).
// - The words are never on the bare picture. A ground tied to them, not to the picture, goes from nothing to solid as
//   they start, so a name of one line and one of four read the same over a white plate (4.5:1, DESIGN.md). It is the
//   one shade Sigrid lays over a picture for reading; the head (`start`, `end`) has its own, as tall as its row.
// - Three states of the picture, one height, so nothing below moves when it arrives or is not there (R14):
//   `image`; `pending`, the still dark ground while a picture is being made; `empty`, no picture at all. In `empty` the
//   name takes the picture's place: larger, on the theme's primary colour, and what stands on it takes the pair of
//   colours the other way round (a solid button is light on the brand, at the same contrast as the brand on light).
// - `media` puts something live in the picture's place, over the picture that holds it until it is ready: a model to
//   turn, a map, a viewfinder. A finger reaches it between the words and the buttons.
// - The solid button here is the screen's one (R3): the bar at the foot then takes a quiet action
//   (`BottomTabs action={{ emphasis: 'quiet' }}`). Any other button over the picture is `variant="outline" glass="dark"`.
// It stands in the content of an `AppShell`, outside `Page`, which has margins of its own: put the `Page` inside, as its
// `children`. The first screen of an app before a person is in is a `CoverLayout`; a picture among others a `MediaCard`.
import * as React from "react"
import { cn, isEmptyNode } from "../lib/utils"
import { Heading } from "../primitives/heading"
import { CardMediaContext, Picture, safePicture, type PictureProps } from "../primitives/picture"

/** A name longer than this takes a step down, so it stays on two or three lines and the picture in sight over it. */
const LONG_TITLE = 40

export type MediaHeroProps = {
  /** The picture: an address (https, a path), a `blob:` or a `data:image/…`. Absent or refused: the name stands in its place. */
  src?: PictureProps["src"]
  /** What the picture shows, for who cannot see it. Empty (`""`, the default) when the title already says it. */
  alt?: string | undefined
  /** Horizontal and vertical percentages the crop keeps in sight, measured from the top left. */
  focus?: PictureProps["focus"]
  /** Something live in the picture's place (a model to turn, a map), over the picture. Supply its own accessible controls. */
  media?: React.ReactNode
  /** The picture is on its way: the same height, a still dark ground and the words, with no word about a missing picture. */
  pending?: boolean | undefined
  /** The name of the thing: the title of the screen, at the display size. */
  title: string
  /** The level of the title in the page's outline. Default 1. */
  level?: 1 | 2 | 3 | undefined
  /** The title's element, to move the focus to it when the screen turns to another thing (it takes the focus without a Tab stop). */
  titleRef?: React.Ref<HTMLHeadingElement> | undefined
  /** A few words over the title («Lunch, now»). */
  kicker?: React.ReactNode
  /** Where the picture comes from, beside the kicker («Image made with AI»), only while there is one. */
  credit?: React.ReactNode
  /** At the start of the head, over the picture: the day, the way back. */
  start?: React.ReactNode
  /** At the end of the head: a calendar, «more». */
  end?: React.ReactNode
  /** What to do with the thing: one solid button and at most one `outline glass="dark"`. */
  actions?: React.ReactNode
  /** The rest of the screen, on a sheet that rises over the foot of the picture. */
  children?: React.ReactNode
}

/** The one thing a screen is about, as large as its picture, with its name, what to do with it and the rest of the screen under it. */
function MediaHero({ src, alt = "", focus, media, pending = false, title, level = 1, titleRef, kicker, credit, start, end, actions, children }: MediaHeroProps) {
  const safe = safePicture(src)
  const [failed, setFailed] = React.useState<string | null>(null)
  const pictured = safe !== null && failed !== safe
  const live = !isEmptyNode(media)
  const state = pictured || live ? "image" : pending ? "pending" : "empty"
  const credited = !isEmptyNode(credit) && state === "image"
  const sheeted = !isEmptyNode(children)
  return (
    <div data-slot="media-hero" data-state={state} className="@container/media-hero relative isolate flex w-full min-w-0 flex-col">
      <div data-slot="media-hero-stage" className="relative isolate flex min-w-0 flex-col overflow-hidden">
        {pictured ? (
          <div data-slot="media-hero-picture" className="absolute inset-0" onErrorCapture={() => setFailed(safe)}>
            <CardMediaContext.Provider value="start">
              <Picture src={safe} alt={alt} focus={focus} eager />
            </CardMediaContext.Provider>
          </div>
        ) : null}
        <div data-slot="media-hero-ink" className="pointer-events-none relative z-1 flex min-w-0 flex-1 flex-col">
          {!isEmptyNode(start) || !isEmptyNode(end) ? (
            <div data-slot="media-hero-head" className="pt-2 pb-16">
              <div className="mx-auto flex min-h-11 w-full max-w-(--content-max) items-center justify-between gap-2 px-(--page-pad)">
                <div className="pointer-events-auto flex min-w-0 items-center gap-2">{start}</div>
                <div className="pointer-events-auto flex shrink-0 items-center gap-2">{end}</div>
              </div>
            </div>
          ) : null}
          <div data-slot="media-hero-words" data-long={title.length > LONG_TITLE || undefined} className={cn("mt-auto min-w-0", sheeted ? "pb-10" : "pb-4")}>
            <div className="mx-auto flex w-full max-w-(--content-max) flex-col gap-3 px-(--page-pad)">
            <div className="flex max-w-[44rem] min-w-0 flex-col gap-1">
              {!isEmptyNode(kicker) || credited ? (
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span data-slot="media-hero-kicker" className="text-sm font-medium wrap-anywhere">{kicker}</span>
                  {credited ? <span data-slot="media-hero-credit" className="text-xs">{credit}</span> : null}
                </div>
              ) : null}
              <Heading ref={titleRef} size="display" level={level} tabIndex={titleRef ? -1 : undefined}>{title}</Heading>
            </div>
            {!isEmptyNode(actions) ? <div data-slot="media-hero-actions" className="pointer-events-auto flex max-w-[44rem] flex-wrap items-center gap-2">{actions}</div> : null}
            </div>
          </div>
        </div>
        {/* After the words, so a keyboard and a screen reader meet the way back, the name and the actions first. */}
        {live ? <div data-slot="media-hero-media" className="absolute inset-0">{media}</div> : null}
      </div>
      {sheeted ? <div data-slot="media-hero-sheet" className="relative min-w-0 rounded-t-lg bg-paper text-ink">{children}</div> : null}
    </div>
  )
}

export { MediaHero }
