// Pure contracts of the map (`./geo-map`): the ring of a radius on the sphere at two latitudes and every zoom, the
// distances and steps of the pin, the bounds of a view, the cleaning of names and the sources and layers handed to the
// engine. And the host boundary with the engine replaced: no WebGL, one live map under StrictMode, a map made again when
// the `graph` movement starts or stops playing (the old one taken away), the motion the map is made with (the movement's
// switch and preset, not only motion), a pin dragged and let go anywhere, cancelled, or refused by the app (drawn back
// from the props), a radius that keeps its ring across zooms, and a pan of the person that reports the view and changes
// nothing else. The keyboard, the pointer, the layout and the
// audit of the drawn map are owned by `test/browser/components/geo-map.spec.ts`.
import * as React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { EARTH_RADIUS_M, GeoMap, geoCircle, geoDistance, geoOffset, inBounds, metresPerPixel, panCenter, safeMapText, viewBounds, type GeoPoint } from '../src/geo-map'
import { geoMapLayers, geoMapStyle, GEO_SOURCES, labelsData, linesData, markersData, pinData, ringData, type GeoMapLook } from '../src/components/geo-map-data'
import { applyMotionSettings, MotionProvider } from '../src/internal/motion'
import { DEFAULT_MOTION_SETTINGS } from '../src/internal/motion-registry'

/** The engine as the tests want it: none (no WebGL), or a fake map that records what the part asks of it. */
const engine = vi.hoisted(() => ({ mode: 'none' as 'none' | 'fake', maps: [] as FakeMapLike[] }))
type FakeMapLike = {
  removed: boolean
  jumps: unknown[]
  eases: unknown[]
  options: { reduceMotion?: boolean; fadeDuration?: number }
  /** What each source was given with `setData`, in order. */
  data: Record<string, unknown[]>
  fire: (type: string, event?: unknown) => void
  view: { lat: number; lng: number; zoom: number }
}

vi.mock('../src/components/geo-map-engine', () => {
  class FakeMap {
    removed = false
    jumps: unknown[] = []
    eases: unknown[] = []
    view: { lat: number; lng: number; zoom: number }
    options: { reduceMotion?: boolean; fadeDuration?: number }
    data: Record<string, unknown[]> = {}
    listeners = new Map<string, ((event?: unknown) => void)[]>()
    canvas = document.createElement('canvas')
    touchZoomRotate = { disableRotation: () => {} }
    constructor(options: { center: [number, number]; zoom: number; container: HTMLElement; reduceMotion?: boolean; fadeDuration?: number }) {
      this.options = options
      this.view = { lng: options.center[0], lat: options.center[1], zoom: options.zoom }
      this.canvas.setAttribute('tabindex', '0')
      options.container.appendChild(this.canvas)
      engine.maps.push(this)
    }
    on(type: string, layerOrListener: unknown, maybe?: (event?: unknown) => void) {
      const listener = (typeof layerOrListener === 'function' ? layerOrListener : maybe) as (event?: unknown) => void
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
      return this
    }
    once(type: string, listener: (event?: unknown) => void) {
      return this.on(type, listener)
    }
    off(type: string, listener: (event?: unknown) => void) {
      this.listeners.set(type, (this.listeners.get(type) ?? []).filter((other) => other !== listener))
      return this
    }
    fire(type: string, event?: unknown) {
      for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event ?? { type })
    }
    getCanvas() {
      return this.canvas
    }
    getSource(id: string) {
      return { setData: (value: unknown) => void (this.data[id] = [...(this.data[id] ?? []), value]) }
    }
    getCenter() {
      const { lat, lng } = this.view
      return { lat, lng, wrap: () => ({ lat, lng }) }
    }
    getZoom() {
      return this.view.zoom
    }
    getBounds() {
      const { lat, lng } = this.view
      return { getWest: () => lng - 0.01, getSouth: () => lat - 0.01, getEast: () => lng + 0.01, getNorth: () => lat + 0.01 }
    }
    jumpTo(options: { center?: [number, number]; zoom?: number }) {
      this.jumps.push(options)
      if (options.center) this.view = { ...this.view, lng: options.center[0], lat: options.center[1] }
      if (options.zoom !== undefined) this.view = { ...this.view, zoom: options.zoom }
      return this
    }
    easeTo(options: unknown) {
      this.eases.push(options)
      return this
    }
    panBy() {
      return this
    }
    setMinZoom() {}
    setMaxZoom() {}
    setPaintProperty() {}
    setLayoutProperty() {}
    isStyleLoaded() {
      return true
    }
    remove() {
      this.removed = true
      this.canvas.remove()
    }
  }
  return {
    hasWebGL2: () => engine.mode === 'fake',
    openGeoMapEngine: async () => (engine.mode === 'fake' ? { Map: FakeMap, setWorkerUrl: () => {} } : null),
  }
})

