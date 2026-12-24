// A whole and the weight of its parts, as a map of tiles: each part is a rectangle whose area is its share (the
// languages of a repository by their files, the folders of a disk by their size, a budget by its entries). It reads
// well where the parts are many and of very different weight, where a pie has too many slices and a bar chart too
// many rows. It needs nothing of Recharts: the tiles are laid out here (squarified, so they stay close to squares)
// and drawn as the page's own elements.
// The colours are Sigrid's, never the app's (R10, R11): each part takes a tint of the eighteen (`hue`, or the next
// free one), drawn on the quiet steps of that tint's twelve-step scale in the page's scheme and the chart's tone: a
// tile is the background of a component (step 3; step 4 under the pointer, step 5 chosen), its words the tint's own
// ink (step 12), so every tile has the same weight to the eye and the map stays calm. Never a saturated block.
// The parts are drawn largest first; those beyond `maxItems` are one neutral tile, «Other». A tile too small for its
// name shows none: a line under the map says the part under the pointer or with the focus, whole, and the legend
// (an 8px dot, the name, the figures) holds every tint. For screen readers the map is a list, each part read whole
// («Python: 412 files, 38%»). With `onSelect` a tile is a button, and the chosen one is pressed.
// Two things make it the map of a tree of things: a part's `group` (the folder it is in) draws the parts of one group
// together in a quiet frame with the group's name, the frames themselves sized by what they hold; a part's `kind`
// (its language, its type) gives one tint to every part of that kind, and the legend then lists the kinds with their
// weight. `FileMap` is that map for the files of a repository, from their paths.
// The shares are of the parts drawn, or of a larger whole the app names (`total`: a drive's size, beside the folders
// listed on it), so that the map and a list beside it say the same share; the tiles still fill the map.
// With motion on a tile's colour eases under the pointer, and when the parts change (a scan that goes on, a filter)
// the tiles and the frames move to their new places and sizes in the time of a progress; a change of the box's width
// moves nothing, and nothing moves at the first paint.
import * as React from 'react'
import { HUE_NAMES, hueScale, type HueName } from '../hues'
import { useChartLook } from '../internal/chart-scheme'
import { MOTION_TIMES } from '../internal/motion-registry'
import { cn } from '../lib/utils'
import { FOCUS_RING_INSET } from '../lib/focus'
import type { TonePreset } from '../theme-engine'
import { useWords } from '../words'

/** One part of the whole of a `Treemap`. */
export type TreemapItem = {
  id: string
  /** The name of the part. */
  label: string
  /** Its weight: the area of its tile. A part that weighs nothing, or less, is not drawn. */
  value: number
  /** One of Sigrid's eighteen tints, by name. Absent: the next one no other part asked for. */
  hue?: HueName | undefined
  /** What the part is (a language, a type): the parts of one kind share a tint, and the legend lists the kinds. Absent: a tint of its own. */
  kind?: string | undefined
  /** What holds the part (a folder): the parts of one group are drawn together in a frame with this name. */
  group?: string | undefined
  /** Its whole name, where `label` is the short one (a file's path): read by screen readers and in the line under the map. */
  detail?: string | undefined
}

export type TreemapProps = {
  /** The name of the map («Files by language»). */
  'aria-label': string
  /** The parts, in any order: they are drawn largest first. */
  items: readonly TreemapItem[]
  /** A value as the reader sees it («412 files», «1.2 MB»). Absent: the number. */
  formatValue?: ((value: number) => string) | undefined
  /** How many parts have a tile of their own; the smaller ones are one tile, «Other» (one in each group). 12 by default. */
  maxItems?: number | undefined
  /** The chosen part, by its `id`: its tile is pressed. */
  selected?: string | null | undefined
  /** With it each tile is a button; the tile of the others («Other») is not. */
  onSelect?: ((id: string) => void) | undefined
  /** The tone the tints are drawn in. Absent: follows the active theme's `data-tone` (`balanced` by default). */
  tone?: TonePreset | undefined
  /** The list under the map: every part with its value and its share, or every kind when the parts have one. On by default. */
  showLegend?: boolean | undefined
  /** The height of the map, in pixels. 240 by default. */
  height?: number | undefined
  /**
   * The whole the shares are of, where it is larger than the parts (a drive's size, beside the folders listed on it): the
   * share of each part, in its tile, in the line under the map and in the legend, is of it. The tiles still fill the map.
   * Absent, or not larger than the parts: the sum of the parts.
   */
  total?: number | undefined
  className?: string | undefined
}

/** The order the tints are given in to the parts that name none: the charts' own first, then the rest of the eighteen. */
const TINTS: readonly HueName[] = ['blue', 'teal', 'amber', 'violet', 'coral', 'emerald', 'indigo', 'magenta', ...HUE_NAMES.filter((hue) => !['blue', 'teal', 'amber', 'violet', 'coral', 'emerald', 'indigo', 'magenta'].includes(hue))]

