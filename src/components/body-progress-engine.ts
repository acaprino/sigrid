// The drawing of `BodyProgress`: a figure of a person in 3D cut into a hundred slices, lit from the feet up to a level,
// in plain WebGL 2 with no library. `loadBody` brings one of the nine figures (a module of its own, about 65 kB, loaded
// when that figure is first drawn); `openBody` puts it on a canvas and answers with what paints one frame. Nothing here
// keeps time: the part asks for a frame when something changed. The figures are built by `scripts/body-figures.py`.
import type { BODY_OUTLINES } from './body-figures/outlines'

/** One of the figures: who, and how they stand. */
export type BodyId = keyof typeof BODY_OUTLINES

/** How the figure is seen at rest, as its outline was drawn: turned a little to one side, looked at from a little above. */
export const BODY_REST = -0.35
const PITCH = 0.16
const EYE = 4.2

/** How many slices a figure has: one for each point of a hundred. */
export const BODY_SLICES = 100

const FIGURES: Record<BodyId, () => Promise<{ default: string }>> = {
  'male-lean': () => import('./body-figures/male-lean'),
  'male-strong': () => import('./body-figures/male-strong'),
  'male-relaxed': () => import('./body-figures/male-relaxed'),
  'female-lean': () => import('./body-figures/female-lean'),
  'female-strong': () => import('./body-figures/female-strong'),
  'female-relaxed': () => import('./body-figures/female-relaxed'),
  'neutral-lean': () => import('./body-figures/neutral-lean'),
  'neutral-strong': () => import('./body-figures/neutral-strong'),
  'neutral-relaxed': () => import('./body-figures/neutral-relaxed'),
}

/** A figure as the graphics card takes it. A point is in 16384ths of the figure's height, from the middle of its feet. */
export type BodyMesh = {
  readonly points: Int16Array
  readonly normals: Int8Array
  /** For each point how much light reaches it, and on which side of the edge of the clothes it is. */
  readonly surface: Int8Array
  readonly index: Uint16Array
}

/** Reads a packed figure: every number is written as its difference from the one before, a plane for each of its bytes. */
export function readBody(raw: Uint8Array): BodyMesh {
  const head = new DataView(raw.buffer, raw.byteOffset, 8)
  const n = head.getUint32(0, true)
  const m = head.getUint32(4, true)
  if (raw.length !== 8 + n * 10 + m * 2) throw new Error('BodyProgress: a figure that cannot be read')
  let at = 8
  const planes = (width: number, wide: boolean) => {
    const out = new Int16Array(n * width)
    for (let axis = 0; axis < width; axis++) {
      let value = 0
      for (let i = 0; i < n; i++) {
        const low = raw[at + axis * n + i]!
        const folded = wide ? low | (raw[at + (width + axis) * n + i]! << 8) : low
        // One byte goes round: from 127 the next number up is -128.
        value += (folded >>> 1) ^ -(folded & 1)
        if (!wide) value = (value << 24) >> 24
        out[i * width + axis] = value
      }
    }
    at += n * width * (wide ? 2 : 1)
    return out
  }
  const points = planes(3, true)
  const folded = planes(2, false)
  const shade = planes(1, false)
  const clothes = planes(1, false)
  const normals = new Int8Array(n * 3)
  const surface = new Int8Array(n * 2)
  for (let i = 0; i < n; i++) {
    let x = folded[i * 2]! / 127
    let y = folded[i * 2 + 1]! / 127
    const z = 1 - Math.abs(x) - Math.abs(y)
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]
    const length = Math.hypot(x, y, z)
    normals[i * 3] = Math.round((x / length) * 127)
    normals[i * 3 + 1] = Math.round((y / length) * 127)
    normals[i * 3 + 2] = Math.round((z / length) * 127)
    surface[i * 2] = shade[i]!
    surface[i * 2 + 1] = clothes[i]!
  }
  const index = new Uint16Array(m)
  for (let i = 0, top = 0; i < m; i++) {
    const back = raw[at + i]! | (raw[at + m + i]! << 8)
    index[i] = top - back
    if (back === 0) top++
  }
  return { points, normals, surface, index }
}

const loaded = new Map<BodyId, Promise<BodyMesh>>()

