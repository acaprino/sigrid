// The places of an app, kept as they were left (R15, «the screen before its data»): `Places` holds one screen for each
// place and shows the current one. A place already seen comes back at once, as it was: its data, its scroll, its
// selection and what was typed in it. A place not yet seen is prepared out of sight once the first screen has painted
// and the page is idle, so its first visit draws it in the same frame as the tap, with no chunk to fetch and no blank
// frame, and the first screen is not delayed by the others.
// - Each place stays mounted under React's `<Activity>`: out of sight it is `display: none`, its effects are put to
//   rest (a timer, a subscription, a poll stop) and it renders only after the visible place, at the lowest priority.
//   With a React older than 19.2, which has no `Activity`, a place left stays mounted and hidden, and none is
//   prepared before its first visit.
// - The scroll of the frame's content and of every pane inside a place comes back with the place; a place seen for the
//   first time starts at the top.
// - Its data are the app's. A screen draws its structure (the head, the toolbar, the regions) at once and puts a
//   `Loading` of still `Skeleton` shapes only where a value has not arrived; it keeps what it had while it refreshes.
// - Not for the steps of one task (`Steps`, `NavPages`), nor for tabs inside a screen (`Tabs`).
import * as React from "react"

import { ShellContentRefContext } from "../internal/frame"

export type PlacesProps<Place extends string> = {
  /** The place on screen. */
  current: Place
  /** The screen of each place, by its id. The order is kept in the page; a place missing here is never drawn. */
  screens: Readonly<Partial<Record<Place, React.ReactNode>>>
  /**
   * The places prepared out of sight before their first visit: all of them (`true`, the default), none (`false`), or
   * the ones listed. A place is kept once it has been seen, whichever is chosen.
   */
  prepare?: boolean | readonly Place[] | undefined
}

// `Activity` is React 19.2's. Read from the namespace, so an app on 19.0 or 19.1 builds and takes the fallback.
const Activity = (React as { Activity?: React.ComponentType<{ mode: "visible" | "hidden"; children?: React.ReactNode }> }).Activity

/** One screen for each place: the current one shown, the others kept as they were left, ready before their first visit. */
function Places<Place extends string>({ current, screens, prepare = true }: PlacesProps<Place>) {
  const [seen, setSeen] = React.useState<ReadonlySet<Place>>(() => new Set([current]))
  // Adjusted during render, so the place is in the set the frame it is first shown.
  if (!seen.has(current)) setSeen(new Set(seen).add(current))
  // The others are prepared once the first screen has painted and the page is idle, so they never delay it.
  const [warm, setWarm] = React.useState(false)
  const preparing = Activity !== undefined && prepare !== false && (prepare === true || prepare.length > 0)
  React.useEffect(() => {
    if (warm || !preparing) return
    let frame = 0
    let later = 0
    let idle = 0
    const prepareNow = () => React.startTransition(() => setWarm(true))
    // A frame, and a task after it, is past the first paint; then the first idle moment (Safari's webview has no
    // idle callback: the task after the paint).
    frame = window.requestAnimationFrame(() => {
      later = window.setTimeout(() => {
        if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(prepareNow, { timeout: 2000 })
        else prepareNow()
      }, 0)
    })
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(later)
      if (idle) window.cancelIdleCallback(idle)
    }
  }, [warm, preparing])
  const ready = (place: Place) => place === current || seen.has(place) || (warm && preparing && (prepare === true || (Array.isArray(prepare) && prepare.includes(place))))

  const shellContent = React.useContext(ShellContentRefContext)
  const holders = React.useRef(new Map<Place, HTMLElement>())
  const scrolls = React.useRef(new Map<Place, Map<Element, number>>())
  const shown = React.useRef(current)

  // Every scroll of the frame's content, or of a pane inside the place on screen, is kept for that place.
  React.useEffect(() => {
    const listening = new AbortController()
    document.addEventListener(
      "scroll",
      (event) => {
        const target = event.target === document ? document.scrollingElement : event.target
        if (!(target instanceof Element)) return
        const place = shown.current
        const holder = holders.current.get(place)
        const frame = shellContent?.current ?? document.scrollingElement
        if (target !== frame && !holder?.contains(target)) return
        let kept = scrolls.current.get(place)
        if (!kept) scrolls.current.set(place, (kept = new Map()))
        kept.set(target, target.scrollTop)
      },
      { capture: true, passive: true, signal: listening.signal },
    )
    return () => listening.abort()
  }, [shellContent])

  // Before paint, the place shown takes back its scroll: the panes it had scrolled, and the frame's content (the top
  // for a place seen for the first time).
  React.useLayoutEffect(() => {
    shown.current = current
    const frame = shellContent?.current ?? document.scrollingElement
    const kept = scrolls.current.get(current)
    if (frame && !kept?.has(frame)) frame.scrollTop = 0
    if (!kept) return
    for (const [pane, top] of kept) {
      if (pane.isConnected) pane.scrollTop = top
      else kept.delete(pane)
    }
  }, [current, shellContent])

  const ids = Object.keys(screens) as Place[]
  return (
    <>
      {ids.filter(ready).map((place) => {
        const visible = place === current
        const holder = (
          <div
            ref={(node) => {
              if (node) holders.current.set(place, node)
              else holders.current.delete(place)
            }}
            data-slot="place"
            data-place={place}
            data-current={visible ? "" : undefined}
            className="contents"
            // Without `Activity` the place left is hidden by hand, and stays mounted.
            style={Activity || visible ? undefined : { display: "none" }}
          >
            {screens[place]}
          </div>
        )
        return Activity ? (
          <Activity key={place} mode={visible ? "visible" : "hidden"}>
            {holder}
          </Activity>
        ) : (
          <React.Fragment key={place}>{holder}</React.Fragment>
        )
      })}
    </>
  )
}

export { Places }