type Box = { x: number; y: number; w: number; h: number }

/**
 * The tiles of a treemap: `values` (largest first, all above 0) laid out in a `width` by `height` box so that each
 * area is the value's share and the tiles stay as close to squares as they can (the squarified layout).
 */
export function layoutTreemap(values: readonly number[], width: number, height: number): Box[] {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0 || width <= 0 || height <= 0) return values.map(() => ({ x: 0, y: 0, w: 0, h: 0 }))
  const areas = values.map((value) => (value / total) * width * height)
  const boxes: Box[] = []
  let x = 0
  let y = 0
  let w = width
  let h = height
  // How far from a square the worst tile of a row is, on a side of that length.
  const worst = (row: readonly number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0)
    return Math.max((side * side * Math.max(...row)) / (sum * sum), (sum * sum) / (side * side * Math.min(...row)))
  }
  const place = (row: readonly number[]) => {
    const sum = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      const thick = sum / h
      let at = y
      for (const area of row) {
        boxes.push({ x, y: at, w: thick, h: area / thick })
        at += area / thick
      }
      x += thick
      w -= thick
    } else {
      const thick = sum / w
      let at = x
      for (const area of row) {
        boxes.push({ x: at, y, w: area / thick, h: thick })
        at += area / thick
      }
      y += thick
      h -= thick
    }
  }
  let row: number[] = []
  for (const area of areas) {
    const side = Math.min(w, h)
    if (row.length === 0 || worst([...row, area], side) <= worst(row, side)) row.push(area)
    else {
      place(row)
      row = [area]
    }
  }
  if (row.length > 0) place(row)
  return boxes
}

const OTHER = '\u0000other'
/** The room a group's name takes at the top of its frame, and the frame's own padding. */
const FRAME_HEAD = 18
const FRAME_PAD = 3

type Part = { id: string; label: string; detail: string; value: number; key: string | null; group: string; other: boolean }

