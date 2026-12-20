// Bioluminescent ASCII subjects for dark screens. Compile only the geometry used in the chosen scene.
import { creation } from './meduse-hands'
import type { ShaderPreset } from './artwork'

const tools = `
    // Keep an extra band of bright glyphs along silhouettes and a dark centre in each eye.
    fn enamel(d: f32) -> f32 {
      return (0.53 + 0.41 * bell((d - 0.88) * 7.0)) * (1.0 - smoothstep(0.96, 1.07, d));
    }

    fn oval(v: vec2f, x: f32, y: f32, rx: f32, ry: f32) -> f32 {
      return enamel(length((v - vec2f(x, y)) / vec2f(rx, ry)));
    }

    fn strand(v: vec2f, a: vec2f, b: vec2f, r: f32) -> f32 {
      let d = b - a;
      let s = clamp(dot(v - a, d) / dot(d, d), 0.0, 1.0);
      return 1.0 - smoothstep(r * 0.52, r + 0.022, length(v - a - s * d));
    }

    fn eye(v: vec2f, centre: vec2f, base: f32) -> f32 {
      let d = length(v - centre);
      return mix(1.37 * bell((d - 0.122) * 18.0), base, smoothstep(0.15, 0.21, d));
    }
`

const athlete = `
    fn person(p: vec2f, hip: vec2f, shoulder: vec2f) -> f32 {
      let head = shoulder + normalize(shoulder - hip) * 0.326;
      return 1.24 * oval(p, head.x, head.y, 0.203, 0.238) +
        strand(p, hip, shoulder, 0.213) + 0.29 * strand(p, hip, shoulder, 0.131);
    }

    fn limbs(p: vec2f, hip: vec2f, knee: vec2f, foot: vec2f, shoulder: vec2f, elbow: vec2f, hand: vec2f, j: i32) -> f32 {
      let leg = max(strand(p, hip, knee, 0.127), strand(p, knee, foot, 0.102));
      let arm = max(strand(p, shoulder, elbow, 0.103), strand(p, elbow, hand, 0.084));
      let shoe = strand(p, foot, foot + vec2f(0.166, 0.012), 0.086);
      return max(arm, max(leg, shoe)) * select(0.561, 0.94, j == 1);
    }
`

const jelly = `
    fn jelly(local: vec2f, push: f32, beat: f32, flow: f32, phase: f32, cellSize: f32) -> f32 {
      let swell = 0.5 + 0.5 * push;
      let y = local.y;
      let width = 0.94 + 0.12 * push;
      let x = local.x / width;
      let rimY = 0.15 + 0.049 * sin(14.0 * x + 0.5 * sin(beat)) - 0.088 * swell;
      let dome = length(vec2f(x, min(0.0, y - 0.08) / (0.95 - 0.13 * push)));
      let crown = 1.0 - smoothstep(0.947, 1.055, dome);
      let skirt = 1.0 - smoothstep(rimY - 0.038, rimY + 0.07, y);
      let ribs = 0.5 + 0.5 * cos(21.3 * x / (1.14 + 0.61 * y) + 0.43 * sin(beat));
      let shine = glow(vec2f(x + 0.32, y + 0.51), vec2f(0.44, 0.26));
      let cape = crown * skirt * (0.28 + 0.14 * ribs + 0.32 * shine + 0.2 * bell((dome - 0.78) / 0.14));
      let edge = 0.65 * bell((dome - 0.95) / 0.074) * skirt;
      let hem = 0.81 * bell((y - rimY) / 0.079) * crown;
      let ring = 0.37 * bell((y + 0.08 + 0.15 * (1.0 - x * x)) / 0.061) * crown;
      var intensity = cape + edge + hem + ring;

      if (y > -0.16) {
        let v = max(0.0, y);
        let sway = v * 0.125 * sin(1.95 * v - flow * 0.96 + phase);
        let bend = v * 0.087 * sin(2.64 * v - beat * 0.74);
        let span = 0.94 + 0.119 * sin(beat - v * 1.8);
        let tip = smoothstep(-0.16, 0.22, y);
        let core = x - sway;
        intensity += 0.23 * glow(vec2f(core, y - 0.21), vec2f(0.48, 0.78));
        for (var j = 0; j < 11; j++) {
          let n = f32(j) - 5.0;
          let a = n * 0.177;
          let mid = abs(n) <= 1.0;
          let seed = phase + n * 7.79;
          let len = select(2.78 + 0.87 * sin(2.77 * n + phase), 1.74 + 0.42 * cos(seed), mid);
          let taper = 1.0 - smoothstep(0.17, len, v);
          let wavelet = 0.17 * sin(3.12 * v - flow * 1.24 + seed);
          let trace = a * (span + v * 0.07) + sway + bend * cos(seed) + wavelet * tip + 0.06 * v * sin(seed + 0.66 * flow);
          let twirl = 0.5 + 0.5 * sin(9.0 * v + seed - beat);
          let thread = select(0.038, 0.076 + 0.067 * twirl, mid);
          let stroke = max(0.45 * cellSize, thread * (0.53 + 0.63 * taper));
          let line = bell((local.x - trace) / stroke);
          intensity += (0.53 + 0.29 * twirl) * line * sqrt(taper) * tip;
        }
      }
      return intensity;
    }
`

// Clownfish. The white bands curve around the body.
const clownfish = `
    let tail = rotate(v + vec2f(0.68, 0.0), wag);
    l = oval(tail, -0.39, 0.0, 0.29, 0.36) + oval(tail, -0.18, 0.0, 0.31, 0.16);
    l += 0.74 * oval(v, -0.13, -0.48, 0.53, 0.21 + 0.04 * push);
    l += 0.76 * oval(v, -0.27, 0.45, 0.35, 0.2);
    let body = oval(v, 0.12, 0.0, 0.99, 0.57);
    let band = cos(10.2 * (x + 0.27 * y * y) + 1.0);
    l = mix(l, body * (0.94 + 1.06 * smoothstep(0.1, 0.65, band)), smoothstep(0.0, 0.25, body));
    l += 0.46 * oval(rotate(v - vec2f(0.2, 0.13), wag - 0.4), 0.0, 0.0, 0.21, 0.11);
    return eye(v, vec2f(0.75, -0.09), l);
`

// Manta. A travelling wave lifts both wingtips.
const mantaRay = `
    let z = y + 0.29 * u * u * sin(beat - u * 1.2);
    let span = 1.51 + 0.13 * push;
    let edge = (0.75 - 0.49 * u) * (1.0 - 0.3 * u);
    let wing = abs(z + 0.16 * u) / max(0.035, edge);
    l = enamel(max(u / span, wing)) * (0.91 + 0.22 * cos(13.0 * z));
    l += 0.6 * oval(v, 0.0, -0.12, 0.31, 0.69);
    l += strand(side, vec2f(0.19, -0.53), vec2f(0.28, -0.95), 0.077);
    let whip = 0.19 * sin(beat - y * 3.2) * max(0.0, y - 0.42);
    l += strand(v - vec2f(whip, 0.0), vec2f(0.0, 0.36), vec2f(0.0, 1.63), 0.048);
    return l;
`

