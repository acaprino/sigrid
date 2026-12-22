// The ground of a screen about one thing (a dictation, a capture, a sign-in): two folds of silk in the app's own colour,
// one from the top edge and one from the bottom, behind the content. It is drawn, not filmed: vector shapes in tokens of
// the theme, no canvas and no loop. It moves only with what the app gives it: `level`, a voice for instance, lifts the
// folds as it is now and lets them down when it is quiet, so the whole screen says «I hear you» without a second meter.
// `lit` is the silk of a screen where something is going on (the microphone is open); without it the silk is quieter.
// The folds are tied to the edges and stretch with the region, so a phone and a wide window both keep the middle clear,
// where the text is read.
// `form="card"` is the silk of one wide card (`FocusCard silk`): it falls from the end side alone and is never stretched
// into stripes, and the start, where the words are, stays clear.
// Put it at the root of a page that fills its region; the content lays itself out in it as in a `Column fill`.
import * as React from 'react'
import { moveMs, useMotionAllowed } from '../internal/motion'
import { cn } from '../lib/utils'

export type SilkStageProps = {
  /** From 0 (still) to 1: how far the folds are lifted now. A few readings a second are enough. */
  level?: number | undefined
  /** Something is going on on this screen: the silk is fuller. */
  lit?: boolean | undefined
  /** What it is behind: a whole `screen` (default), from its top and bottom edges, or one wide `card`, from its end side. */
  form?: 'screen' | 'card' | undefined
  children?: React.ReactNode
  /** The folds follow `level`. Absent: as `MotionProvider` says; without motion they stay where they are. */
  animated?: boolean | undefined
}

type Fold = { shape: string; edges: readonly string[]; fill: 'main' | 'fold' }

/** The folds of the top edge, in a box of 390 by 300, the front one last. */
const TOP: readonly Fold[] = [
  { fill: 'main', shape: 'M72-58C176 22 268 18 488-36L488 156C324 180 212 96 98 62C42 46 20 2 72-58Z', edges: ['M98 62C212 96 324 180 488 156'] },
  { fill: 'fold', shape: 'M154-52C244 26 326 68 492 38L492 200C350 208 246 134 152 96C110 78 108 10 154-52Z', edges: ['M152 96C246 134 350 208 492 200'] },
]

/** The folds of the bottom edge, in a box of 390 by 384. */
const FOOT: readonly Fold[] = [
  { fill: 'fold', shape: 'M-92 254C66 188 186 152 304 202C368 228 420 184 496 128L496 326C372 358 244 308 118 342C34 364-36 352-92 342Z', edges: ['M-92 254C66 188 186 152 304 202C368 228 420 184 496 128', 'M-92 342C-36 352 34 364 118 342C244 308 372 358 496 326'] },
  { fill: 'main', shape: 'M-96 180C56 100 178 196 292 146C358 116 412 66 494 14L494 202C384 244 272 298 156 268C58 242-22 284-96 326Z', edges: ['M-96 180C56 100 178 196 292 146C358 116 412 66 494 14', 'M-96 326C-22 284 58 242 156 268C272 298 384 244 494 202'] },
]

/** How far, in pixels, the folds go toward the middle with the loudest voice, and how much they open. */
const REACH = { top: 28, foot: 40, open: 0.14 } as const

const Folds = React.memo(function Folds({ folds, box, whole = false }: { folds: readonly Fold[]; box: string; whole?: boolean }) {
  const id = React.useId()
  return (
    <svg viewBox={box} preserveAspectRatio={whole ? 'xMaxYMin slice' : 'none'} focusable="false" className="size-full overflow-visible">
      <defs>
        <linearGradient id={`${id}main`} x1="0" y1=".7" x2="1" y2=".25">
          <stop offset="0" stopColor="var(--silk-a)" stopOpacity="0" />
          <stop offset=".32" stopColor="var(--silk-a)" stopOpacity="var(--silk-main)" />
          <stop offset=".74" stopColor="var(--silk-b)" stopOpacity="var(--silk-soft)" />
          <stop offset="1" stopColor="var(--silk-a)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}fold`} x1=".05" y1="0" x2=".98" y2=".75">
          <stop offset="0" stopColor="var(--silk-b)" stopOpacity="0" />
          <stop offset=".45" stopColor="var(--silk-c)" stopOpacity="var(--silk-fold)" />
          <stop offset=".86" stopColor="var(--silk-b)" stopOpacity="var(--silk-soft)" />
          <stop offset="1" stopColor="var(--silk-b)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}edge`} x1="0" y1=".6" x2="1" y2=".2">
          <stop offset="0" stopColor="var(--color-accent-mark)" stopOpacity="0" />
          <stop offset=".36" stopColor="var(--color-accent-mark)" stopOpacity="var(--silk-edge)" />
          <stop offset=".72" stopColor="var(--color-accent-mark)" stopOpacity="var(--silk-edge)" />
          <stop offset="1" stopColor="var(--color-accent-mark)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {folds.map(({ shape, edges, fill }) => (
        <React.Fragment key={shape}>
          <path d={shape} fill={`url(#${id}${fill})`} />
          {edges.map((edge) => <path key={edge} d={edge} fill="none" stroke={`url(#${id}edge)`} strokeWidth="1.25" vectorEffect="non-scaling-stroke" />)}
        </React.Fragment>
      ))}
    </svg>
  )
})

/** Silk in the app's colour behind a screen, lifted by a level the app gives (a voice). */
function SilkStage({ level = 0, lit = false, form = 'screen', children, animated }: SilkStageProps) {
  const moving = useMotionAllowed(animated)
  const lift = moving && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  // Twice the time between two readings: the silk is always on its way to the last one, and never arrives in steps.
  const transition = moving ? `transform ${moveMs('live') * 2}ms linear` : undefined
  const open = 1 + lift * REACH.open
  const fold = cn('absolute inset-x-0', (lit || lift > 0) && 'will-change-transform')
  return (
    <div data-slot="silk-stage" data-lit={lit || undefined} className="relative isolate flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div aria-hidden="true" data-slot="silk-stage-ground" className={cn('pointer-events-none absolute inset-0 -z-10', form === 'screen' && 'mask-t-from-[calc(100%-3rem)] mask-t-to-100%')}>
        {form === 'card' ? (
          <div data-slot="silk-stage-end" className="absolute inset-y-0 end-0 w-3/5 rtl:-scale-x-100">
            <div data-slot="silk-stage-fall" className={cn('size-full origin-top-right', lift > 0 && 'will-change-transform')} style={{ transform: `scale(${open.toFixed(3)})`, transition }}>
              <Folds folds={TOP} box="0 24 390 180" whole />
            </div>
          </div>
        ) : (
          <>
            <div data-slot="silk-stage-top" className={cn(fold, 'top-0 h-2/5 origin-top')} style={{ transform: `translateY(${(lift * REACH.top).toFixed(1)}px) scaleY(${open.toFixed(3)})`, transition }}>
              <Folds folds={TOP} box="0 0 390 300" />
            </div>
            <div data-slot="silk-stage-foot" className={cn(fold, 'bottom-0 h-1/2 origin-bottom')} style={{ transform: `translateY(${(-lift * REACH.foot).toFixed(1)}px) scaleY(${open.toFixed(3)})`, transition }}>
              <Folds folds={FOOT} box="0 0 390 384" />
            </div>
          </>
        )}
      </div>
      {children}
    </div>
  )
}

export { SilkStage }
