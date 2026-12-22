// How far a person is on the way to a goal of the body, on the body itself: a figure in 3D cut into a hundred slices, one
// for each point of a hundred, lit from the feet up, with the number riding the level. For a phase of training or of
// weight, a course of physiotherapy, a plan of the day's steps. Its own entry of the package (`./body-progress`).
// - The figure is a mannequin without a face, and never a picture of the person or a promise of what they will become:
//   `figure` is a man, a woman or, by default, neither; `stance` is how it stands, not a judgement of who looks at it.
// - The ground is dark in both schemes, as behind a picture (`MediaHero`), because the slices are light. What stands on
//   it (`children`) takes the ink of that ground: words, a `Metric variant="plain"`, a `ProgressSegments`, and buttons
//   `variant="outline" glass="dark"`.
// - It reads without the figure. The number is a progress bar with a name and a value in words, and the outline of the
//   figure is drawn at once, still, in the page itself: it stays where there is no WebGL 2, and in forced colours.
// - A finger or the arrows turn the figure round; a vertical swipe still scrolls the page. Nothing turns by itself but
//   once: the first time the figure is in sight on this page it fills while it turns twice (`figure-fill`, Rich only).
// - `value={null}` is a phase with no way to measure (keeping a weight): the figure is unlit, with no number.
import * as React from 'react'
import { useWritingDirection } from '../internal/direction'
import { useMotionAllowed, useMotionFeel, useMotionSettings } from '../internal/motion'
import { movementMs, movementPlays } from '../internal/motion-registry'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn, isEmptyNode } from '../lib/utils'
import { Heading } from '../primitives/heading'
import { useLocale, useWords } from '../words'
import { BODY_OUTLINES } from './body-figures/outlines'
import { bodyPercent } from './body-progress-engine'
import { BodyScene, type BodyState } from './body-progress-scene'

/** Who the figure is: a man, a woman, or a figure that is neither. */
export type BodyFigure = 'male' | 'female' | 'neutral'
/** How the figure stands: arms raised, dry (`lean`) or powerful (`strong`), or at ease (`relaxed`). */
export type BodyStance = 'lean' | 'strong' | 'relaxed'

export type BodyProgressProps = {
  /** How much of the way is done, from 0 to 1 (what is outside is brought in). `null`: nothing to measure, no number. */
  value: number | null
  /** What the number measures, for who does not see the figure («Way to 76 kg»). */
  label: string
  /** The value in words, instead of the percentage («29%, 1.9 kg of 6.5 kg»). */
  valueText?: string | undefined
  /** Who the figure is. Default `neutral`: also when the person has not said. */
  figure?: BodyFigure | undefined
  /** How the figure stands. Default `relaxed`. */
  stance?: BodyStance | undefined
  /** The name of the phase, at the head of the part. */
  title?: string | undefined
  /** The level of the title in the page's outline. Default 3. */
  level?: 2 | 3 | 4 | undefined
  /** A few words under the number («of the way to 76 kg»), or under the title when there is no number. */
  caption?: React.ReactNode
  /** Motion for this part only, over `MotionProvider`. */
  animated?: boolean | undefined
  /** What stands under the figure, on the same dark ground: the facts of the phase and what to do next. */
  children?: React.ReactNode
}

const noServerLayout = typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect

