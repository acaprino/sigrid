// One pass of light over a part, to say «something new is here»: an update is ready behind a button of the toolbar, a
// row was just added, a function is new. It answers an event, never a wish to decorate: the light crosses the part
// once and is gone, and nothing loops (a thing that keeps moving takes the eye from the work). So it is never the only
// sign: what is new keeps a still mark beside it (a `Dot`, a `Count`, a `Badge`) until the person has seen it, and
// without motion (the setting off, a preset that is not Rich, the system asking for less) the still mark is all there is.
// It has two uses. Around one control (`<Attention trigger={…}><Button … /></Attention>`) it is a wrapper the size of
// the control, with its corners. With no children it lights the part it is drawn in (a `Toolbar`, a row, a `Card`):
// it covers that part edge to edge, takes its corners and adds nothing to its layout.
// The form of the light is the theme's (`ThemeDef.attention`): a soft `sheen`, or a `laser` line (Neo-Tokyo). An app
// never chooses it. The light is drawn by the stylesheet alone, takes no pointer and is hidden from screen readers.
import * as React from "react"

import { useMotionAllowed, useMotionSettings } from "../internal/motion"
import { movementPlays } from "../internal/motion-registry"

export type AttentionProps = {
  /**
   * What is new. The light passes once each time this changes to another value that is not `null`, `undefined` or
   * `false`: the version of an update, the id of the row just added, `true` when something is waiting.
   */
  trigger: string | number | boolean | null | undefined
  /** Also pass once when the part first appears with a `trigger`: for a part that is itself the news. Default `false`: the first render is still. */
  initial?: boolean | undefined
  /** Where the light goes: toward the `start` edge (the default; from right to left where one reads left to right) or toward the `end`. */
  toward?: "start" | "end" | undefined
  /** The light passes (off by default, never with prefers-reduced-motion). Absent: what `MotionProvider` says. */
  animated?: boolean | undefined
  /** One control to light. Absent: the light covers the part it is drawn in. */
  children?: React.ReactNode
}

const NEVER = Symbol("never")

/** One pass of light when `trigger` changes: around a control, or over the part it is drawn in. Never loops. */
function Attention({ trigger, initial = false, toward = "start", animated, children }: AttentionProps) {
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings()
  const plays = allowed && movementPlays("attention", settings)
  const [pass, setPass] = React.useState(0)
  const seen = React.useRef<AttentionProps["trigger"] | typeof NEVER>(NEVER)
  const light = React.useRef<HTMLSpanElement>(null)
  const wraps = children !== undefined && children !== null

  React.useEffect(() => {
    const first = seen.current === NEVER
    const changed = !first && !Object.is(seen.current, trigger)
    seen.current = trigger
    const asks = trigger !== null && trigger !== undefined && trigger !== false
    if (!plays) setPass(0)
    else if (asks && (changed || (first && initial))) setPass((count) => count + 1)
  }, [trigger, initial, plays])

  const lit = plays && pass > 0
  // Around a control the light takes the control's own corners; inside a part it is placed from that part's corner,
  // which is made the place it is positioned in for as long as the light is there, and given back after.
  React.useLayoutEffect(() => {
    const el = light.current
    if (!lit || !el) return
    // The light is taken away when its pass ends; and after the time of the pass, should the end never be told (a
    // page that draws it without the toolkit's stylesheet), so nothing is left lying over the part.
    const done = () => setPass(0)
    el.addEventListener("animationend", done)
    const seconds = Number.parseFloat(getComputedStyle(el, "::before").animationDuration)
    const timer = Number.isFinite(seconds) && seconds > 0 ? window.setTimeout(done, seconds * 1000 + 200) : 0
    let restore = () => {}
    if (wraps) {
      const part = el.previousElementSibling
      if (part) el.style.borderRadius = getComputedStyle(part).borderRadius
    } else {
      const holder = el.parentElement
      if (holder && getComputedStyle(holder).position === "static") {
        const before = holder.style.position
        holder.style.position = "relative"
        restore = () => {
          holder.style.position = before
        }
      }
    }
    return () => {
      el.removeEventListener("animationend", done)
      window.clearTimeout(timer)
      restore()
    }
  }, [lit, pass, wraps])

  const beam = lit ? (
    <span
      key={pass}
      ref={light}
      aria-hidden="true"
      data-slot="attention-light"
      data-toward={toward}
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
    />
  ) : null
  if (!wraps) return beam
  return (
    <span data-slot="attention" className="relative inline-flex max-w-full align-middle">
      {children}
      {beam}
    </span>
  )
}

export { Attention }
