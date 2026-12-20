// The two hands in Michelangelo's Creation of Adam. Distances run from the gap towards
// each wrist. The outstretched index is on the right, the relaxed wrist on the left.
// Each joint has its own radius. Surface lighting controls the density of the ASCII glyphs.
export const creation = `
    fn pose(i: i32) -> i32 { return 3; }

    // A tapered segment returns distance and light. The falloff across the curved surface
    // and a narrow rim keep neighbouring digits distinct even with very few text rows.
    fn bone(p: vec2f, a: vec3f, b: vec3f) -> vec2f {
      let axis = b.xy - a.xy;
      let t = clamp(dot(p - a.xy, axis) / dot(axis, axis), 0.0, 1.0);
      let c = mix(a, b, t);
      let n = (p - c.xy) / c.z;
      let d = length(n);
      let light = 0.43 + 0.33 * sqrt(max(0.0, 1.0 - d*d)) - 0.32 * n.y - 0.14 * n.x;
      return vec2f((d - 1.0) * c.z, light);
    }

    fn joinBone(a: vec2f, b: vec2f) -> vec2f {
      let t = smoothstep(-3.0, 3.0, a.x - b.x);
      return vec2f(min(a.x, b.x) - t * (1.0 - t) * 2.0, mix(a.y, b.y, t));
    }

    fn relief(base: f32, joint: vec2f, strength: f32) -> f32 {
      let ink = max(0.19, joint.y) + 0.39 * bell((joint.x + 1.18) * 0.72);
      return mix(base, strength * ink, 1.0 - smoothstep(-1.1, 0.96, joint.x));
    }

    fn digit(p: vec2f, a: vec3f, b: vec3f, c: vec3f, d: vec3f) -> vec2f {
      let tip = bone(p, c, d);
      let body = joinBone(bone(p, a, b), bone(p, b, c));
      let form = joinBone(body, tip);
      let crease = 0.16 * bell((length(p - b.xy) - b.z) * 0.79);
      return vec2f(form.x, form.y - crease + 0.13 * bell(length(p - d.xy) / d.z));
    }

    fn restingHand(p: vec2f, curl: f32) -> f32 {
      let wrist = vec3f(214, -55, 27);
      let forearm = bone(p, wrist, vec3f(441, 39, 68));
      let back = bone(p, wrist, vec3f(155, -40, 35));
      let heel = bone(p, vec3f(180, -46, 29), vec3f(148, -24, 25));
      let palm = joinBone(joinBone(forearm, back), heel);
      var l = relief(0.0, palm, 0.89);
      if (p.x > 253.0) { return l; }
      // Little and ring finger recede behind the palm. The middle finger hangs lower.
      let little = digit(p, vec3f(140,-47,13), vec3f(108,-36,10), vec3f(97,3,8), vec3f(99,34,6));
      let ring = digit(p, vec3f(133,-57,13), vec3f(84,-42,11), vec3f(58,1,9), vec3f(54 + curl,34,7));
      let middle = digit(p, vec3f(124,-53,13), vec3f(78,-41,12), vec3f(45,-2,10), vec3f(37 + curl,33,7));
      l = relief(l, little, 0.39);
      l = relief(l, ring, 0.53);
      l = relief(l, middle, 0.65);
      l = relief(l, back, 0.92);
      let index = digit(p, vec3f(166,-55,18), vec3f(97,-53,13),
        vec3f(46,-32 + curl * 0.32,10.6), vec3f(13,5 + curl,6.9));
      l = relief(l, index, 1.02);
      let thumb = digit(p, vec3f(171,-40,24), vec3f(148,-15,16), vec3f(113,0,13), vec3f(84,23 + curl,9.8));
      l = relief(l, thumb, 1.0);
      return l;
    }

    fn reachingHand(p: vec2f, curl: f32) -> f32 {
      let wrist = vec3f(222, -25, 36);
      let forearm = bone(p, wrist, vec3f(452, -51, 72));
      let palm = joinBone(bone(p, wrist, vec3f(165,-3,44)), bone(p, vec3f(166,5,39), vec3f(112,-2,25)));
      var l = relief(0.0, joinBone(palm, forearm), 0.86);
      if (p.x > 250.0) { return l; }
      let little = digit(p, vec3f(173,12,16), vec3f(142,39,12), vec3f(133,60,10), vec3f(137 + curl,80,7.8));
      let ring = digit(p, vec3f(150,7,17), vec3f(117,40,13), vec3f(108,63,10), vec3f(101 + curl,87,7.6));
      let middle = digit(p, vec3f(122,8,15), vec3f(94,35,12.7), vec3f(82,62,10), vec3f(83 + curl,87,8.2));
      l = relief(l, little, 0.53);
      l = relief(l, ring, 0.61);
      l = relief(l, middle, 0.79);
      l = relief(l, palm, 0.9);
      let index = digit(p, vec3f(122,-11,15), vec3f(69,-13,11.8),
        vec3f(35,-7 - curl * 0.24,10.0), vec3f(13,-3 - curl * 0.61,7.7));
      l = relief(l, index, 1.06);
      let thumb = digit(p, vec3f(163,-18,23), vec3f(142,2,18.3),
        vec3f(109,21,14.2), vec3f(80,34 + curl,11.1));
      l = relief(l, thumb, 1.07);
      return l;
    }

    fn figure(i: i32, local: vec2f, facing: f32, beat: f32, push: f32, flow: f32, phase: f32, cellSize: f32) -> f32 {
      let left = local.x < 0.0;
      let wrist = select(vec2f(222,-25), vec2f(214,-55), left);
      let relax = 0.5 - 0.5 * cos(beat * 0.56);
      let bend = select(-0.034, 0.055, left) * relax;
      let reach = vec2f(abs(local.x) - relax * 14.0, local.y);
      let p = rotate(reach - wrist, bend * (1.0 - smoothstep(198.0, 319.0, reach.x))) + wrist;
      if (p.x < 2.0 || abs(p.y) > 160.0) { return 0.0; }
      let curl = sin(beat * 0.62) * 4.1;
      if (left) { return restingHand(p, curl); }
      return reachingHand(p, curl);
    }
`
