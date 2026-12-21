// The `./geo-map` entry of the package: `GeoMap`, a geographic map the app controls (a centre and a zoom, a pin with a
// radius in metres, marks, and the streets and names the app supplies as data), usable with the keys alone, and the
// arithmetic of points on the ground it draws with (distances, a point a distance away, the ring of a radius). Kept
// separate because it draws with MapLibre GL JS, which the app installs itself (an optional peer dependency) and which
// is loaded when the first map is drawn, on a device that has WebGL 2.
export { GeoMap, type GeoMapCredit, type GeoMapProps } from './components/GeoMap'
export { safeMapText, type GeoLabel, type GeoLine, type GeoMarker } from './components/geo-map-data'
export { EARTH_RADIUS_M, geoCircle, geoDestination, geoDistance, geoOffset, inBounds, isGeoPoint, metresPerPixel, panCenter, viewBounds, wrapLongitude, type GeoBounds, type GeoPoint } from './components/geo-map-geometry'
