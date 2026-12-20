// Gallery-only assets stay out of the app entry, including the three sample photos.
import * as presets from '../../src/components/shaders/presets'
import { bluePlasma, bluePlasmaCircle, bluePlasmaWave } from '../../src/components/shaders/plasma'
import type { ShaderPreset } from '../../src/shaders'
import cross from './wings.webp'
import circle from './plasma-circle.webp'
import plasmaWave from './plasma-wave.webp'
import glass from './glass.webp'
import irisFold from './irisFold.webp'
import porcelain from './porcelain.webp'
import silkCurrent from './silkCurrent.webp'
import daybreak from './daybreak.webp'
import meduse from './meduse.webp'
import lunarGrid from './lunarGrid.webp'
import ripple from './ripple.webp'
import nebula from './nebula.webp'
import arc from './arc.webp'
import spectrum from './spectrum.webp'
import jade from './jade.webp'
import wave from './wave.webp'
import rain from './rain.webp'
import grasp from './grasp.webp'
import dusk from './dusk.webp'
import trails from './trails.webp'
import frost from './frost.webp'
import ruby from './ruby.webp'
import ember from './ember.webp'
import emberGlow from './ember-glow.webp'
import fibra from './fibra.webp'
import cinder from './cinder.webp'
import halo from './halo.webp'
import blue from './blue.webp'
import atlas from './atlas.webp'
import nodePulse from './node-pulse.webp'
import windowLight from './windowLight.webp'
import tide from './tide.webp'
import molten from './molten.webp'
import touch from './touch.webp'
import aftertouchClip from './aftertouch.mp4'
import nocturne from './nocturne.webp'
import autumn from './autumn.webp'
import leaks from './leaks.webp'
import lattice from './lattice.webp'
import silver from './silver.webp'
import pillar from './pillar.webp'
import ultraviolet from './ultraviolet.webp'
import phosphor from './phosphor.webp'
import prism from './prism.webp'
import moss from './moss.webp'
import contour from './contour.webp'
import crest from './crest.webp'
import grip from './grip.jpg'
import portrait from './portrait.jpg'
import palm from './palm.jpg'

export type Scene = {
  name: string
  preset: ShaderPreset
  exportName: string
  poster: string
  subjectPosters?: Record<string, string>
  sample?: string
  clip?: string
  id?: string
  shape?: string
}

function scene(exportName: keyof typeof presets, poster: string, sample?: string, clip?: string): Scene {
  const preset = presets[exportName]
  return { name: preset.name, preset, exportName, poster, sample, clip }
}

export const plasmaShapes = [
  { preset: bluePlasma, name: bluePlasma.name, exportName: 'bluePlasma', id: 'shader-blue-plasma', shape: 'X', poster: cross },
  { preset: bluePlasmaCircle, name: bluePlasmaCircle.name, exportName: 'bluePlasmaCircle', id: 'shader-blue-plasma-circle', shape: 'Circle', poster: circle },
  { preset: bluePlasmaWave, name: bluePlasmaWave.name, exportName: 'bluePlasmaWave', id: 'shader-blue-plasma-wave', shape: 'Wave', poster: plasmaWave },
] as const

export const webApps = [
  scene('irisFold', irisFold),
  scene('porcelain', porcelain),
  scene('silkCurrent', silkCurrent),
  scene('daybreak', daybreak),
  scene('lunarGrid', lunarGrid),
  {
    ...scene('meduse', meduse),
    subjectPosters: import.meta.glob<string>('./meduse/*.webp', { eager: true, import: 'default' }),
  },
]

export const scenes: Scene[] = [
  scene('flutedGlass', glass),
  scene('dotRipple', ripple),
  scene('nebula', nebula),
  scene('solarArc', arc),
  scene('spectrum', spectrum),
  scene('jade', jade),
  scene('dotWave', wave),
  ...webApps,
  scene('signalRain', rain),
  scene('redGrasp', grasp, grip),
  scene('dusk', dusk),
  scene('copperTrails', trails),
  scene('frostedFigure', frost, portrait),
  scene('rubyLens', ruby),
  scene('emberGlow', emberGlow),
  scene('fibra', fibra),
  scene('emberFold', ember),
  scene('cinderScreen', cinder),
  scene('amberHalo', halo),
  scene('blueHour', blue),
  scene('nightAtlas', atlas),
  scene('nodePulse', nodePulse),
  plasmaShapes[0],
  scene('windowLight', windowLight),
  scene('jadeTide', tide),
  scene('moltenGlass', molten),
  scene('aftertouch', touch, palm, aftertouchClip),
  scene('nocturne', nocturne),
  scene('autumn', autumn),
  scene('lightLeaks', leaks),
  scene('lattice', lattice),
  scene('silverLeaf', silver),
  scene('solarPillar', pillar),
  scene('ultraviolet', ultraviolet),
  scene('phosphor', phosphor),
  scene('prismBalance', prism),
  scene('reededMoss', moss),
  scene('contourDrift', contour),
  scene('tidalType', crest),
]
