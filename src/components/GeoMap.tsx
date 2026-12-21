// A geographic map the app controls: a centre and a zoom, a pin and a radius in metres around it, marks, and the
// streets and names of the ground that the app supplies as data. It draws with MapLibre GL JS (its own entry of the
// package, `./geo-map`; MapLibre is an optional peer the app installs, loaded when the first map is drawn, see
// `geo-map-engine.ts`) and fetches nothing itself: no tile server, no glyphs, no sprites, every source in memory.
// - Controlled. `center`, `zoom`, `point` and `radius` are the app's. The part reports what the person asks for and
//   changes nothing by itself: `onPointChange` (a click on the map, the pin dragged, the arrow keys, «Pin at the
//   centre»), `onRadiusChange` (the radius slider) and `onViewportChange` (the bounds, the zoom and the centre after every
//   move of the view, the person's or the app's; an app that keeps the view gives them back as `center` and `zoom`).
//   The view follows `center` and `zoom` when they change; a pan or a zoom of the person moves the view and is
//   reported, and never puts it back, moves the pin or chooses a mark (a press on the map gives it the focus, as on any
//   control).
// - The radius is drawn on the ground: a ring of points that many metres from the pin on the sphere
//   (`geo-map-geometry.ts`), which the engine projects, so 100 m is 100 m at every latitude and every zoom.
// - Without a pointer. The map is one tab stop (role `application`, described by the line of keys under it). Where the
//   pin can move (`onPointChange`, not `readOnly`) the arrows move it by a step of the view (16px of ground, Shift
//   64px), placing it at the centre first, and Enter or Space puts it at the centre; where it cannot the arrows move
//   the view. Plus and minus zoom. The coordinates of the pin are written under the map as text, and said when they
//   change; the radius has a slider; the marks are listed by name. All of it works without the map: a device without
//   WebGL 2 shows a note in its place, and keeps the keys, the coordinates, the radius, the list and the credits.
// - Credits: the sources of the data are written under the map (`credits`), with a link to each licence or page.
// - The names of the app are drawn as text by the engine and written as text by React: never as markup.
// - Motion. A change of the view the app asks for glides with the `graph` movement, for its time at the pace in use; with
//   the movement off (its switch, or the Minimal preset), motion off, or reduced by the system, the view jumps, the names
//   do not fade in and a pan stops where the finger leaves it. MapLibre keeps that last choice for the whole page (its
//   `reduceMotion` is global): the map made last decides the inertia of every map on the page.
// - The colours are the page's tokens (the ground, the lines, the ink, the accent), read again when the look changes.
import * as React from 'react'
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent, MapLayerTouchEvent, MapMouseEvent, StyleSpecification } from 'maplibre-gl'
import { Icon } from '../icons'
import { readColor, readText, watchLook, type Hex } from '../internal/look'
import { moveMs, useMotionAllowed, useMotionSettings } from '../internal/motion'
import { movementPlays } from '../internal/motion-registry'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Text } from '../primitives/layout'
import { Slider } from '../primitives/slider'
import { themeTokens } from '../theme-engine'
import { BASE_THEME } from '../themes'
import { useLocale, useWords } from '../words'
import { Disclosure } from './disclosure'
import { geoMapPaint, geoMapStyle, GEO_PIN_HIT_LAYER, GEO_SOURCES, labelsData, linesData, markersData, pinData, ringData, safeMapText, type GeoLabel, type GeoLine, type GeoMapData, type GeoMapLook, type GeoMarker } from './geo-map-data'
import { openGeoMapEngine } from './geo-map-engine'
import { geoDistance, geoOffset, inBounds, isGeoPoint, metresPerPixel, panCenter, viewBounds, type GeoBounds, type GeoPoint } from './geo-map-geometry'
import { Note } from './note'

// The engine types each paint and layout name and value; the look's come from geoMapPaint, which writes only valid ones.
type PaintName = Parameters<MapLibreMap['setPaintProperty']>[1]
type LayoutName = Parameters<MapLibreMap['setLayoutProperty']>[1]
type PaintValue = Parameters<MapLibreMap['setPaintProperty']>[2]
type LayoutValue = Parameters<MapLibreMap['setLayoutProperty']>[2]

/** A source of the map's data, credited under it: its name and, when it has one, the address of its licence or page. */
export type GeoMapCredit = {
  readonly label: string
  /** An `http` or `https` address; anything else is written as plain text. */
  readonly href?: string | undefined
}

