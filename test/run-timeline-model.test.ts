// The pure layout of `RunTimeline`: the state of a run, where the time went, the scale and what stands on it, and
// where a span's words go. What it draws in a browser is in `test/browser/components/run-timeline.spec.ts`.
import { describe, expect, test } from 'vitest'
import {
  formatRunDuration,
  formatRunTick,
  heaviestSpans,
  layoutRunTimeline,
  placeRunTimelineLabel,
  runTimelineEnd,
  runTimelineState,
  runTimelineTicks,
  type RunTimelineLabelInput,
  type RunTimelineSpanBase,
} from '../src/internal/run-timeline-model'

const s = (seconds: number) => seconds * 1000
const span = (id: string, status: RunTimelineSpanBase['status'], start?: number, end?: number, children?: RunTimelineSpanBase[]): RunTimelineSpanBase => ({
  id, status, start, end, children,
})

describe('the state of a run', () => {
  test.each([
    ['nothing started', [span('a', 'pending'), span('b', 'pending')], 'idle'],
    ['no steps', [], 'idle'],
    ['every step skipped', [span('a', 'skipped'), span('b', 'skipped')], 'done'],
    ['a step at work', [span('a', 'done', 0, 10), span('b', 'running', 10)], 'live'],
    ['a part at work in a step that does not say so', [span('a', 'done', 0, 10, [span('a1', 'running', 5)])], 'live'],
    ['a step failed', [span('a', 'failed', 0, 10), span('b', 'pending')], 'failed'],
    ['left midway', [span('a', 'done', 0, 10), span('b', 'pending')], 'stopped'],
    ['a part failed in a finished run', [span('a', 'done', 0, 10, [span('a1', 'failed', 0, 4)])], 'partial'],
    ['finished', [span('a', 'done', 0, 10), span('b', 'skipped'), span('c', 'done', 10, 20)], 'done'],
  ] as const)('%s', (_name, steps, state) => {
    expect(runTimelineState(steps)).toBe(state)
  })
})

describe('the end of the scale', () => {
  test('a finished run ends at its last end, parts included', () => {
    expect(runTimelineEnd([span('a', 'done', 0, 10), span('b', 'done', 10, 30, [span('b1', 'done', 10, 34)])])).toBe(34)
  })
  test('a run at work ends at the present, and never before something that already ended', () => {
    expect(runTimelineEnd([span('a', 'done', 0, 10), span('b', 'running', 10)], 25)).toBe(25)
    expect(runTimelineEnd([span('a', 'done', 0, 40), span('b', 'running', 40)], 25)).toBe(40)
  })
  test('what waits adds no time', () => {
    expect(runTimelineEnd([span('a', 'pending'), span('b', 'pending', 50)])).toBe(0)
  })
})

describe('where the time went', () => {
  test('the longest spans above the mean, until they hold four fifths', () => {
    const heavy = heaviestSpans([span('a', 'done', 0, 4), span('b', 'done', 4, 55), span('c', 'done', 55, 60), span('d', 'done', 60, 100)], 100)
    expect([...heavy.keys()]).toEqual(['b', 'd'])
    expect(heavy.get('b')).toBeCloseTo(0.51)
    expect(heavy.get('d')).toBeCloseTo(0.4)
  })
  test('spans as long as each other are none of them heavier', () => {
    expect(heaviestSpans([span('a', 'done', 0, 10), span('b', 'done', 10, 20), span('c', 'done', 20, 30)], 30).size).toBe(0)
  })
  test('one span alone, and spans that took no time, are not marked', () => {
    expect(heaviestSpans([span('a', 'done', 0, 10)], 10).size).toBe(0)
    expect(heaviestSpans([span('a', 'pending'), span('b', 'skipped', 0)], 10).size).toBe(0)
  })
  test('a span at work counts up to the present', () => {
    expect([...heaviestSpans([span('a', 'done', 0, 10), span('b', 'running', 10)], 100).keys()]).toEqual(['b'])
  })
})

