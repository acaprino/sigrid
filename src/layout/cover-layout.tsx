// The first screen of an app on a phone, before a person is in: a picture as wide and as tall as the screen, the name
// of the app at its head, one sentence over the picture that says what the app is for, and at the foot a raised panel
// with the one thing asked first (the ways to go on, «Continue with…», and the way in for who already has an account).
// It asks for one thing: no fields here. What comes after (an address, a password, a name) is asked on the next
// screen, an `AuthForm`, and what the app needs to know of the person after that, in a `Wizard`.
// - `surface="cover"` (the default): the picture is the screen's ground and runs under the panel's corners. Until it
//   arrives, and where it does not, a plain ground of the opposite of the words holds its place (dark under light words,
//   light under dark ones), so the title still reads. Words over the picture are of one fixed colour (`ink`), never the
//   scheme's ink, with no veil and no gradient laid over the picture.
// - `surface="dissolve"`: an edge-to-edge top hero whose lower edge dissolves smoothly into `bg-paper` via a
//   smoothstep alpha mask (never a tinted overlay, so every light and dark palette blends without a muddy band), with
//   the brand mark, title and actions directly on the page ground; on wide screens it splits side by side.
// - `surface="sheet"`: an edge-to-edge top hero overlapped by a raised rounded bottom sheet carrying the title,
//   description and actions, preserving contrast in both light and dark schemes; on wide screens it splits side by side.
// - A picture given by a relative address is resolved against the page, not against the stylesheet that draws it.
// - The panel holds one solid button (R3): the way most people go on. The others are `outline`, and under them the
//   small print (`Text variant="note"`) and the way in for who has an account (a `link` button).
// It goes in the content of an `AppShell` with neither title bar nor bottom bar, or directly as a full-screen entry,
// and is at least as tall as the content; on a short screen, or with large text, the content scrolls and the panel
// stays whole under the picture.
// Where it is wide (from 576px of its own width in `cover`, from 768px in `dissolve` and `sheet`) it adapts to a card
// or a balanced two-column split so wide monitors never stretch a phone hero edge to edge.
import * as React from "react"
import { cn } from "../lib/utils"
import { AppShellContext } from "../internal/frame"
import { safePicture } from "../primitives/picture"

/** How the hero picture meets the content surface: full-bleed backdrop (`cover`), smooth bottom alpha fade (`dissolve`), or overlapped by a raised rounded sheet (`sheet`). */
export type CoverLayoutSurface = "cover" | "dissolve" | "sheet"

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
  /**
   * How the hero picture meets the content area:
   * - `cover` (the default): full-screen background picture behind the head and title, with a raised panel at the foot.
   * - `dissolve`: edge-to-edge top hero whose lower edge dissolves into `bg-paper` with no card or lip, for calm entry gates.
   * - `sheet`: edge-to-edge top hero overlapped by a raised rounded bottom sheet carrying the title, description and actions.
   */
  surface?: CoverLayoutSurface | undefined
  /** The colour of the words over the picture: `light` over a dark picture (the default), `dark` over a light one. */
  ink?: "light" | "dark" | undefined
  /** An optional brand mark (such as `<Logo size="lg" />`) shown above the title in `dissolve` or `sheet`, framed with a quiet inset outline for dark-mode legibility. */
  mark?: React.ReactNode
  /** The name of the app, at the centre of the head. */
  name?: React.ReactNode
  /** At the start of the head: the language, the way back. A ghost `Button` takes the colour of the words. */
  start?: React.ReactNode
  /** At the end of the head: «Skip», help. A ghost `Button` takes the colour of the words. */
  end?: React.ReactNode
  /** The headline of the screen: over the picture in `cover`, or inside the body/sheet in `dissolve` and `sheet`. The page's `h1`, or the level `headingLevel` gives. */
  title?: React.ReactNode
  /** The level of the title in the page's outline. Default 1: the cover is the screen; 2 or lower where it sits under a
   * heading of the page (a preview, a frame in a gallery). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined
  /** A line under the title, at the size of a paragraph. */
  description?: React.ReactNode
  /** The panel at the foot in `cover`, the content stack in `dissolve`, or the sheet body and actions in `sheet`. */
  children?: React.ReactNode
  className?: string | undefined
}