export type GeoMapProps = {
  /** The centre of the view. The view moves when it changes. */
  center: GeoPoint
  /** The zoom of the view (0 the whole world, 18 a street). The view moves when it changes. */
  zoom: number
  /** The pin, or none. */
  point?: GeoPoint | null | undefined
  /** The radius around the pin, in metres; drawn on the ground. */
  radius?: number | null | undefined
  /** The ends of the radius slider and its step, in metres. Default 100 to 10,000 by 50. */
  radiusMin?: number | undefined
  radiusMax?: number | undefined
  radiusStep?: number | undefined
  /** Marks of the app: results, saved places. Listed by name under the map. */
  markers?: readonly GeoMarker[] | undefined
  /** Streets and paths of the ground, as the app has them for the area in view. */
  lines?: readonly GeoLine[] | undefined
  /** Names of the ground (towns, streets, places) at their points. */
  labels?: readonly GeoLabel[] | undefined
  /** The sources of the data, written under the map. Data of OpenStreetMap must credit it. */
  credits?: readonly GeoMapCredit[] | undefined
  /** The name of the map for screen readers. Default: the toolkit's word («Map»). */
  label?: string | undefined
  /** The pin cannot be moved (a preview): the arrows move the view. */
  readOnly?: boolean | undefined
  /** The person asks for the pin to be here. */
  onPointChange?: ((point: GeoPoint) => void) | undefined
  /** The person asks for this radius, in metres. Without it the radius is written, not offered. */
  onRadiusChange?: ((metres: number) => void) | undefined
  /**
   * The view moved (by the person or the app): what it shows, its zoom and its centre. An app that keeps the view gives
   * `center` and `zoom` back as they came; one that does not keeps its own, and the person's view stays where it is.
   */
  onViewportChange?: ((bounds: GeoBounds, zoom: number, center: GeoPoint) => void) | undefined
  /** The zoom the view stays within. Default 2 to 19. */
  minZoom?: number | undefined
  maxZoom?: number | undefined
  /** The height of the map: `sm` 192px, `md` 288px (the default), `lg` 384px. */
  size?: 'sm' | 'md' | 'lg' | undefined
  /** A line the app writes under the map about its data («Zoom in for streets», «No data for this area»). */
  notice?: React.ReactNode
  /** Glides of the view follow the `graph` movement. Absent: as `MotionProvider` says. */
  animated?: boolean | undefined
  className?: string | undefined
}

const HEIGHT = { sm: 'h-48', md: 'h-72', lg: 'h-96' } as const
/** The step of the arrow keys, in CSS pixels of ground, and with Shift. */
const STEP_PX = 16
const LONG_STEP_PX = 64
/** Closer than this, two centres are the same (about a centimetre). */
const SAME_DEGREES = 1e-7

const BASELINE = themeTokens(BASE_THEME, 'light').colors

