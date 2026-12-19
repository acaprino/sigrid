// Web app backgrounds. The main shapes live at the edge, leaving space for a heading or form.
import type { ShaderPreset } from './artwork'

/** Ink and layered blue light for a sign-in screen or a dark workspace. */
export const irisFold: ShaderPreset = {
  name: 'Iris fold', posterPosition: '61% 50%', grain: 0.024,
  controls: { fxDrape: 'Drape', fxSilk: 'Band width', fxIris: 'Violet', fxEdge: 'Edge light' },
  motion: { moveSway: 'Fold drift', moveGleam: 'Light sweep' },
  paint: `
    let y = p.y;
    let sway = moveSway * sin(0.55 * t);
    let sweep = moveGleam * sin(0.78 * t + 0.4);
    let ink = vec3f(0.023, 0.032, 0.078);
    let air = glow(p - vec2f(0.29, -0.02), vec2f(0.41, 0.83));
    var color = ink + air * vec3f(0.032, 0.041, 0.17);
    for (var i = 0; i < 4; i++) {
      let k = f32(i);
      let fold = sin(4.62 * y + 0.54 * k + 0.26 * sway);
      let pos = 0.125 + 0.117 * k - 0.11 * y + fxDrape * (0.117 * fold + 0.18 * y * y);
      let w = (0.105 + 0.059 * cos(4.0 * y + k - 0.41 * sway)) * fxSilk;
      let d = p.x - pos;
      let u = d / max(px, w);
      let lum = 0.12 + 0.88 * bell((y + 0.22 - 0.15 * k - 0.12 * sweep) / 0.23);
      let iris = clamp(fxIris * (0.44 + 0.54 * sin(6.7 * y + k + sweep)), 0.0, 1.0);
      let dye = mix(vec3f(0.024, 0.36, 1.0), vec3f(0.59, 0.21, 1.0), iris);
      let face = ink + dye * (0.16 + 0.89 * lum) * bell((u - 0.14) / 0.87)
                     + vec3f(0.042, 0.071, 0.22) * bell((u - 0.43) / 1.7);
      let shine = fxEdge * (0.58 * bell(d / max(0.0012, px)) + 0.34 * bell(u / 0.108));
      color = mix(color, face, smoothstep(-px, px, d));
      color += lum * (dye * 0.29 * bell(u / 0.27) + shine * vec3f(0.69, 0.9, 1.0));
    }
  `,
}

/** Frosted white sheets with ice-blue edges for dashboards with dark text. */
export const porcelain: ShaderPreset = {
  name: 'Porcelain', posterPosition: '74% 66%', grain: 0.016,
  controls: { fxTilt: 'Inclination', fxStack: 'Spacing', fxShade: 'Depth', fxIce: 'Ice tint' },
  motion: { moveLift: 'Sheet lift', moveLight: 'Reflected light' },
  paint: `
    let sky = vec3f(0.947, 0.962, 0.988);
    let shade = vec3f(0.21, 0.166, 0.092) * fxShade;
    let lift = moveLift * 0.03 * sin(t * 0.56);
    let shine = moveLight * 0.16 * sin(t * 0.7);
    var color = sky + vec3f(0.043, 0.03, 0.011) * glow(p + 0.21, vec2f(0.4, 0.56));
    for (var i = 0; i < 4; i++) {
      let k = f32(i);
      let angle = -0.48 - fxTilt * (0.21 + 0.083 * k);
      let v = rotate(vec2f(p.x * aspect, p.y), angle);
      let r = 0.14 + 0.045 * k;
      let box = abs(v - vec2f(1.05 * aspect, 0.27 + 0.31 * k)) - vec2f(0.95 * aspect - 0.145 * k * fxStack, 0.75);
      let delta = box + r;
      let d = length(max(delta, vec2f(0.0))) + min(max(delta.x, delta.y), 0.0) - r + lift * (1.0 - 0.51 * k);
      let caustic = bell((p.y + 0.26 - 0.12 * k - shine) / 0.24);
      color -= shade * (0.43 * bell(d / 0.113) + 0.19 * bell(d / 0.027)) * (0.7 + 0.3 * caustic);
      let milk = sky + 0.039 - fxIce * vec3f(0.114, 0.07, 0.011) * (0.36 + 0.64 * caustic);
      color = mix(color, milk, 0.86 * smoothstep(-px, px, -d));
      color += vec3f(0.11, 0.1, 0.08) * (bell(d / max(0.002, px)) + 0.38 * bell((d + 0.012) / 0.018));
    }
  `,
}

/** Fine mint threads along the foot of an analytics or monitoring screen. */
export const silkCurrent: ShaderPreset = {
  name: 'Silk current', posterPosition: '62% 71%', grain: 0.014,
  controls: { fxStrands: ['Threads', 32, 8, 64], fxSwell: 'Swell', fxDepth: 'Ribbon width', fxThread: 'Thread light' },
  motion: { moveTide: 'Tide', moveGlint: 'Glint' },
  paint: `
    let x = p.x;
    let tide = moveTide * sin(0.66 * t);
    let glint = moveGlint * sin(0.81 * t);
    let base = vec3f(0.009, 0.057, 0.069);
    var color = base + vec3f(0.0, 0.071, 0.066) * glow(p - vec2f(0.31, 0.21), vec2f(0.32, 0.4));
    for (var i = 0; i < 2; i++) {
      let k = f32(i);
      let phase = x * 7.7 + 0.42 * tide + 0.49 * k;
      let curve = 0.31 - 0.17 * x + fxSwell * (0.109 * sin(phase + 0.61) - 0.26 * bell((x - 0.45) / 0.265));
      let span = max(px, fxDepth * (0.032 + 0.177 * (0.5 + 0.5 * cos(phase * 1.47 + 2.67 * k + 0.58 * tide))));
      let d = p.y - curve - k * 0.044;
      let u = d / span;
      let count = min(fxStrands, 0.128 / px);
      let cell = u * count * 0.5;
      let radius = max(0.095, 0.29 * px * count / span);
      let thread = bell((fract(cell + 0.5) - 0.5) / radius) * min(1.0, 0.21 / radius);
      let veil = 1.0 - smoothstep(0.5, 1.0, abs(u));
      let lit = 0.23 + 0.69 * bell((x - 0.29 + 0.095 * glint - u * 0.071) / 0.129)
              + 0.28 * bell((x + 0.32 - 0.041 * glint + u * 0.095) / 0.13);
      let dye = mix(vec3f(0.27, 1.0, 0.786), vec3f(0.048, 0.46, 0.59), k);
      color += dye * lit * (fxThread * thread * veil + 0.064 * bell(u) + 0.13 * bell(d / 0.085));
    }
  `,
}