// Whale, with a fluke and two arcs of spray.
const whale = `
    let tail = rotate(v - vec2f(-0.49, 0.21), 0.35 + wag);
    l = oval(tail, -0.28, 0.0, 0.62, 0.19);
    let tip = tail + vec2f(0.86, 0.08);
    l += oval(rotate(tip, 0.58), -0.19, 0.0, 0.35, 0.125);
    l += oval(rotate(tip, -0.83), 0.19, 0.0, 0.35, 0.13);
    l = max(l, oval(v, 0.26, 0.05, 0.98, 0.57));
    l += 0.48 * oval(v, 0.49, 0.34, 0.65, 0.21);
    l += oval(rotate(v - vec2f(0.02, 0.42), wag - 0.61), -0.18, 0.0, 0.36, 0.12);
    let jet = vec2f(abs(x - 0.42), y);
    let height = 0.88 + 0.15 * push;
    l += 0.7 * strand(jet, vec2f(0.0, -0.45), vec2f(0.0, -height), 0.048);
    l += 0.72 * strand(jet, vec2f(0.0, -height), vec2f(0.21, -height - 0.17), 0.058);
    l += oval(jet, 0.32, -height - 0.09, 0.086, 0.09);
    return eye(v, vec2f(0.84, 0.02), l);
`

// Swimming turtle. Flippers hinge at the shoulders.
const seaTurtle = `
    let fin = rotate(side - vec2f(0.5, -0.38), 0.29 + push * 0.53);
    l = oval(fin, 0.39, 0.0, 0.55, 0.18);
    let foot = rotate(side - vec2f(0.38, 0.55), 0.81 - wag);
    l += oval(foot, 0.22, 0.0, 0.32, 0.16);
    l += oval(v, 0.0, -0.96, 0.235, 0.31);
    let shell = length(v / vec2f(0.72, 0.87));
    let scutes = cos(y * 10.1 + 1.4 * cos(x * 7.0)) + cos(x * 12.0);
    if (shell < 1.05) { l = enamel(shell) + 0.46 * smoothstep(0.32, 1.31, scutes); }
    return l;
`

// Four paired arms curl at slightly different rates.
const octopus = `
    for (var arm = 0; arm < 4; arm++) {
      let a = f32(arm);
      let d = y + 0.02;
      let root = 0.094 + 0.166 * a;
      let endY = 1.34 - 0.107 * a + 0.16 * sin(beat * 0.72 + a);
      let curl = sin(5.4 * d - beat + a * 1.24);
      let path = root * (1.0 + d) + 0.16 * curl * d;
      let armWidth = 0.115 - 0.052 * clamp(d, 0.0, 1.0);
      l += bell((u - path) / armWidth) * smoothstep(-0.29, 0.14, d) * (1.0 - smoothstep(endY - 0.24, endY, d));
    }
    l = max(l, oval(v, 0.0, -0.4, 0.71, 0.78 + push * 0.06));
    return eye(side, vec2f(0.32, -0.22), l);
`

// Seahorse with a coronet, ribbed body and coiled tail.
const seahorse = `
    l = oval(v, 0.0, -0.77, 0.42, 0.37);
    l = max(l, oval(v, 0.46, -0.72, 0.46, 0.116));
    l += strand(v, vec2f(-0.1, -0.99), vec2f(-0.27, -1.32), 0.11);
    l += 0.92 * oval(v, -0.26, -0.34, 0.21, 0.53);
    l += 0.65 * oval(v, -0.48, 0.0, 0.21 + 0.09 * push, 0.39);
    l = max(l, oval(v, -0.1, 0.13, 0.426, 0.59) * (1.14 + 0.39 * cos(26.0 * y + x * 3.5)));
    let coil = rotate(v - vec2f(0.04, 0.857), 0.11 * push);
    let a = atan2(-coil.y, -coil.x + 0.0001);
    let dist = length(coil);
    let r = 0.282 + 0.06 * a;
    l += 0.92 * bell((dist - r) / 0.102) + 0.72 * oval(coil, -0.05, 0.02, 0.13, 0.115);
    l += strand(v, vec2f(-0.25, 0.42), vec2f(-0.29, 0.83), 0.13);
    return eye(v, vec2f(0.15, -0.86), l);
`

// Crab claws open around their hinge.
const crab = `
    for (var leg = 0; leg < 3; leg++) {
      let a = f32(leg);
      let knee = vec2f(1.09 - 0.11 * a, 0.08 + 0.27 * a + 0.08 * sin(a + beat));
      l += 0.74 * strand(side, vec2f(0.49, 0.18 + a * 0.08), knee, 0.069);
      l += 0.74 * strand(side, knee, knee + vec2f(0.21, 0.28), 0.067);
    }
    let claw = rotate(side - vec2f(1.07, -0.6), 0.23 * push);
    l += strand(side, vec2f(0.53, 0.0), vec2f(1.09, -0.45), 0.11);
    l += oval(claw, 0.0, 0.0, 0.35, 0.247);
    l += strand(claw, vec2f(0.21, -0.09), vec2f(0.098 + wag, -0.56), 0.105);
    l += strand(claw, vec2f(-0.16, -0.1), vec2f(-0.19, -0.44), 0.1);
    l = max(l, oval(v, 0.0, 0.08, 0.76, 0.51));
    l += oval(side, 0.29, -0.4, 0.18, 0.2);
    return eye(side, vec2f(0.29, -0.42), l);
`

// Five tapered arms and a chain of tube feet along each.
const starfish = `
    let z = rotate(v, 0.23 * push);
    let a = atan2(z.x, -z.y + 0.0001);
    let r = length(z);
    let angle = (fract(0.795775 * a + 0.5) - 0.5) * 1.256637;
    let arm = r * cos(angle);
    let d = r * sin(angle) - 0.1 * arm * sin(beat - 3.0 * arm);
    let w = 0.361 - 0.238 * arm;
    l = enamel(max(arm / 1.27, abs(d) / max(0.035, w)));
    l += 0.69 * bell(d * 12.0) * (0.65 + 0.35 * cos(32.0 * arm)) * (1.0 - smoothstep(1.1, 1.26, arm));
    return max(l, oval(v, 0.0, 0.0, 0.42, 0.42));
`