/** The first screen of an app: a picture as its ground, one sentence over it, and the one thing asked first at the foot. */
function CoverLayout({
  picture,
  alt,
  focus,
  surface = "cover",
  ink = "light",
  mark,
  name,
  start,
  end,
  title,
  headingLevel = 1,
  description,
  children,
  className,
}: CoverLayoutProps) {
  const Title = `h${headingLevel}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  const framed = React.useContext(AppShellContext) !== undefined
  const safe = safePicture(picture)
  const [imgState, setImgState] = React.useState<{ src: string | null; failed: boolean }>({ src: safe, failed: false })
  if (imgState.src !== safe) setImgState({ src: safe, failed: false })
  // Resolve relative addresses unconditionally before any branch (Rules of Hooks); used by `surface="cover"`.
  const address = React.useSyncExternalStore(still, () => absolute(safe), () => (safe && ABSOLUTE.test(safe) ? safe : null))
  const at = focus ? `${clamp(focus.x)}% ${clamp(focus.y)}%` : undefined

  if (surface !== "cover") {
    const shown = safe !== null && !imgState.failed
    const hasHead = start != null || name != null || end != null
    const isDissolve = surface === "dissolve"
    const hasIntro = mark != null || title != null || description != null
    const mediaStyle = isDissolve && (address || at)
      ? ({ ...(address ? { "--cover-picture": `url(${JSON.stringify(address)})` } : {}), ...(at ? { "--cover-focus": at } : {}) } as React.CSSProperties)
      : undefined
    return (
      <div
        data-slot="cover-layout"
        data-surface={surface}
        data-ink={ink}
        data-unframed={!framed ? "" : undefined}
        className={cn(
          "@container/cover relative flex min-h-full w-full min-w-0 flex-col bg-paper text-ink",
          className,
        )}
      >
        {/* Stage and inner frame are descendants of `@container/cover` so container queries can centre a 2-column card at `>= 48rem`. */}
        <div data-slot="cover-layout-stage" className="flex min-h-full w-full min-w-0 flex-1 flex-col">
          <div data-slot="cover-layout-frame" className="flex min-h-full w-full min-w-0 flex-1 flex-col">
            <div
              data-slot="cover-layout-media"
              data-state={shown ? "image" : "placeholder"}
              style={mediaStyle}
              className={cn(
                "relative overflow-hidden",
                isDissolve && shown
                  ? cn("bg-transparent bg-cover", at ? "bg-(position:--cover-focus)" : "bg-center", address && "bg-(image:--cover-picture)", ink === "light" ? "text-picture-ink-light" : "text-picture-ink-dark")
                  : ink === "light"
                    ? "bg-picture-ink-dark text-picture-ink-light"
                    : "bg-picture-ink-light text-picture-ink-dark",
                RING_ON_PICTURE[ink],
              )}
            >
              {isDissolve ? (
                shown && alt ? <span role="img" aria-label={alt} className="absolute inset-0" /> : null
              ) : shown ? (
                <img
                  src={safe}
                  alt={alt}
                  decoding="async"
                  draggable={false}
                  onError={() => setImgState({ src: safe, failed: true })}
                  style={at ? { objectPosition: at } : undefined}
                  className="absolute inset-0 size-full object-cover"
                />
              ) : null}
              {hasHead ? (
                <div data-slot="cover-layout-head" className="absolute inset-x-0 top-0 z-10 grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
                  <div className="flex min-w-0 items-center justify-start">{start}</div>
                  {name != null ? <p data-slot="cover-layout-name" className="m-0 truncate text-lg font-heading font-semibold">{name}</p> : <span />}
                  <div className="flex min-w-0 items-center justify-end">{end}</div>
                </div>
              ) : null}
            </div>
            <div
              data-slot={isDissolve ? "cover-layout-body" : "cover-layout-panel"}
              className={cn(
                "relative z-10 flex min-w-0 grow shrink-0 basis-auto flex-col text-ink",
                isDissolve ? "bg-transparent" : "bg-raised shadow-lg",
              )}
            >
              <div
                data-slot="cover-layout-inner"
                className={cn(
                  "mx-auto flex w-full max-w-sm flex-1 flex-col gap-6",
                  hasIntro ? "justify-between" : "justify-center",
                  isDissolve && "items-center",
                )}
              >
                {hasIntro ? (
                  <div
                    data-slot="cover-layout-intro"
                    className={cn(
                      "flex w-full flex-col gap-2",
                      isDissolve && "items-center text-center",
                    )}
                  >
                    {mark != null ? (
                      <div
                        data-slot="cover-layout-mark"
                        className="inline-flex w-fit shrink-0 overflow-hidden"
                      >
                        {mark}
                      </div>
                    ) : null}
                    {title != null ? (
                      <Title data-slot="cover-layout-title" className="m-0 font-heading text-2xl font-semibold text-balance">
                        {title}
                      </Title>
                    ) : null}
                    {description != null ? (
                      <p data-slot="cover-layout-description" className="m-0 text-sm text-ink-soft text-pretty">
                        {description}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {children != null ? (
                  <div data-slot="cover-layout-content" className="flex w-full flex-col gap-3">
                    {children}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // The picture is the ground of the whole layout (a background image, through a variable of its own), so the words over
  // it are measured against it and not against a fill, and it runs under the panel's corners.
  const style = address || at ? ({ ...(address ? { "--cover-picture": `url(${JSON.stringify(address)})` } : {}), ...(at ? { "--cover-focus": at } : {}) } as React.CSSProperties) : undefined
  return (
    <div
      data-slot="cover-layout"
      data-surface="cover"
      data-ink={ink}
      data-unframed={!framed ? "" : undefined}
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
          ink === "light" ? cn("text-picture-ink-light", RING_ON_PICTURE.light) : cn("text-picture-ink-dark", RING_ON_PICTURE.dark),
        )}
      >
        <div data-slot="cover-layout-head" className="grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex min-w-0 items-center justify-start">{start}</div>
          {name != null ? <p data-slot="cover-layout-name" className="m-0 truncate text-lg font-heading font-semibold">{name}</p> : <span />}
          <div className="flex min-w-0 items-center justify-end">{end}</div>
        </div>
        {title != null || description != null ? (
          <div className="flex max-w-80 flex-col gap-2">
            {title != null ? <Title data-slot="cover-layout-title" className="m-0 font-heading text-3xl font-semibold text-balance">{title}</Title> : null}
            {description != null ? <p className="m-0 text-base">{description}</p> : null}
          </div>
        ) : null}
      </div>
      {children != null ? (
        <div data-slot="cover-layout-panel" className="relative flex shrink-0 flex-col gap-3 bg-raised px-4 pt-6 pb-4 text-ink shadow-lg @xl/cover:mx-4 @xl/cover:mb-4 @xl/cover:w-full @xl/cover:max-w-sm">
          {children}
        </div>
      ) : null}
    </div>
  )
}

/**
 * The focus ring of a control over the picture is the picture's own ink: the scheme's ring is tuned for the page and
 * can vanish on a photograph (R8 asks for 3:1 where the ring is drawn).
 */
const RING_ON_PICTURE = {
  light: "[--color-ring:var(--color-picture-ink-light)]",
  dark: "[--color-ring:var(--color-picture-ink-dark)]",
} as const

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
