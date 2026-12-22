// Speaking, and seeing it understood: the words heard, large and alive, and beside them the things a model has made of
// them so far, the newest first. It answers three questions while the person talks: am I heard (the words come in as
// they are transcribed), am I understood (what the app recognized in them, a date or a place, is tinted at once, and the
// same tint is on the fact of the thing it became) and is it safe (the thing joins the list and stays there).
// The moment it is made for is the handoff: when a thing lands, the words it came from leave the text and travel to
// its title, the things already caught make room, its facts show themselves and one pass of light crosses its row. A
// thing that a later sentence corrects changes where it is: the new fact shows itself, the light passes and a label
// says «Updated», so a correction is never a second thing.
// The list is told once to screen readers («Added: Call the dentist»); the words are not read back, since they are the
// person's own and would reach the microphone again.
// The two parts keep their place while things arrive (R14): the words have a fixed height and grow upward from their
// last line, so the newest word is always at the same height; the list scrolls by itself. On a wide container the words
// stand beside the list and are larger; on a narrow one they are above it. `state="done"` puts `summary` where the
// words were («4 things out of your head») and leaves the list where it is, for the end of the session.
// It listens to nothing and saves nothing: the app gives `heard`, `marks` and `items`. Give it a height to fill (a
// `Page fit`, a flexible `Cell`), and set `LiveCaptureBar` under it: one round button that pauses and resumes, with the
// voice as a halo around it, between the app's two ways out (discard, save), each always in its place.
'use client'

import * as React from 'react'
import { ItemGroup, ItemList, ItemRow } from '../components/item-list'
import { Icon } from '../icons'
import { formatClock } from '../internal/clock-time'
import { useInteractionBridge } from '../internal/interaction'
import { passageStart } from '../internal/live-capture-model'
import { moveMs, useMotionAllowed, useMotionState } from '../internal/motion'
import { ownColorAttrs } from '../internal/own-color'
import { runsOf, type TextMark } from '../internal/text-mirror'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Attention } from '../primitives/attention'
import { Badge } from '../primitives/badge'
import { Button } from '../primitives/button'
import { useWords } from '../words'

/** `listening` and `paused` show the words; `done` shows the `summary` in their place. */
export type LiveCaptureState = 'listening' | 'paused' | 'done'

/** Something the app understood about a thing: its day, its place, how urgent it is. */
export type LiveCaptureFact = {
  /** What the fact is about («date», «place»): a correction that changes it is shown on the same fact. */
  id: string
  text: string
  /** The same colour as the `marks` it came from (`blue`, `red`…): a tint, never the only sign. Absent: neutral. */
  color?: string | undefined
}

/** One thing caught from what was said. */
export type LiveCaptureItem = {
  /** Stays the same while the thing is corrected: a new id is a new thing, and lands again. */
  id: string
  title: string
  description?: string | undefined
  facts?: readonly LiveCaptureFact[] | undefined
  /** A later sentence has just changed it. The app takes it back after a few seconds. */
  updated?: boolean | undefined
}

