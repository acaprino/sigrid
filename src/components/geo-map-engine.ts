// The map engine of `GeoMap`, MapLibre GL JS, loaded when the first map is drawn and only where it can draw: a page
// without WebGL 2 (MapLibre 6 needs it) never downloads it. MapLibre is the app's to install (an optional peer
// dependency, see THIRD_PARTY.md). Its worker is the package's own file, handed to MapLibre with `setWorkerUrl`: the
// app's bundler (Vite's `?worker&url`, as MapLibre's documentation has it) gives it an address of the app's own origin,
// so the map needs no worker made from a Blob and no `eval`, and a strict Content Security Policy (`worker-src 'self'`) holds.
// MapLibre's own stylesheet (the canvas's place in its box, the cursors of its gestures) is put in the page by the
// part, as the terminal does with xterm's: the app imports no CSS for it.
import type * as MapLibre from 'maplibre-gl'
import { ensureStyle } from '../internal/look'

/** MapLibre's module, as `GeoMap` uses it. */
export type GeoMapEngine = Pick<typeof MapLibre, 'Map' | 'setWorkerUrl'>

let engine: Promise<{ lib: GeoMapEngine; css: string }> | null = null

/** Whether the page can draw with WebGL 2: a context is asked for on a canvas of its own, then given back at once. */
export function hasWebGL2(doc: Document): boolean {
  try {
    const canvas = doc.createElement('canvas')
    const gl = canvas.getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/**
 * MapLibre, ready to draw in `doc`, or null when the page cannot draw (no WebGL 2): the library is loaded once, when the
 * first map asks for it, and a load that failed (the network) is tried again by the next map.
 */
export async function openGeoMapEngine(doc: Document): Promise<GeoMapEngine | null> {
  if (!hasWebGL2(doc)) return null
  engine ??= Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('maplibre-gl/dist/maplibre-gl.css?inline'),
  ]).then(
    ([lib, worker, css]) => {
      lib.setWorkerUrl(worker.default)
      return { lib, css: css.default }
    },
    (error: unknown) => {
      engine = null
      throw error
    },
  )
  const { lib, css } = await engine
  ensureStyle(doc, 'sigrid-maplibre', css)
  return lib
}