/** A soft apricot sky and reflected sunlight for a light welcome screen. */
export const daybreak: ShaderPreset = {
  name: 'Daybreak', posterPosition: '82% 73%', grain: 0.035,
  controls: { fxSun: 'Sun size', fxDawn: 'Peach light', fxMist: 'Atmosphere', fxWater: 'Reflections' },
  motion: { moveSun: 'Sun drift', moveWater: 'Water shimmer' },
  paint: `
    let sky = vec3f(1.0, 0.966, 0.903);
    let line = p.y - 0.244;
    let x = (p.x - min(0.266, 0.5 - 0.174 / max(0.48, aspect))) * aspect;
    let sun = vec2f(x, line + 0.078 + 0.027 * moveSun * sin(t * 0.49));
    let disk = length(sun) - 0.144 * fxSun;
    let peach = fxDawn * glow(sun, vec2f(0.52, 0.344));
    let lilac = glow(p - vec2f(0.46, -0.48), vec2f(0.45, 0.31));
    let air = sky - vec3f(0.127, 0.14, 0.015) * lilac - vec3f(0.0, 0.23, 0.36) * peach;
    let heat = mix(vec3f(1.0, 0.915, 0.62), vec3f(1.0, 0.319, 0.164), smoothstep(-0.232, 0.015, line));
    let haze = max(px, 0.013 * fxMist);
    let above = mix(air, heat, 1.0 - smoothstep(-haze, haze, disk));
    let y = max(line, 0.0);
    let grainRow = floor(y * min(358.0, 0.55 / px));
    let wave = field(vec2f(x * 5.0 + 0.38 * moveWater * sin(t + grainRow), grainRow));
    let sparkle = bell(x / (0.132 + 0.33 * y)) * bell(y / 0.22);
    let water = mix(vec3f(0.966, 0.81, 0.789), vec3f(0.774, 0.766, 0.901), smoothstep(0.0, 0.31, y));
    let below = mix(water, vec3f(1.0, 0.63, 0.33), sparkle) + wave * fxWater * (0.062 + 0.55 * sparkle);
    let color = mix(above, below, smoothstep(-px, px, line)) + 0.066 * fxMist * bell(line / 0.043);
  `,
}

/** A cool, dotted horizon on graphite for a project or developer workspace. */
export const lunarGrid: ShaderPreset = {
  name: 'Lunar grid', posterPosition: '67% 44%', grain: 0.018,
  controls: { fxRadius: 'Orbit', fxDensity: ['Dot columns', 105, 40, 170], fxDot: 'Dot radius', fxRim: 'Horizon light' },
  motion: { moveSpin: 'Globe turn', moveBeacon: 'Beacon travel' },
  paint: `
    let v = vec2f((p.x - 0.392) * aspect, p.y - 0.635);
    let radius = 0.782 * fxRadius;
    let d = length(v) - radius;
    let z = sqrt(max(0.0, radius * radius - dot(v, v)));
    let sky = vec3f(0.035, 0.043, 0.063);
    let az = atan2(v.x, -v.y);
    let polar = atan2(z, length(v));
    let columns = min(fxDensity, 0.24 * min(1.0, aspect) / px);
    let uvGrid = vec2f(az + 0.048 * moveSpin * sin(0.42 * t), polar) * columns;
    let cell = fract(uvGrid) - 0.5;
    let width = clamp(px * columns / max(0.1, z), 0.01, 0.34);
    let size = 0.142 * fxDot;
    let dots = 1.0 - smoothstep(size - width, size + width, length(cell));
    let light = bell((az + 0.47) / 0.694);
    let surface = sky * 0.61 + vec3f(0.66, 0.774, 0.96) * dots * smoothstep(0.06, 0.31, z) * (0.12 + 0.59 * light) * bell(polar / 0.76);
    let bloom = vec3f(0.5, 0.66, 0.96) * fxRim * light;
    let body = mix(sky, surface, 1.0 - smoothstep(-px, px, d));
    let satellite = az + min(0.54, 0.54 * aspect) + 0.32 * min(1.0, aspect) * moveBeacon * sin(0.71 * t);
    let track = d - 0.062;
    let pin = length(vec2f(satellite * radius, track));
    let color = body + bloom * (0.81 * bell(d / max(px, 0.0016)) + 0.23 * bell(d / 0.016) + 0.11 * bell(d / 0.09))
              + vec3f(0.43, 0.62, 1.0) * (0.29 * bell(track / max(0.0012, px)) * light + 0.66 * bell(pin / 0.019))
              + vec3f(0.9, 0.98, 1.0) * bell(pin / 0.005);
  `,
}
