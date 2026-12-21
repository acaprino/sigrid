// The arithmetic of a geographic map, with no drawing and no library: points in degrees on a sphere of the mean Earth
// radius (6,371,008.8 m, the IUGG mean radius), the great-circle distance between two of them, the point a distance
// and a bearing away, the ring of points at a distance around a centre (a radius drawn on the ground, so 100 m is
// 100 m at the equator and in the north, at every zoom), and the size of a pixel of a Web Mercator view. `GeoMap`
// draws with it, and an app can use the same functions for the distances it shows beside the map.
// Longitudes of a ring are kept continuous around its centre (a ring across the antimeridian goes past 180 rather than
// jumping back to -180), which is what a map needs to draw one polygon; `geoDistance` reads them either way.

/** A point on the ground, in degrees: latitude from -90 to 90, longitude from -180 to 180 (east is positive). */
export type GeoPoint = { readonly lat: number; readonly lon: number }

/** A part of the ground seen by a map: its western and eastern longitudes, its southern and northern latitudes, in degrees. */
export type GeoBounds = { readonly west: number; readonly south: number; readonly east: number; readonly north: number }

/** The mean radius of the Earth, in metres: the one the distances of a map and of a geographic rule agree on. */
export const EARTH_RADIUS_M = 6_371_008.8

/** The side of a tile of the map's projection, in CSS pixels at zoom 0 (the size MapLibre draws with). */
const TILE_PX = 512
/** The latitude a Web Mercator view cannot go past. */
const MERCATOR_LAT = 85.051129

const RAD = Math.PI / 180

/** Whether a value is a usable point: finite numbers, the latitude within the poles. */
export function isGeoPoint(value: unknown): value is GeoPoint {
  if (typeof value !== 'object' || value === null) return false
  const { lat, lon } = value as { lat?: unknown; lon?: unknown }
  return typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90
}

/** A longitude brought into -180 … 180. */
export function wrapLongitude(lon: number): number {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 && lon > 0 ? 180 : wrapped
}

/** The great-circle distance between two points, in metres (haversine on the mean sphere). */
export function geoDistance(a: GeoPoint, b: GeoPoint): number {
  const φ1 = a.lat * RAD
  const φ2 = b.lat * RAD
  const dφ = φ2 - φ1
  const dλ = (b.lon - a.lon) * RAD
  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * The point `metres` away from `from` along the bearing `degrees` (0 north, 90 east), on the great circle. The longitude
 * stays continuous with the start's (it may pass ±180); pass the result to `wrapLongitude` to bring it back.
 */
export function geoDestination(from: GeoPoint, metres: number, degrees: number): GeoPoint {
  const δ = metres / EARTH_RADIUS_M
  const θ = degrees * RAD
  const φ1 = from.lat * RAD
  const sinφ2 = Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  const φ2 = Math.asin(Math.max(-1, Math.min(1, sinφ2)))
  const y = Math.sin(θ) * Math.sin(δ) * Math.cos(φ1)
  const x = Math.cos(δ) - Math.sin(φ1) * sinφ2
  const dλ = Math.atan2(y, x)
  return { lat: φ2 / RAD, lon: from.lon + dλ / RAD }
}

/**
 * The point `east` metres to the east and `north` metres to the north of `from` (negative for west and south): one
 * step of a pin moved with the arrow keys. A step east or west at a pole stays where it is.
 */
export function geoOffset(from: GeoPoint, east: number, north: number): GeoPoint {
  const distance = Math.hypot(east, north)
  if (distance === 0) return from
  const moved = geoDestination(from, distance, Math.atan2(east, north) / RAD)
  return { lat: moved.lat, lon: wrapLongitude(moved.lon) }
}

/**
 * The ring of points `metres` away from `center`, `steps` of them (at least 8, 64 by default) and the first again at
 * the end, so that it closes: the outline of a radius on the ground, as GeoJSON wants a polygon's ring
 * (`[longitude, latitude]` pairs, counter-clockwise). A radius that is not a positive finite number gives no ring.
 */
export function geoCircle(center: GeoPoint, metres: number, steps = 64): [number, number][] {
  if (!isGeoPoint(center) || !Number.isFinite(metres) || metres <= 0) return []
  const count = Math.max(8, Math.floor(steps))
  const ring: [number, number][] = []
  for (let i = 0; i < count; i++) {
    // Counter-clockwise from north: bearings 0, -step, -2·step… (GeoJSON's right-hand rule for an outer ring).
    const point = geoDestination(center, metres, -(360 * i) / count)
    ring.push([point.lon, point.lat])
  }
  ring.push(ring[0]!)
  return ring
}

/** How many metres of the ground one CSS pixel covers at a latitude and a zoom of the map (Web Mercator, 512px tiles). */
export function metresPerPixel(lat: number, zoom: number): number {
  const clamped = Math.max(-MERCATOR_LAT, Math.min(MERCATOR_LAT, lat))
  return (2 * Math.PI * EARTH_RADIUS_M * Math.cos(clamped * RAD)) / (TILE_PX * 2 ** zoom)
}

const mercatorY = (lat: number) => {
  const φ = Math.max(-MERCATOR_LAT, Math.min(MERCATOR_LAT, lat)) * RAD
  return Math.log(Math.tan(Math.PI / 4 + φ / 2))
}
const latitudeOf = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD

/**
 * The part of the ground a Web Mercator view of `width` × `height` CSS pixels shows around `center` at `zoom`: what a
 * map reports when it cannot draw (it has no WebGL) and still has a centre and a zoom.
 */
export function viewBounds(center: GeoPoint, zoom: number, width: number, height: number): GeoBounds {
  const worldPx = TILE_PX * 2 ** zoom
  const halfLon = (width / 2 / worldPx) * 360
  const y = mercatorY(center.lat)
  const halfY = (height / 2 / worldPx) * 2 * Math.PI
  return {
    west: center.lon - halfLon,
    east: center.lon + halfLon,
    south: Math.max(-MERCATOR_LAT, latitudeOf(y - halfY)),
    north: Math.min(MERCATOR_LAT, latitudeOf(y + halfY)),
  }
}

/** The centre of a view moved by `dx`, `dy` CSS pixels (right and down are positive) at `zoom`: a pan without a map. */
export function panCenter(center: GeoPoint, zoom: number, dx: number, dy: number): GeoPoint {
  const worldPx = TILE_PX * 2 ** zoom
  const lon = wrapLongitude(center.lon + (dx / worldPx) * 360)
  const lat = latitudeOf(mercatorY(center.lat) - (dy / worldPx) * 2 * Math.PI)
  return { lat: Math.max(-MERCATOR_LAT, Math.min(MERCATOR_LAT, lat)), lon }
}

/** Whether a point is inside bounds (a pair of bounds across the antimeridian, west greater than east, is read as one). */
export function inBounds(point: GeoPoint, bounds: GeoBounds): boolean {
  if (point.lat < bounds.south || point.lat > bounds.north) return false
  if (bounds.east - bounds.west >= 360) return true
  const lon = wrapLongitude(point.lon)
  const west = wrapLongitude(bounds.west)
  const east = wrapLongitude(bounds.east)
  return west <= east ? lon >= west && lon <= east : lon >= west || lon <= east
}