// Nautilus. A logarithmic spiral divides the chambers.
const nautilus = `
    let c = rotate(v + vec2f(0.248, 0.14), wag);
    let a = atan2(c.y, c.x + 0.0001);
    let r = length(c);
    let s = fract(1.05 * log(max(r, 0.01)) - a * 0.159155);
    l = enamel(r / 0.92) * (0.66 + 0.44 * pow(abs(cos(a * 9.0 + r * 2.8)), 4.0));
    l += 0.79 * bell(8.0 * (s - 0.45)) * (1.0 - smoothstep(0.8, 0.91, r));
    l += oval(v, 0.59, 0.36, 0.344, 0.295);
    for (var j = 0; j < 5; j++) {
      let t = f32(j) - 2.0;
      let tentacle = 0.41 + t * (x - 0.52) * 0.19 + 0.128 * sin(7.0 * x - beat + t);
      l += 0.77 * bell((y - tentacle) * 18.0) * smoothstep(0.55, 0.87, x) * (1.0 - smoothstep(1.09, 1.49, x));
    }
    return eye(v, vec2f(0.68, 0.3), l);
`

// Shark. The caudal fin leads the wave through the body.
const shark = `
    let z = y + wag * max(0.0, -x);
    let tail = vec2f(x, abs(z));
    let halfSpan = 0.38 * sqrt(max(0.0, 1.0 - pow(abs((x - 0.02) / 1.34), 2.0))) * (1.0 + 0.45 * x);
    l = enamel(abs(z) / max(0.012, halfSpan)) * (1.0 - smoothstep(1.28, 1.36, abs(x)));
    l += strand(tail, vec2f(-0.88, 0.0), vec2f(-1.39, 0.58), 0.091);
    l += oval(tail, -1.06, 0.12, 0.214, 0.14);
    let dorsal = clamp(-y - 0.23, 0.0, 0.56);
    l = max(l, enamel(max(abs(x + 0.46 * dorsal) / max(0.017, 0.31 - 0.46 * dorsal), abs(y + 0.49) / 0.335)));
    l += 0.8 * oval(rotate(v - vec2f(0.04, 0.43), 0.8), 0.0, 0.0, 0.11, 0.41);
    if (x > 0.24 && x < 0.57 && abs(z) < 0.18) { l *= 0.45 + 0.45 * cos(55.0 * x); }
    return eye(v, vec2f(0.92, -0.07), l);
`

// Squid. The mantle contracts as a pair of longer tentacles unfurls.
const squid = `
    let fin = rotate(side - vec2f(0.32, -0.8), 0.85 - wag);
    l = 0.87 * oval(fin, 0.0, 0.0, 0.61, 0.19);
    let w = 0.48 - 0.09 * push;
    l = max(l, oval(v, 0.0, -0.52, w, 0.89));
    l += oval(v, 0.0, 0.19, 0.44, 0.29);
    for (var j = 0; j < 4; j++) {
      let a = f32(j);
      let d = 0.05 + a * 0.113 + 0.129 * y * sin(4.0 * y + a - beat) + 0.12 * a * (y - 0.36);
      let limit = select(1.13 + 0.1 * sin(beat + a), 1.65, j == 3);
      l += 0.76 * bell((u - d) / 0.055) * smoothstep(0.21, 0.42, y) * (1.0 - smoothstep(limit - 0.25, limit, y));
    }
    return eye(side, vec2f(0.26, 0.158), l);
`

// Pufferfish inflates, moving its spines apart.
const pufferfish = `
    let z = v / (1.0 + 0.135 * push);
    let a = atan2(z.y, z.x + 0.0001);
    let d = length(z);
    let spike = pow(abs(cos(10.0 * a)), 7.0);
    l = enamel(d / (0.864 + 0.245 * spike));
    if (d < 0.78) {
      let spot = fract(z * 2.63 + vec2f(0.5, 0.22)) - 0.5;
      l *= 0.4 + 0.89 * smoothstep(0.11, 0.253, length(spot));
    }
    l += oval(rotate(z + vec2f(1.0, 0.0), wag), -0.041, 0.0, 0.184, 0.305);
    l += oval(z, 0.91, 0.14, 0.161, 0.09);
    return eye(z, vec2f(0.523, -0.196), l);
`

// Anchor swings from its ring.
const anchor = `
    let z = rotate(v + vec2f(0.0, 0.96), 0.12 * push) - vec2f(0.0, 0.96);
    let halfSpan = vec2f(abs(z.x), z.y);
    l = enamel(abs(length(z + vec2f(0.0, 0.92)) - 0.234) / 0.098);
    l += strand(z, vec2f(0.0, -0.75), vec2f(0.0, 1.09), 0.122);
    l += strand(halfSpan, vec2f(0.0, -0.411), vec2f(0.65, -0.411), 0.101);
    l += enamel(abs(length(z - vec2f(0.0, 0.12)) - 0.868) / 0.122) * smoothstep(0.18, 0.42, z.y);
    l += strand(halfSpan, vec2f(0.92, 0.127), vec2f(0.61, 0.38), 0.088);
    l += strand(halfSpan, vec2f(0.92, 0.127), vec2f(1.06, 0.47), 0.088);
    return l;
`

// Scallop. Light runs out from the hinge along the ribs.
const scallop = `
    let z = v - vec2f(0.0, 0.73);
    let a = atan2(z.x, -z.y + 0.0001);
    let r = length(z);
    let rib = cos(33.0 * a);
    let rim = 1.68 - 0.28 * a * a + 0.05 * rib;
    let fan = enamel(max(r / max(0.001, rim), abs(a) / 1.03));
    let gloss = 0.91 + 0.41 * rib + 0.28 * cos(7.5 * r - beat + a);
    l = fan * gloss;
    l += 0.83 * oval(rotate(side - vec2f(0.23, 0.67), -0.31), 0.0, 0.0, 0.321, 0.131);
    return l;
`

// Submarine. Three portholes, a periscope and a turning propeller.
const submarine = `
    l = enamel(length(vec2f(max(0.0, u - 0.62), y)) / 0.516);
    l += 0.49 * bell((y + 0.299) * 15.0) * (1.0 - smoothstep(0.76, 0.95, u));
    l += oval(v, 0.09, -0.533, 0.38, 0.242);
    l += strand(v, vec2f(0.115, -0.65), vec2f(0.115, -1.065), 0.088);
    l += strand(v, vec2f(0.115, -1.065), vec2f(0.41, -1.065), 0.088);
    l += strand(v, vec2f(-1.07, 0.0), vec2f(-1.32, 0.0), 0.096);
    l += oval(v, -1.33, 0.0, 0.082, 0.12 + 0.22 * abs(cos(2.7 * beat)));
    if (u < 0.72) { l = eye(vec2f(x - round(x * 2.1) / 2.1, y), vec2f(0.0, 0.0), l); }
    return l;
`