export type LiveCaptureProps = {
  /** Everything heard so far. It grows at its end; the newest passage is in the ink and what came before is quieter. */
  heard: string
  /** What the app recognized in `heard`, tinted under the words (`{ start, end, color }`, as in `LinesComposer`). */
  marks?: readonly TextMark[] | undefined
  /** The things caught, in the order they were said. They are shown newest first. */
  items: readonly LiveCaptureItem[]
  state?: LiveCaptureState | undefined
  /** What the session ended with, in the place of the words when `state` is `done`: a short sentence. */
  summary?: React.ReactNode
  /** Shown while nothing was heard yet («Go ahead…»). */
  placeholder?: string | undefined
  /** The heading of the list. Absent: the toolkit's word («Caught»). */
  itemsLabel?: string | undefined
  /** In place of the list while nothing was caught: one line that says what will come. */
  empty?: React.ReactNode
  /** Takes one thing away. Absent: the rows have no button. Undo is the app's to offer. */
  onRemove?: ((id: string) => void) | undefined
  /** The session is being saved or closed: the rows stay, their buttons are off. */
  disabled?: boolean | undefined
  /** Under the list, scrolling with it (a `Disclosure` with the whole text). */
  children?: React.ReactNode
  /** The words come in, travel to their title and the light passes. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
}

/** The words that can still move and be followed: the last ones. What is before them is one piece of text. */
const LIVE_WORDS = 80

type Piece = { text: string; word: boolean; at: number }

/** A stretch of text as words and the spaces between them, each with its place in the whole text. */
function piecesOf(text: string, from: number): Piece[] {
  return Array.from(text.matchAll(/\s+|\S+/g), (match) => ({ text: match[0], word: match[0].trim() !== '', at: from + match.index }))
}

/** Where the last `LIVE_WORDS` words start. */
function liveStart(text: string): number {
  const starts = Array.from(text.matchAll(/\S+/g), (match) => match.index)
  return starts.length <= LIVE_WORDS ? 0 : starts[starts.length - LIVE_WORDS]!
}

const Words = React.memo(function Words({ heard, marks, quiet }: { heard: string; marks: readonly TextMark[]; quiet: boolean }) {
  // The passage that has just been heard. What was there when it came is what is already behind.
  const [passage, setPassage] = React.useState({ heard, start: 0 })
  if (passage.heard !== heard) setPassage({ heard, start: passageStart(passage.heard, heard) })
  const live = liveStart(heard)
  let at = 0
  return runsOf(heard, marks).map((run, index) => {
    const from = at
    at += run.text.length
    const past = at <= passage.start
    // Before the live words only what is out of sight: no element for each of its words.
    const inside = at <= live ? run.text : piecesOf(run.text, from).map((piece) => piece.word
      ? <span key={piece.at} data-slot="live-capture-word" className={cn('inline-block', EASE_COLOURS, !quiet && piece.at < passage.start && 'text-ink-mute')}>{piece.text}</span>
      : piece.text)
    if (!run.mark) return <span key={index} className={at <= live ? 'text-ink-mute' : undefined}>{inside}</span>
    // Once the talk has gone on, the tint is on the thing: here the words go back to being words.
    return (
      <span key={index} data-slot="live-capture-mark" data-past={past || undefined} {...ownColorAttrs(run.mark.color)} className={cn('rounded-sm box-decoration-clone', EASE_COLOURS, past || quiet ? 'text-ink-mute' : 'bg-accent-soft text-accent')}>
        {inside}
      </span>
    )
  })
})

/** The words heard, alive, and the things made of them, which land in the list one after the other. */
function LiveCapture({ heard, marks = NO_MARKS, items, state = 'listening', summary, placeholder, itemsLabel, empty, onRemove, disabled = false, children, animated }: LiveCaptureProps) {
  const words = useWords().liveCapture
  const bridge = useInteractionBridge()
  const { motion } = useMotionState(animated)
  const root = React.useRef<HTMLDivElement>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  // The light passes over a row when it lands, when it is corrected and at the end: the number of the pass, by thing.
  const [lights, setLights] = React.useState<Readonly<Record<string, number>>>({})
  const [said, setSaid] = React.useState('')
  const running = React.useRef(new Set<Animation>())
  const timers = React.useRef(new Set<number>())
  // What was on the page at the last commit: the first drawing is still, whatever it holds.
  const last = React.useRef<{ items: readonly LiveCaptureItem[]; tops: Map<string, number>; facts: Map<string, string>; words: number; state: LiveCaptureState } | null>(null)

  const light = React.useCallback((ids: readonly string[], after: number, apart: number) => {
    ids.forEach((id, order) => {
      const timer = window.setTimeout(() => {
        timers.current.delete(timer)
        setLights((now) => ({ ...now, [id]: (now[id] ?? 0) + 1 }))
      }, after + order * apart)
      timers.current.add(timer)
    })
  }, [])

  React.useLayoutEffect(() => {
    const flights = running.current
    const pending = timers.current
    return () => {
      flights.forEach((flight) => flight.cancel())
      flights.clear()
      pending.forEach((timer) => window.clearTimeout(timer))
      pending.clear()
    }
  }, [])

  // Motion turned off half way: everything is where it belongs at once.
  React.useLayoutEffect(() => {
    if (motion) return
    running.current.forEach((flight) => flight.cancel())
    running.current.clear()
  }, [motion])

  React.useLayoutEffect(() => {
    const before = last.current
    const rows = new Map<string, HTMLElement>()
    list.current?.querySelectorAll<HTMLElement>('[data-live-item]').forEach((row) => rows.set(row.dataset['liveItem']!, row))
    const tops = new Map(Array.from(rows, ([id, row]) => [id, row.offsetTop]))
    const facts = new Map<string, string>(items.flatMap((item) => (item.facts ?? []).map((fact) => [`${item.id}/${fact.id}`, fact.text] as const)))
    const spoken = Array.from(box.current?.querySelectorAll<HTMLElement>('[data-slot="live-capture-word"]') ?? [])
    last.current = { items, tops, facts, words: heard === '' ? 0 : heard.trim().split(/\s+/).length, state }
    if (!before) return
    const known = new Set(before.items.map(({ id }) => id))
    const landed = items.filter(({ id }) => !known.has(id))
    const wasUpdated = new Set(before.items.filter(({ updated }) => updated).map(({ id }) => id))
    const corrected = items.filter(({ id, updated }) => updated && known.has(id) && !wasUpdated.has(id))
    if (landed.length > 0) {
      setSaid(words.added(landed.map(({ title }) => title).join(', ')))
      bridge?.emit({ kind: 'commit', source: 'program', tone: 'commit', label: words.added(landed.length === 1 ? landed[0]!.title : String(landed.length)) })
    } else if (corrected.length > 0) {
      setSaid(corrected.map(({ title }) => words.corrected(title)).join(', '))
      bridge?.emit({ kind: 'commit', source: 'program', tone: 'toggle', label: words.corrected(corrected[0]!.title) })
    }
    if (!motion) return
    const run = (animation: Animation | undefined) => {
      if (!animation) return
      running.current.add(animation)
      animation.onfinish = animation.oncancel = () => running.current.delete(animation)
    }
    const fresh = last.current.words - before.words
    if (fresh > 0) motion.wordsIn(spoken.slice(-fresh))
    // The end of the session: the light goes down the list once, and what was said gives way to the summary.
    if (before.state !== state && state === 'done') {
      if (box.current) run(motion.factIn(box.current))
      light(items.map(({ id }) => id).reverse().slice(0, 6), 0, 90)
    }
    if (landed.length > 0) {
      const view = root.current?.ownerDocument.defaultView
      for (const [id, row] of rows) {
        const top = before.tops.get(id)
        if (top === undefined) continue
        const now = view?.getComputedStyle(row).translate.split(' ')[1]
        run(motion.slideFrom(row, top + (now ? parseFloat(now) || 0 : 0) - tops.get(id)!))
      }
    }
    landed.forEach(({ id }, order) => {
      const row = rows.get(id)
      const title = row?.querySelector<HTMLElement>('[data-slot="item-row-title"]')
      if (!row || !title || !box.current || !layer.current) return
      const transform = row.ownerDocument.defaultView?.getComputedStyle(row).transform
      const lift = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform).m42 : 0
      const took = motion.handWords({ title, heard: spoken, within: box.current, layer: layer.current, order, lift, running: running.current })
      row.querySelectorAll<HTMLElement>('[data-slot="live-capture-fact"]').forEach((fact, at) => run(motion.factIn(fact, took * 0.7 + at * 60)))
      light([id], took, 0)
    })
    for (const { id } of corrected) {
      rows.get(id)?.querySelectorAll<HTMLElement>('[data-slot="live-capture-fact"]').forEach((fact) => {
        const key = `${id}/${fact.dataset['fact']}`
        if (before.facts.get(key) !== facts.get(key)) run(motion.factIn(fact))
      })
      light([id], 0, 0)
    }
  }, [items, heard, state, motion, words, bridge, light])

  const done = state === 'done' && summary !== undefined
  const newest = [...items].reverse()
  return (
    <div ref={root} data-slot="live-capture" data-state={state} className="@container/live-capture relative flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 @4xl/live-capture:grid @4xl/live-capture:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @4xl/live-capture:gap-12">
        {/* Filled from its foot: the last line stays at the same height, and scrolled up it is read back. Beside the list
            the words are quieter: what is understood is the thing to look at, and large words that move pull the eye. */}
        <div
          ref={box}
          data-slot="live-capture-heard"
          role="group"
          aria-label={words.heard}
          tabIndex={heard === '' || done ? undefined : 0}
          className={cn('flex h-44 shrink-0 flex-col-reverse overflow-y-auto overscroll-y-contain rounded-md [scrollbar-width:none] mask-t-from-55% mask-t-to-100% @4xl/live-capture:h-full @4xl/live-capture:max-h-64', FOCUS_RING_INSET)}
        >
          <div className={cn('pt-16 text-2xl leading-snug font-medium text-pretty wrap-break-word whitespace-pre-wrap', !done && '@4xl/live-capture:text-xl @4xl/live-capture:leading-normal @4xl/live-capture:font-normal', !done && (state !== 'listening' || heard === '') ? 'text-ink-mute' : 'text-ink')}>
            {done ? summary : heard === '' ? placeholder : <Words heard={heard} marks={marks} quiet={state !== 'listening'} />}
          </div>
        </div>
        <div ref={list} data-slot="live-capture-items" data-scroll-shade="" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-held px-1 pb-4">
          {items.length === 0 ? empty : (
            <ItemGroup title={itemsLabel ?? words.items} count={items.length} prominent variant="raised" animated={animated}>
              <ItemList aria-label={itemsLabel ?? words.items} animated={animated}>
                {newest.map((item) => (
                  <ItemRow
                    key={item.id}
                    plain
                    wrapTitle
                    wrapDescription
                    data-live-item={item.id}
                    title={item.title}
                    description={item.description || undefined}
                    facts={item.facts?.map((fact) => ({
                      text: (
                        <span data-slot="live-capture-fact" data-fact={fact.id} {...ownColorAttrs(fact.color)} className={cn('mt-1 inline-block rounded-sm px-2 font-medium', fact.color ? 'bg-accent-soft text-accent' : 'bg-ink/6 text-ink-soft')}>
                          {fact.text}
                        </span>
                      ),
                    }))}
                    end={
                      <>
                        {item.updated ? <Badge tone="spot">{words.updated}</Badge> : null}
                        <Attention trigger={lights[item.id]} toward="end" animated={animated} />
                      </>
                    }
                    actions={onRemove ? (
                      <Button variant="ghost" size="icon-sm" animated={animated} disabled={disabled} aria-label={words.remove(item.title)} onClick={() => onRemove(item.id)}>
                        <Icon name="close" />
                      </Button>
                    ) : undefined}
                  />
                ))}
              </ItemList>
            </ItemGroup>
          )}
          {children}
        </div>
      </div>
      <div ref={layer} aria-hidden="true" data-slot="live-capture-layer" className="pointer-events-none absolute inset-0 z-10 text-ink" />
      <output aria-live="polite" className="sr-only">{said}</output>
    </div>
  )
}

