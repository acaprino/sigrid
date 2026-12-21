// The section of the gallery for `GeoMap` (`./geo-map`): a place chosen with a pin and a radius in metres on made-up
// streets the page holds in memory (nothing is fetched), the same map as a read-only preview, and the arithmetic of the
// entry (the distance from the pin to each mark). The streets are a grid drawn here, not the data of a real place.
import * as React from 'react'
import { GeoMap, geoDistance, type GeoLabel, type GeoLine, type GeoMarker, type GeoPoint } from '../src/geo-map'
import { Code, Row, Section } from './parts'

const HOME: GeoPoint = { lat: 45.4642, lon: 9.19 }
const STEP = 0.0018

const STREETS: readonly GeoLine[] = [
  ...[-2, -1, 0, 1, 2].map((i) => ({
    id: `row-${i}`,
    rank: i === 0 ? ('major' as const) : ('minor' as const),
    points: [
      { lat: HOME.lat + i * STEP, lon: HOME.lon - 3 * STEP },
      { lat: HOME.lat + i * STEP, lon: HOME.lon + 3 * STEP },
    ],
  })),
  ...[-2, -1, 0, 1, 2].map((i) => ({
    id: `column-${i}`,
    rank: i === 0 ? ('major' as const) : ('minor' as const),
    points: [
      { lat: HOME.lat - 3 * STEP, lon: HOME.lon + i * STEP },
      { lat: HOME.lat + 3 * STEP, lon: HOME.lon + i * STEP },
    ],
  })),
  {
    id: 'canal-path',
    rank: 'path',
    points: [
      { lat: HOME.lat - 2.5 * STEP, lon: HOME.lon - 2.5 * STEP },
      { lat: HOME.lat + 2.5 * STEP, lon: HOME.lon + 2.5 * STEP },
    ],
  },
]

const NAMES: readonly GeoLabel[] = [
  { id: 'square', point: HOME, text: 'Market Square', rank: 'place' },
  { id: 'avenue', point: { lat: HOME.lat + 0.0004, lon: HOME.lon + 2.4 * STEP }, text: 'Station Avenue', rank: 'street' },
  { id: 'gardens', point: { lat: HOME.lat - 1.5 * STEP, lon: HOME.lon - 1.6 * STEP }, text: 'Old Gardens', rank: 'feature' },
]

const MARKS: readonly GeoMarker[] = [
  { id: 'pharmacy', point: { lat: HOME.lat + STEP, lon: HOME.lon + STEP }, label: 'Pharmacy' },
  { id: 'post', point: { lat: HOME.lat - STEP, lon: HOME.lon - 0.5 * STEP }, label: 'Post office', emphasis: true },
]

const SAMPLE = [{ label: 'Sample streets drawn by the showcase' }]

export function GeoMapDemo() {
  const [view, setView] = React.useState({ center: HOME, zoom: 15 })
  const [pin, setPin] = React.useState<GeoPoint | null>(HOME)
  const [radius, setRadius] = React.useState(300)
  const inside = pin ? MARKS.filter((mark) => geoDistance(pin, mark.point) <= radius).length : 0

  return (
    <Section
      id="geo-map"
      title="GeoMap"
      note={
        <>
          A map the app controls, from the entry <Code>@acaprino/sigrid/geo-map</Code>: <Code>center</Code>, <Code>zoom</Code>, the pin (<Code>point</Code>) and its <Code>radius</Code> in metres are the app's, and the part reports what the person asks for (<Code>onPointChange</Code>, <Code>onRadiusChange</Code>, <Code>onViewportChange</Code>). The streets and names are the app's data, in memory: the part fetches no tiles, glyphs or sprites. The radius is a ring on the ground, the same metres at every latitude and zoom. The keys do everything a pointer does: the arrows move the pin, Enter puts it at the centre, plus and minus zoom. MapLibre GL JS is the app's to install (an optional peer dependency) and is loaded when the first map is drawn; without WebGL a note takes the map's place and the keys, the coordinates and the radius keep working.
        </>
      }
    >
      <Row label={`a place and a radius (${inside} of ${MARKS.length} marks inside)`}>
        <div data-sample="geo-map" className="w-full max-w-3xl">
          <GeoMap
            label="Where to remind you"
            center={view.center}
            zoom={view.zoom}
            point={pin}
            radius={radius}
            radiusMax={2000}
            lines={STREETS}
            labels={NAMES}
            markers={MARKS}
            credits={SAMPLE}
            onPointChange={setPin}
            onRadiusChange={setRadius}
            onViewportChange={(_bounds, zoom, center) => setView({ center, zoom })}
          />
        </div>
      </Row>
      <Row label="a read-only preview">
        <div data-sample="geo-map-preview" className="w-full max-w-md">
          <GeoMap label="Saved place" size="sm" center={HOME} zoom={16} point={HOME} radius={150} lines={STREETS} labels={NAMES} credits={SAMPLE} readOnly />
        </div>
      </Row>
    </Section>
  )
}
