// The key under a `GraphCanvas` repeats the icons of its things and the strokes of its lines. Each has a name
// and an optional count, so the meaning survives when the colours or the motion are absent.
import type { CSSProperties } from 'react'
import { colorHue, markHueAttrs } from '../colors'
import { Icon, type IconName } from '../icons'
import { cn } from '../lib/utils'
import { lineLook, lineVars } from './graph-lines'
import type { GraphEdge } from './GraphCanvas'
import { Count } from '../primitives/count'
import { Cluster } from '../primitives/layout'

/** One kind of thing or line in the key. */
export type GraphLegendEntry = {
  /** The dash of the line, as a `GraphEdge` takes it. Default `solid`. */
  style?: GraphEdge['style']
  /** The colour of the line, as a `GraphEdge` takes it. Default the muted ink. */
  tone?: GraphEdge['tone']
  /** Show the still mark of a running line, including with reduced motion. */
  flow?: GraphEdge['flow']
  /** A colour of the palette (one of `COLORS`), as a `GraphEdge` or a `GraphNode` takes it. */
  color?: string | undefined
  /** Show a box for a kind of thing. Supply its `color` when the canvas uses `colored`. */
  thing?: boolean | undefined
  /** The icon the canvas uses for this kind of thing. */
  icon?: IconName | undefined
  /** What this kind means («Storage», «Calls»), always written alongside the sample. */
  label: string
  /** How many of this kind the graph has, read with the word («12 calls»). Zero, or none, shows nothing. */
  count?: number | undefined
}

export type GraphLegendProps = {
  /** The kinds of thing and line, in the order given. */
  entries: readonly GraphLegendEntry[]
  /** The name of the list for screen readers («Kinds of line»). */
  'aria-label': string
}

/** The key and the list of labels outside the canvas share this sample. */
export function GraphLineSample({ look, flow, className }: { look: CSSProperties | undefined; flow?: boolean | undefined; className?: string | undefined }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 8" className={cn('h-2 w-6 shrink-0', className)} style={look}>
      <line x1="2" y1="4" x2="22" y2="4" className="sigrid-graph-sample" />
      {flow ? <circle cx="8" cy="4" r="3.5" fill="var(--sigrid-line-stroke)" /> : null}
    </svg>
  )
}

/** The key of a graph's things and lines, with a sample, a name and a count for each kind in a row that wraps. */
export function GraphLegend({ entries, 'aria-label': label }: GraphLegendProps) {
  if (entries.length === 0) return null
  return (
    <Cluster as="ul" gap="md" aria-label={label}>
      {entries.map((entry, at) => (
        <li key={at} data-slot="graph-legend-entry" className="inline-flex min-w-0 items-center gap-2 text-2xs text-ink-soft">
          {entry.thing ? (
            <span
              aria-hidden="true"
              data-slot="graph-legend-thing"
              {...markHueAttrs(entry.color)}
              className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-sm',
                entry.icon ? 'size-6 [&_svg]:size-4' : 'h-3 w-4',
                colorHue(entry.color) !== null ? 'sigrid-graph-colored' : 'border border-line bg-raised',
              )}
            >
              {entry.icon ? <Icon name={entry.icon} /> : null}
            </span>
          ) : (
            <GraphLineSample look={lineVars(lineLook(entry.style, entry.tone, { color: entry.color, flow: entry.flow === true }))} flow={entry.flow} />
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
