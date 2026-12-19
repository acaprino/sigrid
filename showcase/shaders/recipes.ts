// Named looks use the public shaders/react props. The preview and upstream React exporter share this tree.
import type { ComponentProps } from 'react'
import portrait from './portrait.jpg'
import glass from './library/glass.webp'
import plasma from './library/plasma.webp'
import nebula from './library/nebula.webp'
import leak from './library/leak.webp'
import pixels from './library/pixels.webp'
import ascii from './library/ascii.webp'
import dither from './library/dither.webp'
import halftone from './library/halftone.webp'

type Components = typeof import('./library-artwork').components
type LayerName = keyof Components
export type Layer = { type: LayerName; props: Record<string, unknown>; children?: Layer[] }
function layer<K extends LayerName>(type: K, props: ComponentProps<Components[K]>, child?: Layer): Layer {
  return { type, props: { ...props }, children: child ? [child] : undefined }
}

type Dial = readonly [label: string, initial: number, min: number, max: number, step: number]
type Values = Record<string, number>
export type Recipe = {
  id: string
  name: string
  poster: string
  study?: string
  sample?: string
  frame?: string
  controls: Record<string, Dial>
  compose: (values: Values, speed: number, url: string) => Layer
}
const grain: Dial = ['Grain', 0.04, 0, 0.6, 0.01]
const contrast: Dial = ['Contrast', 0.1, -0.5, 0.5, 0.01]
const brightness: Dial = ['Brightness', 0, -0.5, 0.5, 0.01]
const film = (strength: number, child: Layer) => layer('FilmGrain', { strength, bias: 0.5 }, child)
function image(url: string, v: Values) {
  const texture = layer('ImageTexture', { url, objectFit: 'cover' })
  return v.contrast || v.brightness
    ? layer('BrightnessContrast', { contrast: v.contrast, brightness: v.brightness }, texture)
    : texture
}

export const backgrounds: Recipe[] = [
  {
    id: 'glass', name: 'Fluted glass', poster: glass, study: 'shader-fluted-glass',
    controls: {
      frequency: ['Flutes', 18, 4, 60, 1], refraction: ['Refraction', 3.2, 0, 4, 0.05],
      highlight: ['Highlights', 0.62, 0, 2, 0.01], angle: ['Angle', 0, -90, 90, 1], grain,
    },
    compose: (v, speed) => film(v.grain!, layer('FlutedGlass', {
      frequency: v.frequency, refraction: v.refraction, highlight: v.highlight, angle: v.angle, shape: 'rounded', softness: 0.27, highlightColor: '#ffac50',
    }, layer('WaveDistortion', { speed, strength: 0.13, frequency: 1.2, angle: -22 },
      layer('RadialGradient', {
        center: { x: 0.56, y: 0.49 }, radius: 0.72, aspect: 0.66, colorSpace: 'oklab',
        stops: [
          { position: 0, color: '#ffc254' }, { position: 0.31, color: '#ff4808' },
          { position: 0.54, color: '#441017' }, { position: 0.68, color: '#ff5210' },
          { position: 0.86, color: '#12080b' }, { position: 1, color: '#090605' },
        ],
      })))),
  },
  {
    id: 'nebula', name: 'Nebula', poster: nebula, study: 'shader-nebula',
    controls: {
      density: ['Density', 1.1, 0.2, 2, 0.05], dust: ['Dust', 0.4, 0, 1, 0.01],
      gasScale: ['Cloud scale', 0.58, 0.1, 1, 0.01], stars: ['Stars', 0.13, 0, 1, 0.01], grain,
    },
    compose: (v, speed) => film(v.grain!, layer('Nebula', {
      center: { x: 0.53, y: 0.84 }, scale: 1.65, coreColor: '#ffdeea', gasColor: '#c085da', veilColor: '#5045a6', speed: speed * 0.3,
      density: v.density, dust: v.dust, gasScale: v.gasScale, stars: v.stars,
    })),
  },
  {
    id: 'leak', name: 'Light leaks', poster: leak, study: 'shader-light-leaks',
    controls: {
      intensity: ['Intensity', 0.27, 0, 1, 0.01], spread: ['Spread', 0.5, 0, 1, 0.01],
      streaks: ['Streaks', 0.7, 0, 1, 0.01], x: ['Light position', 0.74, 0, 1, 0.01], grain,
    },
    compose: (v, speed) => film(v.grain!, layer('LightLeak', {
      position: { x: v.x!, y: 0.22 }, intensity: v.intensity, spread: v.spread, streaks: v.streaks, speed,
    }, layer('SolidColor', { color: '#160e20' }))),
  },
  {
    id: 'plasma', name: 'Blue plasma', poster: plasma, study: 'shader-blue-plasma',
    controls: {
      density: ['Density', 2, 0.5, 5, 0.05], warp: ['Warp', 0.45, 0, 1, 0.01],
      intensity: ['Intensity', 1.6, 0.1, 3, 0.05], balance: ['Balance', 52, 0, 100, 1], grain,
    },
    compose: (v, speed) => film(v.grain!, layer('Plasma', {
      colorA: '#8fdcff', colorB: '#090942', speed, density: v.density, warp: v.warp, intensity: v.intensity, balance: v.balance,
    })),
  },
]

