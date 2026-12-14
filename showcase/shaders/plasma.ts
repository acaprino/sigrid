// Two overlapping fields of light share the same plasma motion and photographic refraction.
import cross from './wings.webp'
import circle from './plasma-circle.webp'
import wave from './plasma-wave.webp'

function plasma(shape: string, poster: string, field: string) {
  return {
    name: 'Blue plasma',
    shape,
    grain: 0.104,
    motion: { moveTurn: 'Plasma sway', movePulse: shape === 'X' ? 'Arm swing' : shape === 'Circle' ? 'Ring pulse' : 'Wave shift' },
    controls: {
      fxSize: shape === 'X' ? 'Arm length' : shape === 'Circle' ? 'Radius' : 'Amplitude',
      fxWidth: 'Thickness', fxTurbulence: 'Turbulence', fxLight: 'Glow',
    },
    id: 'shader-blue-plasma' + (shape === 'X' ? '' : '-' + shape.toLowerCase()),
    poster,
    paint: `
      let phase = t * 1.22;
      let pulse = sin(phase);
      let swell = 0.5 - 0.5 * cos(phase);
      let drift = vec2f(sin(9.0 * q.y + 2.0 * phase), cos(8.0 * q.x - 3.0 * phase));
      let eddy = vec2f(terrain(q * 4.5 + drift * 0.31 + phase),
                       terrain(q * 4.5 - drift * 0.39 - phase + 12.0));
      let v = rotate(q, 0.13 * moveTurn * pulse) * (1.0 - 0.077 * pulse)
            + fxTurbulence * (drift * (0.041 * swell) + eddy * (0.064 * swell + 0.018 * pulse))
            + (fxTurbulence - 1.0) * eddy * 0.09;
      ${field}
      let density = a + b - a * b;
      let color = fxLight * (a * vec3f(0.202, 0.569, 0.835) + b * vec3f(0.353, 0.457, 0.885)
                - a * b * vec3f(0.193, 0.558, 0.909));
      grain *= density;
    `,
    filter: `
      let refracted = sourceUV + (v - q) * (0.42 * density / zoom);
      let light = textureSampleLevel(childTexture, childSampler, refracted, 0.0);
      let image = pow(max(light.rgb, vec3f(0)), vec3f(1.0 / 2.2));
      let processed = image * (0.52 + 0.24 * density) + color * (1.0 - 0.69 * image);
    `,
  }
}

export const plasmaShapes = [
  plasma('X', cross, `
    let left = rotate(v, -0.74 + 0.17 * movePulse * pulse);
    let right = rotate(v, 0.74 + 0.18 * movePulse * sin(2.0 * phase));
    let endA = left.x / (0.334 * fxSize);
    let endB = right.x / (0.334 * fxSize);
    let a = glow(left, vec2f(0.382 * fxSize, 0.104 * fxWidth)) * bell(endA * endA * endA);
    let b = glow(right, vec2f(0.382 * fxSize, 0.104 * fxWidth)) * bell(endB * endB * endB);
  `),
  plasma('Circle', circle, `
    let radial = length(v);
    let rim = radial - 0.212 * fxSize;
    let direction = v / max(radial, 0.001);
    let split = dot(direction, vec2f(cos(phase), sin(phase)));
    let a = bell((rim - 0.016 * movePulse * pulse) / (0.087 * fxWidth)) * smoothstep(-0.88, 0.24, split);
    let b = bell((rim + 0.016 * movePulse * pulse) / (0.087 * fxWidth)) * smoothstep(-0.88, 0.24, -split);
  `),
  plasma('Wave', wave, `
    let u = 9.0 * v.x + 0.64 * movePulse * pulse;
    let ribbon = v.y + 0.117 * fxSize * sin(u);
    let end = v.x / 0.342;
    let falloff = bell(end * end * end);
    let a = falloff * bell((ribbon - 0.028 * cos(u + phase)) / (0.097 * fxWidth)) * (0.75 - 0.25 * sin(u));
    let b = falloff * bell((ribbon + 0.028 * cos(u + phase)) / (0.097 * fxWidth)) * (0.75 + 0.25 * sin(u));
  `),
] as const
