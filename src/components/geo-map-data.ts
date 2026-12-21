// What `GeoMap` hands its map engine, made from the app's data and the page's look, with no engine in it: the GeoJSON
// of each source (the streets, the names, the marks, the ring of the radius, the pin) and the style (the layers in the
// toolkit's colours). Pure functions, so that the arithmetic of the ring and the safety of the names are tested without
// a map. Every text of the app is data of a feature, drawn by the engine as text: it is never markup.
import { geoCircle, isGeoPoint, type GeoPoint } from './geo-map-geometry'

/** A mark the app puts on the map: a place among results, a saved place. `label` is drawn beside it as text. */
export type GeoMarker = {
  /** The app's own key for it. */
  readonly id: string
  readonly point: GeoPoint
  /** Its name, drawn beside the mark and listed under the map. */
  readonly label?: string | undefined
  /** Drawn in the accent: the one the app points at (the nearest, the chosen). */
  readonly emphasis?: boolean | undefined
}

/** A line of the ground the app supplies: a street or a path, as the points it passes through. */
export type GeoLine = {
  readonly id?: string | undefined
  readonly points: readonly GeoPoint[]
  /** How much it weighs: `major` (a main road), `minor` (a street, the default) or `path` (a footway, dashed). */
  readonly rank?: 'major' | 'minor' | 'path' | undefined
}

/** A name of the ground the app supplies: a town, a square, a street, drawn at its point as text. */
export type GeoLabel = {
  readonly id?: string | undefined
  readonly point: GeoPoint
  readonly text: string
  /** `place` (a town, a quarter: larger), `street` or `feature` (the default). */
  readonly rank?: 'place' | 'street' | 'feature' | undefined
}

/** The colours of the map, read from the page's tokens as hex (`#rrggbb`, `#rrggbbaa` below full opacity), which the engine reads. */
export type GeoMapLook = {
  readonly ground: string
  readonly street: string
  readonly majorStreet: string
  readonly label: string
  readonly halo: string
  readonly marker: string
  readonly markerEmphasis: string
  readonly markerEdge: string
  readonly accent: string
  /** The font families of the page, first the one asked for: the engine draws its names with them. */
  readonly fonts: readonly string[]
}

type Position = [number, number]
type Feature = { type: 'Feature'; id?: number; properties: Record<string, string | number | boolean>; geometry: { type: 'Point'; coordinates: Position } | { type: 'LineString'; coordinates: Position[] } | { type: 'Polygon'; coordinates: Position[][] } }
export type GeoFeatureCollection = { type: 'FeatureCollection'; features: Feature[] }

/** The sources of the map, by their ids. */
export const GEO_SOURCES = { lines: 'sigrid-geo-lines', labels: 'sigrid-geo-labels', markers: 'sigrid-geo-markers', ring: 'sigrid-geo-ring', pin: 'sigrid-geo-pin' } as const
/** The layer the pin is drawn in and the wider one under it that a finger can take (44px across). */
export const GEO_PIN_LAYER = 'sigrid-geo-pin'
export const GEO_PIN_HIT_LAYER = 'sigrid-geo-pin-hit'

/** The longest name drawn; a longer one is cut. */
const MAX_TEXT = 200

/**
 * A name as it is drawn: without control characters or marks that turn the direction of the text (an override left
 * open in a name would turn the distance written after it), its blanks counted once, at most 200 characters.
 */
export function safeMapText(text: unknown): string {
  if (typeof text !== 'string') return ''
  const clean = text
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > MAX_TEXT ? `${clean.slice(0, MAX_TEXT - 1)}…` : clean
}

const at = (point: GeoPoint): Position => [point.lon, point.lat]
const collection = (features: Feature[]): GeoFeatureCollection => ({ type: 'FeatureCollection', features })

/** The streets: each line with two usable points or more, by its rank. */
export function linesData(lines: readonly GeoLine[] | undefined): GeoFeatureCollection {
  const features: Feature[] = []
  for (const line of lines ?? []) {
    const coordinates = (line.points ?? []).filter(isGeoPoint).map(at)
    if (coordinates.length < 2) continue
    features.push({ type: 'Feature', properties: { rank: line.rank ?? 'minor' }, geometry: { type: 'LineString', coordinates } })
  }
  return collection(features)
}

/** The names of the ground, without the empty ones. */
export function labelsData(labels: readonly GeoLabel[] | undefined): GeoFeatureCollection {
  const features: Feature[] = []
  for (const label of labels ?? []) {
    const text = safeMapText(label.text)
    if (!text || !isGeoPoint(label.point)) continue
    features.push({ type: 'Feature', properties: { text, rank: label.rank ?? 'feature' }, geometry: { type: 'Point', coordinates: at(label.point) } })
  }
  return collection(features)
}

/** The marks, the emphasised ones drawn last (on top). */
export function markersData(markers: readonly GeoMarker[] | undefined): GeoFeatureCollection {
  const features: Feature[] = []
  for (const marker of markers ?? []) {
    if (!isGeoPoint(marker.point)) continue
    features.push({ type: 'Feature', properties: { id: String(marker.id), text: safeMapText(marker.label), emphasis: marker.emphasis === true }, geometry: { type: 'Point', coordinates: at(marker.point) } })
  }
  features.sort((a, b) => Number(a.properties.emphasis) - Number(b.properties.emphasis))
  return collection(features)
}

/**
 * The radius around the pin, as a polygon on the ground: its points are `metres` away from the pin on the sphere, so
 * the ring is the same distance at every latitude and at every zoom (the engine projects it, it is never a circle of
 * pixels). No pin, or no positive radius: nothing.
 */