// A tilted satellite, with a parabolic antenna and two banks of solar cells.
const satellite = `
    let z = rotate(v, -0.65 + 0.083 * push);
    let b = abs(z.x);
    l = 0.72 * strand(z, vec2f(-1.351, 0), vec2f(1.351, 0), 0.062);
    if (b > 0.451) {
      let panel = enamel(max(abs(b - 0.95) / 0.49, abs(z.y) / 0.37));
      return l + panel * (0.979 - 0.368 * cos(19.2 * (b - 0.46)) + 0.135 * cos(20.0 * z.y));
    }
    l += enamel(max(b / 0.354, abs(z.y - 0.111) / 0.66));
    l += strand(z, vec2f(0, -0.49), vec2f(0, -1.03), 0.064);
    l += oval(z, 0.0, -1.05, 0.121, 0.113);
    l += 1.15 * bell((z.y + 0.635 + 0.966 * b * b) * 9.0);
    return l + 0.722 * bell((z.y - 0.772) * 7.0) * bell(z.x * 2.77);
`

// A pair of headphones, with the earcups pulsing slightly outwards.
const headphones = `
    let z = v + vec2f(0.0, 0.038);
    l = bell((length(z) - 1.03) * 7.49) * (1.0 - smoothstep(0.09, 0.371, z.y));
    let ear = rotate(side - vec2f(0.842 + 0.055 * push, 0.539), -0.235);
    l += oval(ear, 0.147, 0.0, 0.263, 0.43);
    l += enamel(max(abs(ear.x + 0.145) / 0.176, abs(ear.y) / 0.563)) * (1.03 + 0.319 * push);
    return l;
`

// A walker. Opposed arms and legs, feet roll from heel to toe.
const walking = `
    let hip = vec2f(-0.031, 0.13 - 0.07 * push * push);
    let shoulder = hip + vec2f(0.04, -0.724);
    l = person(v, hip, shoulder);
    for (var j = 0; j < 2; j++) {
      let a = beat + 1.24 + 3.141593 * f32(j);
      let stepX = sin(a);
      let knee = hip + vec2f(0.307 * stepX + 0.088, 0.501);
      let heel = knee + vec2f(0.301 * stepX - 0.14, 0.463 - 0.174 * max(0.0, cos(a)));
      let elbow = shoulder + vec2f(-0.27 * stepX - 0.051, 0.378);
      let hand = elbow + vec2f(-0.156 * stepX + 0.174, 0.246);
      l += limbs(v, hip, knee, heel, shoulder, elbow, hand, j);
    }
    return l;
`

// Jumping jacks, from feet together to arms overhead.
const jumpingJacks = `
    let f = 0.5 + 0.5 * sin(beat * 1.47 + 0.74);
    let hip = vec2f(0.0, 0.147 - 0.13 * sin(3.14159 * f));
    let shoulder = hip - vec2f(0.0, 0.657);
    let d = 0.23 + 2.25 * f;
    let reach = vec2f(sin(d), cos(d));
    let elbow = shoulder + reach * 0.517;
    let knee = hip + vec2f(0.108 + 0.278 * f, 0.483);
    let ankle = knee + vec2f(0.38 * f, 0.461);
    return person(v, hip, shoulder) + limbs(side, hip, knee, ankle, shoulder, elbow, elbow + reach * 0.45, 1);
`

// Sprinter. The trailing ankle lifts to recover under the hip.
const running = `
    let hip = vec2f(-0.146, 0.113 - 0.082 * push * push);
    let shoulder = hip + vec2f(0.35, -0.661);
    l = person(v, hip, shoulder);
    for (var j = 0; j < 2; j++) {
      let a = beat * 1.78 + 3.141593 * f32(j) + 0.6;
      let phaseX = sin(a);
      let thigh = 1.131 * phaseX + 0.34;
      let shin = thigh - 0.95 - 0.613 * cos(a);
      let knee = hip + 0.62 * vec2f(sin(thigh), cos(thigh));
      let heel = knee + 0.592 * vec2f(sin(shin), cos(shin));
      let elbow = shoulder + vec2f(-0.435 * phaseX - 0.06, 0.268);
      let hand = elbow + vec2f(0.196 - 0.196 * phaseX, 0.338 * phaseX);
      l += limbs(v, hip, knee, heel, shoulder, elbow, hand, j);
    }
    return l;
`

// Rider and bicycle. The pedals stay on opposite sides of the crank.
const cycling = `
    let z = v - vec2f(0.0, 0.6);
    let hub = vec2f(abs(z.x) - 0.888, z.y);
    let spokes = 0.5 + 0.5 * cos(6.0 * (atan2(hub.y, hub.x + 0.0001) - beat));
    l = enamel(abs(length(hub) - 0.537) / 0.077) + 0.28 * spokes * (1.0 - smoothstep(0.4, 0.55, length(hub)));
    let seat = vec2f(-0.389, -0.135);
    let bar = vec2f(0.64, -0.189);
    let crank = vec2f(-0.06, 0.562);
    l += strand(v, seat, vec2f(-0.888, 0.6), 0.058) + strand(v, vec2f(-0.888, 0.6), crank, 0.058);
    l += strand(v, bar, vec2f(0.888, 0.6), 0.066) + strand(v, bar, crank, 0.056);
    l += strand(v, bar, seat, 0.052);
    let shoulder = seat + vec2f(0.604, -0.515 + 0.04 * push);
    l += person(v, seat, shoulder);
    for (var j = 0; j < 2; j++) {
      let a = beat * 1.61 + 3.141593 * f32(j);
      let foot = crank + 0.229 * vec2f(cos(a), sin(a));
      let knee = vec2f(0.124 + 0.11 * cos(a), 0.123 + 0.187 * sin(a));
      l += limbs(v, seat, knee, foot, shoulder, shoulder + vec2f(0.331, 0.12), bar, j);
    }
    return l;
`

// Keepie-uppie. The ball meets the instep at the bottom of its arc.
const football = `
    let hip = vec2f(-0.24, 0.124);
    let shoulder = hip + vec2f(-0.114, -0.71);
    let jump = abs(sin(beat));
    let foot = vec2f(0.703, 0.506 + 0.54 * jump);
    l = person(v, hip, shoulder);
    l += limbs(v, hip, vec2f(-0.414, 0.674), vec2f(-0.551, 1.159), shoulder, vec2f(-0.78, -0.32), vec2f(-1.06, -0.24), 0);
    l += limbs(v, hip, vec2f(0.253, 0.375 + 0.173 * jump), foot, shoulder, vec2f(0.02, -0.2), vec2f(0.39, -0.261), 1);
    let ball = rotate(v - vec2f(0.806, 0.148 - 1.128 * jump), beat);
    return l + enamel(length(ball) / 0.283) * (0.32 + 0.99 * smoothstep(0.078, 0.117, length(ball)));
`

