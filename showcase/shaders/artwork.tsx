// One pass for a light study, or a filter sampling a fitted image. Only the local WGSL catalog supplies code.
import { useMemo } from 'react'
import { CustomShader, ImageTexture, Shader } from 'shaders/react'
import { defineShader, wgsl } from 'shaders/std'

// A named multiplier starts at 100%. Counts use their own starting value and limits.
export type Control = string | readonly [label: string, initial: number, min: number, max: number]
export type Study = {
  name: string
  controls: Record<string, Control>
  motion: Record<string, string>
  grain?: number
  paint?: string
  filter?: string
  contain?: boolean
}
export type Tuning = {
  values: Record<string, number>
  shadows: string
  highlights: string
  speed: number
  playback: 'Forward' | 'Reverse' | 'Bounce'
  path: 'Original' | 'Slide' | 'Rise' | 'Orbit' | 'Swing' | 'Pulse' | 'Spin'
  travel: number
}
export type Adjustments = { strength: number; zoom: number; panX: number; panY: number }

const lighting = `
  let seconds = select(time, 2.5 * sin(time * 0.4), fxBounce > 0.5) + fxTime;
  let t = seconds * 0.43;
  let frame = vec2f(aspect, 1.0);
  let cycle = seconds * 0.8;
  let swing = sin(cycle);
  let orbit = vec2f(swing, cos(cycle)) * fxOrbit / frame * min(1.0, aspect);
  let shiftUV = vec2f(fxPositionX, fxPositionY) + 0.12 * (orbit + swing * vec2f(fxSlide, fxRise));
  let spin = radians(fxRotation) + 0.32 * fxSwing * swing + 0.55 * fxSpin * seconds;
  let sceneScale = fxScale * (1.0 + 0.16 * fxPulse * swing);
  let p = rotate((uv - 0.5 - shiftUV) * frame, -spin) / frame / sceneScale;
  let coord = p + 0.5;
  let q = p * frame / min(1.0, aspect);
  let pixel = floor(uv * viewport);
  let px = 1.0 / (sceneScale * min(viewport.x, viewport.y));
  var grain = fxGrain;
`

// A light-only preset illuminates the photograph according to its shadows and highlights.
const relight = `
  let illumination = clamp(color, vec3f(0.0), vec3f(1.0));
  let exposed = original * (0.53 + 0.55 * illumination);
  let processed = exposed + illumination * (1.0 - exposed) * (0.85 - 0.33 * luminance);
`

const finish = `
  let axisRGB = vec3f(0.57735027);
  let turn = radians(fxHue);
  let neutral = axisRGB * dot(axisRGB, pigment);
  let hueRGB = neutral + (pigment - neutral) * cos(turn) + cross(axisRGB, pigment) * sin(turn);
  let grey = dot(hueRGB, vec3f(0.2126, 0.7152, 0.0722));
  let graded = (mix(vec3f(grey), hueRGB, fxSaturation) - 0.5) * fxContrast + 0.5;
  let filmNoise = grain * noise(pixel);
  let lo = vec3f(lowR, lowG, lowB);
  let hi = vec3f(highR, highG, highB);
  let rgb = mix(lo, hi, clamp(graded + filmNoise, vec3f(0), vec3f(1)));
`

