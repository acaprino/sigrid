// The first screen of an app on a phone, before a person is in: a picture as wide and as tall as the screen, the name
// of the app at its head, one sentence over the picture that says what the app is for, and at the foot a raised panel
// with the one thing asked first (the ways to go on, «Continue with…», and the way in for who already has an account).
// It asks for one thing: no fields here. What comes after (an address, a password, a name) is asked on the next
// screen, an `AuthForm`, and what the app needs to know of the person after that, in a `Wizard`.
// - The picture is the screen's ground and runs under the panel's corners. Until it arrives, and where it does not,
//   a plain ground of the opposite of the words holds its place (dark under light words, light under dark ones), so
//   the title still reads. It is content: `alt` says what it shows, or is empty when it only sets a mood.
// - A picture given by a relative address is resolved against the page, not against the stylesheet that draws it.
// - The words over the picture are of one fixed colour, light (the default) or dark, never the scheme's ink, since the
//   picture is the same in light and in dark: the app chooses a picture calm where the words lie, and the colour of
//   the words that reads on it (`ink`). No veil and no gradient is laid over the picture. A ghost `Button` in the
//   head (the language, «Skip») takes the same colour.
// - The panel holds one solid button (R3): the way most people go on. The others are `outline`, and under them the
//   small print (`Text variant="note"`) and the way in for who has an account (a `link` button).
// It goes in the content of an `AppShell` with neither title bar nor bottom bar, and is at least as tall as the
// content; on a short screen, or with large text, the content scrolls and the panel stays whole under the picture.
// Where it is wide (from 576px of its own width: a window, a tablet) the panel is a card of its own at the foot,
// under the title, as wide as a form and no wider.
import * as React from "react"
import { cn } from "../lib/utils"
import { safePicture } from "../primitives/picture"

export type CoverLayoutProps = {
  /** The picture the screen stands on: an address (relative to the page), a `blob:` or a `data:image/…`. Absent, refused or broken: a plain ground under the words. */
  picture: string | null | undefined
  /** What the picture shows, for who cannot see it. Empty (`""`) when it only sets a mood. */
  alt: string
  /**
   * Where the picture keeps its centre when it is cropped to the screen, in percent of its width and height
   * (`{ x: 72, y: 50 }`: the boats at the right of a wide photograph, on a phone held upright). Default the centre.
   */
  focus?: { x: number; y: number } | undefined
  /** The colour of the words over the picture: `light` over a dark picture (the default), `dark` over a light one. */
  ink?: "light" | "dark" | undefined
  /** The name of the app, at the centre of the head. */
  name?: React.ReactNode
  /** At the start of the head: the language, the way back. A ghost `Button` takes the colour of the words. */
  start?: React.ReactNode
  /** At the end of the head: «Skip», help. A ghost `Button` takes the colour of the words. */
  end?: React.ReactNode
  /** The one sentence over the picture: what the app is for. The page's `h1`, or the level `headingLevel` gives. */
  title: React.ReactNode
  /** The level of the title in the page's outline. Default 1: the cover is the screen; 2 or lower where it sits under a
   * heading of the page (a preview, a frame in a gallery). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  /** A line under the title, at the size of a paragraph. */
  description?: React.ReactNode
  /** The panel at the foot: the ways to go on, the way in for who has an account, the small print. */
  children?: React.ReactNode
  className?: string | undefined
}

/** The first screen of an app: a picture as its ground, one sentence over it, and the one thing asked first at the foot. */
function CoverLayout({ picture, alt, focus, ink = "light", name, start, end, title, headingLevel = 1, description, children, className }: CoverLayoutProps) {
  const Title = `h${headingLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  const safe = safePicture(picture)
  // The picture is the ground of the whole layout (a background image, through a variable of its own), so the words over
  // it are measured against it and not against a fill, and it runs under the panel's corners. A `url()` in a variable is
  // resolved where the variable is used, in the toolkit's stylesheet, so the address is made absolute against the page
  // first; on a server, where the page is not known, only an address that is absolute already is drawn.
  const address = React.useSyncExternalStore(still, () => absolute(safe), () => (safe && ABSOLUTE.test(safe) ? safe : null))
  const at = focus ? `${clamp(focus.x)}% ${clamp(focus.y)}%` : undefined
  const style = address || at ? ({ ...(address ? { "--cover-picture": `url(${JSON.stringify(address)})` } : {}), ...(at ? { "--cover-focus": at } : {}) } as React.CSSProperties) : undefined
  return (
    <div
      data-slot="cover-layout"
      data-ink={ink}
      style={style}
      className={cn(
        "@container/cover relative flex min-h-full w-full min-w-0 flex-col bg-cover",
        ink === "light" ? "bg-picture-ink-dark" : "bg-picture-ink-light",
        at ? "bg-(position:--cover-focus)" : "bg-center",
        address && "bg-(image:--cover-picture)",
        className,
      )}
    >
      {safe && alt ? <span role="img" aria-label={alt} className="absolute inset-0" /> : null}
      <div
        data-slot="cover-layout-over"
        className={cn(
          "relative flex min-h-80 flex-1 flex-col gap-8 px-4 pt-2 pb-10",
          ink === "light" ? "text-picture-ink-light" : "text-picture-ink-dark",
        )}
      >
        <div data-slot="cover-layout-head" className="grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex min-w-0 items-center justify-start">{start}</div>
          {name != null ? <p data-slot="cover-layout-name" className="m-0 truncate text-lg font-heading font-semibold">{name}</p> : <span />}
          <div className="flex min-w-0 items-center justify-end">{end}</div>
        </div>
        <div className="flex max-w-80 flex-col gap-2">
          <Title data-slot="cover-layout-title" className="m-0 font-heading text-3xl font-semibold text-balance">{title}</Title>
          {description != null ? <p className="m-0 text-base">{description}</p> : null}
        </div>
      </div>
      {children != null ? (
        <div data-slot="cover-layout-panel" className="relative flex shrink-0 flex-col gap-3 bg-raised px-4 pt-5 pb-4 text-ink shadow-lg @xl/cover:mx-4 @xl/cover:mb-4 @xl/cover:w-full @xl/cover:max-w-sm">
          {children}
        </div>
      ) : null}
    </div>
  )
}

const clamp = (value: number) => (Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50)

// An address with a scheme of its own (`https:`, `blob:`, `data:`) reads the same against any base.
const ABSOLUTE = /^[a-z][a-z\d+.-]*:/i
const still = () => () => {}

/** The picture's address made absolute against the page's base, so a stylesheet elsewhere draws the same file. */
function absolute(address: string | null): string | null {
  if (!address || ABSOLUTE.test(address) || typeof document === "undefined") return address
  try {
    return new URL(address, document.baseURI).href
  } catch {
    return null
  }
}

export { CoverLayout }