afterEach(() => {
  engine.mode = 'none'
  engine.maps = []
  applyMotionSettings(DEFAULT_MOTION_SETTINGS)
  vi.unstubAllGlobals()
})

/** A system that does not ask for less motion: without it jsdom counts as reduced, and nothing moves. */
function systemAllowsMotion() {
  vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })))
}

/** The last thing a source of the map was given. */
const lastData = (map: FakeMapLike, source: string) => map.data[source]?.at(-1)
/** A place under the pointer, as MapLibre's events carry it. */
const pointer = (type: string, lat: number, lng: number) => ({ type, lngLat: { lat, lng, wrap: () => ({ lat, lng }) }, originalEvent: { button: 0 }, points: [{ x: 0, y: 0 }], preventDefault: () => {} })

const DEGREE = (Math.PI / 180) * EARTH_RADIUS_M

describe('the ring of a radius is drawn on the ground', () => {
  test('controlled_radius_survives_zoom: a 100 m and a 1 km ring keep their metres at the equator and at 60° north', () => {
    for (const lat of [0, 60]) {
      for (const metres of [100, 1000]) {
        const center = { lat, lon: 12.5 }
        const ring = geoCircle(center, metres)
        expect(ring.length).toBe(65)
        expect(ring[0]).toEqual(ring[ring.length - 1])
        for (const [lon, vertexLat] of ring) {
          // Every vertex is the radius away on the sphere, within a millimetre.
          expect(Math.abs(geoDistance(center, { lat: vertexLat, lon }) - metres)).toBeLessThan(1e-3)
        }
        // The northmost vertex is the radius north, the same arc at every latitude.
        const north = Math.max(...ring.map(([, y]) => y))
        expect((north - lat) * DEGREE).toBeCloseTo(metres, 3)
        // East-west the ring is wider in degrees where a degree of longitude is shorter on the ground (1/cos φ).
        const east = Math.max(...ring.map(([x]) => x)) - center.lon
        expect(east * DEGREE * Math.cos((lat * Math.PI) / 180)).toBeCloseTo(metres, 0)
      }
    }
    // What the engine is given is the ring on the ground around the pin (the zoom part is rendered below).
    const pin = { lat: 45.4642, lon: 9.19 }
    const polygon = ringData(pin, 250).features[0]!.geometry
    expect(polygon.type).toBe('Polygon')
    expect((polygon.coordinates as number[][][])[0]).toEqual(geoCircle(pin, 250, 96))
  })

  test('no pin, no radius or a radius that is not a positive number draws nothing', () => {
    expect(ringData(null, 250).features).toEqual([])
    expect(ringData({ lat: 1, lon: 1 }, 0).features).toEqual([])
    expect(ringData({ lat: 1, lon: 1 }, Number.NaN).features).toEqual([])
    expect(ringData({ lat: 91, lon: 1 }, 100).features).toEqual([])
    expect(geoCircle({ lat: 0, lon: 0 }, -5)).toEqual([])
  })

  test('a ring across the antimeridian keeps its longitudes continuous around its centre', () => {
    const ring = geoCircle({ lat: 0, lon: 179.9999 }, 1000)
    expect(Math.max(...ring.map(([x]) => x))).toBeGreaterThan(180)
    expect(Math.min(...ring.map(([x]) => x))).toBeGreaterThan(179)
  })
})