function shader({ name, paint = '', filter = relight, controls, motion, grain = 0.037 }: Study, withPhoto: boolean) {
  const params = Object.entries({ ...controls, ...motion }).map(([key, spec]) => [key, { default: typeof spec === 'string' ? 1 : spec[1] }])
  const base = {
    name: 'Sigrid' + name.replace(/ /g, '') + (withPhoto ? 'Photo' : ''),
    animatedTime: { speed: 'speed' as const },
    props: {
      ...Object.fromEntries(params),
      fxScale: { default: 1 }, fxRotation: { default: 0 }, fxPositionX: { default: 0 }, fxPositionY: { default: 0 },
      fxHue: { default: 0 }, fxContrast: { default: 1 }, fxSaturation: { default: 1 }, fxGrain: { default: grain },
      fxTime: { default: 0 }, fxBounce: { default: 0 },
      fxSlide: { default: 0 }, fxRise: { default: 0 }, fxOrbit: { default: 0 },
      fxSwing: { default: 0 }, fxPulse: { default: 0 }, fxSpin: { default: 0 },
      lowR: { default: 0 }, lowG: { default: 0 }, lowB: { default: 0 },
      highR: { default: 1 }, highG: { default: 1 }, highB: { default: 1 },
      speed: { default: 1 }, spotX: { default: -1 }, spotY: { default: -1 },
      strength: { default: 1 }, zoom: { default: 1 }, panX: { default: 0.5 }, panY: { default: 0.5 },
    },
    helpers: wgsl`
      fn bell(x: f32) -> f32 {
        return exp(-x * x);
      }

      fn glow(p: vec2f, size: vec2f) -> f32 {
        let q = p / size;
        return exp(-dot(q, q));
      }

      fn noise(p: vec2f) -> f32 {
        let a = fract(p.xyx * vec3f(0.1031, 0.11369, 0.13787));
        let b = a + dot(a, a.yzx + 19.19);
        return fract((b.x + b.y) * b.z) - 0.5;
      }

      fn rotate(v: vec2f, a: f32) -> vec2f {
        return mat2x2f(cos(a), sin(a), -sin(a), cos(a)) * v;
      }

      fn field(v: vec2f) -> f32 {
        let i = floor(v);
        let f = fract(v);
        let u = f * f * (3.0 - 2.0 * f);
        return mix(mix(noise(i), noise(i + vec2f(1, 0)), u.x),
                   mix(noise(i + vec2f(0, 1)), noise(i + 1.0), u.x), u.y);
      }

      fn terrain(v: vec2f) -> f32 {
        return field(v) + 0.47 * field(v * 2.12 + 5.0) + 0.22 * field(v * 4.26 - 3.0);
      }
    `,
  }
  if (!withPhoto) {
    return defineShader({
      ...base,
      paint: wgsl`
        ${lighting}
        ${paint}
        let pigment = color;
        ${finish}
        return vec4f(pow(rgb, vec3f(2.2)), 1.0);
      `,
    })
  }
  return defineShader({
    ...base,
    effect: wgsl`
      ${lighting}
      let pan = vec2f(panX, panY) * (1.0 - 1.0 / zoom);
      let sourceUV = (1.0 - abs(fract(coord * 0.5) * 2.0 - 1.0)) / zoom + pan;
      let texel = textureSampleLevel(childTexture, childSampler, sourceUV, 0.0);
      let original = pow(max(texel.rgb, vec3f(0)), vec3f(1.0 / 2.2));
      let luminance = dot(original, vec3f(0.2126, 0.7152, 0.0722));
      ${paint}
      ${filter}
      let pigment = processed;
      ${finish}
      let source = textureSampleLevel(childTexture, childSampler, uv / zoom + pan, 0.0).rgb;
      return vec4f(mix(source, pow(rgb, vec3f(2.2)), strength), 1.0);
    `,
  })
}

function channels(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => c / 255)
}

export default function ShaderArtwork({ preset, photo, settings, tuning, speed = tuning.speed, spot, onUnavailable }: {
  preset: Study
  tuning: Tuning
  photo?: string
  settings?: Adjustments
  speed?: number
  spot?: { x: number; y: number }
  onUnavailable?: () => void
}) {
  const { playback, path, travel } = tuning
  const withPhoto = Boolean(photo)
  const definition = useMemo(() => withPhoto || preset.paint ? shader(preset, withPhoto) : null, [preset, withPhoto])
  if (!definition) return null
  const [lowR, lowG, lowB] = channels(tuning.shadows)
  const [highR, highG, highB] = channels(tuning.highlights)
  return (
    <Shader disableTelemetry colorSpace="srgb" onUnavailable={onUnavailable} style={{ width: '100%', height: '100%' }}>
      <CustomShader
        src={definition}
        {...tuning.values}
        {...settings}
        speed={playback === 'Reverse' ? -speed : speed}
        fxBounce={playback === 'Bounce' ? 1 : 0}
        fxSlide={path === 'Slide' ? travel : 0}
        fxRise={path === 'Rise' ? travel : 0}
        fxOrbit={path === 'Orbit' ? travel : 0}
        fxSwing={path === 'Swing' ? travel : 0}
        fxPulse={path === 'Pulse' ? travel : 0}
        fxSpin={path === 'Spin' ? travel : 0}
        spotX={spot?.x ?? -1}
        spotY={spot?.y ?? -1}
        {...{ lowR, lowG, lowB, highR, highG, highB }}
      >
        {photo && <ImageTexture url={photo} objectFit={preset.contain ? 'contain' : 'cover'} />}
      </CustomShader>
    </Shader>
  )
}
