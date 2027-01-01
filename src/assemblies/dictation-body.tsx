// The body of a `Dictation`: the words as they are caught and, with `items`, the things a model has made of them so far,
// the newest first. It answers three questions while the person talks: am I heard (the words come in as they are
// transcribed), am I understood (what the app recognized in them, a date or a place, is tinted at once, and the same tint
// is on the fact of the thing it became) and is it safe (the thing joins the list and stays there).
// The moment the list is made for is the handoff: when a thing lands, the words it came from leave the text and travel to
// its title, the things already caught make room, its facts show themselves and one pass of light crosses its row. A
// thing that a later sentence corrects changes where it is: the new fact shows itself, the light passes and a label
// says «Updated», so a correction is never a second thing.
// What has just settled is announced where the words are all there is; with a list the list is told instead («Added: Call
// the dentist»). Both are said once, from a line of their own: the words drawn are split again when a mark arrives, and a
// live region would read them a second time, into the open microphone.
// Nothing here moves while things arrive (R14). On the page the words have a fixed height and grow upward from their last
// line, so the newest word is always at the same height, and the list scrolls by itself.
'use client'

import * as React from 'react'
import { ItemGroup, ItemList, ItemRow } from '../components/item-list'
import { Icon } from '../icons'
import { useInteractionBridge } from '../internal/interaction'
import { newWords, passageStart } from '../internal/spoken-words'
import { useMotionState } from '../internal/motion'
import { ownColorAttrs } from '../internal/own-color'
import { runsOf, type TextMark } from '../internal/text-mirror'
import { EASE_COLOURS } from '../lib/ease'
import { FOCUS_RING, FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Attention } from '../primitives/attention'
import { Badge } from '../primitives/badge'
import { Button } from '../primitives/button'
import { useWords } from '../words'

/** Something the app understood about a thing: its day, its place, how urgent it is. */
export type DictationFact = {
  /** What the fact is about («date», «place»): a correction that changes it is shown on the same fact. */
  id: string
  text: string
  /** The same colour as the `marks` it came from (`blue`, `red`…): a tint, never the only sign. Absent: neutral. */
  color?: string | undefined
}

/** One thing made of what was said. */
export type DictationItem = {
  /** Stays the same while the thing is corrected: a new id is a new thing, and lands again. */
  id: string
  title: string
  description?: string | undefined
  facts?: readonly DictationFact[] | undefined
  /** A later sentence has just changed it. The app takes it back after a few seconds. */
  updated?: boolean | undefined
}

export type DictationBodyProps = {
  text: string
  interim: string
  marks?: readonly TextMark[] | undefined
  items?: readonly DictationItem[] | undefined
  listening: boolean
  summary?: React.ReactNode
  placeholder?: string | undefined
  itemsLabel?: string | undefined
  empty?: React.ReactNode
  onRemove?: ((id: string) => void) | undefined
  disabled: boolean
  page: boolean
  size: 'sm' | 'md' | 'lg'
  beside: boolean
  /** The voice as a wave, under the words. */
  wave?: React.ReactNode
  animated?: boolean | undefined
}

/** Something to draw: `cond && <…/>` and an empty string are nothing. */
export function isGiven(node: React.ReactNode): boolean {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== ''
}

const NO_MARKS: readonly TextMark[] = []
const NO_ITEMS: readonly DictationItem[] = []

/** The size of the words: in the card, on the page above the list (or alone), and on the page beside it, one step down. */
const SIZE = {
  card: { sm: 'text-sm', md: 'text-base', lg: 'text-xl' },
  page: { sm: 'text-xl', md: 'text-2xl leading-snug font-medium', lg: 'text-3xl leading-tight font-medium' },
  beside: {
    sm: '@4xl/dictation:text-base @4xl/dictation:leading-normal',
    md: '@4xl/dictation:text-xl @4xl/dictation:leading-normal @4xl/dictation:font-normal',
    lg: '@4xl/dictation:text-2xl @4xl/dictation:leading-snug @4xl/dictation:font-normal',
  },
} as const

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

