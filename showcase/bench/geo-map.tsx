// Isolated bench for `GeoMap`: a controlled centre, zoom, pin and radius in metres, made-up streets and names given as
// data (a grid around a square, nothing fetched), two marks, the credits of the data, a read-only preview, the toolkit's
// Italian words and a Reset. The bench keeps the view as an app does: the centre and the zoom `onViewportChange` reports
// go back as `center` and `zoom`, so Reset moves the view back to the start. The telemetry line counts what the map
// reported: the pins asked for, the radius, the views and the state of the map (`ready`, or `unavailable` without WebGL 2).
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider } from '../../src'
import { GeoMap, type GeoLabel, type GeoLine, type GeoMarker, type GeoPoint } from '../../src/geo-map'
import { Button, Cluster, Column, Heading, Switch, Text } from '../../src/primitives'

const START: GeoPoint = { lat: 45.4642, lon: 9.19 }
const START_ZOOM = 15
const START_RADIUS = 250

/** A made-up neighbourhood: a grid of streets around the start, two of them main roads, and a path across it. */
const STEP = 0.0018
const LINES: readonly GeoLine[] = [
  ...[-2, -1, 0, 1, 2].map((i) => ({
    id: `row-${i}`,
    rank: i === 0 ? ('major' as const) : ('minor' as const),
    points: [
      { lat: START.lat + i * STEP, lon: START.lon - 3 * STEP },
      { lat: START.lat + i * STEP, lon: START.lon + 3 * STEP },
    ],
  })),
  ...[-2, -1, 0, 1, 2].map((i) => ({
    id: `column-${i}`,
    rank: i === 0 ? ('major' as const) : ('minor' as const),
    points: [
      { lat: START.lat - 3 * STEP, lon: START.lon + i * STEP },
      { lat: START.lat + 3 * STEP, lon: START.lon + i * STEP },
    ],
  })),
  {
    id: 'path',
    rank: 'path',
    points: [
      { lat: START.lat - 2 * STEP, lon: START.lon - 2 * STEP },
      { lat: START.lat + 2 * STEP, lon: START.lon + 2 * STEP },
    ],
  },
]

const LABELS: readonly GeoLabel[] = [
  { id: 'square', point: START, text: 'Main Square', rank: 'place' },
  { id: 'long-road', point: { lat: START.lat + 0.0004, lon: START.lon + 2.5 * STEP }, text: 'Long Road', rank: 'street' },
  { id: 'park', point: { lat: START.lat - 1.5 * STEP, lon: START.lon - 1.5 * STEP }, text: 'North Park', rank: 'feature' },
]

const MARKERS: readonly GeoMarker[] = [
  { id: 'bakery', point: { lat: START.lat + STEP, lon: START.lon + STEP }, label: 'Bakery' },
  { id: 'library', point: { lat: START.lat - STEP, lon: START.lon - 0.5 * STEP }, label: 'Library', emphasis: true },
]

const CREDITS = [{ label: 'Sample streets', href: 'https://example.org/sample-data' }]

const fixed = (value: number) => value.toFixed(5)

export default function GeoMapBench() {
  const [center, setCenter] = React.useState<GeoPoint>(START)
  const [zoom, setZoom] = React.useState(START_ZOOM)
  const [point, setPoint] = React.useState<GeoPoint | null>(null)
  const [radius, setRadius] = React.useState(START_RADIUS)
  const [points, setPoints] = React.useState(0)
  const [views, setViews] = React.useState(0)
  const [readOnly, setReadOnly] = React.useState(false)
  const [italian, setItalian] = React.useState(false)
  const [state, setState] = React.useState('loading')
  const host = React.useRef<HTMLDivElement>(null)

  // The state of the map is the part's own attribute: the bench copies it into the telemetry line.
  React.useEffect(() => {
    const map = host.current?.querySelector('[data-slot="geo-map"]')
    if (!map) return
    const read = () => setState(map.getAttribute('data-state') ?? 'loading')
    read()
    const watcher = new MutationObserver(read)
    watcher.observe(map, { attributes: true, attributeFilter: ['data-state'] })
    return () => watcher.disconnect()
  }, [italian])

  const map = (
    <GeoMap
      label="Meeting place"
      center={center}
      zoom={zoom}
      point={point}
      radius={radius}
      radiusMin={100}
      radiusMax={2000}
      markers={MARKERS}
      lines={LINES}
      labels={LABELS}
      credits={CREDITS}
      readOnly={readOnly}
      onPointChange={(next) => {
        setPoint(next)
        setPoints((n) => n + 1)
      }}
      onRadiusChange={setRadius}
      onViewportChange={(_bounds, nextZoom, nextCenter) => {
        setViews((n) => n + 1)
        setCenter(nextCenter)
        setZoom(nextZoom)
      }}
      notice="Streets and names are sample data drawn from memory."
    />
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Geo map bench</Heading>
        <Text variant="muted" data-testid="geo-map-telemetry">
          {`state:${state} points:${points} pin:${point ? `${fixed(point.lat)},${fixed(point.lon)}` : 'none'} radius:${radius} views:${views} zoom:${zoom.toFixed(1)} readonly:${readOnly ? 'yes' : 'no'}`}
        </Text>
      </Column>

      <Column as="section" gap="md" data-testid="geo-map-section">
        <Heading level={2}>Meeting place</Heading>
        <div ref={host}>
          {italian ? (
            <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
              {map}
            </WordsProvider>
          ) : (
            <WordsProvider locale="en-US">{map}</WordsProvider>
          )}
        </div>
        <Cluster gap="md" align="center" wrap>
          <Switch checked={readOnly} onCheckedChange={setReadOnly}>
            Read only
          </Switch>
          <Switch checked={italian} onCheckedChange={setItalian}>
            Italian words
          </Switch>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCenter({ ...START })
              setZoom(START_ZOOM)
              setPoint(null)
              setRadius(START_RADIUS)
            }}
          >
            Reset
          </Button>
        </Cluster>
      </Column>
    </Column>
  )
}