// A spinning basketball with curved seams.
const basketball = `
    let z = rotate(v, 0.46 * beat);
    let r = length(z);
    let seam = min(min(abs(z.x), abs(z.y)), abs(abs(z.x) - 0.53 - 0.493 * z.y * z.y));
    return enamel(r / 1.085) * (0.09 + 1.29 * smoothstep(0.026, 0.077, seam)) + 0.27 * bell((r - 1.023) * 21.0);
`

// Five-point star with a second, smaller flare.
const stars = `
    let z = rotate(v, 0.24 * push);
    let a = atan2(z.x, -z.y + 0.0001);
    let r = length(z) / (1.0 + 0.102 * push);
    let f = abs(fract(a * 0.795775 + 0.5) - 0.5);
    let d = r * cos(1.256637 * f - 1.058) / 0.661;
    let light = v - vec2f(0.892, -0.847);
    let flare = exp(-12.0 * sqrt(abs(light.x * light.y))) * bell(length(light) / 0.28);
    return enamel(d) * (0.714 + 0.814 * bell((d - 0.81) / 0.181)) + (1.0 - push) * flare;
`

// The back half of the rings is hidden by the planet.
const saturn = `
    let z = rotate(v, 0.427 + 0.112 * push);
    let r = length(z);
    let d = length(z / vec2f(1.0, 0.274));
    l = enamel(r / 0.841) * (1.02 + 0.386 * sin(19.0 * z.y + r * r * 2.1 + beat));
    if (r > 0.829 || z.y > 0.0) {
      l += 1.122 * bell((d - 1.291) * 7.0) + 0.57 * bell((d - 1.547) * 20.0);
    }
    return l;
`

// A comet and three separate trails of dust.
const comet = `
    let z = rotate(v - vec2f(0.54, -0.38), 0.54);
    let a = clamp(-z.x, 0.0, 2.4);
    let d = length(z);
    l = enamel(d / 0.443) + 0.721 * bell(d * 3.0);
    for (var j = 0; j < 3; j++) {
      let k = f32(j) - 1.0;
      let line = z.y - 0.07 * sin(a * 4.0 - beat + k) - k * (0.153 + 0.1 * a);
      l += bell(line / (0.137 - 0.038 * a)) * smoothstep(0.01, 0.427, a) * (1.0 - smoothstep(0.423, 2.073 - 0.37 * k, a));
    }
    return l;
`

// A rocket with swept fins and a flickering exhaust.
const rocket = `
    let z = rotate(v, -0.614);
    let h = z.y;
    let b = abs(z.x);
    let r = length((z + vec2f(0.0, 0.241)) / vec2f(0.468, 1.094));
    l = enamel(r) * (1.0 - smoothstep(0.459, 0.539, h));
    l += strand(vec2f(b, h), vec2f(0.333, 0.137), vec2f(0.662, 0.668), 0.16);
    l += 0.95 * bell(b / 0.156) * bell((h - 0.833) / (0.34 + 0.089 * sin(5.0 * beat)));
    l += 0.658 * bell((h + 0.733) * 15.0) * (1.0 - smoothstep(0.29, 0.46, b));
    return eye(z * 0.646, vec2f(0.0, -0.143), l);
`

// Butterfly. Both wings fold along the thorax.
const butterfly = `
    let z = vec2f(u / (0.776 + 0.224 * cos(beat * 2.56)), y);
    let wing = rotate(z - vec2f(0.665, -0.39), 0.823);
    let low = rotate(z - vec2f(0.551, 0.524), -0.68);
    l = max(oval(wing, 0.0, 0.0, 0.461, 0.896), oval(low, 0.0, 0.0, 0.399, 0.62));
    l *= 0.786 + 0.421 * cos(14.0 * atan2(z.y, z.x + 0.001));
    l += oval(wing, 0.0, -0.341, 0.225, 0.227) + oval(low, 0.011, 0.131, 0.17, 0.191);
    l += oval(v, 0.0, 0.067, 0.133, 0.794);
    l += strand(side, vec2f(0.0, -0.538), vec2f(0.32, -1.047), 0.045);
    return l;
`

// A flower turns, the ray florets breathe around the seed head.
const flower = `
    let z = rotate(v, 0.241 * beat);
    let r = length(z);
    let a = atan2(z.x, -z.y + 0.0001);
    let f = (fract(1.432395 * a + 0.5) - 0.5) * 0.698132;
    let petal = r * vec2f(sin(f), cos(f));
    l = oval(petal, 0.0, 0.756, 0.221, 0.458 + 0.072 * push);
    return l + 1.23 * oval(z, 0.0, 0.0, 0.348, 0.348);
`

// Heart. A double pulse travels from the centre out.
const heart = `
    let pulse = 0.097 * bell((push - 0.62) * 3.32) + 0.074 * bell((push + 0.14) * 4.31);
    let z = v / (1.0 + pulse);
    let d = length(vec2f(0.933 * z.x, z.y + 0.968 * sqrt(abs(z.x)) - 0.381));
    return enamel(d) * (0.89 + 0.561 * bell((d - 0.45 - pulse) / 0.089));
`

// Network graph. Each packet follows a specific link between two moving nodes.
const network = `
    let nodes = array<vec2f, 6>(
      vec2f(-1.07, -0.346 + wag), vec2f(-0.253 + 0.1 * push, -1.032),
      vec2f(0.963, -0.607 - wag), vec2f(0.08, -0.05 + 0.09 * push),
      vec2f(-0.841, 0.831), vec2f(0.771 + wag, 0.895));
    let edges = array<vec2i, 9>(vec2i(0,1), vec2i(1,2), vec2i(2,3),
      vec2i(3,0), vec2i(4,0), vec2i(3,4), vec2i(5,3), vec2i(2,5), vec2i(1,3));
    for (var j = 0; j < 9; j++) {
      let a = nodes[edges[j].x];
      let b = nodes[edges[j].y];
      let particle = mix(a, b, fract(0.364 * beat + 0.384 * f32(j)));
      let link = 0.763 * strand(v, a, b, 0.062);
      l = max(l, link + 0.771 * bell(length(v - particle) * 9.0));
    }
    for (var j = 0; j < 6; j++) {
      let d = length(v - nodes[j]);
      let r = select(0.209, 0.281, j == 3);
      if (d < r + 0.023) { l = 1.65 * enamel(d / r); }
    }
    return l;
`