const NO_MARKS: readonly TextMark[] = []

export type LiveCaptureBarProps = {
  /** True while the microphone is open: the button pauses. False: it resumes. */
  listening: boolean
  /** The round button was pressed: close or open the microphone. */
  onToggle: () => void
  /** The voice now, from 0 to 1: the halo around the button. A few readings a second are enough. */
  level?: number | undefined
  /** How long it has listened, in seconds, beside the caption. Absent: no time. */
  elapsed?: number | undefined
  /** What the app is doing («Saving…», «Opening the microphone…»): said under the button, which waits. */
  busy?: string | undefined
  /** The line under the button. Absent: «Tap to pause», «Tap to resume». */
  caption?: string | undefined
  /** The way out at the start: a `Button` that discards. Its place is kept when there is none. */
  start?: React.ReactNode
  /** The way out at the end, the bar's one solid action: a `Button` that saves («Save 3»). */
  end?: React.ReactNode
  /** Moves the focus to the round button when the bar appears in place of what started the session. */
  autoFocus?: boolean | undefined
  animated?: boolean | undefined
}

/** The commands of a `LiveCapture`: the round button that pauses and resumes, between the two ways out. */
function LiveCaptureBar({ listening, onToggle, level = 0, elapsed, busy, caption, start, end, autoFocus = false, animated }: LiveCaptureBarProps) {
  const words = useWords().liveCapture
  const moving = useMotionAllowed(animated)
  const button = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (autoFocus) button.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const voice = listening && moving && Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  const working = busy !== undefined && busy !== ''
  return (
    <div role="group" aria-label={words.commands} data-slot="live-capture-bar" data-listening={listening || undefined} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,12rem)_auto_minmax(0,12rem)] sm:justify-center">
      <div data-slot="live-capture-start" className="grid">{start}</div>
      <div className="relative inline-flex">
        <span aria-hidden="true" data-slot="live-capture-halo" className={cn('absolute inset-0 rounded-full bg-accent-mark', listening ? 'opacity-20' : 'opacity-0')} style={{ transform: `scale(${(1 + voice * HALO_REACH).toFixed(3)})`, transition: moving ? `transform ${moveMs('live')}ms linear, opacity ${moveMs('live')}ms linear` : undefined }} />
        <Button ref={button} type="button" variant="secondary" size="icon" shape="pill" animated={animated} loading={working} aria-label={listening ? words.pause : words.resume} onClick={onToggle} className="relative size-20 bg-accent-soft text-accent hover:bg-selected active:bg-selected">
          {working ? null : <Icon name={listening ? 'pause' : 'mic'} className="size-7" />}
        </Button>
      </div>
      <div data-slot="live-capture-end" className="grid">{end}</div>
      <p role="status" data-slot="live-capture-caption" className="col-span-full min-h-5 text-center text-sm text-ink-soft">
        {working ? busy : caption ?? (listening ? words.tapToPause : words.tapToResume)}
        {elapsed === undefined ? null : <span className="ms-2 text-ink-mute tabular-nums">{formatClock(elapsed)}</span>}
      </p>
    </div>
  )
}

/** How far the halo grows past the button with the loudest voice, as a share of its size: it stays off its neighbours. */
const HALO_REACH = 0.3

export { LiveCapture, LiveCaptureBar }