// A still keeps the exact composition of any original study, even when the library has no equivalent.
export function studyFrame(study: string, name: string, poster: string): Recipe {
  return {
    id: 'frame-' + study.slice('shader-'.length), name: name + ' frame', poster, study, frame: study + '.webp',
    controls: {
      strength: ['Wave strength', 0, 0, 0.4, 0.01], frequency: ['Waves', 2, 1, 8, 1],
      angle: ['Angle', 0, -90, 90, 1], contrast: ['Contrast', 0, -0.5, 0.5, 0.01], brightness,
    },
    compose: (v, speed, url) => {
      const source = image(url, v)
      return v.strength ? layer('WaveDistortion', {
        strength: v.strength, frequency: v.frequency, angle: v.angle, edges: 'mirror', speed,
      }, source) : source
    },
  }
}

export const effects: Recipe[] = [
  {
    id: 'pixels', name: 'Pixel art', poster: pixels, sample: portrait,
    controls: {
      scale: ['Cells across', 112, 16, 320, 1], levels: ['Colour levels', 7, 2, 32, 1],
      gap: ['Gap', 0, 0, 0.65, 0.01], contrast, brightness,
    },
    compose: (v, _, url) => layer('Pixelate', { scale: v.scale, gap: v.gap },
      layer('Posterize', { intensity: v.levels }, image(url, v))),
  },
  {
    id: 'ascii', name: 'ASCII', poster: ascii, sample: portrait,
    controls: {
      size: ['Cell size', 14, 8, 64, 1], gamma: ['Gamma', 0.8, 0.1, 2, 0.05],
      spacing: ['Character size', 1, 0.25, 1, 0.01], contrast, brightness,
    },
    compose: (v, _, url) => layer('Ascii', {
      cellSize: v.size, gamma: v.gamma, spacing: v.spacing, fontFamily: 'monospace',
    }, image(url, v)),
  },
  {
    id: 'dither', name: 'Dither', poster: dither, sample: portrait,
    controls: {
      pixelSize: ['Pixel size', 3, 1, 20, 1], threshold: ['Threshold', 0.48, 0, 1, 0.01],
      spread: ['Spread', 0.9, 0, 1, 0.01], contrast, brightness,
    },
    compose: (v, _, url) => layer('Dither', {
      pattern: 'bayer' + (v.matrix ?? 2), pixelSize: v.pixelSize, threshold: v.threshold, spread: v.spread,
      colorA: '#111127', colorB: '#ffc89c',
    }, image(url, v)),
  },
  {
    id: 'halftone', name: 'Halftone', poster: halftone, sample: portrait,
    controls: {
      frequency: ['Dot frequency', 95, 20, 220, 1], angle: ['Angle', 45, 0, 180, 1], contrast, brightness,
    },
    compose: (v, _, url) => layer('Halftone', {
      frequency: v.frequency, angle: v.angle,
    }, image(url, v)),
  },
]

// The glyphs and classic halftone dots have transparent gaps. Give them the same ground on every theme.
export function layersFor(recipe: Recipe, values: Values, speed: number, url: string) {
  const look = recipe.compose(values, speed, url)
  if (recipe.id === 'nebula') return [layer('SolidColor', { color: '#07030e' }), look]
  return look.type === 'Ascii' || look.type === 'Halftone' ? [layer('SolidColor', { color: '#100e1a' }), look] : [look]
}

export const recipeId = (recipe: Recipe) => 'shader-library-' + recipe.id
export const findRecipe = (id: string) => backgrounds.find((r) => recipeId(r) === id) ?? effects.find((r) => recipeId(r) === id)
export const defaultsFor = (recipe: Recipe): Values =>
  Object.fromEntries(Object.entries(recipe.controls).map(([key, [, initial]]) => [key, initial]))
