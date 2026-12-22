// A picture of the thing a card, a row or a page is about: the dish of a meal, the cover of an album, the place of a
// booking. It is content, not decoration: on a phone it is often what tells one card from the next before a word is
// read. It keeps its place from the first render (the ratio, or the square of its size), so nothing moves when the
// file arrives. A picture covers its place around a focal point or fits inside it without cropping.
// - By itself it is as wide as its place and as tall as its `ratio`, with the small corner and a hairline around it.
// - With `size` it is a square of that side, for the start of a row (`ItemRow leading`).
// - As the `media` of a `Card` it has no corner or line of its own: it runs to the card's edges and the card's corner
//   cuts it.
// `Thumbnail` is the other part with a picture in it: the preview of a file, from a data URL the app made. `Avatar` is a
// person.
import * as React from "react"
import { Icon } from "../icons"
import { cn } from "../lib/utils"

/** Where a picture stands in a card, told to the picture by the card (null outside one). */
export const CardMediaContext = React.createContext<"top" | "start" | null>(null)

// What an `<img>` may be given: a file on the web or beside the page, a file the page made, a picture in the string.
// Anything with another scheme never reaches `src`.
const SAFE_PICTURE = /^(?:https?:\/\/|blob:|data:image\/(?:png|jpeg|webp|avif|gif|svg\+xml)[;,]|\/(?!\/)|\.{1,2}\/|[\w-][^:]*$)/i

/** The string if it may be the source of a picture (http, https, a path, `blob:`, `data:image/…`), otherwise null. */
export function safePicture(src: string | null | undefined): string | null {
  return typeof src === "string" && src.length > 0 && SAFE_PICTURE.test(src) ? src : null
}

export const PICTURE_RATIO = { square: "aspect-square", photo: "aspect-4/3", wide: "aspect-video", tall: "aspect-3/4" } as const
const SIZE = { sm: "size-10", md: "size-14", lg: "size-20" } as const

export type PictureProps = {
  /** The file: an address (https, a path), a `blob:` or a `data:image/…`. Absent or broken: the quiet ground and a mark. */
  src: string | null | undefined
  /** What the picture shows, for who cannot see it. Empty (`""`) when the title beside it already says it. */
  alt: string
  /** Its shape when it is as wide as its place: `photo` 4:3 (the default), `wide` 16:9, `square`, `tall` 3:4. */
  ratio?: keyof typeof PICTURE_RATIO | undefined
  fit?: "cover" | "contain" | undefined
  /** Horizontal and vertical percentages, measured from the top left. */
  focus?: readonly [number, number] | undefined
  /** The picture is in sight as the screen opens (a hero): it is asked for at once. Absent, when it comes near the view. */
  eager?: boolean | undefined
  /** A square of 40, 56 or 80px, for the start of a row. Without it the picture is as wide as its place. */
  size?: keyof typeof SIZE | undefined
}

/** A picture that keeps its place: it covers it when it arrives, and the quiet ground holds it until then. */
function Picture({ src, alt, ratio = "photo", fit = "cover", focus, eager = false, size }: PictureProps) {
  const safe = safePicture(src)
  const [state, setState] = React.useState<{ src: string | null; failed: boolean }>({ src: safe, failed: false })
  if (state.src !== safe) setState({ src: safe, failed: false })
  const media = React.useContext(CardMediaContext)
  const shown = safe !== null && !state.failed
  return (
    <span
      data-slot="picture"
      data-state={shown ? "image" : "placeholder"}
      role={!shown && alt ? "img" : undefined}
      aria-label={!shown && alt ? alt : undefined}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-paper-2 text-ink-mute",
        media === "start" && "absolute inset-0",
        media === "top" && cn("w-full", PICTURE_RATIO[ratio]),
        media === null && cn("rounded-md after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:outline-1 after:-outline-offset-1 after:outline-(--image-outline)", size ? SIZE[size] : cn("w-full", PICTURE_RATIO[ratio])),
      )}
    >
      {shown ? (
        // Keyed by its file: a browser goes on painting the old picture until the new one is in, under the new name.
        <img key={safe} src={safe} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} onError={() => setState({ src: safe, failed: true })} className={cn("absolute inset-0 size-full", fit === "contain" ? "object-contain" : "object-cover")}
          style={focus ? { objectPosition: focus.map(n => `${Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50}%`).join(" ") } : undefined} />
      ) : (
        <Icon name="image" />
      )}
    </span>
  )
}

export { Picture }