describe('distances, steps and views', () => {
  test('a degree of latitude is the mean radius times π/180, and a step of the pin is that many metres', () => {
    expect(geoDistance({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(DEGREE, 3)
    const from = { lat: 45, lon: 9 }
    expect(geoDistance(from, geoOffset(from, 30, 0))).toBeCloseTo(30, 6)
    expect(geoDistance(from, geoOffset(from, 0, -30))).toBeCloseTo(30, 6)
    expect(geoOffset(from, 30, 0).lon).toBeGreaterThan(9)
    expect(geoOffset(from, 0, -30).lat).toBeLessThan(45)
    expect(geoOffset(from, 0, 0)).toBe(from)
  })

  test('a pixel covers less ground at higher latitudes and half as much at each zoom', () => {
    expect(metresPerPixel(0, 0)).toBeCloseTo((2 * Math.PI * EARTH_RADIUS_M) / 512, 6)
    expect(metresPerPixel(0, 15) / metresPerPixel(0, 16)).toBeCloseTo(2, 9)
    expect(metresPerPixel(60, 15) / metresPerPixel(0, 15)).toBeCloseTo(0.5, 9)
  })

  test('the bounds of a view hold its centre, and a pan without a map moves the centre the right way', () => {
    const center = { lat: 45.4642, lon: 9.19 }
    const bounds = viewBounds(center, 15, 600, 300)
    expect(inBounds(center, bounds)).toBe(true)
    expect(bounds.west).toBeLessThan(9.19)
    expect(bounds.north).toBeGreaterThan(45.4642)
    expect(panCenter(center, 15, 100, 0).lon).toBeGreaterThan(9.19)
    expect(panCenter(center, 15, 0, 100).lat).toBeLessThan(45.4642)
    expect(inBounds({ lat: 0, lon: -179.5 }, { west: 179, east: 181, south: -1, north: 1 })).toBe(true)
  })
})

describe('the data handed to the engine', () => {
  const LOOK: GeoMapLook = { ground: '#f4f4f5', street: '#d4d4d8', majorStreet: '#71717a', label: '#3f3f46', halo: '#f4f4f5', marker: '#3f3f46', markerEmphasis: '#2563eb', markerEdge: '#ffffff', accent: '#2563eb', fonts: ['Inter', 'sans-serif'] }

  test('names are text: control characters go, markup stays as letters, a long name is cut', () => {
    expect(safeMapText('Via\u0000 Roma\n  12')).toBe('Via Roma 12')
    expect(safeMapText('<img src=x onerror=alert(1)>')).toBe('<img src=x onerror=alert(1)>')
    expect(safeMapText('x'.repeat(500))).toHaveLength(200)
    expect(safeMapText(42)).toBe('')
    // Direction overrides, isolates and marks go: one left open would reverse the distance written after the name.
    expect(safeMapText('Bar\u202e 120 m')).toBe('Bar 120 m')
    expect(safeMapText('\u2067Caffè\u2069\u200f \u202aRoma\u202c\u200e')).toBe('Caffè Roma')
    expect(safeMapText('مقهى')).toBe('مقهى')
    const labels = labelsData([{ point: { lat: 1, lon: 2 }, text: '  ' }, { point: { lat: Number.NaN, lon: 2 }, text: 'Lost' }, { point: { lat: 1, lon: 2 }, text: 'Duomo', rank: 'place' }])
    expect(labels.features.map((f) => f.properties)).toEqual([{ text: 'Duomo', rank: 'place' }])
  })

  test('lines need two points, marks put the emphasised one on top', () => {
    expect(linesData([{ points: [{ lat: 1, lon: 1 }] }, { points: [{ lat: 1, lon: 1 }, { lat: 1, lon: 2 }], rank: 'major' }]).features).toHaveLength(1)
    const marks = markersData([{ id: 'b', point: { lat: 1, lon: 1 }, label: 'Book shop', emphasis: true }, { id: 'a', point: { lat: 2, lon: 2 }, label: 'Bakery' }])
    expect(marks.features.map((f) => f.properties.id)).toEqual(['a', 'b'])
  })

  test('the style is in memory: GeoJSON sources with their data, no glyphs, sprites or addresses, the colours of the look', () => {
    const style = geoMapStyle(LOOK, { point: { lat: 45, lon: 9 }, radius: 250 })
    expect(Object.keys(style)).toEqual(['version', 'sources', 'layers'])
    for (const source of Object.values(style.sources)) {
      expect(source.type).toBe('geojson')
      expect(typeof source.data).toBe('object')
    }
    expect(JSON.stringify(style)).not.toMatch(/https?:|glyphs|sprite|\{z\}/)
    const colours = new Set(JSON.stringify(geoMapLayers(LOOK)).match(/#[0-9a-f]{6}/gi))
    for (const colour of colours) expect(Object.values(LOOK)).toContain(colour)
  })
})

const CENTER: GeoPoint = { lat: 45.4642, lon: 9.19 }

describe('GeoMap at the boundary of its engine', () => {
  test('without WebGL the note takes the map’s place, the keys still ask for the pin, and credits stay readable and safe', async () => {
    const onPointChange = vi.fn()
    render(
      <GeoMap
        center={CENTER}
        zoom={15}
        onPointChange={onPointChange}
        credits={[{ label: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' }, { label: 'Local', href: 'javascript:alert(1)' }]}
      />,
    )
    await screen.findByText('The map cannot be drawn here')
    const surface = screen.getByRole('application', { name: 'Map' })
    expect(surface.closest('[data-slot="geo-map"]')?.getAttribute('data-state')).toBe('unavailable')
    expect(screen.getByRole('link', { name: '© OpenStreetMap contributors' }).getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.queryByRole('link', { name: 'Local' })).toBeNull()
    expect(screen.getByText(/Local/)).toBeTruthy()
    fireEvent.keyDown(surface, { key: 'Enter' })
    expect(onPointChange).toHaveBeenLastCalledWith(CENTER)
  })

  test('controlled_radius_survives_zoom: zooming the view keeps the ring the app asked for and asks for no radius', async () => {
    engine.mode = 'fake'
    const onRadiusChange = vi.fn()
    for (const lat of [0, 60]) {
      for (const metres of [100, 1000]) {
        engine.maps = []
        const pin = { lat, lon: 12.5 }
        const view = (zoom: number) => <GeoMap center={pin} zoom={zoom} point={pin} radius={metres} onPointChange={() => {}} onRadiusChange={onRadiusChange} />
        const { rerender, unmount } = render(view(15))
        await vi.waitFor(() => expect(engine.maps).toHaveLength(1))
        const map = engine.maps[0]!
        await act(async () => map.fire('load'))
        expect(lastData(map, GEO_SOURCES.ring)).toEqual(ringData(pin, metres))
        for (const zoom of [12, 17]) {
          rerender(view(zoom))
          expect(map.view.zoom).toBe(zoom)
          const ring = lastData(map, GEO_SOURCES.ring) as ReturnType<typeof ringData>
          expect(ring).toEqual(ringData(pin, metres))
          for (const [lon, vertexLat] of (ring.features[0]!.geometry.coordinates as number[][][])[0]!) {
            expect(Math.abs(geoDistance(pin, { lat: vertexLat!, lon: lon! }) - metres)).toBeLessThan(1e-3)
          }
        }
        unmount()
      }
    }
    expect(onRadiusChange).not.toHaveBeenCalled()
  })

  test('the map is made with the motion of the `graph` movement: Minimal or its switch off keep the names and the pans still', async () => {
    engine.mode = 'fake'
    systemAllowsMotion()
    const made = async (settings: Parameters<typeof applyMotionSettings>[0]) => {
      engine.maps = []
      applyMotionSettings({ ...DEFAULT_MOTION_SETTINGS, ...settings })
      const { unmount } = render(
        <MotionProvider animated>
          <GeoMap center={CENTER} zoom={15} />
        </MotionProvider>,
      )
      await vi.waitFor(() => expect(engine.maps.filter((map) => !map.removed)).toHaveLength(1))
      const { options } = engine.maps.find((map) => !map.removed)!
      unmount()
      return options
    }
    const calm = await made({ preset: 'calm' })
    expect(calm.reduceMotion).toBe(false)
    expect(calm.fadeDuration).toBeGreaterThan(0)
    for (const settings of [{ preset: 'quiet' as const }, { preset: 'calm' as const, off: ['graph' as const] }]) {
      const still = await made(settings)
      expect(still.reduceMotion).toBe(true)
      expect(still.fadeDuration).toBe(0)
    }
  })

  test('the map made again when its motion changes takes the old one away and leaves one live map', async () => {
    engine.mode = 'fake'
    systemAllowsMotion()
    const { rerender, unmount } = render(<GeoMap center={CENTER} zoom={15} animated />)
    await vi.waitFor(() => expect(engine.maps).toHaveLength(1))
    const first = engine.maps[0]!
    expect(first.options.reduceMotion).toBe(false)
    rerender(<GeoMap center={CENTER} zoom={15} animated={false} />)
    await vi.waitFor(() => expect(engine.maps).toHaveLength(2))
    expect(first.removed).toBe(true)
    expect(engine.maps.filter((map) => !map.removed)).toHaveLength(1)
    expect(engine.maps[1]!.options.reduceMotion).toBe(true)
    expect(document.querySelectorAll('canvas')).toHaveLength(1)
    unmount()
    expect(engine.maps.every((map) => map.removed)).toBe(true)
  })

  test('a drag of the pin ends wherever it is let go, a cancelled one asks for nothing, and the pin is drawn back from the props', async () => {
    engine.mode = 'fake'
    const onPointChange = vi.fn()
    render(<GeoMap center={CENTER} zoom={15} point={CENTER} radius={250} onPointChange={onPointChange} />)
    await vi.waitFor(() => expect(engine.maps).toHaveLength(1))
    const map = engine.maps[0]!
    await act(async () => map.fire('load'))
    const pinned = pinData(CENTER)
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)

    // Taken with the mouse and moved: drawn where it goes.
    act(() => map.fire('mousedown', pointer('mousedown', CENTER.lat, CENTER.lon)))
    act(() => map.fire('mousemove', pointer('mousemove', 45.47, 9.2)))
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinData({ lat: 45.47, lon: 9.2 }))
    // Let go outside the map: the page hears it, the point is asked for, and the app (which keeps its own) draws its pin back.
    act(() => void document.dispatchEvent(new Event('mouseup')))
    expect(onPointChange).toHaveBeenCalledTimes(1)
    expect(onPointChange).toHaveBeenLastCalledWith({ lat: 45.47, lon: 9.2 })
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)
    expect(lastData(map, GEO_SOURCES.ring)).toEqual(ringData(CENTER, 250))
    // The drag is over: hovering the map moves nothing, and a later release asks for nothing.
    act(() => map.fire('mousemove', pointer('mousemove', 45.48, 9.21)))
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)
    act(() => void document.dispatchEvent(new Event('mouseup')))
    expect(onPointChange).toHaveBeenCalledTimes(1)

    // A button other than the main one does not take the pin.
    act(() => map.fire('mousedown', { ...pointer('mousedown', CENTER.lat, CENTER.lon), originalEvent: { button: 2 } }))
    act(() => map.fire('mousemove', pointer('mousemove', 45.47, 9.2)))
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)

    // Taken with a finger and cancelled by the system: nothing is asked for and the pin goes back.
    act(() => map.fire('touchstart', pointer('touchstart', CENTER.lat, CENTER.lon)))
    act(() => map.fire('touchmove', pointer('touchmove', 45.47, 9.2)))
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinData({ lat: 45.47, lon: 9.2 }))
    act(() => void document.dispatchEvent(new Event('touchcancel')))
    expect(onPointChange).toHaveBeenCalledTimes(1)
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)
    act(() => map.fire('touchmove', pointer('touchmove', 45.48, 9.21)))
    expect(lastData(map, GEO_SOURCES.pin)).toEqual(pinned)
  })

  test('StrictMode leaves one live map, with a canvas that is no tab stop, and unmounting takes it away', async () => {
    engine.mode = 'fake'
    const { unmount } = render(
      <React.StrictMode>
        <GeoMap center={CENTER} zoom={15} />
      </React.StrictMode>,
    )
    await vi.waitFor(() => expect(engine.maps.length).toBeGreaterThan(0))
    const live = engine.maps.filter((map) => !map.removed)
    expect(live).toHaveLength(1)
    // The canvas is not a tab stop of its own: the surface is.
    expect(document.querySelector('canvas')?.hasAttribute('tabindex')).toBe(false)
    unmount()
    expect(engine.maps.every((map) => map.removed)).toBe(true)
  })

  test('a pan of the person is reported, never put back, and moves neither the pin nor the focus', async () => {
    engine.mode = 'fake'
    const onPointChange = vi.fn()
    const onViewportChange = vi.fn()
    const view = (props: { center: GeoPoint }) => <GeoMap center={props.center} zoom={15} point={CENTER} onPointChange={onPointChange} onViewportChange={onViewportChange} />
    const { rerender } = render(view({ center: CENTER }))
    await vi.waitFor(() => expect(engine.maps).toHaveLength(1))
    const map = engine.maps[0]!
    await act(async () => map.fire('load'))
    const surface = screen.getByRole('application')
    surface.focus()
    // The person drags the map: the engine moves its own view and says so.
    map.view = { ...map.view, lat: 45.47, lng: 9.2 }
    act(() => map.fire('moveend'))
    const [bounds, zoom, centre] = onViewportChange.mock.lastCall!
    expect([bounds.west, bounds.south, bounds.east, bounds.north].map((n: number) => Math.round(n * 100) / 100)).toEqual([9.19, 45.46, 9.21, 45.48])
    expect(zoom).toBe(15)
    expect(centre).toEqual({ lat: 45.47, lon: 9.2 })
    // The app draws again with the centre it had: the view is not put back.
    rerender(view({ center: { ...CENTER } }))
    expect(map.jumps).toEqual([])
    expect(onPointChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(surface)
    // The app moves the centre: with motion off the view jumps there at once.
    rerender(view({ center: { lat: 45.5, lon: 9.3 } }))
    expect(map.jumps).toEqual([{ center: [9.3, 45.5], zoom: 15 }])
    expect(map.eases).toEqual([])
  })
})