/** The look of the map read where `el` is: the page's tokens and its fonts. */
function readLook(el: Element): GeoMapLook {
  const token = (name: keyof typeof BASELINE) => readColor(el, `--color-${name}`, BASELINE[name] as Hex)
  const fonts = readText(el, '--font-sans', 'sans-serif')
    .split(',')
    .map((name) => name.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
  return {
    ground: token('paper-2'),
    street: token('line'),
    majorStreet: token('ink-mute'),
    label: token('ink-soft'),
    halo: token('paper-2'),
    marker: token('ink-soft'),
    markerEmphasis: token('accent'),
    markerEdge: token('paper'),
    accent: token('accent'),
    fonts: fonts.length ? fonts : ['sans-serif'],
  }
}

/** An address that may be followed: `http` and `https` only. */
function safeHref(href: string | undefined): string | null {
  if (!href) return null
  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const boundsOf = (map: MapLibreMap): GeoBounds => {
  const b = map.getBounds()
  return { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() }
}
/** The centre of the map's view, its longitude within -180 to 180. */
const centreOf = (map: MapLibreMap): GeoPoint => {
  const at = map.getCenter()
  return { lat: at.lat, lon: at.wrap().lng }
}

/** Writes the app's data into the sources of a map that has loaded its style. */
function syncData(map: MapLibreMap, data: GeoMapData) {
  const set = (id: string, value: unknown) => (map.getSource(id) as GeoJSONSource | undefined)?.setData(value as never)
  set(GEO_SOURCES.lines, linesData(data.lines))
  set(GEO_SOURCES.labels, labelsData(data.labels))
  set(GEO_SOURCES.markers, markersData(data.markers))
  set(GEO_SOURCES.ring, ringData(data.point, data.radius))
  set(GEO_SOURCES.pin, pinData(data.point))
}

/** A geographic map the app controls, with a pin, a radius in metres and its marks, usable with the keys alone. */
function GeoMap({
  center,
  zoom,
  point = null,
  radius = null,
  radiusMin = 100,
  radiusMax = 10_000,
  radiusStep = 50,
  markers,
  lines,
  labels,
  credits,
  label,
  readOnly = false,
  onPointChange,
  onRadiusChange,
  onViewportChange,
  minZoom = 2,
  maxZoom = 19,
  size = 'md',
  notice,
  animated,
  className,
}: GeoMapProps) {
  const words = useWords().geoMap
  const locale = useLocale()
  const uid = React.useId()
  const hintId = `${uid}-hint`
  const surface = React.useRef<HTMLDivElement>(null)
  const canvasHost = React.useRef<HTMLDivElement>(null)
  const mapRef = React.useRef<MapLibreMap | null>(null)
  // `loading` until the engine has drawn, `ready`, or `unavailable` (no WebGL 2, or the engine did not load).
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'unavailable'>('loading')
  // A new number for each map the engine finishes drawing: what the effects below wait for.
  const [generation, setGeneration] = React.useState(0)
  // A new number each time a drag of the pin ends: the sources are written again from the props the app has then.
  const [dragEnds, setDragEnds] = React.useState(0)

  const motionSettings = useMotionSettings()
  const moves = useMotionAllowed(animated)
  // The map moves by itself only where the `graph` movement plays: its switch and the preset count, not only motion.
  const glides = moves && movementPlays('graph', motionSettings)
  const glide = glides ? moveMs('graph') : 0
  const editable = onPointChange !== undefined && !readOnly
  const validPoint = point && isGeoPoint(point) ? point : null
  const validCenter = isGeoPoint(center) ? center : { lat: 0, lon: 0 }
  const lowZoom = Math.min(minZoom, maxZoom)
  const highZoom = Math.max(minZoom, maxZoom)
  const viewZoom = clamp(Number.isFinite(zoom) ? zoom : lowZoom, lowZoom, highZoom)

  // What the map's own listeners read: the props as they are now, never as they were when the map was made.
  const latest = React.useRef({ center: validCenter, zoom: viewZoom, point: validPoint, radius, markers, lines, labels, editable, onPointChange, onViewportChange, glide })
  React.useLayoutEffect(() => {
    latest.current = { center: validCenter, zoom: viewZoom, point: validPoint, radius, markers, lines, labels, editable, onPointChange, onViewportChange, glide }
  })

  // The map: made once, and again only when the `graph` movement starts or stops playing (MapLibre reads its motion when
  // the map is made; the fade of the names takes the movement's time at the pace of that moment).
  React.useEffect(() => {
    const host = canvasHost.current
    if (!host) return
    const doc = host.ownerDocument
    let live = true
    let map: MapLibreMap | null = null
    let stopWatching = () => {}
    let stopDrag = () => {}
    openGeoMapEngine(doc).then(
      (lib) => {
        if (!live) return
        if (!lib) {
          setStatus('unavailable')
          return
        }
        const now = latest.current
        try {
          map = new lib.Map({
            container: host,
            style: geoMapStyle(readLook(host), now) as StyleSpecification,
            center: [now.center.lon, now.center.lat],
            zoom: now.zoom,
            minZoom: lowZoom,
            maxZoom: highZoom,
            attributionControl: false,
            maplibreLogo: false,
            keyboard: false,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            boxZoom: false,
            reduceMotion: !glides,
            fadeDuration: glides ? latest.current.glide : 0,
          })
        } catch {
          // MapLibre could not get a context after all (the GPU refused it).
          setStatus('unavailable')
          return
        }
        const m = map
        m.touchZoomRotate.disableRotation()
        // The canvas is drawn for the eyes: the surface around it is the tab stop and carries the name and the keys,
        // so a press on the canvas gives the focus to the surface, and screen readers read the text alternatives.
        const canvas = m.getCanvas()
        canvas.removeAttribute('tabindex')
        canvas.removeAttribute('role')
        canvas.removeAttribute('aria-label')
        canvas.setAttribute('aria-hidden', 'true')

        // Errors of the engine (a feature it cannot draw) leave the map as it is; nothing of the app's data is logged.
        m.on('error', () => {})
        m.on('moveend', () => latest.current.onViewportChange?.(boundsOf(m), m.getZoom(), centreOf(m)))

        // A click (a press that did not move the map) asks for the pin there.
        m.on('click', (event: MapMouseEvent) => {
          if (!latest.current.editable) return
          latest.current.onPointChange?.({ lat: event.lngLat.lat, lon: event.lngLat.wrap().lng })
        })

        // The pin taken with the mouse or a finger and moved: drawn where it goes, asked for where it is let go. The drag
        // ends wherever it is let go, on the map or anywhere in the page (the map hears only a release over itself); a
        // touch the system cancels, or the window losing the focus, ends it without asking for anything. Then the pin is
        // drawn again from the props: an accepted point arrives with them, a refused one goes back where it was.
        const startDrag = (event: MapLayerMouseEvent | MapLayerTouchEvent) => {
          if (!latest.current.editable) return
          if ('points' in event && event.points.length !== 1) return
          const touch = event.type === 'touchstart'
          if (!touch && (event.originalEvent as MouseEvent).button !== 0) return
          event.preventDefault()
          stopDrag()
          let at: GeoPoint | null = null
          const move = (e: MapMouseEvent | MapLayerTouchEvent) => {
            at = { lat: e.lngLat.lat, lon: e.lngLat.wrap().lng }
            ;(m.getSource(GEO_SOURCES.pin) as GeoJSONSource | undefined)?.setData(pinData(at) as never)
            ;(m.getSource(GEO_SOURCES.ring) as GeoJSONSource | undefined)?.setData(ringData(at, latest.current.radius) as never)
          }
          const win = doc.defaultView
          const end = touch ? 'touchend' : 'mouseup'
          const finish = (ask: boolean) => {
            stopDrag()
            if (ask && at) latest.current.onPointChange?.(at)
            setDragEnds((n) => n + 1)
          }
          const release = () => finish(true)
          const cancel = () => finish(false)
          m.on(touch ? 'touchmove' : 'mousemove', move as never)
          doc.addEventListener(end, release, true)
          doc.addEventListener('touchcancel', cancel, true)
          win?.addEventListener('blur', cancel)
          stopDrag = () => {
            m.off(touch ? 'touchmove' : 'mousemove', move as never)
            doc.removeEventListener(end, release, true)
            doc.removeEventListener('touchcancel', cancel, true)
            win?.removeEventListener('blur', cancel)
            stopDrag = () => {}
          }
        }
        m.on('mousedown', GEO_PIN_HIT_LAYER, startDrag)
        m.on('touchstart', GEO_PIN_HIT_LAYER, startDrag)

        m.on('load', () => {
          if (!live) return
          mapRef.current = m
          syncData(m, latest.current)
          setStatus('ready')
          setGeneration((n) => n + 1)
          latest.current.onViewportChange?.(boundsOf(m), m.getZoom(), centreOf(m))
        })

        // The page's look changed (a theme, a scheme): the colours and the fonts are read again.
        stopWatching = watchLook(doc, () => {
          if (!m.isStyleLoaded()) return
          for (const { layer, paint, layout } of geoMapPaint(readLook(host))) {
            for (const [name, value] of Object.entries(paint)) m.setPaintProperty(layer, name as PaintName, value as PaintValue)
            for (const [name, value] of Object.entries(layout ?? {})) m.setLayoutProperty(layer, name as LayoutName, value as LayoutValue)
          }
        })
      },
      () => {
        // The engine did not load (it is not installed, the network failed): the text alternatives stay.
        if (live) setStatus('unavailable')
      },
    )
    return () => {
      live = false
      stopDrag()
      stopWatching()
      if (mapRef.current === map) mapRef.current = null
      map?.remove()
    }
    // The bounds of the zoom are set below; the rest is read through `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glides])

  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return
    map.setMinZoom(lowZoom)
    map.setMaxZoom(highZoom)
  }, [lowZoom, highZoom, generation])

  // The data of the app, written into the map's sources as it changes, and again when a drag of the pin ends.
  React.useEffect(() => {
    const map = mapRef.current
    if (map) syncData(map, { point: validPoint, radius, markers, lines, labels })
    // The pin is followed by its coordinates, not by the object the app passes each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validPoint?.lat, validPoint?.lon, radius, markers, lines, labels, generation, dragEnds])

  // The view follows the app's centre and zoom when they change, and only then.
  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const at = centreOf(map)
    if (Math.abs(at.lat - validCenter.lat) < SAME_DEGREES && Math.abs(at.lon - validCenter.lon) < SAME_DEGREES && Math.abs(map.getZoom() - viewZoom) < 1e-6) return
    const target = { center: [validCenter.lon, validCenter.lat] as [number, number], zoom: viewZoom }
    if (latest.current.glide > 0) map.easeTo({ ...target, duration: latest.current.glide })
    else map.jumpTo(target)
    // The centre is followed by its coordinates, not by the object the app passes each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validCenter.lat, validCenter.lon, viewZoom, generation])

  /** The centre and the zoom the person sees: the map's, or the app's while there is no map. */
  const seen = () => {
    const map = mapRef.current
    if (!map) return { center: validCenter, zoom: viewZoom }
    return { center: centreOf(map), zoom: map.getZoom() }
  }

  /** Reports a view the person asked for while there is no map to move (it cannot draw): what it would show. */
  const reportWithoutMap = (next: GeoPoint, nextZoom: number) => {
    const box = surface.current
    onViewportChange?.(viewBounds(next, nextZoom, box?.clientWidth ?? 0, box?.clientHeight ?? 0), nextZoom, next)
  }

  const zoomBy = (delta: number) => {
    const map = mapRef.current
    const { center: at, zoom: z } = seen()
    const next = clamp(Math.round(z) + delta, lowZoom, highZoom)
    if (map) {
      if (glide > 0) map.easeTo({ zoom: next, duration: glide })
      else map.jumpTo({ zoom: next })
    } else reportWithoutMap(at, next)
  }

  const panBy = (dx: number, dy: number) => {
    const map = mapRef.current
    if (map) map.panBy([dx, dy], { duration: glide })
    else {
      const { center: at, zoom: z } = seen()
      reportWithoutMap(panCenter(at, z, dx, dy), z)
    }
  }

  const askPoint = (next: GeoPoint) => {
    onPointChange?.(next)
    // A pin moved out of sight by the keys brings the view with it.
    const map = mapRef.current
    if (map && !inBounds(next, boundsOf(map))) {
      if (glide > 0) map.easeTo({ center: [next.lon, next.lat], duration: glide })
      else map.jumpTo({ center: [next.lon, next.lat] })
    }
  }

  const pinAtCentre = () => askPoint(seen().center)

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return
    const { key } = event
    const arrow = key === 'ArrowLeft' ? [-1, 0] : key === 'ArrowRight' ? [1, 0] : key === 'ArrowUp' ? [0, -1] : key === 'ArrowDown' ? [0, 1] : null
    if (key === '+' || key === '=') zoomBy(1)
    else if (key === '-' || key === '_') zoomBy(-1)
    else if (arrow) {
      const px = event.shiftKey ? LONG_STEP_PX : STEP_PX
      if (editable) {
        if (!validPoint) pinAtCentre()
        else {
          // The map is not mirrored when the page is written from the right: east stays on the right.
          const step = metresPerPixel(validPoint.lat, seen().zoom) * px
          askPoint(geoOffset(validPoint, arrow[0]! * step, -arrow[1]! * step))
        }
      } else panBy(arrow[0]! * px * 4, arrow[1]! * px * 4)
    } else if ((key === 'Enter' || key === ' ') && editable) pinAtCentre()
    else return
    event.preventDefault()
  }

  const formats = React.useMemo(() => {
    const coordinate = new Intl.NumberFormat(locale, { minimumFractionDigits: 5, maximumFractionDigits: 5, useGrouping: false })
    const metres = new Intl.NumberFormat(locale, { style: 'unit', unit: 'meter', unitDisplay: 'short', maximumFractionDigits: 0 })
    const kilometres = new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilometer', unitDisplay: 'short', maximumFractionDigits: 1 })
    return {
      point: (p: GeoPoint) => words.point(coordinate.format(p.lat), coordinate.format(p.lon)),
      distance: (m: number) => (m >= 1000 ? kilometres.format(m / 1000) : metres.format(m)),
    }
  }, [locale, words])

  const radiusLow = Math.min(radiusMin, radiusMax)
  const radiusHigh = Math.max(radiusMin, radiusMax)
  const shownRadius = typeof radius === 'number' && Number.isFinite(radius) && radius > 0 ? radius : null
  const places = (markers ?? []).filter((marker) => isGeoPoint(marker.point))
  const sources = (credits ?? []).filter((credit) => safeMapText(credit.label))

  return (
    <div data-slot="geo-map" data-state={status} data-pin={validPoint ? '' : undefined} className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div
        ref={surface}
        role="application"
        aria-roledescription={words.roleDescription}
        aria-label={label ?? words.label}
        aria-describedby={hintId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        data-slot="geo-map-surface"
        className={cn('relative min-w-0 overflow-hidden rounded-md border border-line bg-paper-2', status === 'unavailable' ? 'p-3' : HEIGHT[size], FOCUS_RING_INSET)}
      >
        <div ref={canvasHost} data-slot="geo-map-canvas" aria-hidden="true" className={status === 'unavailable' ? 'hidden' : 'size-full'} />
        {status === 'unavailable' ? (
          <div data-slot="geo-map-unavailable">
            <Note title={words.unavailable} announce={false}>
              {words.unavailableHint}
            </Note>
          </div>
        ) : null}
      </div>
      <div id={hintId} data-slot="geo-map-hint">
        <Text as="p" variant="caption">
          {editable ? words.hintEdit : words.hintView}
        </Text>
      </div>
      <div data-slot="geo-map-controls" className="flex min-w-0 flex-wrap items-center gap-2">
        <Button variant="outline" size="icon-sm" aria-label={words.zoomOut} onClick={() => zoomBy(-1)}>
          <Icon name="zoomOut" />
        </Button>
        <Button variant="outline" size="icon-sm" aria-label={words.zoomIn} onClick={() => zoomBy(1)}>
          <Icon name="zoomIn" />
        </Button>
        {editable ? (
          <Button variant="outline" size="sm" onClick={pinAtCentre}>
            <Icon name="target" />
            {words.pinAtCentre}
          </Button>
        ) : null}
        <span role="status" data-slot="geo-map-point" className="min-w-0">
          <Text numeric variant="soft">
            {validPoint ? formats.point(validPoint) : words.noPin}
          </Text>
        </span>
      </div>
      {validPoint && onRadiusChange && !readOnly ? (
        <div data-slot="geo-map-radius" className="flex min-w-0 items-center gap-3">
          <Text variant="soft">{words.radius}</Text>
          <Slider
            className="min-w-0 flex-1"
            aria-label={words.radius}
            value={clamp(shownRadius ?? radiusLow, radiusLow, radiusHigh)}
            min={radiusLow}
            max={radiusHigh}
            step={radiusStep}
            formatValue={formats.distance}
            onValueChange={(metres) => onRadiusChange(metres)}
          />
          <span data-slot="geo-map-radius-value">
            <Text numeric>{formats.distance(clamp(shownRadius ?? radiusLow, radiusLow, radiusHigh))}</Text>
          </span>
        </div>
      ) : validPoint && shownRadius !== null ? (
        <div data-slot="geo-map-radius-value">
          <Text numeric variant="soft">
            {words.radius}: {formats.distance(shownRadius)}
          </Text>
        </div>
      ) : null}
      {notice ? (
        <div data-slot="geo-map-notice">
          <Text as="p" variant="note">
            {notice}
          </Text>
        </div>
      ) : null}
      {places.length ? (
        <Disclosure label={words.places(places.length)}>
          <ul role="list" data-slot="geo-map-places" className="flex min-w-0 flex-col gap-1">
            {places.map((marker) => (
              <li key={marker.id} className="min-w-0">
                <Text variant={marker.emphasis ? 'strong' : 'body'}>{safeMapText(marker.label) || formats.point(marker.point)}</Text>
                {validPoint ? <Text numeric variant="muted"> · {formats.distance(geoDistance(validPoint, marker.point))}</Text> : null}
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
      {sources.length ? (
        <div data-slot="geo-map-credits">
          <Text as="p" variant="caption">
            {words.credits}:{' '}
            {sources.map((credit, index) => {
              const href = safeHref(credit.href)
              const name = safeMapText(credit.label)
              return (
                <React.Fragment key={`${index}-${name}`}>
                  {index > 0 ? ', ' : null}
                  {href ? (
                    <Button asChild variant="link" size="inline">
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {name}
                      </a>
                    </Button>
                  ) : (
                    name
                  )}
                </React.Fragment>
              )
            })}
          </Text>
        </div>
      ) : null}
    </div>
  )
}

export { GeoMap }