describe('the moments of the scale', () => {
  test('round steps no closer than the gap asked for', () => {
    // 1672 s on 292 px: a minute is 10 px, so 72 px need ten minutes.
    expect(runTimelineTicks(s(1672), 292 / s(1672), 72)).toEqual([0, s(600), s(1200)])
    expect(runTimelineTicks(s(8), 400 / s(8), 72)).toEqual([0, s(2), s(4), s(6), s(8)])
  })
  test('a run that has not started names its start alone', () => {
    expect(runTimelineTicks(0, 1, 72)).toEqual([0])
  })
  test('the names of the moments and of the lengths of time', () => {
    expect([0, s(30), s(90), s(600), s(7200)].map((ms) => formatRunTick(ms))).toEqual(['0', '30s', '1m 30s', '10m', '2h'])
    expect([420, 4200, s(38), s(851), s(3900), -5, Number.NaN].map((ms) => formatRunDuration(ms))).toEqual([
      '420ms', '4.2s', '38s', '14m 11s', '1h 05m', '0ms', '0ms',
    ])
    expect(formatRunDuration(4200, 'it-IT')).toBe('4,2s')
  })
})

describe('the boxes on the scale', () => {
  const steps = [
    span('a', 'done', 0, s(10)),
    span('b', 'skipped'),
    span('c', 'running', s(10), undefined, [span('c1', 'done', s(10), s(40)), span('c2', 'running', s(40)), span('c3', 'pending')]),
    span('d', 'pending'),
    span('e', 'pending'),
  ]
  const { rows, scale, endX } = layoutRunTimeline(steps, new Set(['c']), s(100), 400)
  const row = (id: string) => rows.find((entry) => entry.span.id === id)!

  test('the rows are the steps in order, each open one followed by its parts', () => {
    expect(rows.map((entry) => entry.span.id)).toEqual(['a', 'b', 'c', 'c1', 'c2', 'c3', 'd', 'e'])
    expect(row('c2').parent?.id).toBe('c')
    expect(row('c').partsShown).toBe(3)
    expect(row('d').ordinal).toBe(4)
    expect(layoutRunTimeline(steps, new Set(), s(100), 400).rows).toHaveLength(5)
  })
  test('the time is on the scale and the room after the present is not', () => {
    // Two steps wait: 56 + 2 × 12 px are kept after the present.
    expect(endX).toBeCloseTo(400 - 80)
    expect(scale).toBeCloseTo(320 / s(100))
    expect(row('a').box).toEqual({ x: 0, w: 32, ghost: false })
    expect(row('c').box.x + row('c').box.w).toBeCloseTo(endX)
    expect(row('c2').box.x + row('c2').box.w).toBeCloseTo(endX)
  })
  test('a step without a start stands where the one before it ended', () => {
    expect(row('b').box).toEqual({ x: 32, w: 10, ghost: true })
  })
  test('what waits is an outline after the present, each a little further, inside the scale', () => {
    expect(row('d').box.ghost).toBe(true)
    expect(row('d').box.x).toBeGreaterThan(endX)
    expect(row('e').box.x).toBeGreaterThan(row('d').box.x)
    expect(row('c3').box.x).toBeGreaterThan(endX)
    expect(row('e').box.x + row('e').box.w).toBeLessThanOrEqual(400)
    const narrow = layoutRunTimeline(steps, new Set(), s(100), 90).rows
    for (const entry of narrow) expect(entry.box.x + entry.box.w).toBeLessThanOrEqual(90)
  })
  test('a span that took no time keeps a least width and stays before the end', () => {
    const { rows: short, endX: at } = layoutRunTimeline([span('a', 'done', 0, s(100)), span('b', 'done', s(100), s(100))], new Set(), s(100), 300)
    expect(short[1]!.box.w).toBe(10)
    expect(short[1]!.box.x + short[1]!.box.w).toBeCloseTo(at)
  })
  test('each step but the last has a line that lands inside the next one, dashed to or from an outline', () => {
    const stepRows = rows.filter((entry) => entry.parent === null)
    expect(stepRows.map((entry) => entry.link !== null)).toEqual([true, true, true, true, false])
    stepRows.slice(0, -1).forEach((entry, index) => {
      const link = entry.link!
      const next = stepRows[index + 1]!.box
      const tip = link.x + link.w
      expect(tip).toBeGreaterThanOrEqual(next.x)
      expect(tip).toBeLessThanOrEqual(next.x + next.w)
      expect(link.straight).toBe(link.w === 0)
    })
    expect(stepRows.map((entry) => entry.link?.quiet ?? null)).toEqual([true, true, true, true, null])
    expect(layoutRunTimeline([span('a', 'done', 0, s(50)), span('b', 'done', s(50), s(100))], new Set(), s(100), 300).rows[0]!.link!.quiet).toBe(false)
  })
})