/** A figure of a person lit from the feet up by how much of a way is done, with the number that rides the level. */
function BodyProgress({ value, label, valueText, figure = 'neutral', stance = 'relaxed', title, level = 3, caption, animated, children }: BodyProgressProps) {
  const words = useWords().bodyProgress
  const locale = useLocale()
  const rtl = useWritingDirection() === 'rtl'
  const allowed = useMotionAllowed(animated)
  const settings = useMotionSettings(allowed)
  const { pace } = useMotionFeel()
  const [live, setLive] = React.useState(false)
  const at = React.useId()
  const id = `${figure}-${stance}` as const
  const known = typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : null
  const percent = React.useMemo(() => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }), [locale])
  const done = known === null ? 0 : bodyPercent(known)
  const written = known === null ? '' : percent.format(done / 100)

  const root = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const glow = React.useRef<HTMLCanvasElement>(null)
  const outline = React.useRef<SVGGElement>(null)
  const lit = React.useRef<SVGRectElement>(null)
  const line = React.useRef<SVGPathElement>(null)
  const head = React.useRef<HTMLDivElement>(null)
  const tag = React.useRef<HTMLDivElement>(null)
  const number = React.useRef<HTMLDivElement>(null)
  const digits = React.useRef<HTMLSpanElement>(null)
  const handle = React.useRef<HTMLDivElement>(null)
  const scene = React.useRef<BodyScene | null>(null)

  const time = (name: 'figure-fill' | 'count-up') => (allowed ? Math.round(movementMs(name, settings) * pace) : 0)
  const state: BodyState = {
    id,
    value: known,
    reveal: time('figure-fill'),
    change: time('count-up'),
    // Letting go in a flick, the figure goes on by itself: where it may fill by itself.
    coast: allowed && movementPlays('figure-fill', settings),
    rtl,
    write: (n) => percent.format(n / 100),
    facing: words.facing,
  }
  const latest = React.useRef(state)
  latest.current = state

  noServerLayout(() => {
    const made = new BodyScene({
      root: root.current!, stage: stage.current!, canvas: canvas.current!, glow: glow.current!, outline: outline.current!, level: lit.current!,
      line: line.current!, head: head.current!, tag: tag.current!, number: number.current!, digits: digits.current!, handle: handle.current!,
    }, latest.current, setLive)
    scene.current = made
    return () => {
      scene.current = null
      made.dispose()
    }
  }, [])
  noServerLayout(() => { scene.current?.update(latest.current) }, [id, known, state.reveal, state.change, state.coast, rtl, percent, words, title, caption])

  return (
    <div ref={root} data-slot="body-progress" data-live={live ? '' : undefined} data-rtl={rtl ? '' : undefined}
      className="@container/body-progress relative isolate w-full min-w-0 overflow-hidden rounded-lg">
      <div data-slot="body-progress-ink" className="grid min-w-0">
        <div ref={stage} data-slot="body-progress-stage" className="relative min-w-0 overflow-hidden">
          <svg aria-hidden="true" data-slot="body-progress-still" className="absolute inset-0 size-full">
            <defs>
              {(['rest', 'lit'] as const).map((half) => (
                <pattern key={half} id={`${at}-${half}`} width="1000" height="10" patternUnits="userSpaceOnUse">
                  <rect width="1000" height="6" y="2" data-half={half} />
                </pattern>
              ))}
              <clipPath id={`${at}-level`}><rect ref={lit} x="-500" y="1000" width="1000" height="1100" /></clipPath>
            </defs>
            <g ref={outline}>
              <path d={BODY_OUTLINES[id].path} fillRule="evenodd" fill={`url(#${at}-rest)`} />
              {known === null ? null : <path d={BODY_OUTLINES[id].path} fillRule="evenodd" fill={`url(#${at}-lit)`} clipPath={`url(#${at}-level)`} />}
            </g>
          </svg>
          <canvas ref={canvas} aria-hidden="true" data-slot="body-progress-figure" className="pointer-events-none absolute inset-0 size-full" />
          <canvas ref={glow} aria-hidden="true" data-slot="body-progress-glow" className="pointer-events-none absolute inset-0 size-full" />
          <svg aria-hidden="true" data-slot="body-progress-line" className="pointer-events-none absolute inset-0 size-full"><path ref={line} /></svg>
          <div ref={head} data-slot="body-progress-head" className="relative flex max-w-[min(60%,calc(var(--body-room,60%)+2rem))] flex-col items-start px-4 pt-4 pb-1">
            {title ? <Heading size="card" level={level}>{title}</Heading> : null}
          </div>
          <div ref={tag} data-slot="body-progress-tag" className={cn('pointer-events-none px-4', known === null ? 'relative max-w-[50%]' : 'absolute start-0 top-0')}>
            <div ref={number} role={known === null ? undefined : 'progressbar'} aria-label={known === null ? undefined : label} aria-valuemin={known === null ? undefined : 0}
              aria-valuemax={known === null ? undefined : 100} aria-valuenow={known === null ? undefined : done} aria-valuetext={known === null ? undefined : valueText ?? written}
              hidden={known === null} data-slot="body-progress-value" className="pointer-events-auto w-fit type-display font-numeric whitespace-nowrap">
              <span ref={digits}>{written}</span>
            </div>
            {!isEmptyNode(caption) ? <div data-slot="body-progress-caption" className={cn('pointer-events-auto text-sm wrap-break-word text-ink-soft', known !== null && 'max-w-[min(8rem,var(--body-room,8rem))] pt-2')}>{caption}</div> : null}
          </div>
          {/* In the page also while the figure is still, so the scene has where to listen; out of the reach of the keyboard until it can turn. */}
          <div ref={handle} role="slider" tabIndex={live ? 0 : -1} hidden={!live} aria-label={words.turn} aria-valuemin={-180} aria-valuemax={180} aria-valuenow={0}
            data-slot="body-progress-turn" className={cn('absolute inset-y-0 end-0 w-3/5 cursor-grab touch-pan-y rounded-lg select-none active:cursor-grabbing', FOCUS_RING_INSET)} />
        </div>
        {!isEmptyNode(children) ? <div data-slot="body-progress-foot" className="flex min-w-0 flex-col gap-4 p-4">{children}</div> : null}
      </div>
    </div>
  )
}

export { BodyProgress }