/** A whole and the weight of its parts, as a map of tiles in Sigrid's tints, with a legend of every part or kind. */
export function Treemap({ 'aria-label': ariaLabel, items, formatValue, maxItems = 12, selected, onSelect, tone, showLegend = true, height = 240, total: whole, className }: TreemapProps) {
  const words = useWords().chart
  const figureRef = React.useRef<HTMLElement>(null)
  const { scheme, tone: activeTone } = useChartLook(figureRef, false)
  const resolvedTone = tone ?? activeTone
  const mapRef = React.useRef<HTMLUListElement>(null)
  const [width, setWidth] = React.useState(320)
  const [looked, setLooked] = React.useState<string | null>(null)
  // The parts changed since the last paint: the tiles glide to their new places, for the time of the longest movement.
  const [drawn, setDrawn] = React.useState(items)
  const [moving, setMoving] = React.useState(false)
  if (drawn !== items) {
    setDrawn(items)
    setMoving(true)
  }
  React.useEffect(() => {
    if (!moving) return
    const timer = window.setTimeout(() => setMoving(false), MOTION_TIMES.peak * 2)
    return () => window.clearTimeout(timer)
  }, [moving, drawn])
  React.useLayoutEffect(() => {
    const el = mapRef.current
    if (!el) return
    const read = () => {
      const next = el.clientWidth
      if (next > 0) setWidth(next)
    }
    read()
    if (typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { parts, groups, tints, legend, total } = React.useMemo(() => {
    const drawn = items.filter((item) => Number.isFinite(item.value) && item.value > 0).sort((a, b) => b.value - a.value)
    const keep = Math.max(1, Math.floor(maxItems))
    const kinds = drawn.some((item) => item.kind !== undefined)
    const parts: Part[] = drawn.slice(0, keep).map((item) => ({ id: item.id, label: item.label, detail: item.detail ?? item.label, value: item.value, key: kinds ? (item.kind ?? '') : item.id, group: item.group ?? '', other: false }))
    // What is too small for a tile of its own is one neutral tile in its group.
    const rest = new Map<string, number>()
    for (const item of drawn.slice(keep)) rest.set(item.group ?? '', (rest.get(item.group ?? '') ?? 0) + item.value)
    for (const [group, value] of rest) parts.push({ id: OTHER + group, label: words.other, detail: group === '' ? words.other : `${group} · ${words.other}`, value, key: null, group, other: true })
    const total = parts.reduce((sum, part) => sum + part.value, 0)
    // The groups, heaviest first; with no group named there is one, drawn without a frame.
    const weight = new Map<string, number>()
    for (const part of parts) weight.set(part.group, (weight.get(part.group) ?? 0) + part.value)
    const groups = [...weight].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value, parts: parts.filter((part) => part.group === name).sort((a, b) => b.value - a.value) }))
    // A tint for each key (a kind, or a part), the heaviest first; a tint the app named is kept.
    const heavy = new Map<string, number>()
    const named = new Map<string, HueName>()
    for (const item of drawn.slice(0, keep)) {
      const key = kinds ? (item.kind ?? '') : item.id
      heavy.set(key, (heavy.get(key) ?? 0) + item.value)
      if (item.hue && !named.has(key)) named.set(key, item.hue)
    }
    const taken = new Set(named.values())
    const free = TINTS.filter((hue) => !taken.has(hue))
    const pool = free.length > 0 ? free : TINTS
    let next = 0
    const tints = new Map<string, HueName>()
    const order = [...heavy].sort((a, b) => b[1] - a[1])
    for (const [key] of order) tints.set(key, named.get(key) ?? pool[next++ % pool.length]!)
    const names = new Map(parts.map((part) => [part.id, part.label]))
    const legend: { key: string | null; label: string; value: number }[] = order.map(([key, value]) => ({ key, label: kinds ? key : (names.get(key) ?? key), value }))
    const others = parts.filter((part) => part.other).reduce((sum, part) => sum + part.value, 0)
    if (others > 0) legend.push({ key: null, label: words.other, value: others })
    return { parts, groups, tints, legend, total }
  }, [items, maxItems, words.other])

  const framed = groups.length > 1 || (groups[0]?.name ?? '') !== ''
  const frames = layoutTreemap(groups.map((group) => group.value), width, height)
  const shown = (value: number) => (formatValue ? formatValue(value) : String(value))
  // The shares are of the whole the app named, when it is larger than the parts; never above 100%.
  const of = whole !== undefined && Number.isFinite(whole) && whole > total ? whole : total
  const percent = (value: number) => {
    const share = (value / of) * 100
    return share < 1 ? '<1' : share < 10 ? String(Math.round(share * 10) / 10) : String(Math.round(share))
  }
  const read = (part: Part) => words.share(part.detail, shown(part.value), percent(part.value))
  const scale = (key: string | null) => (key === null ? null : hueScale(tints.get(key)!, resolvedTone, scheme).steps)
  const said = parts.find((part) => part.id === looked) ?? parts.find((part) => part.id === selected)

  return (
    <figure ref={figureRef} role="figure" aria-label={ariaLabel} data-slot="treemap" className={cn('m-0 w-full min-w-0', className)}>
      {parts.length === 0 ? (
        <div data-slot="treemap-empty" style={{ height }} className="flex w-full items-center justify-center rounded-lg bg-ink/4 text-sm text-ink-mute">
          {words.empty}
        </div>
      ) : (
        <>
          <ul ref={mapRef} role="list" aria-label={ariaLabel} data-slot="treemap-map" data-moving={moving ? '' : undefined} style={{ height }} className="relative w-full min-w-0" onPointerLeave={() => setLooked(null)}>
            {groups.flatMap((group, at) => {
              const frame = frames[at]!
              // A frame too small for a name has none; its tiles still sit inside it.
              const headed = framed && group.name !== '' && frame.w >= 48 && frame.h >= 56
              const pad = framed ? FRAME_PAD : 0
              const inner = { x: frame.x + pad, y: frame.y + pad + (headed ? FRAME_HEAD : 0), w: Math.max(0, frame.w - 2 * pad), h: Math.max(0, frame.h - 2 * pad - (headed ? FRAME_HEAD : 0)) }
              const boxes = layoutTreemap(group.parts.map((part) => part.value), inner.w, inner.h)
              const tiles = group.parts.map((part, index) => {
                const box = boxes[index]!
                const steps = scale(part.key)
                const on = selected === part.id
                // Room for the name, and under it for the value: a tile too small says both in the line under the map.
                const named = box.w >= 56 && box.h >= 24
                const valued = named && box.h >= 44
                const style = steps === null ? undefined : ({ '--tile': steps[2], '--tile-over': steps[3], '--tile-on': steps[4], '--tile-line': steps[7], color: steps[11] } as React.CSSProperties)
                const face = cn('absolute inset-px flex min-w-0 flex-col justify-start overflow-hidden rounded-sm px-2 py-1 text-start', !named && 'p-0', steps === null ? 'bg-ink/6 text-ink-soft' : 'bg-(--tile)')
                const text = (
                  <>
                    <span aria-hidden="true" className={cn('truncate text-xs font-medium', !named && 'hidden')}>
                      {part.label}
                    </span>
                    <span aria-hidden="true" className={cn('truncate text-2xs tabular-nums opacity-80', !valued && 'hidden')}>
                      {shown(part.value)} · {percent(part.value)}%
                    </span>
                    <span className="sr-only">{read(part)}</span>
                  </>
                )
                return (
                  <li
                    key={part.id}
                    data-slot="treemap-tile"
                    data-other={part.other ? '' : undefined}
                    className="absolute"
                    style={{ insetInlineStart: inner.x + box.x, top: inner.y + box.y, width: box.w, height: box.h }}
                    onPointerEnter={() => setLooked(part.id)}
                  >
                    {onSelect !== undefined && !part.other ? (
                      <button
                        type="button"
                        aria-pressed={on}
                        style={style}
                        className={cn(face, FOCUS_RING_INSET, 'hover:bg-(--tile-over) active:bg-(--tile-on) aria-pressed:bg-(--tile-on) aria-pressed:ring-2 aria-pressed:ring-(--tile-line) aria-pressed:ring-inset')}
                        onClick={() => onSelect(part.id)}
                        onFocus={() => setLooked(part.id)}
                        onBlur={() => setLooked(null)}
                      >
                        {text}
                      </button>
                    ) : (
                      <div style={style} className={face}>
                        {text}
                      </div>
                    )}
                  </li>
                )
              })
              if (!framed) return tiles
              return [
                // The frame is drawn under its tiles and says nothing by itself: each tile reads its group in its name.
                <li key={`frame ${group.name}`} role="presentation" aria-hidden="true" data-slot="treemap-frame" className="absolute" style={{ insetInlineStart: frame.x, top: frame.y, width: frame.w, height: frame.h }}>
                  <div className="absolute inset-px overflow-hidden rounded-md bg-ink/4">
                    {headed ? <p className="truncate px-2 pt-0.5 text-2xs text-ink-mute">{group.name}</p> : null}
                  </div>
                </li>,
                ...tiles,
              ]
            })}
          </ul>
          {/* The part under the pointer or with the focus, or the chosen one, whole: its room is kept, so nothing shifts. */}
          <p data-slot="treemap-detail" aria-hidden="true" className="min-h-6.5 truncate pt-2 text-xs text-ink-soft tabular-nums">
            {said ? read(said) : null}
          </p>
          {showLegend ? (
            // For the eye: the list above already reads every part to a screen reader.
            <ul data-slot="treemap-legend" aria-hidden="true" className="flex flex-row flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-ink-soft">
              {legend.map((entry) => {
                const steps = scale(entry.key)
                return (
                  <li key={entry.key ?? OTHER} className="flex items-center gap-2">
                    <span className={cn('size-2 shrink-0 rounded-full ring-1 ring-ink/10 ring-inset', steps === null && 'bg-ink/20')} style={steps === null ? undefined : { backgroundColor: steps[8] }} />
                    <span>{entry.label}</span>
                    <span className="text-ink-mute tabular-nums">
                      {shown(entry.value)} · {percent(entry.value)}%
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </>
      )}
    </figure>
  )
}

/** One file of a `FileMap`. */
export type FileMapFile = {
  /** Its path from the root, with `/` between the folders («src/lib/session.ts»). A path given twice is drawn once. */
  path: string
  /** Its weight: lines, bytes, whatever the app counts. */
  size: number
  /** What it is (its language, its type): the files of one kind share a tint. Absent: its extension. */
  kind?: string | undefined
}

export type FileMapProps = Omit<TreemapProps, 'items' | 'maxItems'> & {
  /** The files, in any order. */
  files: readonly FileMapFile[]
  /** How many levels of folders group the files: 2 by default («src/lib»). 0 draws no frame. */
  depth?: number | undefined
  /** How many files have a tile of their own; the smaller ones are one tile in their folder. 300 by default. */
  maxItems?: number | undefined
}

/**
 * The files of a repository as a map: a tile for each file, as large as its weight, in the frame of its folder and in
 * the tint of its kind. `selected` and `onSelect` speak of a file by its path.
 */
export function FileMap({ files, depth = 2, maxItems = 300, height = 320, ...props }: FileMapProps) {
  const items = React.useMemo(() => {
    const seen = new Set<string>()
    const list: TreemapItem[] = []
    for (const file of files) {
      const path = file.path.replace(/^\/+/, '')
      if (seen.has(path)) continue
      seen.add(path)
      const names = path.split('/')
      const name = names[names.length - 1]!
      const dot = name.lastIndexOf('.')
      list.push({ id: file.path, label: name, detail: path, value: file.size, kind: file.kind ?? (dot > 0 ? name.slice(dot + 1) : name), group: depth > 0 ? names.slice(0, -1).slice(0, depth).join('/') || '/' : undefined })
    }
    return list
  }, [files, depth])
  return <Treemap {...props} items={items} maxItems={maxItems} height={height} />
}