/** The mesh of a figure, unpacked once. Fails where the browser cannot unpack it: the part then keeps its still drawing. */
export function loadBody(id: BodyId): Promise<BodyMesh> {
  let mesh = loaded.get(id)
  if (!mesh) {
    mesh = FIGURES[id]().then(async ({ default: packed }) => {
      const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0))
      const open = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
      return readBody(new Uint8Array(await new Response(open).arrayBuffer()))
    })
    // A figure that did not arrive (offline) is asked for again the next time.
    mesh.catch(() => loaded.delete(id))
    loaded.set(id, mesh)
  }
  return mesh
}

const vertex = `#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 surface;
uniform float yaw, fill;
uniform vec4 view;
out vec3 facing, place;
out float shade, clothes, height;
void main() {
  vec3 p = point * ${(32767 / 16384).toFixed(6)};
  height = p.y; shade = surface.x; clothes = surface.y;
  // The slice being laid stands out of the others.
  p += vec3(normal.x, 0.0, normal.z) * 0.016 * exp(-pow((p.y - fill) * 30.0, 2.0));
  p.y -= 0.5;
  float c = cos(yaw), s = sin(yaw), cp = ${Math.cos(PITCH).toFixed(6)}, sp = ${Math.sin(PITCH).toFixed(6)};
  mat3 turn = mat3(1, 0, 0, 0, cp, sp, 0, -sp, cp) * mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  p = turn * p;
  facing = turn * normal;
  place = p - vec3(0, 0, ${EYE.toFixed(1)});
  float w = (${EYE.toFixed(1)} - p.z) / ${EYE.toFixed(1)};
  gl_Position = vec4(p.xy * view.xy + view.zw * w, -p.z * 0.5 * w, w);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 facing, place;
in float shade, clothes, height;
uniform vec3 lit, hot;
uniform float fill;
out vec4 color;
const vec3 skin = vec3(0.490, 0.522, 0.561), cloth = vec3(0.169, 0.184, 0.208);
void main() {
  bool back = !gl_FrontFacing;
  vec3 n = normalize(facing) * (back ? -1.0 : 1.0), v = normalize(-place);
  n.y *= 0.25; n = normalize(n);
  vec3 lamp = normalize(vec3(-0.55, 0.75, 0.62));
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float key = max(0.0, dot(n, lamp) * 0.6 + 0.4);
  float under = max(0.0, dot(n, normalize(vec3(0.5, -0.5, 0.5))));
  float spark = pow(max(0.0, dot(n, normalize(lamp + v))), 38.0);
  float left = smoothstep(0.0, 0.8, -n.x) * fresnel, right = smoothstep(-0.1, 0.7, n.x) * fresnel;
  float open = mix(0.32, 1.0, shade * shade);
  float layer = (floor(height * ${BODY_SLICES}.0) + 0.5) / ${BODY_SLICES}.0;
  float on = step(layer, fill), started = step(0.001, fill);
  float dressed = smoothstep(-0.03, 0.03, clothes);
  vec3 own = mix(skin, cloth, dressed);
  vec3 dim = own * (0.10 * open + 0.95 * key * open + 0.10 * under) + spark * 0.20 * open
    + (left * 0.75 + right) * vec3(0.78, 0.84, 0.95);
  // The light the level throws on what is over it.
  dim += lit * exp(-max(0.0, height - fill) * 17.0) * (0.55 * max(0.0, 0.35 - n.y) + 0.12) * started;
  vec3 glow = mix(lit, hot, exp(-max(0.0, fill - height) * 9.0) * 0.55);
  glow = mix(glow, glow * 0.62, dressed);
  vec3 bright = glow * (0.42 + 0.72 * key * open) + vec3(1.0, 0.93, 0.86) * spark * 0.34 + hot * (left + right) * 0.75;
  vec3 c = mix(dim, bright, on);
  float t = height * ${BODY_SLICES}.0, w = fwidth(t);
  float a = 1.0 - smoothstep(0.30 - w * 0.5, 0.30 + w * 0.5, abs(fract(t) - 0.5));
  if (back) { c = mix(own * 0.35, lit * 0.75, on); a *= mix(0.45, 0.9, on); }
  else { float lead = (height - fill) * ${BODY_SLICES}.0 * 0.75; c = mix(c, hot * 1.12, exp(-lead * lead) * started * 0.85); }
  color = vec4(c * a, a);
}`

type Rgb = readonly [number, number, number]

