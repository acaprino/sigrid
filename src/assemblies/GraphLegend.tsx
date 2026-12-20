// The key of a graph's lines, under a `GraphCanvas`: each kind of line the app draws (its dash and its tone, as a
// `GraphEdge` takes them), its word and, when the app gives it, how many there are (a `Count`, R5). Each sample is
// drawn by the same definitions the canvas draws its lines with (`graph-lines.ts`, and one rule of graph.css), so a
// change to a line changes its key. What a kind of line means is said by its word, never by its colour alone. A list
// named by the app for screen readers, which hide the samples; a row that wraps on a narrow window. It keys the lines
// only, not the things.
import { colorHue, markHueAttrs } from '../colors'
import { lineLook, lineVars } from './graph-lines'
import type { GraphEdge } from './GraphCanvas'
import { Count } from '../primitives/count'
import { Cluster } from '../primitives/layout'

/** One kind of line in the key. */
export type GraphLegendEntry = {
  /** The dash of the line, as a `GraphEdge` takes it. Default `solid`. */
  style?: GraphEdge['style']
  /** The colour of the line, as a `GraphEdge` takes it. Default the muted ink. */
  tone?: GraphEdge['tone']
  /** A colour of the palette (one of `COLORS`), as a `GraphEdge` or a `GraphNode` takes it. */
  color?: string | undefined
  /**
   * The entry is a kind of thing, not of line: its sample is a small box in the colour, as the things of a canvas with
   * `colored` are drawn. Read with a `color`.
   */
  thing?: boolean | undefined
  /** What a line of this kind means («calls», «waits for»): always written, so the colour is never alone. */
  label: string
  /** How many lines of this kind the graph has: a `Count` after the word, which screen readers hear with the word («12 calls»). Zero, or none, shows nothing. */
  count?: number | undefined
}

export type GraphLegendProps = {
  /** The kinds of line, in the order given. */
  entries: readonly GraphLegendEntry[]
  /** The name of the list for screen readers («Kinds of line»). */
  'aria-label': string
}

/** The key of a graph's lines: a sample of each kind, its word and its count, in a row that wraps. Nothing to key, nothing drawn. */
export function GraphLegend({ entries, 'aria-label': label }: GraphLegendProps) {
  if (entries.length === 0) return null
  return (
    <Cluster as="ul" gap="md" aria-label={label}>
      {entries.map((entry, at) => (
        <li key={at} data-slot="graph-legend-entry" className="inline-flex min-w-0 items-center gap-2 text-2xs text-ink-soft">
          {/* A short piece of the line, 24 by 8px, its ends kept in by the width of a dot. */}
          {entry.thing && colorHue(entry.color) !== null ? (
            // A kind of thing: the box of a coloured thing, 16 by 12px.
            <span aria-hidden="true" data-slot="graph-legend-thing" {...markHueAttrs(entry.color)} className="sigrid-graph-colored h-3 w-4 shrink-0 rounded-sm" />
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 8" className="h-2 w-6 shrink-0">
              <line x1="2" y1="4" x2="22" y2="4" className="sigrid-graph-sample" style={lineVars(lineLook(entry.style, entry.tone, { color: entry.color }))} />
            </svg>
          )}
          <span>{entry.label}</span>
          {/* A space between the word and the count, so the text reads «Calls 12», not «Calls12» (the row draws no
              space, its gap is the room between them); the count says what it counts, «12 Calls». */}
          {entry.count ? ' ' : null}
          <Count value={entry.count} label={entry.label} />
        </li>
      ))}
    </Cluster>
  )
}
