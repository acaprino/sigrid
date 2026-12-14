// WebGL 2 programs for MaterialSurface. The two time-based textures share a full-screen triangle with silk.
import { isDarkColor, readColor, watchLook } from "./look"

const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`
const silk = `#version 300 es
precision highp float;
in vec2 uv;
uniform float phase;
out vec4 colour;
void main(){
  vec2 p = (uv - .5) * 2.;
  float ridge = sin(p.x * 2.7 + phase * 3.14 + sin(p.y * 3.)) * .34;
  float sheen = pow(.5 + .5 * cos(8. * (p.y + ridge) + p.x), 5.);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.99,78.233))) * 43758.55);
  float light = .08 + .23 * sheen + .05 * grain;
  colour = vec4(vec3(light), light);
}`

const emberGlow = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 viewport;
uniform float time;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.7;
    amp *= 0.5;
  }
  return sum / 0.875;
}

vec3 ramp(float t) {
  vec3 core = vec3(1.0, 0.812, 0.361);
  vec3 fire = vec3(0.878, 0.259, 0.106);
  vec3 smoke = vec3(0.353, 0.051, 0.051);
  vec3 night = vec3(0.051, 0.012, 0.012);
  if (t < 0.3) return mix(core, fire, t / 0.3);
  if (t < 0.65) return mix(fire, smoke, (t - 0.3) / 0.35);
  return mix(smoke, night, clamp((t - 0.65) / 0.35, 0.0, 1.0));
}

void main() {
  vec2 uv = gl_FragCoord.xy / viewport;
  float aspect = viewport.x / viewport.y;
  // From the core, on the lower edge, in units of the stage's height.
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y + 0.08);
  float t = time * 0.3;
  vec2 q = p * 1.3;
  vec2 bend = vec2(fbm(q + vec2(2.9, t)), fbm(q + vec2(t, 7.1))) - 0.5;
  bend += 0.22 * (vec2(fbm(q * 1.7 + vec2(-t, 4.3)), fbm(q * 1.7 + vec2(1.7, -t))) - 0.5);
  float d = length(vec2(p.x * 0.62, p.y) + bend * 0.45) / 0.86;
  d = clamp(pow(d, 1.3), 0.0, 1.0);
  vec3 pigment = ramp(d);
  pigment += (hash(gl_FragCoord.xy + fract(time) * 61.0) - 0.5) * 0.08;
  color = vec4(pigment, 1.0);
}`

const fibra = `#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec3 accent;
uniform bool dark;
uniform float time;
out vec4 color;

void main() {
  vec2 point = (gl_FragCoord.xy - 0.5 * viewport) * vec2(1.0, -1.0) / viewport.y;
  float x = point.x, y = point.y, t = time * 0.94;
  float wave = y - 0.165 * sin(x * 3.6 + 0.96 * t) + 0.17 * x;
  float depth = exp(-13.0 * wave * wave);
  vec2 weave = point * vec2(24.0, 25.0);
  weave.y += 1.36 * sin(x * 3.0 - 0.86 * t) + 1.35 * depth;
  weave.x += 0.88 * sin(y * 4.7 + x * 1.3 + 0.72 * t) + 0.5 * weave.y;
  float radius = 0.12 + 0.17 * depth;
  float dots = 1.0 - smoothstep(radius - 0.056, radius + 0.056, length(fract(weave) - 0.5));
  float pulse = 0.5 + 0.5 * sin(x * 3.3 - t * 1.28 + depth * 2.1);
  float light = min(1.0, 1.32 * depth * pulse * pulse * (0.08 + 0.93 * dots));
  float graphite = depth * (0.03 + dots * 0.76) * (1.0 - light);
  vec3 ink = dark ? vec3(0.70, 0.74, 0.80) : vec3(0.25, 0.305, 0.365);

  // Leave the entire readout clear and feather the fabric into the page.
  float edge = min(0.5 - abs(y), 0.5 * viewport.x / viewport.y - abs(x));
  float mask = smoothstep(0.47, 0.54, length(point)) * smoothstep(0.0, 0.16, edge);
  color = mask * vec4(ink * graphite + accent * light, graphite + light);
}`

const fragments = { silk, "ember-glow": emberGlow, fibra }

export function drawSurface(canvas: HTMLCanvasElement, texture: keyof typeof fragments, phase: number, animated: boolean) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" })
  const program = gl?.createProgram()
  if (!gl || !program) return
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragments[texture]]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { gl.deleteProgram(program); return }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return }
  gl.useProgram(program)
  const position = gl.getUniformLocation(program, "phase")
  const viewport = gl.getUniformLocation(program, "viewport")
  const time = gl.getUniformLocation(program, "time")
  const doc = canvas.ownerDocument
  const moving = animated && texture !== "silk"
  let current = phase
  let seconds = texture === "fibra" ? 1.6 : 12
  let frame = 0
  let last = 0
  let visible = !moving
  const paint = (value: number) => {
    current = value
    if (gl.isContextLost() || !canvas.width || !canvas.height) return
    gl.uniform1f(position, current)
    gl.uniform1f(time, seconds)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.dataset.live = ""
  }
  const tick = (now: number) => {
    if (!last || now - last >= 32) {
      if (last) seconds += Math.min(now - last, 100) / 1000
      last = now
      paint(current)
    }
    frame = requestAnimationFrame(tick)
  }
  const sync = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (moving && visible && !doc.hidden && canvas.width && canvas.height) frame = requestAnimationFrame(tick)
  }
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const scale = Math.min(texture === "ember-glow" ? 0.5 : texture === "fibra" ? 1 : 1.5, 960 / Math.max(1, w, h))
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(viewport, canvas.width, canvas.height)
    paint(current)
    sync()
  }
  const look = () => {
    const rgb = parseInt(readColor(canvas, "--color-accent-mark", "#00857a").slice(1, 7), 16)
    gl.uniform3f(gl.getUniformLocation(program, "accent"), (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255)
    gl.uniform1i(gl.getUniformLocation(program, "dark"), Number(isDarkColor(readColor(canvas, "--color-paper", "#ffffff"))))
  }
  let stopLook: (() => void) | undefined
  if (texture === "fibra") {
    look()
    const refresh = () => { look(); paint(current) }
    const stopRoot = watchLook(doc, refresh)
    const local = new MutationObserver(refresh)
    for (let el = canvas.parentElement; el && el !== doc.documentElement; el = el.parentElement) {
      local.observe(el, { attributes: true, attributeFilter: ["data-scheme", "data-theme", "class", "style"] })
    }
    stopLook = () => { stopRoot(); local.disconnect() }
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const visibility = moving ? new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting)
    sync()
  }) : undefined
  visibility?.observe(canvas)
  if (moving) doc.addEventListener("visibilitychange", sync)
  resize()
  return { paint, dispose() {
    observer.disconnect()
    visibility?.disconnect()
    stopLook?.()
    doc.removeEventListener("visibilitychange", sync)
    cancelAnimationFrame(frame)
    delete canvas.dataset.live
    gl.useProgram(null)
    gl.deleteProgram(program)
  } }
}