// A desktop computer with a scanning CRT, a blinking prompt and a separate keyboard.
const computer = `
    let z = local + vec2f(0.0, 0.331);
    let frameD = length(max(abs(z) - vec2f(0.821, 0.461), vec2f(0.0)));
    let screen = length(max(abs(z) - vec2f(0.698, 0.361), vec2f(0.0)));
    l = 1.23 * enamel(frameD / 0.264);
    if (screen < 0.176) {
      let scan = fract(0.287 * beat) * 1.51 - 0.75;
      l = 0.106 + 0.173 * bell(11.0 * (z.y - scan));
      l += strand(z, vec2f(-0.622, -0.11), vec2f(-0.226, -0.11), 0.057);
      l += (0.678 + 0.46 * sin(4.0 * beat)) * strand(z, vec2f(-0.021, -0.231), vec2f(-0.021, 0.071), 0.076);
    }
    l += strand(side, vec2f(0.0, 0.381), vec2f(0.0, 0.633), 0.221);
    l += strand(side, vec2f(0.0, 0.611), vec2f(0.642, 0.611), 0.081);
    let board = max(u / (1.121 + 0.654 * (y - 0.97)), abs(y - 0.97) / 0.182);
    return l + enamel(board) * (1.07 + 0.388 * cos(x * 29.0));
`

// Database. Three stacked disks, with a read light moving from one level to the next.
const database = `
    for (var j = 0; j < 3; j++) {
      let row = f32(j);
      let h = y + 0.878 - row * 0.646;
      let arc = 0.262 * sqrt(max(0.0, 1.0 - x * x));
      let wall = (h - arc - 0.312) / 0.262;
      let disk = max(u, abs(wall));
      let led = bell(5.5 * (fract(beat * 0.147) * 4.0 - row - 0.5));
      l = max(l, enamel(disk) * (0.92 + 0.41 * u) + (0.63 + led) * oval(v, -0.641, arc + 0.317 + row * 0.646 - 0.878, 0.101, 0.097));
    }
    return max(l, 1.29 * oval(v, 0.0, -0.878, 1.005, 0.277));
`

// Two banks of moving signals on each side of a chip.
const microchip = `
    let a = max(u, abs(y));
    let b = min(u, abs(y));
    let pin = abs(fract(3.21 * b + 0.5) - 0.5);
    let wave = fract(beat * 0.469 + floor(3.21 * b + 0.5) * 0.288);
    if (a > 0.89 && b < 0.741) {
      return (0.68 + 0.695 * bell(11.0 * (a - 0.902 - 0.41 * wave))) *
        (1.0 - smoothstep(0.181, 0.261, pin)) * (1.0 - smoothstep(1.256, 1.311, a));
    }
    l = enamel(a / 0.888);
    if (a < 0.715) { l = enamel(a / 0.537) * (1.07 + 0.412 * push); }
    return l + oval(v, -0.666, -0.666, 0.105, 0.105);
`

// A data series on a fixed baseline. The five samples update at different phases.
const dataBars = `
    let p = local;
    l = 0.951 * strand(p, vec2f(-1.17, 0.984), vec2f(1.21, 0.984), 0.074);
    for (var j = 0; j < 5; j++) {
      let n = f32(j);
      let column = -0.908 + n * 0.457;
      let h = 0.604 + 0.244 * n + 0.311 * sin(beat * 1.46 - 2.21 * n) + 0.168 * cos(beat + n);
      let d = max(abs(p.x - column) / 0.171, abs((p.y - 0.8) * 2.0 / h + 1.0));
      l += enamel(d) * (1.08 + 0.131 * n);
      l += 0.318 * strand(p, vec2f(column - 0.087, 0.8 - h), vec2f(column + 0.087, 0.8 - h), 0.08);
    }
    return l;
`

// Terminal window. Keep the prompt readable on the right of the scene too.
const terminal = `
    let p = local;
    let d = length(max(abs(p) - vec2f(1.058, 0.702), vec2f(0.0))) - 0.152;
    l = 1.124 * bell(d * 10.74);
    l += strand(p, vec2f(-1.163, -0.443), vec2f(1.163, -0.443), 0.058);
    for (var j = 0; j < 3; j++) {
      l += 1.225 * oval(p, -0.918 + f32(j) * 0.283, -0.633, 0.092, 0.088);
    }
    l += strand(vec2f(p.x, abs(p.y - 0.207)), vec2f(-0.844, 0.323), vec2f(-0.381, 0.0), 0.126);
    l += (0.703 + 0.617 * sin(3.04 * beat)) * strand(p, vec2f(-0.076, 0.488), vec2f(0.54, 0.488), 0.096);
    return l;
`

// A wireframe globe. Project the moving meridians on the visible hemisphere.
const globe = `
    let p = rotate(v, -0.363) / 1.148;
    let r = length(p);
    let depth = sqrt(max(0.0, 1.0 - r * r));
    let lon = atan2(p.x, depth + 0.0001) + beat * 0.229;
    let latitude = abs(fract(p.y * 2.305 + 0.5) - 0.5);
    let meridian = abs(sin(4.0 * lon));
    let wire = max(bell(4.51 * meridian), bell(5.49 * latitude));
    return bell(13.0 * (r - 1.0)) + (0.073 + 0.907 * wire) * (1.0 - smoothstep(0.942, 1.0, r));
`

// A cloud with a rising upload arrow cut through its base.
const cloud = `
    let z = vec2f(x, y + 0.183);
    let d = min(length(z + vec2f(0.216, 0.337)) - 0.739, length(z - vec2f(0.489, -0.22)) - 0.532);
    let base = length(vec2f(max(0.0, u - 0.826), z.y - 0.19)) - 0.548;
    l = enamel(max(0.0, 1.0 + min(d, base)));
    let a = vec2f(u, y + 0.176 * sin(beat * 1.68));
    let arrow = min(length(vec2f(u, a.y - clamp(a.y, -0.14, 1.062))),
      length(a - vec2f(0.0, -0.193) - clamp((u + a.y + 0.193) * 0.5, 0.0, 0.417)));
    return l * smoothstep(0.184, 0.294, arrow) + 1.07 * (1.0 - smoothstep(0.089, 0.149, arrow));
`

// Each body samples one point in a local coordinate system. Keep time and object scale independent of the grid.
function shape(body: string) {
  return `
    let x = v.x;
    let y = v.y;
    let u = abs(x);
    let side = vec2f(u, y);
    let wag = sin(beat * 1.65) * 0.19;
    var l = 0.0;
    ${body}`
}

function subject(group: string, label: string, ...bodies: string[]) {
  // A single subject has no dispatch in its inner loop. Mixed scenes assign one silhouette to each slot.
  function helpers() {
    if (bodies[0] === creation) return creation
    const hasJelly = bodies.includes(jelly)
    const hasPerson = bodies.some(body => [walking, jumpingJacks, running, cycling, football].includes(body))
    const part = (body: string) => body === jelly
      ? 'return jelly(local, push, beat, flow, phase, cellSize);'
      : shape(body)
    const sample = bodies.length === 1 ? part(bodies[0]!) :
      'switch i {\n' + bodies.map((body, i) =>
        (i === bodies.length - 1 ? 'default' : 'case ' + i) + ': {\n' + part(body) + '\n}'
      ).join('\n') + '\n}'
    const style = bodies.map(body => body === jelly ? 0 : [mantaRay, seaTurtle, squid].includes(body) ? 2 : 1)
    return `
      ${hasJelly ? jelly : ''}
      ${bodies.length > 1 || !hasJelly ? tools : ''}
      ${hasPerson ? athlete : ''}
      fn pose(i: i32) -> i32 {
        return ${style.length === 1 ? style[0] : 'array<i32, 5>(' + style.join(', ') + ')[i]'};
      }
      fn figure(i: i32, local: vec2f, facing: f32, beat: f32, push: f32, flow: f32, phase: f32, cellSize: f32) -> f32 {
        let v = vec2f(local.x * facing, local.y);
        ${sample}
      }
    `
  }
  return { group, label, helpers }
}

