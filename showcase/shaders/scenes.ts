// Paint generates light. The filter samples the chosen photo or the study’s built-in example.
import type { Study } from './artwork'
import glass from './glass.webp'
import beam from './beam.webp'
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
import spark from './spark.webp'
import ember from './ember.webp'
import emberGlow from './ember-glow.webp'
import fibra from './fibra.webp'
import cinder from './cinder.webp'
import halo from './halo.webp'
import blue from './blue.webp'
import atlas from './atlas.webp'
import { plasmaShapes } from './plasma'
import windowLight from './windowLight.webp'
import tide from './tide.webp'
import molten from './molten.webp'
import touch from './touch.webp'
import aftertouchClip from './aftertouch.mp4'
import nocturne from './nocturne.webp'
import autumn from './autumn.webp'
import leaks from './leaks.webp'
import lattice from './lattice.webp'
import forest from './forest.webp'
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
import pines from './pines.jpg'

export type Scene = Study & { poster: string; sample?: string; clip?: string; id?: string; shape?: string }

export const scenes: Scene[] = [
  {
    name: 'Fluted glass', poster: glass,
    controls: { fxFlutes: ['Flutes', 51, 8, 96], fxRefraction: 'Refraction', fxEdgeShadows: 'Edge shadows', fxHotSpots: 'Hot spots' },
    motion: { moveLightSweep: 'Light sweep', moveRibSway: 'Rib sway' },
    paint: `
      let pos = p;
      let ribs = min(viewport.x / 9.0, 51.0 * sqrt(aspect)) * (fxFlutes / 51.0);
      let r = fract(pos.x * ribs + 0.5 + 0.32 * moveRibSway * sin(t)) * 2.0 - 1.0;
      let lens = fxRefraction * r * inverseSqrt(1.0 - 0.83 * r * r);
      let x = pos.x + 0.059 * lens - 0.15 * moveLightSweep * sin(t + 0.41);
      let y = pos.y + 0.023 * lens * sin(5.0 * x + t) - 0.035 * moveLightSweep * sin(1.5 * t);
      let tilt = x - y * (0.44 + 0.42 * sin(t * 0.76)) + 0.034 * sin(8.0 * y + t);
      let axis = vec2f(tilt, y);
      let hot = glow(axis - vec2f(0.0, -0.17), vec2f(0.116, 0.095))
              + 1.21 * glow(axis - vec2f(0.01, 0.105), vec2f(0.12, 0.167));
      let arc = length(vec2f(x * 0.69, y - 0.024 * sin(6.0 * x - t))) - 0.35;
      let glint = 0.48 + 0.40 * sin(x * 11.0 - y * 6.0 - t * 1.7);
      let reflection = (0.47 * bell(arc / 0.031) + 0.43 * bell(arc / 0.086)) * glint;
      let edge = fxEdgeShadows * smoothstep(0.70, 1.0, abs(r));
      let caustic = bell((r + 0.70) / 0.13);
      let energy = (fxHotSpots * hot + reflection + 0.19 * glow(axis, vec2f(0.24, 0.37)))
        * (1.0 - 0.68 * edge + 0.26 * caustic);
      let fire = vec3f(1.15, 0.165, 0.012) * (1.0 - exp(-energy * 1.9))
        + vec3f(0.0, 0.215, 0.05) * energy * energy;
      let color = vec3f(0.038, 0.019, 0.021) + fire + vec3f(0.10, 0.042, 0.022) * caustic * energy;
    `,
    filter: `
      let refractUV = sourceUV + vec2f(0.026 * lens * (0.86 + 0.14 * sin(t)), 0.009 * lens * sin(7.0 * p.x + t)) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, refractUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let lit = image * (1.0 - edge * 0.53 + 0.18 * caustic);
      let processed = lit * (vec3f(0.91, 0.79, 0.67) + color * 0.28) + color * (0.42 - 0.22 * lit);
    `,
  },
  {
    name: 'Ion beam', poster: beam, grain: 0.015,
    controls: { fxBeamWidth: 'Beam width', fxSmoke: 'Smoke', fxSparks: 'Sparks', fxFlare: 'Flare' },
    motion: { moveSmokeRise: 'Smoke rise', moveSparkSpeed: 'Spark speed' },
    paint: `
      let axis = mix(0.54, 0.692, smoothstep(0.78, 1.68, aspect));
      let v = vec2f((coord.x - axis) * min(aspect, 2.15), 1.0 - coord.y);
      let distance = abs(v.x);
      let drift = vec2f(0.08 * sin(t * 0.67), -0.084 * t * moveSmokeRise);
      let whorl = terrain(v * 3.8 + drift);
      let flow = v * 3.5 + drift + vec2f(whorl * 0.54, 0.22 * sin(v.x * 6.0 - t));
      let fog = terrain(flow * 1.7) + 0.51 * terrain(3.2 * flow - 0.14 * t * moveSmokeRise)
              + 0.22 * terrain(9.8 * flow + t * 0.24 * moveSmokeRise) + 0.121 * terrain(103.0 * v + drift);
      let smoke = fxSmoke * clamp(0.51 + 0.86 * fog, 0.035, 1.18);
      let pulse = 0.96 + 0.049 * sin(3.27 * t) + 0.028 * sin(7.5 * t);
      let flare = exp(-4.2 * abs(v.y) / fxFlare);
      let width = fxBeamWidth * (0.0024 + 0.022 * flare + 0.005 * bell((v.y - 0.34 - 0.045 * sin(t)) / 0.08));
      let core = (1.0 - smoothstep(width - px, width + px, distance)) * 0.72;
      let beam = 0.49 * bell(distance / (0.005 + 1.52 * width)) + 0.53 * bell(distance / (0.029 + 2.0 * width));
      let scatter = exp(-distance * 14.0) * (0.34 + 0.39 * smoke + 1.23 * flare);
      let aura = bell(v.x / 0.55) * (0.49 + 0.87 * flare) * (0.22 + smoke);
      let base = exp(-abs(v.y) * 33.0 / fxFlare) * 0.68 * bell(v.x / 0.57) + 0.88 * glow(v, vec2f(0.112, 0.148));
      var sparks = 0.0;
      for (var i = 0; i < 2; i++) {
        let k = f32(i);
        let x = v.x * (103.0 + k * 22.0) + 0.39 * sin(v.y * 7.0 - t + k);
        let seed = noise(vec2f(floor(x), k));
        let cell = vec2f(x, v.y * 18.0 - t * moveSparkSpeed * (4.7 + seed * 5.7) + seed * 19.0);
        let id = floor(cell);
        let point = fract(cell) - 0.5 - vec2f(noise(id), noise(id + 7.0)) * 0.67;
        let dust = glow(point, vec2f(max(0.058, px * 56.0), 0.042 + 0.08 * seed));
        sparks += dust * fxSparks * smoothstep(0.5 - 0.28 * fxSparks, 0.5, noise(id * 1.7)) * bell((v.x + 0.132 * seed) / 0.345);
      }
      let plasma = vec3f(0.35, 0.39, 0.89) * (scatter + aura) + vec3f(0.53, 0.62, 1.0) * beam;
      let color = (plasma + vec3f(0.77, 0.88, 1.0) * base) * pulse
                + vec3f(core) + vec3f(0.76, 0.81, 1.0) * sparks * (0.86 + 2.1 * flare);
    `,
  },
  {
    name: 'Dot ripple', poster: ripple, grain: 0.0,
    controls: { fxDotSpacing: 'Dot spacing', fxDotSize: 'Dot size', fxWaveDensity: 'Wave density', fxGlowRadius: 'Glow radius' },
    motion: { moveCenterDrift: 'Center drift', moveRippleSpeed: 'Ripple speed' },
    paint: `
      let pitch = max(4.0 * px, fxDotSpacing * max(11.0 * px, 1.0 / 33.25));
      let grid = q / pitch;
      let tile = floor(grid) + 0.5;
      let local = grid - tile;
      let drift = vec2f(0.315 + 0.23 * moveCenterDrift * sin(0.72 * t), 0.66 - 0.17 * moveCenterDrift * sin(t));
      let pointer = rotate((vec2f(spotX, spotY) - 0.5 - shiftUV) * frame, -spin) / frame / sceneScale;
      let focus = select(drift, pointer + 0.5, spotX >= 0.0);
      let offset = (focus - 0.5) * vec2f(aspect, 1.0) / min(aspect, 1.0);
      let d = length(tile * pitch - offset);
      let crest = 0.5 + 0.5 * cos(37.0 * fxWaveDensity * d - 5.2 * moveRippleSpeed * t);
      let glowDot = bell(d / (0.211 * fxGlowRadius)) * (0.73 + 0.48 * crest);
      let heat = smoothstep(0.009, 0.69, glowDot);
      let radius = 0.048 + 0.219 * pow(heat, 0.75) + 0.039 * bell(d / 0.56) * crest;
      let aa = px * 0.63 / pitch;
      let dots = 1.0 - smoothstep(radius - aa, radius + aa, length(local) / fxDotSize);
      let ink = mix(vec3f(0.21, 0.215, 0.219), vec3f(1.0, 0.34, 0.08), sqrt(heat));
      let floorColor = vec3f(0.039, 0.043, 0.043);
      let color = mix(floorColor, ink, dots);
    `,
    filter: `
      let sampleUV = sourceUV - local * pitch * vec2f(min(1.0, 1.0 / aspect), min(1.0, aspect)) / zoom;
      let sampleColor = pow(textureSampleLevel(childTexture, childSampler, sampleUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let light = dot(sampleColor, vec3f(0.213, 0.715, 0.072));
      let size = 0.051 + 0.326 * light + 0.119 * heat;
      let spot = 1.0 - smoothstep(size - aa, size + aa, length(local) / fxDotSize);
      let processed = mix(floorColor, mix(sampleColor * 1.39, ink * (0.48 + light), 0.75 * heat), spot);
    `,
  },
  {
    name: 'Nebula', poster: nebula, grain: 0.029,
    controls: { fxTurbulence: 'Turbulence', fxCloudDensity: 'Cloud density', fxArcRadius: 'Arc radius', fxStarlight: 'Starlight' },
    motion: { moveGasFlow: 'Gas flow', moveStarDrift: 'Star drift' },
    paint: `
      let v = vec2f(p.x * min(aspect, 2.3), 1.0 - coord.y);
      let flow = vec2f(0.065 * moveGasFlow * sin(t), -0.07 * t * moveGasFlow);
      let warp = fxTurbulence * terrain(v * 3.1 + flow);
      let sheet = v + 0.081 * vec2f(sin(11.0 * v.y - t), cos(7.0 * v.x + t)) * warp;
      let cloud = terrain(sheet * vec2f(4.0, 9.0) + flow + warp * 0.47) + 0.21 * terrain(sheet * 28.0 - flow);
      let gas = fxCloudDensity * (0.58 + 0.71 * cloud);
      let d = length((sheet - vec2f(0.041, 0.039)) * vec2f(1.0, 0.8)) + 0.086 * cloud;
      let arc = bell((d - 0.19 * fxArcRadius - 0.036 * sin(t)) / 0.016);
      let veil = glow(v, vec2f(0.568, 0.308));
      let burn = glow(v - vec2f(0.065 * moveGasFlow * sin(t), 0.125), vec2f(0.236, 0.176));
      let rose = vec3f(1.0, 0.61, 0.85);
      var color = vec3f(0.032, 0.031, 0.046) + vec3f(0.46, 0.36, 0.74) * veil * gas
                + rose * (burn * (0.64 + 0.71 * cloud) + arc * 0.61 * gas)
                + vec3f(0.42, 0.17, 0.36) * veil * bell((gas - 0.85) / 0.137);
      for (var i = 0; i < 5; i++) {
        let k = f32(i);
        let loc = vec2f(0.123 * moveStarDrift * sin(4.0 * k + t * 0.74), 0.147 - 0.023 * k + 0.029 * moveStarDrift * sin(k * 3.1 - t));
        let ray = rotate(v - loc, 0.048 * sin(t + k));
        let crossRay = glow(ray, vec2f(0.086, 0.002)) + glow(ray, vec2f(0.0021, 0.053));
        let star = bell(length(ray) / 0.009) + 0.36 * crossRay + 0.58 * bell(length(ray) / 0.042);
        color += vec3f(1.0, 0.9, 0.99) * star * fxStarlight * (0.57 + 0.39 * cos(t * 3.2 + k * 4.1));
      }
    `,
  },
  {
    name: 'Solar arc', poster: arc, grain: 0.096,
    controls: { fxSunRadius: 'Sun radius', fxRimWidth: 'Rim width', fxScattering: 'Scattering', fxCoreHeat: 'Core heat' },
    motion: { moveSunTravel: 'Sun travel', moveSunPulse: 'Sun pulse' },
    paint: `
      let pos = p * vec2f(sqrt(aspect), 1.0);
      let delta = pos - vec2f(0.70 + 0.16 * moveSunTravel * sin(t), 0.84 + 0.08 * moveSunTravel * cos(1.35 * t));
      let d = length(delta) - 0.94 * (0.7 + 0.3 * fxSunRadius) - 0.075 * moveSunPulse * cos(t * 0.8);
      let sky = vec3f(0.069, 0.079, 0.107) + vec3f(-0.055, 0.18, 0.16) * bell(d / (0.155 * fxScattering));
      let scatter = bell((pos.y + 0.61 + 0.29 * pos.x + 0.055 * sin(t)) / 0.12);
      let air = sky + fxScattering * scatter * mix(vec3f(0.025, 0.18, 0.17), vec3f(1.0, 0.49, 0.13), scatter * 0.8);
      let core = mix(vec3f(0.10, 0.035, 0.086), vec3f(0.99, 0.16, 0.092), smoothstep(0.055, 0.23, -d));
      let lava = mix(core, vec3f(1.0, 0.61, 0.28), smoothstep(0.20, 0.36, -d));
      let rim = vec3f(1.0, 0.16, 0.055) * bell((d + 0.009) / (0.025 * fxRimWidth))
              + vec3f(0.67, 0.33, 0.14) * bell((d - 0.014) / (0.044 * fxRimWidth));
      let color = mix(lava * fxCoreHeat, air, smoothstep(-0.03, 0.04, d)) + rim;
    `,
  },
  {
    name: 'Spectrum', poster: spectrum, grain: 0.125,
    controls: { fxColorDrift: 'Color drift', fxWarmth: 'Warmth', fxFoldRadius: 'Fold radius', fxRibbonWidth: 'Ribbon width' },
    motion: { moveSideFlow: 'Side flow', moveUpwardFlow: 'Upward flow' },
    paint: `
      let x = p.x + 0.14 * fxColorDrift * sin(4.0 * p.y + t * moveSideFlow);
      let y = p.y + 0.1 * fxColorDrift * sin(4.6 * p.x - t * 1.2 * moveUpwardFlow);
      let cool = mix(vec3f(0.10, 0.12, 0.43), vec3f(0.46, 1.0, 0.82), smoothstep(-0.25, 0.37, -y));
      let warm = mix(vec3f(1.0, 0.22, 0.26), vec3f(1.0, 0.72, 0.35), bell((y - 0.04) / 0.17));
      let ink = vec3f(0.046, 0.034, 0.103);
      let sunset = mix(cool, warm, smoothstep(-0.38, 0.19, x + (fxWarmth - 1.0) * 0.35)) + vec3f(0.20, 0.12, 0.0) * bell((x + 0.08) / 0.23);
      let sky = mix(sunset, ink, smoothstep(0.20, 0.50, -y + 0.52 * x));
      let fold = length(vec2f(x - 0.30, y - 0.51) * vec2f(0.77, 1.0)) - 0.30 * fxFoldRadius;
      let ribbon = mix(vec3f(1.0, 0.26, 0.012), vec3f(1.0, 0.73, 0.025), smoothstep(0.18, 0.42, y));
      let color = mix(mix(vec3f(0.04), sky, smoothstep(-0.135, 0.052, fold)), ribbon, 0.95 * bell(fold / (0.082 * fxRibbonWidth)));
    `,
  },
  {
    name: 'Jade', poster: jade,
    controls: { fxScanJitter: 'Scan jitter', fxWaveDepth: 'Wave depth', fxSplitHeight: 'Split height', fxReflection: 'Reflection' },
    motion: { moveScanSpeed: 'Scan speed', moveSeamSway: 'Seam sway' },
    paint: `
      let row = pixel.y;
      let jitter = noise(vec2f(row, 0.0)) + 0.6 * noise(vec2f(floor(row / 4.0), 1.0));
      let scan = 0.016 * fxScanJitter * jitter + 0.028 * fxWaveDepth * sin(25.0 * p.y + t * moveScanSpeed) + 0.035 * fxWaveDepth * cos(8.0 * p.y - t * moveScanSpeed);
      let seam = p.y - (fxSplitHeight - 1.0) * 0.35 - 0.07 * moveSeamSway * sin(t) - p.x * 0.04;
      let x = p.x + scan + 0.12 * sin(1.4 * t);
      let light = x + 0.27 * bell((seam + 0.14) / 0.36) - 0.48 * smoothstep(-0.018, 0.02, seam);
      let green = vec3f(0.012, 0.31, 0.27);
      let frost = vec3f(1.0, 0.949, 0.881);
      let c = mix(green * smoothstep(-0.20, 0.24, light), frost, smoothstep(0.17, 0.64, light));
      let reflected = glow(vec2f(p.x + 0.54 + scan, seam - 0.61), vec2f(0.53, 0.22));
      let color = c * (1.0 - smoothstep(0.0, 0.34, seam)) + fxReflection * reflected * mix(green, frost, reflected * 0.72);
    `,
    filter: `
      let image = pow(textureSampleLevel(childTexture, childSampler, sourceUV + vec2f(scan, 0) / zoom, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = image * vec3f(0.52, 0.89, 0.76) + color * (0.48 + 0.18 * image);
    `,
  },
  {
    name: 'Dot wave', poster: wave, grain: 0.0,
    controls: { fxGridDensity: 'Grid density', fxDotSize: 'Dot size', fxWaveHeight: 'Wave height', fxTwist: 'Twist' },
    motion: { moveWaveTravel: 'Wave travel', moveTwistSpeed: 'Twist speed' },
    paint: `
      let pos = p * vec2f(1.0, max(1.12, 1.55 / aspect));
      let pixels = viewport.x;
      let x = pos.x;
      let rise = 0.083 * sin(6.6 * x - 1.6 * t * moveWaveTravel) + 0.036 * cos(11.0 * x + t * moveWaveTravel);
      let z = clamp((pos.y + fxWaveHeight * rise) / (0.29 + 0.05 * cos(7.0 * x + t)), -2.0, 2.0);
      let u = (x - 0.11 * z + 0.07 * sin(3.0 * z + t * moveTwistSpeed)) / (1.0 + 0.22 * z);
      let v = z + 0.21 * fxTwist * sin(5.0 * u + 2.1 * z + t * moveTwistSpeed);
      let density = min(pixels / 3.0, fxGridDensity * min(66.0, pixels / 6.5));
      let grid = vec2f(u, v * 0.28) * density;
      let st = fract(grid + 0.5) - 0.5;
      let power = glow(vec2f(x, v), vec2f(0.44, 0.67));
      let radius = power * (0.36 + 0.1 * cos(6.0 * u + 2.4 * v - t));
      let aa = 0.65 * density / pixels;
      let dotMask = 1.0 - smoothstep(radius - aa, radius + aa, length(st) / fxDotSize);
      let color = vec3f(dotMask * smoothstep(0.03, 0.22, power));
    `,
    filter: `
      let photoDots = 1.0 - smoothstep(luminance * 0.45 - aa, luminance * 0.45 + aa, length(st) / fxDotSize);
      let processed = vec3f(photoDots * smoothstep(0.02, 0.27, luminance) * (0.67 + power * 0.61));
    `,
  },
  {
    name: 'Signal rain', poster: rain, grain: 0.015,
    controls: { fxColumns: 'Columns', fxCharacterSize: 'Character size', fxTailLength: 'Tail length', fxLightCone: 'Light cone' },
    motion: { moveFallSpeed: 'Fall speed', moveBeamSway: 'Beam sway' },
    paint: `
      let grid = q / fxCharacterSize * vec2f(76.0 * fxColumns, 60.0);
      let lane = floor(grid.x);
      let drift = noise(vec2f(lane, 7.0));
      let cell = vec2f(grid.x, grid.y - (6.0 + 8.0 * drift) * t * moveFallSpeed + 21.0 * drift);
      let id = floor(cell);
      let dotCell = fract(cell) * vec2f(4.0, 6.0);
      let bits = noise(id * 19.0 + floor(dotCell));
      let glyph = smoothstep(-0.02, 0.12, bits) * step(dotCell.x, 3.0) * step(dotCell.y, 5.0);
      let tail = fract(cell.y / ((29.0 + 12.0 * drift) * fxTailLength));
      let beam = bell((q.x + 0.035 * moveBeamSway * sin(1.7 * t) + 0.10 * drift) / (fxLightCone * max(0.04, 0.18 - 0.08 * p.y)));
      let flash = pow(1.0 - tail, 9.0) * 1.8;
      let star = pow(abs(2.0 * noise(floor(pixel * 0.6))), 60.0);
      let light = beam * ((0.35 + flash + drift * 0.55) * glyph + 0.085 + flash * 0.09);
      let color = vec3f(0.66, 0.85, 0.99) * (light + 0.48 * star * bell(q.x / 0.45)) * (0.84 - p.y)
                + vec3f(0.82, 0.06, 0.09) * star * step(0.47, drift);
    `,
    filter: `
      let processed = (vec3f(0.11, 0.43, 0.59) + vec3f(glyph) * 0.65) * luminance + color * 0.84;
    `,
  },
  {
    name: 'Red grasp', poster: grasp, sample: grip,
    controls: { fxRibs: ['Ribs', 17, 3, 65], fxDistortion: 'Distortion', fxGlassCoverage: 'Glass coverage', fxRedLight: 'Red light' },
    motion: { moveRibTravel: 'Rib travel', moveLightDrift: 'Light drift' },
    filter: `
      let rib = fract(q.x * fxRibs - 0.53 * moveRibTravel * sin(t));
      let lens = (rib - 0.5) * 2.0;
      let pane = 1.0 - smoothstep(0.05, 0.32, q.x - 0.45 * (fxGlassCoverage - 1.0));
      let delta = vec2f(0.006 * lens, lens * (0.024 + 0.009 * sin(7.0 * p.x + t)));
      let baseUV = sourceUV + fxDistortion * pane * delta / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, baseUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let shade = dot(image, vec3f(0.27, 0.55, 0.18));
      let light = glow(q - vec2f(0.07 * moveLightDrift * sin(t), 0.042 * moveLightDrift * cos(1.3 * t)), vec2f(0.38, 0.37));
      let hot = vec3f(1.32, 0.019, 0.071) * smoothstep(0.027, 0.32, shade);
      let broad = vec3f(shade) * (1.0 - 0.42 * pane * abs(lens));
      let edge = bell((rib - 0.058) / 0.032) * pane;
      let processed = mix(broad, hot, light * fxRedLight * (0.29 + 0.7 * rib)) + 0.15 * edge * vec3f(1.0, 0.6, 0.6);
    `,
  },
  {
    name: 'Dusk', poster: dusk, grain: 0.105,
    controls: { fxSkyWarp: 'Sky warp', fxGoldenLight: 'Golden light', fxCherryLight: 'Cherry light', fxCoastalHaze: 'Coastal haze' },
    motion: { moveSkySway: 'Sky sway', moveCoastSwell: 'Coast swell' },
    paint: `
      let v = p + fxSkyWarp * vec2f(0.07 * moveSkySway * sin(t + 4.0 * p.y), 0.09 * moveCoastSwell * cos(4.0 * p.x - t));
      let gold = glow(v + vec2f(0.54, 0.54), vec2f(0.48, 0.55));
      let cherry = glow(v - vec2f(0.45, -0.42), vec2f(0.57, 0.48));
      let coast = glow(v + vec2f(0.55, -0.61), vec2f(0.43, 0.25));
      let color = vec3f(0.069, 0.091, 0.16) + fxGoldenLight * gold * vec3f(1.0, 0.30, 0.01)
                + fxCherryLight * cherry * vec3f(0.76, 0.05, 0.0) + fxCoastalHaze * coast * vec3f(0.44, 0.67, 0.71);
    `,
  },
  {
    name: 'Copper trails', poster: trails, grain: 0.067,
    controls: { fxSpacing: 'Spacing', fxStreakWidth: 'Streak width', fxTrailLength: 'Trail length', fxHighlights: 'Highlights' },
    motion: { moveTrailTravel: 'Trail travel', moveWobble: 'Wobble' },
    paint: `
      let v = rotate(q, -0.49);
      var color = vec3f(0.057, 0.061, 0.074);
      for (var i = 0; i < 9; i++) {
        let k = f32(i);
        let seed = noise(vec2f(k, 19.0));
        let y = v.y + 0.026 + (4.0 - k) * 0.126 * fxSpacing + 0.042 * moveWobble * cos(k * 3.0 + t);
        let x = v.x + (0.66 + 0.24 * seed) * moveTrailTravel * sin(t * 0.75 + k * 2.71);
        let streak = bell(y / ((0.052 + 0.063 * seed) * fxStreakWidth)) + 0.6 * fxHighlights * bell((y + 0.025) / 0.004);
        let hue = mix(vec3f(0.12, 0.33, 0.39), vec3f(1.0, 0.54, 0.29), smoothstep(-0.1, 0.19, v.y + seed));
        color += hue * streak * bell(x / (0.49 * fxTrailLength)) * (0.59 + 0.45 * field(vec2f(x, y * 94.0)));
      }
    `,
  },
  {
    name: 'Frosted figure', poster: frost, sample: portrait, grain: 0.11,
    controls: { fxFrost: 'Frost', fxBlurRadius: 'Blur radius', fxSheen: 'Sheen', fxCrystals: 'Crystals' },
    motion: { moveFocusPulse: 'Focus pulse', moveLightSweep: 'Light sweep' },
    filter: `
      let grains = vec2f(noise(pixel), noise(pixel + 21.0));
      let baseUV = sourceUV + 0.022 * fxFrost * grains / zoom;
      let angle = grains.x * 6.283;
      let softness = 0.032 + 0.046 * smoothstep(-0.15, 0.28, p.y) + 0.009 * moveFocusPulse * sin(t);
      var haze = vec3f(0.0);
      for (var i = 0; i < 21; i++) {
        let a = 2.39996 * f32(i) + angle;
        let r = sqrt((f32(i) + 0.5) / 21.0);
        let sampleUV = baseUV + r * vec2f(cos(a), sin(a) * aspect) * softness * fxBlurRadius / zoom;
        haze += textureSampleLevel(childTexture, childSampler, sampleUV, 0.0).rgb;
      }
      let glass = pow(haze / 21.0, vec3f(1.0 / 2.2));
      let sheen = 0.088 * fxSheen * glow(p - vec2f(0.16 * moveLightSweep * sin(t), -0.215), vec2f(0.3, 0.5));
      let processed = glass * vec3f(0.87, 0.92, 0.975) + vec3f(sheen + 0.035) - 0.19 * fxCrystals * pow(abs(grains.y * 2.0), 41.0 / fxCrystals);
    `,
  },
  {
    name: 'Ruby lens', poster: ruby,
    controls: { fxRibs: ['Ribs', 36, 4, 80], fxRefraction: 'Refraction', fxGlassCoverage: 'Glass coverage', fxFire: 'Fire' },
    motion: { moveEdgeTravel: 'Edge travel', moveRibDrift: 'Rib drift' },
    paint: `
      let cut = 0.17 * moveEdgeTravel * cos(t) - 0.27 * fxGlassCoverage;
      let rib = fract(q.x * fxRibs + 0.35 * moveRibDrift * sin(t));
      let k = fxRefraction * cos(rib * 3.14159);
      let v = q + vec2f(k * 0.049 - 0.084 * sin(t), k * 0.013);
      let fire = glow(v + vec2f(0.005, 0.009), vec2f(0.154, 0.27));
      let white = glow(v - vec2f(0.131, 0.218 + 0.05 * sin(t)), vec2f(0.108, 0.122));
      let cap = glow(v - vec2f(0.11, -0.62), vec2f(0.38, 0.24));
      let ribbed = (vec3f(1.25, 0.052, 0.02) * fire * fxFire + vec3f(1.0, 0.94, 0.86) * (white + cap))
                 * (0.17 + 0.99 * bell((rib - 0.33) / 0.245));
      let color = vec3f(0.048, 0.042, 0.04) + step(cut, q.x) * (ribbed + vec3f(0.18) * bell(rib / 0.07) * (cap + fire))
                + vec3f(0.47) * bell((q.x - cut) / (1.2 * px));
    `,
    filter: `
      let glassUV = sourceUV + vec2f(k * 0.041, 0.011 * cos(t + 2.0 * k)) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, glassUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = mix(original, image * (0.67 + 0.33 * k) + color * 0.47, smoothstep(cut - px, cut + px, q.x));
    `,
  },
  {
    name: 'Violet spark', poster: spark, grain: 0.01,
    controls: { fxSparkLength: 'Spark length', fxSparkWidth: 'Spark width', fxCoreLight: 'Core light', fxAura: 'Aura' },
    motion: { moveSparkSwing: 'Spark swing', moveCorePulse: 'Core pulse' },
    paint: `
      let v = rotate(q, 0.59 + 0.45 * moveSparkSwing * sin(t));
      let light = glow(v, vec2f(0.192 * fxSparkLength, (0.065 + 0.017 * moveCorePulse * cos(1.7 * t)) * fxSparkWidth));
      let core = glow(v - vec2f(0.035 * moveCorePulse * sin(t), 0.0), vec2f(0.126 * fxSparkLength, 0.028 * fxSparkWidth));
      let color = vec3f(0.49, 0.043, 0.66) * light * fxAura + vec3f(0.64, 0.22, 0.57) * core * fxCoreLight;
    `,
  },
  {
    name: 'Ember glow', poster: emberGlow, grain: 0.08,
    controls: { fxCoreWidth: 'Core width', fxGlowHeight: 'Glow height', fxBend: 'Distortion', fxPlume: 'Plume scale' },
    motion: { moveFlame: 'Flame drift', moveSmoke: 'Smoke drift' },
    paint: `
      let point = vec2f(p.x * aspect, 0.58 - p.y);
      let samplePoint = point * (1.3 / fxPlume);
      let clock = (seconds + 12.0) * 0.3;
      let flame = clock * moveFlame;
      let smokeTime = clock * moveSmoke;
      let bend = vec2f(terrain(samplePoint + vec2f(2.9, flame)), terrain(samplePoint + vec2f(flame, 7.1)))
        + 0.22 * vec2f(terrain(samplePoint * 1.7 + vec2f(-smokeTime, 4.3)), terrain(samplePoint * 1.7 + vec2f(1.7, -smokeTime)));
      let pos = point * vec2f(0.62 / fxCoreWidth, 1.0 / fxGlowHeight) + bend * (0.26 * fxBend);
      let d = clamp(pow(length(pos) / 0.86, 1.3), 0.0, 1.0);
      let fire = mix(vec3f(1.0, 0.812, 0.361), vec3f(0.878, 0.259, 0.106), min(1.0, d / 0.3));
      let smoke = mix(fire, vec3f(0.353, 0.051, 0.051), clamp((d - 0.3) / 0.35, 0.0, 1.0));
      let color = mix(smoke, vec3f(0.051, 0.012, 0.012), max(0.0, (d - 0.65) / 0.35));
    `,
  },
  {
    name: 'Fibra', poster: fibra, grain: 0,
    controls: { fxWeave: 'Weave density', fxRadius: 'Dot radius', fxClear: 'Clear centre', fxLight: 'Light intensity' },
    motion: { moveWeave: 'Weave motion', movePulse: 'Light pulse' },
    paint: `
      let point = p * frame;
      let x = point.x;
      let y = point.y;
      let clock = (seconds + 1.6) * 0.94;
      let weaveTime = clock * moveWeave;
      let wave = y - 0.165 * sin(x * 3.6 + 0.96 * weaveTime) + 0.17 * x;
      let depth = exp(-13.0 * wave * wave);
      let row = y * 25.0 * fxWeave + 1.36 * sin(x * 3.0 - 0.86 * weaveTime) + 1.35 * depth;
      let col = x * 24.0 * fxWeave + 0.88 * sin(y * 4.7 + x * 1.3 + 0.72 * weaveTime) + 0.5 * row;
      let radius = (0.12 + 0.17 * depth) * fxRadius;
      let dots = 1.0 - smoothstep(radius - 0.056, radius + 0.056, length(fract(vec2f(col, row)) - 0.5));
      let pulse = 0.5 + 0.5 * sin(x * 3.3 - clock * 1.28 * movePulse + depth * 2.1);
      let light = min(1.0, 1.32 * depth * pulse * pulse * (0.08 + 0.93 * dots) * fxLight);
      let graphite = depth * (0.03 + dots * 0.76) * (1.0 - light);
      let edge = min(0.5 - abs(y), 0.5 * aspect - abs(x));
      let mask = smoothstep(0.47 * fxClear, 0.54 * fxClear, length(point)) * smoothstep(0.0, 0.16, edge);
      let color = vec3f(0.041, 0.055, 0.082) + mask * (vec3f(0.7, 0.74, 0.8) * graphite + vec3f(0.14, 0.91, 0.79) * light);
    `,
  },
  {
    name: 'Ember fold', poster: ember, grain: 0.079,
    controls: { fxRidgeHeight: 'Ridge height', fxFrequency: 'Frequency', fxEmberWidth: 'Ember width', fxHeat: 'Heat' },
    motion: { moveRidgeSpeed: 'Ridge speed', moveHeatTravel: 'Heat travel' },
    paint: `
      let v = p + vec2f(0.048 * sin(t), 0.029 * cos(t * 1.3));
      let ridge = 0.16 + 0.22 * fxRidgeHeight * cos(5.2 * fxFrequency * v.x + t * 0.45 * moveRidgeSpeed);
      let y = v.y - ridge;
      let hot = fxHeat * (0.75 - 0.43 * sin(6.7 * v.x - t * moveHeatTravel));
      let ink = vec3f(0.03, 0.022, 0.045);
      let cloud = glow(v + vec2f(0.25, 0.56), vec2f(0.73, 0.54));
      let dune = vec3f(0.23, 0.01, 0.013) + vec3f(0.5, 0.29, 0.19) * cloud;
      let color = mix(dune, ink, smoothstep(-0.15, 0.053, y))
                + hot * vec3f(0.92, 0.21, 0.021) * bell(y / (0.088 * fxEmberWidth))
                + vec3f(0.39, 0.31, 0.14) * bell((y + 0.009) / 0.041) * hot * hot;
    `,
  },
  {
    name: 'Cinder screen', poster: cinder, grain: 0.02,
    controls: { fxDotSpacing: 'Dot spacing', fxDotSize: 'Dot size', fxCloudScale: 'Cloud scale', fxFireLevel: 'Fire level' },
    motion: { moveSideDrift: 'Side drift', moveEmberRise: 'Ember rise' },
    paint: `
      let pitch = max(3.0 * px, fxDotSpacing * max(6.0 * px, 0.014));
      let grid = q / pitch;
      let tile = floor(grid);
      let u = (tile + 0.5) * pitch;
      let clouds = terrain(u / fxCloudScale * vec2f(4.0, 5.0) + vec2f(0.17 * moveSideDrift * t, 0.36 * moveEmberRise * t));
      let level = clamp(0.39 * fxFireLevel - 1.24 * u.y + 0.72 * clouds + 0.14 * noise(tile), 0.0, 1.0);
      let d = length(fract(grid) - 0.5) / fxDotSize - level * 0.42;
      let lit = (1.0 - smoothstep(-px / pitch, px / pitch, d)) * smoothstep(0.01, 0.28, level);
      let color = vec3f(0.092, 0.079, 0.09) + lit * mix(vec3f(0.44, 0.028, 0.0), vec3f(1.0, 0.27, 0.062), level);
    `,
    filter: `
      let centerUV = sourceUV - (fract(grid) - 0.5) * pitch * vec2f(min(1.0, 1.0 / aspect), min(1.0, aspect)) / zoom;
      let sampleColor = pow(textureSampleLevel(childTexture, childSampler, centerUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let intensity = dot(sampleColor, vec3f(0.21, 0.72, 0.07));
      let visible = 1.0 - smoothstep(-px / pitch, px / pitch, length(fract(grid) - 0.5) / fxDotSize - 0.51 * intensity - 0.04 * level);
      let processed = vec3f(0.085, 0.075, 0.079) + visible * vec3f(1.0, 0.15 + 0.33 * level, 0.067) * (intensity + 0.44);
    `,
  },
  {
    name: 'Amber halo', poster: halo, grain: 0.058,
    controls: { fxRingRadius: 'Ring radius', fxRingGap: 'Ring gap', fxHazeWidth: 'Haze width', fxLuster: 'Luster' },
    motion: { moveRingDrift: 'Ring drift', moveRingPulse: 'Ring pulse' },
    paint: `
      let v = q + vec2f(0.053 * moveRingDrift * sin(t), 0.036 * moveRingDrift * cos(t));
      let phase = 0.04 * moveRingPulse * sin(t * 1.6);
      let d = length(v) - 0.386 * fxRingRadius + phase;
      let haze = bell(d / (0.145 * fxHazeWidth));
      let ring = bell((d - 0.065 * fxRingGap) / 0.043) + 0.8 * bell((d + 0.069 * fxRingGap) / 0.053);
      let luster = 0.79 + 0.19 * cos(4.0 * v.x - 6.0 * v.y - t);
      let color = vec3f(0.08, 0.04, 0.014) + vec3f(1.0, 0.406, 0.047) * fxLuster * luster * (0.75 * haze + 0.6 * ring)
                + vec3f(0.67, 0.22, 0.013) * smoothstep(-0.26, 0.5, v.y);
    `,
  },
  {
    name: 'Blue hour', poster: blue, grain: 0.026,
    controls: { fxHorizon: 'Horizon', fxSwell: 'Swell', fxShadowSize: 'Shadow size', fxFog: 'Fog' },
    motion: { moveSkyTilt: 'Sky tilt', moveShadowDrift: 'Shadow drift' },
    paint: `
      let v = rotate(p, -0.54 + 0.19 * moveSkyTilt * cos(t));
      let horizon = v.y - (fxHorizon - 1.0) * 0.35 + 0.14 * fxSwell * cos(v.x * 5.0 + t);
      let shadow = glow(v - vec2f(-0.175, 0.16 * moveShadowDrift * sin(t)), vec2f(0.22, 0.4) * fxShadowSize);
      let sky = mix(vec3f(0.43, 0.65, 0.82), vec3f(0.045, 0.139, 0.24), smoothstep(-0.18, 0.49, horizon));
      let fog = glow(p + vec2f(0.48, 0.5), vec2f(0.55, 0.27));
      let color = mix(sky, vec3f(0.026, 0.12, 0.205), shadow) + vec3f(0.86, 0.67, 0.49) * fog * fxFog;
    `,
  },
  {
    name: 'Night atlas', poster: atlas, grain: 0.013,
    controls: { fxRiverBend: 'River bend', fxBlockDensity: 'Block density', fxContours: 'Contours', fxRoadWidth: 'Road width' },
    motion: { moveMapDrift: 'Map drift', moveLightTravel: 'Light travel' },
    paint: `
      let v = rotate(q, 0.32) + vec2f(t * 0.026 * moveMapDrift, 0.08 * moveMapDrift * sin(t));
      let river = 0.057 * sin(9.0 * v.y) + 0.032 * sin(17.0 * v.y + 1.8);
      let x = v.x - fxRiverBend * river;
      let grid = vec2f(v.x - fxRiverBend * river * 0.38, v.y + 0.043 * sin(v.x * 9.0));
      let band = floor(grid.y * 5.0);
      let blocks = rotate(grid, 0.31 * noise(vec2f(band, 1.0))) * vec2f(51.0, 34.0) * fxBlockDensity;
      let d = abs(fract(blocks) - 0.5);
      let streets = (1.0 - smoothstep(0.002, px * 49.0, min(d.x, d.y))) * bell(x / 0.27);
      let hills = terrain(v * 3.2);
      let paths = bell((fract(hills * 7.0 * fxContours) - 0.5) / 0.045);
      let banks = bell((abs(x) - 0.009) / (px * 1.22));
      let road = abs(v.x - 0.09 - 0.028 * sin(v.y * 5.0));
      let pulse = glow(vec2f(road, v.y - 0.39 * moveLightTravel * sin(t)), vec2f(0.024, 0.031));
      let color = vec3f(0.034) + vec3f(0.17, 0.18, 0.2) * (streets * 0.77 + paths * 0.47 + banks)
                + vec3f(0.94, 0.76, 0.49) * (bell(road / (px * 1.33 * fxRoadWidth)) * (0.27 + 0.51 * pulse) + 0.51 * pulse);
    `,
  },
  { ...plasmaShapes[0] },
  {
    name: 'Window light', poster: windowLight, grain: 0.084,
    controls: { fxSlatDensity: 'Slat density', fxBarDensity: 'Bar density', fxSoftness: 'Softness', fxSunlight: 'Sunlight' },
    motion: { moveSunTravel: 'Sun travel', moveShadeLift: 'Shade lift' },
    paint: `
      let v = p - vec2f(0.07 * moveSunTravel * sin(t), 0.03 * moveShadeLift * cos(t));
      let h = v.x - 0.67 * v.y + 0.038;
      let fade = max(0.004, fxSoftness * (0.014 + 0.019 * (v.y + 0.5)));
      let post = smoothstep(0.034, 0.036 + fade, abs(h - 0.023));
      let slats = 0.56 + 0.44 * smoothstep(0.003, fade, abs(fract(h * 9.3 * fxSlatDensity) - 0.5) / 9.3);
      let bars = smoothstep(0.012, fade + 0.022, abs(fract((v.y + 0.094) * 4.65 * fxBarDensity) - 0.5) / 4.65);
      let ray = glow(v + vec2f(0.04, 0.32), vec2f(0.76, 0.43)) * smoothstep(-0.32, -0.24, h);
      let color = vec3f(0.15, 0.058, 0.019) + vec3f(0.49, 0.197, 0.024) * bell((v.y + 0.49) / 0.52)
                + vec3f(0.59, 0.49, 0.26) * fxSunlight * ray * (0.24 + 0.76 * post * slats * bars);
    `,
  },
  {
    name: 'Jade tide', poster: tide,
    controls: { fxRipples: 'Ripples', fxWaveHeight: 'Wave height', fxWaterline: 'Waterline', fxReflections: 'Reflections' },
    motion: { moveRippleSpeed: 'Ripple speed', moveTideSpeed: 'Tide speed' },
    paint: `
      let ripple = 0.042 * fxRipples * terrain(vec2f(1.4 * p.x, 19.0 * p.y - t * moveRippleSpeed)) + 0.019 * fxRipples * noise(vec2f(pixel.y, 13.0));
      let tide = p.y + 0.095 * fxWaveHeight * sin(p.x * 3.0 - t * moveTideSpeed) - 0.06 - (fxWaterline - 1.0) * 0.32;
      let v = vec2f(p.x + ripple + 0.17 * sin(t * moveTideSpeed + 4.0 * tide), abs(tide));
      let glowLine = glow(v + vec2f(0.36, 0.08), vec2f(0.43, 0.37));
      let deep = vec3f(0.01, 0.36, 0.29) * glow(v + vec2f(0.03, 0.023), vec2f(0.34, 0.34));
      let sea = deep + vec3f(1.0, 0.96, 0.86) * fxReflections * glowLine;
      let color = mix(sea, vec3f(0.12, 0.46, 0.38) * sea.bgr * bell(tide / 0.149), smoothstep(-0.006, 0.006, tide))
                + vec3f(0.43, 0.89, 0.74) * bell(tide / 0.0028) * fxReflections * glowLine;
    `,
    filter: `
      let waveUV = sourceUV + vec2f(ripple + 0.018 * sin(t * moveRippleSpeed + p.y * 12.0), 0.014 * sin(t + p.x * 7.0)) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, waveUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = image * vec3f(0.63, 0.84, 0.78) + 0.49 * color;
    `,
  },
  {
    name: 'Molten glass', poster: molten,
    controls: { fxFluteDensity: 'Flute density', fxRefraction: 'Refraction', fxWaveHeight: 'Wave height', fxTemperature: 'Temperature' },
    motion: { moveFlameDrift: 'Flame drift', moveWaveSpeed: 'Wave speed' },
    paint: `
      let stripe = fract(p.x * min(56.0 * aspect, 86.0) * fxFluteDensity) - 0.5;
      let x = p.x + 0.07 * moveFlameDrift * sin(t) + stripe * fxRefraction * 0.08;
      let y = p.y + 0.086 * fxWaveHeight * sin(5.2 * x + 1.15 * moveWaveSpeed * t) + 0.041 * fxRefraction * stripe;
      let flame = glow(vec2f(x + 0.05, y + 0.174), vec2f(0.52, 0.157))
                + glow(vec2f(x - 0.24, y - 0.525), vec2f(0.39, 0.133));
      let flare = pow(1.0 - abs(stripe), 4.0);
      let heat = fxTemperature * (flame + 0.42 * bell((x + 0.47) / 0.122)) * (0.87 + 0.36 * flare + stripe * 0.22);
      let color = vec3f(0.049, 0.036, 0.021) + vec3f(1.42, 0.125, 0.0) * smoothstep(0.01, 0.55, heat)
                + vec3f(0.0, 0.58, 0.12) * heat * heat + vec3f(0.0, 0.26, 0.69) * pow(flame, 4.0) * flare;
    `,
    filter: `
      let glassUV = sourceUV + fxRefraction * vec2f(0.054 * stripe, 0.032 * stripe * sin(8.0 * p.x + t * moveWaveSpeed)) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, glassUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = image * (0.53 + 0.22 * flare) + color * (0.48 + image * 0.23);
    `,
  },
  {
    name: 'Aftertouch', poster: touch, sample: palm, contain: true, clip: aftertouchClip, grain: 0.105,
    controls: { fxHeat: 'Heat', fxDiffusion: 'Diffusion', fxTrailLength: 'Trail length', fxHeatWaves: 'Heat waves' },
    motion: { moveHandDrift: 'Hand drift', moveHeatFlow: 'Heat flow' },
    filter: `
      // The heat front travels up the image. Diffusion lags behind the illuminated edge.
      let phase = seconds * 1.256637;
      let drift = vec2f(cos(phase), sin(phase));
      let vapor = terrain(q * vec2f(3.2, 4.7) + 0.72 * drift);
      let wave = 5.85 * fxHeatWaves * (coord.y - 0.63) + phase * moveHeatFlow + 1.65 * q.x + 0.76 * vapor;
      let front = smoothstep(-0.25, 1.0, cos(wave));
      let wake = 0.5 + 0.5 * cos(wave - 1.1);
      let scale = vec2f(1.0 / aspect, 1.0) / zoom;
      let shimmer = vec2f(sin(wave * 2.0 + vapor), cos(phase + 7.0 * q.x)) * (0.008 + 0.015 * front);
      let glide = moveHandDrift * vec2f(0.10 * drift.y, 0.036 * sin(2.0 * phase));
      let falloff = smoothstep(vec2f(0), vec2f(0.22), min(uv, 1.0 - uv));
      let center = sourceUV + scale * (glide + shimmer) * falloff;
      let sampleColor = textureSampleLevel(childTexture, childSampler, center, 0.0).rgb;
      let weights = vec3f(0.50, 0.37, 0.13);
      let contact = sqrt(max(0.0, dot(sampleColor, weights) - 0.0025));
      let trail = vec2f(0.06 + 0.16 * drift.x, 0.07 + 0.04 * drift.y) * wake * fxTrailLength;
      var halo = vec3f(0.0);
      for (var i = 0; i < 16; i++) {
        let r = f32(i) / 16.0;
        let a = 2.39996 * f32(i) + noise(pixel) * 6.28;
        let ray = vec2f(cos(a), sin(a)) * fxDiffusion * (0.045 + 0.082 * wake);
        let sampleUV = center + scale * r * (ray - r * trail);
        halo += textureSampleLevel(childTexture, childSampler, sampleUV, 0.0).rgb;
      }
      let bloom = sqrt(max(0.0, dot(halo / 16.0, weights) - 0.0025));
      let plume = q - vec2f(0.45 + 0.27 * drift.x, 0.36 + 0.18 * drift.y);
      let ember = glow(plume + 0.095 * vapor, vec2f(0.51, 0.28)) * (0.30 + 0.19 * wake);
      let heat = fxHeat * contact * (0.32 + 0.72 * front) + bloom * (0.32 + 0.49 * wake) + ember;
      let red = mix(vec3f(0.19, 0.10, 0.092), vec3f(1.0, 0.30, 0.05), smoothstep(0.025, 0.51, heat));
      let processed = mix(red, vec3f(1.0, 0.81 + 0.16 * contact, 0.42 + 0.2 * contact), smoothstep(0.36, 1.16, heat));
    `,
  },
  {
    name: 'Nocturne', poster: nocturne, grain: 0.031,
    controls: { fxCurvature: 'Curvature', fxFadeWidth: 'Fade width', fxLuster: 'Luster', fxLightSpread: 'Light spread' },
    motion: { moveMoonDrift: 'Moon drift', moveLightTravel: 'Light travel' },
    paint: `
      let v = rotate(q + vec2f(0.076 * moveMoonDrift * sin(t), 0.08 * moveMoonDrift * cos(t)), -0.42);
      let d = length(v - vec2f(0.0, -0.77)) - 0.855 - 0.24 * (fxCurvature - 1.0);
      let gradient = bell((v.x + 0.47 * moveLightTravel * cos(t)) / (0.45 * fxLightSpread));
      let panel = smoothstep(-0.27 * fxFadeWidth, -0.003, d) * (1.0 - smoothstep(0.0, 0.006, d));
      let color = vec3f(0.028, 0.03, 0.043) + vec3f(0.101, 0.106, 0.126) * (0.45 + 0.53 * gradient) * fxLuster * panel
                + vec3f(0.065, 0.071, 0.084) * smoothstep(0.0, 0.23, d) * gradient;
    `,
  },
  {
    name: 'Autumn', poster: autumn, grain: 0.045,
    controls: { fxBend: 'Bend', fxSlant: 'Slant', fxSoftness: 'Softness', fxEdgeGlow: 'Edge glow' },
    motion: { moveLeafSway: 'Leaf sway', moveGlintTravel: 'Glint travel' },
    paint: `
      let x = p.x - 0.42 * fxSlant * p.y + 0.46 * fxBend * p.y * p.y + 0.072 * moveLeafSway * sin(t) - 0.084;
      let rim = bell(x / (0.018 * fxEdgeGlow)) * bell((p.y + 0.14 - 0.2 * moveGlintTravel * sin(t)) / 0.23);
      let red = mix(vec3f(0.39, 0.007, 0.083), vec3f(0.86, 0.22, 0.055), smoothstep(-0.49, 0.36, p.y - x));
      let sun = mix(vec3f(1.0, 0.51, 0.18), vec3f(1.0, 0.78, 0.44), smoothstep(0.13, 0.69, p.y + x));
      let color = mix(red, sun, smoothstep(-0.057 * fxSoftness, 0.21 * fxSoftness, x)) + vec3f(0.51, 0.24, 0.12) * fxEdgeGlow * rim;
    `,
  },
  {
    name: 'Light leaks', poster: leaks, grain: 0.051,
    controls: { fxRaySpacing: 'Ray spacing', fxRayWidth: 'Ray width', fxRayLength: 'Ray length', fxFlares: 'Flares' },
    motion: { moveRaySway: 'Ray sway', moveFlareTravel: 'Flare travel' },
    paint: `
      let v = p + vec2f(0.005 * sin(p.y * 5.2 + t), 0.041 * sin(t));
      var color = vec3f(0.095, 0.064, 0.073) + vec3f(0.5, 0.13, 0.008) * glow(v, vec2f(0.35, 0.56));
      for (var i = 0; i < 10; i++) {
        let k = f32(i);
        let seed = noise(vec2f(13.71, k + 1.0));
        let x = v.x + (k - 4.5) * 0.061 * fxRaySpacing + 0.048 * moveRaySway * cos(t * 0.79 + k) + v.y * seed * 0.043;
        let y = v.y + 0.31 * moveFlareTravel * sin(t + 14.0 * seed);
        let shaft = bell(y / (0.38 * fxRayLength)) * (bell(x / (0.035 * fxRayWidth)) * 0.39 + 0.71 * bell(x / ((0.008 + 0.008 * seed) * fxRayWidth)));
        color += mix(vec3f(0.03, 0.29, 0.35), vec3f(1.0, 0.41, 0.029), smoothstep(-0.41, 0.365, seed)) * shaft;
        color += vec3f(0.73, 0.59, 0.29) * fxFlares * glow(vec2f(x, y), vec2f(0.011, 0.077));
      }
    `,
  },
  {
    name: 'Lattice', poster: lattice, grain: 0.061,
    controls: { fxGridDensity: 'Grid density', fxDotSize: 'Dot size', fxCloudScale: 'Cloud scale', fxFlareWidth: 'Flare width' },
    motion: { moveGlowDrift: 'Glow drift', moveDotPulse: 'Dot pulse' },
    paint: `
      let v = p + vec2f(0.1 * moveGlowDrift * sin(t), 0.06 * moveGlowDrift * cos(t));
      let clouds = terrain(v * 4.1 / fxCloudScale + t * 0.27) * 0.53 + 0.47;
      let streak = glow(rotate(v - vec2f(0.21, -0.035), 0.34), vec2f(0.109 * fxFlareWidth, 0.64));
      let orange = vec3f(0.98, 0.34, 0.011) * (0.53 * clouds + 0.74 * streak);
      let dots = q * 14.5 * fxGridDensity;
      let loc = fract(dots) - 0.5;
      let size = 0.081 + 0.024 * moveDotPulse * sin(length(floor(dots)) * 0.9 - t * 4.0);
      let dotMask = 1.0 - smoothstep(size - 0.017, size + 0.012, length(loc) / fxDotSize);
      let color = vec3f(0.42, 0.055, 0.009) + orange + vec3f(0.41, 0.48, 0.43) * dotMask;
    `,
  },
  {
    name: 'Vermilion mist', poster: forest, sample: pines, grain: 0.058,
    controls: { fxLakeDepth: 'Lake depth', fxRipples: 'Ripples', fxMist: 'Mist', fxSilkWidth: 'Silk width' },
    motion: { moveMistSpeed: 'Mist speed', moveSilkSway: 'Silk sway' },
    filter: `
      let waterline = 0.5 - 0.14 * fxLakeDepth;
      let lake = max(p.y - waterline, 0.0);
      let ripple = fxRipples * step(waterline, p.y) * (0.012 * noise(vec2f(pixel.y, 3.0)) + 0.009 * cos(183.0 * lake - t * 3.0));
      let sceneUV = sourceUV + vec2f(ripple, -2.0 * lake) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, sceneUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let mist = terrain(q * vec2f(3.0, 11.0) + vec2f(t * 0.13 * moveMistSpeed, 0.0)) * 0.37 + 0.43;
      let sun = glow(p - vec2f(0.27, -0.016), vec2f(0.34, 0.35)) * fxMist * mist;
      let litImage = image * vec3f(0.89, 0.91, 0.87) + vec3f(0.014, 0.034, 0.043) + vec3f(0.45, 0.33, 0.169) * sun;
      let gate = 1.0 - smoothstep(0.039, 0.043, abs(p.x - 0.168) / fxSilkWidth);
      let silk = vec3f(0.38, 0.003, 0.053) + vec3f(0.53, 0.021, 0.029) * bell((p.y + 0.151 * moveSilkSway * cos(t)) / 0.17);
      let processed = mix(litImage, silk, gate * smoothstep(0.053, 0.44, luminance)) * (1.0 - 0.22 * step(waterline, p.y));
    `,
  },
  {
    name: 'Silver leaf', poster: silver, grain: 0.065,
    controls: { fxLeafBend: 'Leaf bend', fxLeafWidth: 'Leaf width', fxOliveLight: 'Olive light', fxSilverEdge: 'Silver edge' },
    motion: { moveLeafSwing: 'Leaf swing', moveBendSpeed: 'Bend speed' },
    paint: `
      let v = rotate(p, 0.28 + 0.22 * moveLeafSwing * sin(t));
      let x = v.x - 0.09 * fxLeafBend * cos(4.0 * v.y - t * moveBendSpeed);
      let olive = glow(v + vec2f(0.42, 0.53), vec2f(0.375, 0.52));
      let front = bell((x - 0.1) / (fxLeafWidth * max(0.01, 0.119 + 0.113 * v.y))) * smoothstep(-0.36, 0.31, v.y);
      let edge = bell((x + 0.025) / 0.275) * smoothstep(-0.25, 0.51, v.y);
      let color = vec3f(0.067, 0.067, 0.078) + vec3f(0.32, 0.35, 0.116) * fxOliveLight * olive + vec3f(0.32 * fxSilverEdge * edge + 0.73 * front);
    `,
  },
  {
    name: 'Solar pillar', poster: pillar, grain: 0.034,
    controls: { fxPillarWidth: 'Pillar width', fxPillarHeight: 'Pillar height', fxStriation: 'Striation', fxMist: 'Mist' },
    motion: { movePillarSway: 'Pillar sway', moveHeatRise: 'Heat rise' },
    paint: `
      let v = vec2f(p.x + 0.063 * movePillarSway * sin(t), p.y - 0.015 * sin(t));
      let mist = glow(v + vec2f(0.0, 0.39), vec2f(0.56, 0.49));
      let stripes = field(vec2f(27.0 * v.x, 0.11 * t)) + 0.4 * field(vec2f(66.0 * v.x, 0.17 * t));
      let core = bell(v.x / fxPillarWidth / 0.097) + 0.67 * bell(v.x / fxPillarWidth / 0.221) + 0.34 * bell(v.x / fxPillarWidth / 0.009);
      let amber = vec3f(1.14, 0.34, 0.026) * core * (0.69 + 0.5 * fxStriation * stripes) * bell((v.y + 0.105 * moveHeatRise * sin(t)) / (0.398 * fxPillarHeight));
      let color = vec3f(0.05, 0.093, 0.108) + vec3f(0.105, 0.25, 0.288) * fxMist * mist + amber;
    `,
  },
  {
    name: 'Ultraviolet', poster: ultraviolet, grain: 0.026,
    controls: { fxBandWidth: 'Band width', fxBandLength: 'Band length', fxWaveHeight: 'Wave height', fxColorSplit: 'Color split' },
    motion: { moveBandSwing: 'Band swing', moveWaveSpeed: 'Wave speed' },
    paint: `
      let v = rotate(p, -0.37 + 0.094 * moveBandSwing * sin(t));
      let d = v.y - 0.29 - 0.073 * fxWaveHeight * cos(t * moveWaveSpeed + 2.71 * v.x);
      let band = bell(d / fxBandWidth / 0.151) + 0.22 * bell(d / fxBandWidth / 0.286);
      let hue = mix(vec3f(0.47, 0.13, 0.82), vec3f(0.13, 0.23, 0.65), smoothstep(-0.49, 0.49, v.x + (fxColorSplit - 1.0) * 0.44 + 0.15 * sin(t)));
      let color = band * hue * bell(v.x / (0.66 * fxBandLength));
    `,
  },
  {
    name: 'Phosphor', poster: phosphor, grain: 0.045,
    controls: { fxPixelPitch: 'Pixel pitch', fxDotSize: 'Dot size', fxScanLines: 'Scan lines', fxBacklight: 'Backlight' },
    motion: { moveWarpSpeed: 'Warp speed', moveScanSpeed: 'Scan speed' },
    paint: `
      let pitch = max(2.0 * px, fxPixelPitch * max(4.0 * px, 0.009));
      let v = floor(q / pitch) * pitch;
      let tile = fract(q / pitch) - 0.5;
      let u = v + 0.038 * vec2f(sin(4.0 * v.y - t * moveWarpSpeed), cos(5.0 * v.x + t * moveWarpSpeed));
      let bar = (1.0 - smoothstep(0.0, 0.076, u.x - 0.34)) * bell((u.y + 0.04) / 0.182);
      let screen = 0.23 + 0.74 * fxBacklight * bell((u.x + 0.25) / 0.44) * bar + 0.14 * terrain(v * 7.0 - 0.057 * t);
      let lamp = glow(u - vec2f(0.04, 0.469), vec2f(0.46, 0.19));
      let pixels = mix(vec3f(1.0, 0.923, 0.672), vec3f(0.93, 0.89, 0.98), smoothstep(0.044, 0.32, u.y));
      let scan = 1.0 - 0.18 * fxScanLines * (1.0 - cos(212.0 * v.y - 1.6 * moveScanSpeed * t));
      let dotMask = 1.0 - smoothstep(0.23, 0.54, length(tile) / fxDotSize);
      let color = vec3f(0.083) + pixels * (screen + 0.575 * fxBacklight * lamp) * (0.25 + 0.67 * dotMask + 0.11 * scan);
    `,
    filter: `
      let cellUV = sourceUV - tile * pitch * vec2f(min(1.0, 1.0 / aspect), min(1.0, aspect)) / zoom;
      let rgbCell = pow(textureSampleLevel(childTexture, childSampler, cellUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = rgbCell * (0.33 + 0.82 * dotMask) * scan + color * 0.15;
    `,
  },
  {
    name: 'Prism balance', poster: prism, grain: 0.066,
    controls: { fxBend: 'Bend', fxShaftWidth: 'Shaft width', fxReflection: 'Reflection', fxSpectrum: 'Spectrum' },
    motion: { movePrismSwing: 'Prism swing', moveGlintTravel: 'Glint travel' },
    paint: `
      let v = rotate(q, 0.44 + 0.097 * movePrismSwing * sin(t));
      let x = v.x - 0.053 * fxBend * sin(7.0 * v.y + t);
      let shade = glow(q + vec2f(0.51, 0.593), vec2f(0.36, 0.335));
      let shaft = glow(vec2f(x, v.y - 0.328), vec2f(0.136 * fxShaftWidth, 0.309));
      let reflection = glow(vec2f(x + 0.287, v.y - 0.44), vec2f(0.151, 0.39));
      let spectral = glow(vec2f(x - 0.016, v.y - 0.038 - 0.083 * moveGlintTravel * cos(t)), vec2f(0.104, 0.107));
      let fire = mix(vec3f(0.67, 0.32, 0.044), vec3f(0.43, 0.026, 0.081), smoothstep(-0.036, 0.057, x));
      let color = vec3f(0.102, 0.099, 0.109) + vec3f(0.86 * shade + 0.78 * shaft + 0.16 * fxReflection * reflection) + fxSpectrum * spectral * fire;
    `,
  },
  {
    name: 'Reeded moss', poster: moss, grain: 0.041,
    controls: { fxReeds: ['Reeds', 36, 4, 80], fxRefraction: 'Refraction', fxGloss: 'Gloss', fxSkylight: 'Skylight' },
    motion: { moveReedTravel: 'Reed travel', moveLightSweep: 'Light sweep' },
    paint: `
      let rib = fract(q.x * fxReeds + 0.37 * moveReedTravel * sin(t)) - 0.5;
      let shift = rib * fxRefraction * 0.051 / sqrt(0.31 - rib * rib);
      let v = p + vec2f(shift, 0.021 * cos(rib * 5.0));
      let light = glow(v - vec2f(0.071 * moveLightSweep * sin(t), -0.39 + 0.11 * cos(t)), vec2f(0.32, 0.372));
      let base = glow(v - vec2f(0.146 * moveLightSweep * cos(t), 0.34), vec2f(0.41, 0.21));
      let gloss = 0.39 + 0.57 * fxGloss * bell((rib + 0.158) / 0.235) + 0.32 * fxGloss * bell((rib - 0.33) / 0.081);
      let color = vec3f(0.057, 0.068, 0.047) + (vec3f(0.438, 0.493, 0.394) * fxSkylight * light + vec3f(0.232, 0.251, 0.137) * base) * gloss;
    `,
    filter: `
      let glassUV = sourceUV + vec2f(shift, 0.011 * sin(t + 4.0 * rib)) / zoom;
      let image = pow(textureSampleLevel(childTexture, childSampler, glassUV, 0.0).rgb, vec3f(1.0 / 2.2));
      let processed = image * vec3f(0.83, 0.97, 0.77) * gloss + 0.46 * color;
    `,
  },
  {
    name: 'Contour drift', poster: contour, grain: 0.022,
    controls: { fxContourDensity: 'Contour density', fxLineWeight: 'Line weight', fxMeander: 'Meander', fxTrailWidth: 'Trail width' },
    motion: { moveMapDrift: 'Map drift', moveTrailSpeed: 'Trail speed' },
    paint: `
      let v = q + vec2f(0.047 * moveMapDrift * t, 0.019 * moveMapDrift * cos(t));
      let hill = terrain(v * 3.2 + vec2f(0.26 * terrain(v * 5.1), 0.44));
      let path = 0.172 * fxMeander * sin(v.y * 6.3) + 0.063 * cos(v.y * 19.0) + 0.037 * cos(v.y * 39.0);
      let road = v.x - path;
      let mask = 1.0 - smoothstep(-0.045, 0.098, road);
      let distance = abs(fract(19.0 * fxContourDensity * hill) - 0.5);
      let line = 1.0 - smoothstep(0.02, 0.094, distance / fxLineWeight);
      let cyan = vec3f(0.012, 0.32, 0.40);
      let violet = vec3f(0.84, 0.07, 0.98);
      let trail = bell(road / (0.006 * fxTrailWidth)) * smoothstep(0.3, 0.49, fract(v.y * 59.0 - t * 1.7 * moveTrailSpeed));
      var color = vec3f(0.016, 0.051, 0.062) + cyan * mask * (line * 0.5 + 0.33 * hill + 0.13)
                + violet * trail + cyan * bell(road / (0.034 * fxTrailWidth)) * 0.36;
      for (var i = 0; i < 4; i++) {
        let y = f32(i) * 0.293 - 0.45;
        let x = 0.172 * fxMeander * sin(y * 6.3) + 0.063 * cos(y * 19.0) + 0.037 * cos(y * 39.0);
        let d = length(v - vec2f(x, y));
        let pulse = fract(t * 0.74 * moveTrailSpeed - f32(i) / 4.0);
        color += cyan * 2.0 * (bell((d - 0.014) / 0.0016) + bell((d - pulse * 0.062) / 0.002) * (1.0 - pulse));
        let gap = abs(rotate(v - vec2f(x + 0.264, y - 0.081), 0.7854));
        color += violet * bell(min(gap.x, gap.y) / 0.0023) * bell(max(gap.x, gap.y) / 0.012);
      }
    `,
  },
  {
    name: 'Tidal type', poster: crest, grain: 0.006,
    controls: { fxTypeSize: 'Type size', fxDotWeight: 'Dot weight', fxCurl: 'Curl', fxFoam: 'Foam' },
    motion: { moveCrestSway: 'Crest sway', moveTypeFlow: 'Type flow' },
    paint: `
      let v = q - vec2f(0.109 + 0.047 * moveCrestSway * sin(t), -0.019 + 0.031 * moveCrestSway * cos(1.6 * t));
      let crest = vec2f(v.x + 0.077 * cos(v.y * 7.0 + t), v.y);
      let distance = length(crest);
      let angle = atan2(crest.y, crest.x);
      let curl = distance + 0.063 * sin(angle * 2.0 + t) - 0.319 * fxCurl;
      let seam = max(smoothstep(-0.214, 0.142, -v.x), smoothstep(0.075, 0.227, v.y));
      let lip = length(vec2f(v.x - 0.49, (v.y + 0.41) * 1.025)) - 0.817;
      let tube = bell(mix(curl, lip, smoothstep(-0.12, 0.07, v.y)) / 0.139) * seam;
      let foam = glow(v - vec2f(-0.047, -0.244), vec2f(0.227, 0.13));
      let wall = glow(v - vec2f(-0.641, 0.286), vec2f(0.427, 0.198));
      let spray = glow(v - vec2f(0.051, -0.164), vec2f(0.069, 0.081));
      let swell = max(tube, wall) + (0.71 * foam + 0.61 * spray) * fxFoam;
      let rows = v / fxTypeSize * min(213.0, 0.385 / px);
      let slice = floor(rows.y);
      let offset = noise(vec2f(slice, 13.0));
      let flow = vec2f(rows.x - 26.0 * moveTypeFlow * t * (offset + 0.51), rows.y);
      let cell = floor(flow);
      let bits = noise(cell) + 0.41 * noise(floor(cell * vec2f(0.19, 1)));
      let glyph = smoothstep(0.41, 0.52, bits + 0.38 * swell + 0.46 * offset);
      let dotMask = 1.0 - smoothstep(0.22, 0.55, length(fract(flow) - 0.5) / fxDotWeight);
      let ink = mix(vec3f(0.17, 0.35, 0.45), vec3f(0.914, 0.907, 0.971), max(foam, spray));
      let color = ink * swell * (1.56 * glyph * dotMask + 0.67 * bell(offset / 0.13) * dotMask);
    `,
    filter: `
      let processed = ink * (1.15 * luminance * dotMask + 0.73 * glyph * luminance) + 0.6 * color;
    `,
  },
]