const Words = React.memo(function Words({ heard, marks, follow, quiet }: { heard: string; marks: readonly TextMark[]; follow: boolean; quiet: boolean }) {
  // With a list (`follow`) the eye goes on with the talk: what has become a thing is quieter. Without one it is the text
  // itself that counts, and all of it is in the ink.
  // The passage that has just been heard. What was there when it came is what is already behind.
  const [passage, setPassage] = React.useState({ heard, start: 0 })
  if (passage.heard !== heard) setPassage({ heard, start: passageStart(passage.heard, heard) })
  const live = liveStart(heard)
  let at = 0
  return runsOf(heard, marks).map((run, index) => {
    const from = at
    at += run.text.length
    const past = follow && at <= passage.start
    // Before the live words only what is out of sight: no element for each of its words.
    const cut = Math.min(Math.max(live - from, 0), run.text.length)
    const inside = (
      <>
        {cut > 0 ? <span className={follow ? 'text-ink-mute' : undefined}>{run.text.slice(0, cut)}</span> : null}
        {/* The words stay inline: as boxes they would follow the direction of the page, not of their own script, and a
            long one would not wrap. */}
        {piecesOf(run.text.slice(cut), from + cut).map((piece) => piece.word
          ? <span key={piece.at} data-slot="dictation-word" className={cn(EASE_COLOURS, follow && !quiet && piece.at < passage.start && 'text-ink-mute')}>{piece.text}</span>
          : piece.text)}
      </>
    )
    if (!run.mark) return <span key={index}>{inside}</span>
    // Once the talk has gone on, the tint is on the thing: here the words go back to being words.
    return (
      <span key={index} data-slot="dictation-recognized" data-past={past || undefined} {...ownColorAttrs(run.mark.color)} className={cn('rounded-sm box-decoration-clone', EASE_COLOURS, past || quiet ? 'text-ink-mute' : 'bg-accent-soft text-accent')}>
        {inside}
      </span>
    )
  })
})