/** An ASCII background for a welcome screen. Space in the centre keeps a prompt or title legible. */
export const meduse: ShaderPreset = {
  name: 'Meduse', grain: 0,
  subjects: [
    /* @__PURE__ */ subject('Sea', 'Jellyfish', jelly),
    /* @__PURE__ */ subject('Sea', 'Clownfish', clownfish),
    /* @__PURE__ */ subject('Sea', 'Manta ray', mantaRay),
    /* @__PURE__ */ subject('Sea', 'Whale', whale),
    /* @__PURE__ */ subject('Sea', 'Sea turtle', seaTurtle),
    /* @__PURE__ */ subject('Sea', 'Octopus', octopus),
    /* @__PURE__ */ subject('Sea', 'Seahorse', seahorse),
    /* @__PURE__ */ subject('Sea', 'Crab', crab),
    /* @__PURE__ */ subject('Sea', 'Starfish', starfish),
    /* @__PURE__ */ subject('Sea', 'Nautilus', nautilus),
    /* @__PURE__ */ subject('Sea', 'Shark', shark),
    /* @__PURE__ */ subject('Sea', 'Squid', squid),
    /* @__PURE__ */ subject('Sea', 'Pufferfish', pufferfish),
    /* @__PURE__ */ subject('Sea', 'Anchor', anchor),
    /* @__PURE__ */ subject('Sea', 'Scallop', scallop),
    /* @__PURE__ */ subject('Sea', 'Submarine', submarine),
    /* @__PURE__ */ subject('Sea', 'Mixed reef', jelly, seaTurtle, pufferfish, seahorse, mantaRay),
    /* @__PURE__ */ subject('Hands', 'Creation of Adam', creation),
    /* @__PURE__ */ subject('Space', 'Satellite', satellite),
    /* @__PURE__ */ subject('Digital', 'Headphones', headphones),
    /* @__PURE__ */ subject('People', 'Walking', walking),
    /* @__PURE__ */ subject('People', 'Jumping jacks', jumpingJacks),
    /* @__PURE__ */ subject('Sport', 'Running', running),
    /* @__PURE__ */ subject('Sport', 'Cycling', cycling),
    /* @__PURE__ */ subject('Sport', 'Football', football),
    /* @__PURE__ */ subject('Sport', 'Basketball', basketball),
    /* @__PURE__ */ subject('Space', 'Stars', stars),
    /* @__PURE__ */ subject('Space', 'Saturn', saturn),
    /* @__PURE__ */ subject('Space', 'Comet', comet),
    /* @__PURE__ */ subject('Space', 'Rocket', rocket),
    /* @__PURE__ */ subject('Nature', 'Butterfly', butterfly),
    /* @__PURE__ */ subject('Nature', 'Flower', flower),
    /* @__PURE__ */ subject('Symbols', 'Heart', heart),
    /* @__PURE__ */ subject('Mix', 'Mixed subjects', satellite, cycling, butterfly, saturn, stars),
    /* @__PURE__ */ subject('Digital', 'Network graph', network),
    /* @__PURE__ */ subject('Digital', 'Computer', computer),
    /* @__PURE__ */ subject('Digital', 'Database', database),
    /* @__PURE__ */ subject('Digital', 'Microchip', microchip),
    /* @__PURE__ */ subject('Digital', 'Data bars', dataBars),
    /* @__PURE__ */ subject('Digital', 'Terminal', terminal),
    /* @__PURE__ */ subject('Digital', 'Wireframe globe', globe),
    /* @__PURE__ */ subject('Digital', 'Cloud upload', cloud),
    /* @__PURE__ */ subject('Digital', 'Digital mix', network, computer, database, dataBars, microchip),
  ],
  controls: {
    fxCells: ['Columns', 186, 90, 260], fxWriting: ['Typing glow', 0, 0, 100], fxLight: 'Light',
  },
  motion: { moveFlow: 'Current', moveSwim: 'Pulse' },
  paint: `
    // Keep the grid in scene space so the pointer also works with a custom crop or motion path.
    let narrow = aspect < 0.93;
    let dims = vec2f(aspect, 1.0) / min(aspect, 1.0);
    let closeUp = pose(0) == 3;
    let columns = select(select(min(dims.x, 1.96), 2.5, narrow), dims.x * 0.77, closeUp);
    let sz = max(select(6.0, 5.0, closeUp) * px, columns / max(1.0, fxCells));
    let pitch = vec2f(sz, max(9.0 * px, sz * 1.46));
    let cellId = floor(q / pitch);
    let at = (cellId + 0.5) * pitch;
    let point = at / dims;
    let offset = fract(q / pitch);
    let gridNoise = noise(cellId);
    let cursor = rotate((vec2f(spotX, spotY) - 0.5 - shiftUV) * frame, -spin) / (min(1.0, aspect) * sceneScale);
    let pull = select(0.0, spotWeight, spotX >= 0.0 && spotY >= 0.0);
    let touch = pull * glow(at - cursor, vec2f(0.17));
    let writing = clamp(fxWriting / 100.0, 0.0, 1.0);
    let flow = seconds * moveFlow;
    let deep = vec3f(0.023, 0.037, 0.057);
    let water = vec3f(0.12, 0.65, 0.84);
    let ice = vec3f(0.29, 0.95, 1.0);
    let lilac = vec3f(0.64, 0.53, 1.0);
    let blue = vec3f(0.32, 0.58, 1.0);
    var glowRGB = vec3f(0.0);
    var dye = vec3f(0.0);
    var lum = 0.0;
    let count = select(select(5, 3, narrow), 1, closeUp);

    for (var i = 0; i < count; i++) {
      let kind = pose(i);
      let k = f32(i);
      let phase = k * 4.12 + 0.24;
      let beat = 1.86 * seconds * moveSwim + phase;
      let push = sin(beat - 0.34 * sin(beat));
      if (closeUp) {
        // One composition, in the coordinates of the two wrists. The spring steers
        // their meeting point so they always keep their distance from each other.
        let angle = select(0.0, -0.68, narrow);
        let unit = min(dims.x, 2.45) * select(1.0, 1.49, narrow) / 642.0;
        let idle = unit * vec2f(6.0 * sin(flow * 0.61), 4.0 * sin(flow * 0.73));
        let targetUV = clamp(cursor / dims, vec2f(-0.31), vec2f(0.31));
        let centre = idle + targetUV * dims * pull * vec2f(0.39, 0.68);
        let pt = rotate(at - centre, -angle) / unit;
        let shade = figure(i, pt, 1.0, beat, push, flow, phase, sz / unit);
        let pulse = pow(0.5 + 0.5 * cos(beat * 0.56), 5.0);
        dye = mix(ice, lilac, smoothstep(-34.0, 34.0, pt.x));
        let spark = glow(pt, vec2f(26.0));
        glowRGB = dye * (0.115 * glow(pt - vec2f(sign(pt.x) * 158.0, -15.0), vec2f(149.0, 76.0))
          + (0.065 + 0.252 * pulse) * spark);
        lum = shade * (0.94 + 0.26 * gridNoise) * (1.0 + 0.32 * touch + 0.23 * writing + 0.52 * spark * pulse);
        continue;
      }
      let drift = phase + 0.32 * flow;
      var anchor = vec2f(-0.295, -0.244);
      var radius = 0.125;
      var tilt = 0.46;
      var ink = ice;
      var strength = 1.0;
      if (i == 1) {
        anchor = vec2f(0.306, -0.156);
        radius = 0.119; tilt = -0.39; ink = lilac;
      } else if (i == 2) {
        anchor = vec2f(-0.382, 0.208);
        radius = 0.084; tilt = -0.25; ink = mix(blue, lilac, 0.46); strength = 0.84;
      } else if (i == 3) {
        anchor = vec2f(0.167, 0.327);
        radius = 0.091; tilt = 0.58; ink = mix(ice, blue, 0.42); strength = 0.89;
      } else if (i == 4) {
        anchor = vec2f(0.122, -0.406);
        radius = 0.058; tilt = -0.64; ink = blue; strength = 0.47;
      }
      if (narrow) {
        if (i == 0) { anchor = vec2f(-0.20, -0.328); radius = 0.186; tilt = 0.41; }
        if (i == 1) { anchor = vec2f(0.186, 0.265); radius = 0.19; tilt = -0.45; }
        if (i == 2) { anchor = vec2f(0.284, -0.21); radius = 0.099; tilt = -0.36; }
      }
      if (kind != 0) {
        tilt *= select(0.32, 0.85, kind == 2);
        radius *= select(1.19, 1.05, narrow);
      }
      tilt += 0.21 * sin(drift + 0.3);
      let wave = vec2f(0.069 * sin(drift), 0.072 * cos(0.83 * drift + phase));
      var pos = anchor * dims + wave + radius * rotate(vec2f(0.0, 0.145 * cos(beat + 0.5)), tilt);
      let delta = cursor - pos;
      let attraction = pull * (0.13 + 0.54 * glow(delta, vec2f(0.57)));
      pos += delta * attraction;
      let local = rotate((at - pos) / radius, -tilt);
      if (abs(local.x) > 2.45 || local.y < -2.0 || local.y > 4.28) { continue; }
      let stripe = gridNoise * 0.39 + 0.94;
      if (kind != 0 && (abs(local.x) > 1.75 || abs(local.y) > 1.85)) { continue; }
      let facing = select(1.0, -1.0, anchor.x > 0.0);
      let intensity = figure(i, local, facing, beat, push, flow, phase, sz / radius);
      let value = intensity * strength * stripe * (1.0 + 0.42 * touch + 0.29 * writing);
      let haze = glow(local + vec2f(0.0, 0.21), vec2f(1.19, 0.94));
      glowRGB += ink * (0.093 * haze + 0.029 * glow(local - vec2f(0.0, 0.7), vec2f(0.82, 1.83))) * strength;
      if (value > lum) {
        dye = ink;
        lum = value;
      }
    }

    // Plankton glows near the pointer. Leave room for a title in the centre.
    let calm = select(smoothstep(0.47, 1.0, length(point / select(vec2f(0.29, 0.23), vec2f(0.81, 0.22), narrow))), 1.0, closeUp);
    let speck = 0.5 + noise(cellId + 124.3);
    let flicker = 0.5 + 0.5 * sin(2.34 * flow + gridNoise * 40.0);
    if (speck > 0.979 - 0.081 * touch && lum < 0.075) {
      dye = water + vec3f(0.28, 0.17, 0.09);
      lum = (0.068 + 0.107 * flicker + 0.22 * touch) * smoothstep(0.967 - touch * 0.07, 1.0, speck);
    }
    lum = clamp(lum * fxLight, 0.0, 1.45);
    let sep = min(offset, 1.0 - offset) * pitch / px;
    let inside = smoothstep(0.1, 0.81, min(sep.x, sep.y));
    let lineTint = vec3f(0.017, 0.022, 0.027) * (1.0 - inside);
    var color = deep + lineTint + water * (0.033 * touch + 0.052 * writing * glow(point, vec2f(0.35, 0.26)));
    color += glowRGB * (0.32 + 0.68 * calm);
    if (lum > 0.037) {
      // . : - + o x t X % S 8 # $ @ 0 · two integers per 5 x 7 glyph.
      let glyphs = array<vec2u, 15>(
        vec2u(0, 128), vec2u(4096, 128), vec2u(458752, 0), vec2u(462848, 4), vec2u(571392, 465),
        vec2u(141856, 554), vec2u(145536, 2212), vec2u(141873, 17962), vec2u(133944, 3688), vec2u(475663, 30753),
        vec2u(476718, 14897), vec2u(359754, 10591), vec2u(479716, 5061), vec2u(712238, 14871), vec2u(712238, 14909)
      );
      let rank = u32(clamp(floor(13.0 * lum + 3.2 * gridNoise), 0.0, 14.0));
      let bits = glyphs[rank];
      let g = vec2i(floor(offset * vec2f(7.0, 9.0))) - 1;
      let shift = u32(clamp(4 - g.x + (g.y % 4) * 5, 0, 19));
      let bit = (select(bits.x, bits.y, g.y >= 4) >> shift) & 1u;
      let on = bit == 1u && all(g >= vec2i(0)) && all(g < vec2i(5, 7));
      let tint = mix(dye, vec3f(0.89, 0.99, 1.0), 0.65 * smoothstep(0.32, 1.12, lum));
      let hot = smoothstep(1.01, 1.36, lum);
      let back = tint * (0.042 + 0.144 * lum + 0.51 * hot) * inside;
      let face = tint * (0.30 + 0.67 * min(lum, 1.0)) * (1.0 - 0.96 * hot);
      let coverage = smoothstep(0.037, 0.22, lum) * (0.09 + 0.91 * calm);
      color += coverage * select(back, face, on);
    }
  `,
}