/** One frame: how far the figure is turned, how much of it is lit, and where it stands on the canvas, in CSS pixels. */
export type BodyFrame = {
  readonly yaw: number
  readonly fill: number
  /** The middle of the feet across, where they stand, and how tall the figure is. */
  readonly x: number
  readonly feet: number
  readonly tall: number
  /** The colour of a lit slice and of the one being laid. */
  readonly lit: Rgb
  readonly hot: Rgb
}

/** A figure on a canvas. */
export type BodyDrawing = {
  readonly paint: (frame: BodyFrame) => void
  readonly dispose: () => void
}

/** Puts a figure on a canvas, or null where WebGL 2 is not to be had. */
export function openBody(canvas: HTMLCanvasElement, mesh: BodyMesh): BodyDrawing | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
  const program = gl?.createProgram()
  if (!gl || !program || gl.isContextLost()) return null
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const at = { yaw: uniform('yaw'), fill: uniform('fill'), view: uniform('view'), lit: uniform('lit'), hot: uniform('hot') }
  const buffers: (WebGLBuffer | null)[] = []
  const array = gl.createVertexArray()
  gl.bindVertexArray(array)
  const put = (location: number, data: Int16Array<ArrayBuffer> | Int8Array<ArrayBuffer>, size: number, type: number) => {
    const buffer = gl.createBuffer()
    buffers.push(buffer)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, size, type, true, 0, 0)
  }
  put(0, mesh.points as Int16Array<ArrayBuffer>, 3, gl.SHORT)
  put(1, mesh.normals as Int8Array<ArrayBuffer>, 3, gl.BYTE)
  put(2, mesh.surface as Int8Array<ArrayBuffer>, 2, gl.BYTE)
  const triangles = gl.createBuffer()
  buffers.push(triangles)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index as Uint16Array<ArrayBuffer>, gl.STATIC_DRAW)
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  // A slice's soft edge becomes a share of the samples of its pixel: no order to draw the slices in.
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  gl.clearColor(0, 0, 0, 0)

  return {
    paint({ yaw, fill, x, feet, tall, lit, hot }) {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (!width || !height || gl.isContextLost()) return
      // Three real pixels for one of the page are enough for a slice of three.
      const scale = Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio || 1, 3)
      const w = Math.round(width * scale)
      const h = Math.round(height * scale)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, w, h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(at.yaw, yaw)
      gl.uniform1f(at.fill, fill)
      gl.uniform4f(at.view, (2 * tall) / width, (2 * tall) / height, (x / width) * 2 - 1, 1 - ((feet - tall / 2) / height) * 2)
      gl.uniform3f(at.lit, ...lit)
      gl.uniform3f(at.hot, ...hot)
      gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      gl.deleteVertexArray(array)
      for (const buffer of buffers) gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

/** Where a height of the figure (0 the feet, 1 the top of the head) is seen, as a share of its height from the feet. */
export function bodyLevel(height: number): number {
  return 0.5 + (height - 0.5) * Math.cos(PITCH)
}

/** The number of a level: one of a hundred, and a hundred only when all of the way is done. */
export function bodyPercent(value: number): number {
  return value < 1 ? Math.min(99, Math.round(value * 100)) : 100
}

/** How far a turned figure reaches at a height, to the left (`-1`) or to the right (`1`), as a share of its height from its middle. */
export function bodyReach({ points, index }: BodyMesh, height: number, yaw: number, side: -1 | 1): number {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  // The very soles and the very top are a point of the figure or none.
  const level = Math.min(Math.max(height, 0.006), 0.994) * 16384
  const lift = Math.sin(PITCH) * (level / 16384 - 0.5)
  let reach = 0
  // Where the edges of the triangles cross the height: between two points there may be a whole shin.
  for (let i = 0; i < index.length; i++) {
    const a = index[i]! * 3
    const b = index[i % 3 === 2 ? i - 2 : i + 1]! * 3
    const low = points[a + 1]!
    const high = points[b + 1]!
    if (low < level === high < level) continue
    const part = (level - low) / (high - low)
    const x = (points[a]! + (points[b]! - points[a]!) * part) / 16384
    const z = (points[a + 2]! + (points[b + 2]! - points[a + 2]!) * part) / 16384
    const across = ((c * x + s * z) * EYE * side) / (EYE - lift - Math.cos(PITCH) * (c * z - s * x))
    if (across > reach) reach = across
  }
  return reach * side
}