export function ringData(point: GeoPoint | null | undefined, metres: number | null | undefined): GeoFeatureCollection {
  if (!point || !isGeoPoint(point) || typeof metres !== 'number') return collection([])
  const ring = geoCircle(point, metres, 96)
  return collection(ring.length ? [{ type: 'Feature', properties: { metres }, geometry: { type: 'Polygon', coordinates: [ring] } }] : [])
}

/** The pin, when there is one. */
export function pinData(point: GeoPoint | null | undefined): GeoFeatureCollection {
  return collection(point && isGeoPoint(point) ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: at(point) } }] : [])
}

/** What a layer of the style is, as far as this file writes it. */
type Layer = {
  id: string
  type: 'background' | 'line' | 'fill' | 'circle' | 'symbol'
  source?: string
  filter?: unknown[]
  layout?: Record<string, unknown>
  paint?: Record<string, unknown>
}

/** The layers, from the ground up, in the colours of `look`. */
export function geoMapLayers(look: GeoMapLook): Layer[] {
  const font = [...look.fonts]
  const text = (size: number, color: string) => ({
    layout: { 'text-field': ['get', 'text'], 'text-font': font, 'text-size': size, 'text-max-width': 12, 'text-allow-overlap': false },
    paint: { 'text-color': color, 'text-halo-color': look.halo, 'text-halo-width': 1.5 },
  })
  return [
    { id: 'sigrid-geo-ground', type: 'background', paint: { 'background-color': look.ground } },
    { id: 'sigrid-geo-paths', type: 'line', source: GEO_SOURCES.lines, filter: ['==', ['get', 'rank'], 'path'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': look.street, 'line-width': 1, 'line-dasharray': [2, 2] } },
    { id: 'sigrid-geo-streets', type: 'line', source: GEO_SOURCES.lines, filter: ['==', ['get', 'rank'], 'minor'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': look.street, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 18, 6] } },
    { id: 'sigrid-geo-major', type: 'line', source: GEO_SOURCES.lines, filter: ['==', ['get', 'rank'], 'major'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': look.majorStreet, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 18, 10] } },
    { id: 'sigrid-geo-ring-fill', type: 'fill', source: GEO_SOURCES.ring, paint: { 'fill-color': look.accent, 'fill-opacity': 0.12 } },
    { id: 'sigrid-geo-ring', type: 'line', source: GEO_SOURCES.ring, paint: { 'line-color': look.accent, 'line-width': 2 } },
    { id: 'sigrid-geo-names', type: 'symbol', source: GEO_SOURCES.labels, layout: { ...text(12, look.label).layout, 'text-size': ['match', ['get', 'rank'], 'place', 15, 12] }, paint: text(12, look.label).paint },
    { id: 'sigrid-geo-markers', type: 'circle', source: GEO_SOURCES.markers, paint: { 'circle-radius': 6, 'circle-color': ['case', ['get', 'emphasis'], look.markerEmphasis, look.marker], 'circle-stroke-color': look.markerEdge, 'circle-stroke-width': 2 } },
    { id: 'sigrid-geo-marker-names', type: 'symbol', source: GEO_SOURCES.markers, layout: { ...text(12, look.label).layout, 'text-anchor': 'left', 'text-offset': [0.9, 0] }, paint: text(12, look.label).paint },
    { id: GEO_PIN_HIT_LAYER, type: 'circle', source: GEO_SOURCES.pin, paint: { 'circle-radius': 22, 'circle-opacity': 0, 'circle-stroke-opacity': 0 } },
    { id: GEO_PIN_LAYER, type: 'circle', source: GEO_SOURCES.pin, paint: { 'circle-radius': 8, 'circle-color': look.accent, 'circle-stroke-color': look.markerEdge, 'circle-stroke-width': 3 } },
  ]
}

/** The colours and fonts of each layer, to write again on a map already drawn when the look changes. */
export function geoMapPaint(look: GeoMapLook): { layer: string; paint: Record<string, unknown>; layout?: Record<string, unknown> }[] {
  return geoMapLayers(look).map(({ id, type, paint, layout }) => ({
    layer: id,
    paint: paint ?? {},
    ...(type === 'symbol' ? { layout: { 'text-font': layout?.['text-font'] } } : {}),
  }))
}

/** The sources, each the data of its part. */
export type GeoMapData = {
  readonly lines?: readonly GeoLine[] | undefined
  readonly labels?: readonly GeoLabel[] | undefined
  readonly markers?: readonly GeoMarker[] | undefined
  readonly point?: GeoPoint | null | undefined
  readonly radius?: number | null | undefined
}

/**
 * The whole style the engine starts with: every source in memory (GeoJSON, no tile server, nothing fetched), no glyph
 * or sprite address (the engine draws its names with the page's fonts), the layers in the page's colours.
 */
export function geoMapStyle(look: GeoMapLook, data: GeoMapData) {
  const source = (value: GeoFeatureCollection) => ({ type: 'geojson' as const, data: value })
  return {
    version: 8 as const,
    sources: {
      [GEO_SOURCES.lines]: source(linesData(data.lines)),
      [GEO_SOURCES.labels]: source(labelsData(data.labels)),
      [GEO_SOURCES.markers]: source(markersData(data.markers)),
      [GEO_SOURCES.ring]: source(ringData(data.point, data.radius)),
      [GEO_SOURCES.pin]: source(pinData(data.point)),
    },
    layers: geoMapLayers(look),
  }
}