/** The words, alive, and the things made of them, which land in the list one after the other. */
export const DictationBody = React.memo(function DictationBody({ text, interim, marks = NO_MARKS, items: given, listening, summary, placeholder, itemsLabel, empty, onRemove, disabled, page, size, beside, wave, animated }: DictationBodyProps) {
  const words = useWords().dictation
  const items = given ?? NO_ITEMS
  const listed = given !== undefined
  const done = isGiven(summary)
  const bridge = useInteractionBridge()
  const { motion } = useMotionState(animated)
  const root = React.useRef<HTMLDivElement>(null)
  const box = React.useRef<HTMLDivElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  const list = React.useRef<HTMLDivElement>(null)
  // The light passes over a row when it lands, when it is corrected and at the end: the number of the pass, by thing.
  const [lights, setLights] = React.useState<Readonly<Record<string, number>>>({})
  // Each announcement is a new element: the same words said twice are read twice.
  const [said, setSaid] = React.useState({ turn: 0, text: '' })
  const say = React.useCallback((text: string) => setSaid((now) => ({ turn: now.turn + 1, text })), [])
  const running = React.useRef(new Set<Animation>())
  const timers = React.useRef(new Set<number>())
  // What was on the page at the last commit: the first drawing is still, whatever it holds.
  const last = React.useRef<{ items: readonly DictationItem[]; tops: Map<string, number>; facts: Map<string, string>; text: string; words: number; done: boolean } | null>(null)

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
    const spoken = Array.from(box.current?.querySelectorAll<HTMLElement>('[data-slot="dictation-word"]') ?? [])
    last.current = { items, tops, facts, text, words: text.trim() === '' ? 0 : text.trim().split(/\s+/).length, done }
    if (!before) return
    const known = new Set(before.items.map(({ id }) => id))
    const landed = items.filter(({ id }) => !known.has(id))
    const wasUpdated = new Set(before.items.filter(({ updated }) => updated).map(({ id }) => id))
    const corrected = items.filter(({ id, updated }) => updated && known.has(id) && !wasUpdated.has(id))
    if (landed.length > 0) {
      say(words.added(landed.map(({ title }) => title).join(', ')))
      bridge?.emit({ kind: 'commit', source: 'program', tone: 'commit', label: words.added(landed.length === 1 ? landed[0]!.title : String(landed.length)) })
    } else if (corrected.length > 0) {
      say(corrected.map(({ title }) => words.corrected(title)).join(', '))
      bridge?.emit({ kind: 'commit', source: 'program', tone: 'toggle', label: words.corrected(corrected[0]!.title) })
    } else if (!listed && text !== before.text) {
      say(newWords(before.text, text))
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
    if (done && !before.done) {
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
      row.querySelectorAll<HTMLElement>('[data-slot="dictation-fact"]').forEach((fact, at) => run(motion.factIn(fact, took * 0.7 + at * 60)))
      light([id], took, 0)
    })
    for (const { id } of corrected) {
      rows.get(id)?.querySelectorAll<HTMLElement>('[data-slot="dictation-fact"]').forEach((fact) => {
        const key = `${id}/${fact.dataset['fact']}`
        if (before.facts.get(key) !== facts.get(key)) run(motion.factIn(fact))
      })
      light([id], 0, 0)
    }
  }, [items, listed, text, done, motion, words, bridge, light, say])

  // In the card the end of the text stays in sight as words arrive; on the page it is filled from its foot.
  React.useEffect(() => {
    if (!page && listening && box.current !== null) box.current.scrollTop = box.current.scrollHeight
  }, [page, listening, text, interim])

  const blank = text === '' && interim === ''
  const still = blank || done
  const newest = [...items].reverse()
  return (
    <div ref={root} data-slot="dictation-content" className={cn('relative flex min-w-0 flex-col', page && 'h-full min-h-0')}>
      <div className={cn('flex flex-col gap-4', page && 'min-h-0 flex-1', beside && listed && '@4xl/dictation:grid @4xl/dictation:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @4xl/dictation:gap-12')}>
        <div className={cn('flex min-w-0 flex-col gap-3', page && (listed ? 'shrink-0' : 'mx-auto min-h-0 w-full max-w-prose flex-1'), page && beside && listed && '@4xl/dictation:h-full @4xl/dictation:max-h-64')}>
          {/* A key reaches it to read what is out of sight. Beside the list the words are quieter: what is understood is
              the thing to look at, and large words that move pull the eye. */}
          <div
            ref={box}
            data-slot="dictation-text"
            tabIndex={still ? undefined : 0}
            role={still ? undefined : 'group'}
            aria-label={still ? undefined : words.text}
            className={cn(
              'overflow-y-auto',
              page
                ? ['flex flex-col-reverse overscroll-y-contain rounded-md [scrollbar-width:none] mask-t-from-55% mask-t-to-100%', FOCUS_RING_INSET, listed ? 'h-44 shrink-0' : 'min-h-0 flex-1', listed && beside && '@4xl/dictation:min-h-0 @4xl/dictation:flex-1']
                : ['max-h-48 min-h-18 rounded-sm', FOCUS_RING],
            )}
          >
            <div className={cn('wrap-break-word', SIZE[page ? 'page' : 'card'][size], page && 'pt-16 text-pretty', page && beside && listed && !done && SIZE.beside[size], !done && (blank || (listed && !listening)) ? 'text-ink-mute' : 'text-ink')}>
              {done ? summary : null}
              {!done && blank ? placeholder : null}
              <span data-slot="dictation-final" className="whitespace-pre-wrap">
                {done ? null : <Words heard={text} marks={marks} follow={listed} quiet={listed && !listening} />}
              </span>
              {done || interim === '' ? null : (
                <span data-slot="dictation-interim" aria-hidden="true" className="whitespace-pre-wrap text-ink-mute">
                  {text === '' ? '' : ' '}
                  {interim}
                </span>
              )}
            </div>
          </div>
          {wave}
        </div>
        {listed ? (
          <div ref={list} data-slot="dictation-items" data-scroll-shade={page ? '' : undefined} className={cn('flex flex-col gap-4', page && 'min-h-0 flex-1 overflow-y-auto overscroll-held pb-4', page && items.length > 0 && 'px-1')}>
            {/* The room at the sides is the raised group's: the line shown in its place starts level with the words. */}
            {items.length === 0 ? empty : (
              // On the card, which is raised already, the rows are only divided (R4).
              <ItemGroup title={itemsLabel ?? words.items} count={items.length} prominent={page} variant={page ? 'raised' : 'quiet'} animated={animated}>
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
                          <span data-slot="dictation-fact" data-fact={fact.id} {...ownColorAttrs(fact.color)} className={cn('mt-1 inline-block rounded-sm px-2 font-medium', fact.color ? 'bg-accent-soft text-accent' : 'bg-ink/6 text-ink-soft')}>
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
          </div>
        ) : null}
      </div>
      <div ref={layer} aria-hidden="true" data-slot="dictation-layer" className="pointer-events-none absolute inset-0 z-10 text-ink" />
      <output aria-live="polite" className="sr-only"><span key={said.turn}>{said.text}</span></output>
    </div>
  )
})