describe('where the words go', () => {
  const base: RunTimelineLabelInput = {
    box: { x: 100, w: 120, ghost: false }, name: 60, words: 40, wordsWithShare: 70, mark: 0,
    kind: 'step', status: 'done', nameOnly: false, endX: 300, width: 314,
  }
  test('words after a span stop 3px before the line of the end', () => {
    const after = placeRunTimelineLabel({ ...base, box: { x: 10, w: 20, ghost: false } })
    expect(after).toMatchObject({ side: 'end', edge: 38, max: 300 - 3 - 38 })
  })
  test('in the span when they fit, with the share', () => {
    expect(placeRunTimelineLabel({ ...base, box: { x: 100, w: 160, ghost: false } })).toMatchObject({ inside: 'all', words: 'share' })
  })
  test('the name in the span and the rest beside it', () => {
    expect(placeRunTimelineLabel(base)).toMatchObject({ inside: 'name', words: 'share', side: 'start' })
    expect(placeRunTimelineLabel({ ...base, box: { x: 10, w: 120, ghost: false } })).toMatchObject({ inside: 'name', side: 'end', edge: 138 })
  })
  test('all beside a short span, on the side with the room, never past the line of the end', () => {
    const early = placeRunTimelineLabel({ ...base, box: { x: 0, w: 10, ghost: false } })
    expect(early).toMatchObject({ inside: 'none', side: 'end', edge: 18 })
    expect(early.edge + early.max).toBeLessThan(300)
    const late = placeRunTimelineLabel({ ...base, box: { x: 286, w: 10, ghost: false } })
    expect(late).toMatchObject({ inside: 'none', side: 'start', edge: 278 })
  })
  test('the words of a span at work stay before it', () => {
    expect(placeRunTimelineLabel({ ...base, status: 'running', box: { x: 0, w: 30, ghost: false } }).side).toBe('start')
  })
  test('what waits is named before the present, or after its outline in a run that has not started', () => {
    const waits = { ...base, status: 'pending' as const, box: { x: 314, w: 38, ghost: true }, wordsWithShare: 0 }
    expect(placeRunTimelineLabel(waits)).toMatchObject({ inside: 'none', side: 'start', edge: 292 })
    expect(placeRunTimelineLabel({ ...waits, box: { x: 14, w: 38, ghost: true }, endX: 0 })).toMatchObject({ side: 'end', edge: 60 })
  })
  test('the share goes first, then the words, when there is no room; the name is left to be cut', () => {
    expect(placeRunTimelineLabel({ ...base, box: { x: 150, w: 10, ghost: false }, endX: 300, width: 300 }).words).toBe('plain')
    const tight = placeRunTimelineLabel({ ...base, box: { x: 60, w: 10, ghost: false }, endX: 140, width: 150 })
    expect(tight).toMatchObject({ inside: 'none', words: 'none' })
    expect(tight.max).toBeLessThan(60 + 8)
  })
  test('the mark of a failed span takes its room', () => {
    expect(placeRunTimelineLabel({ ...base, box: { x: 100, w: 160, ghost: false }, mark: 22 }).inside).toBe('name')
  })
})
