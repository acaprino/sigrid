// A procedural backdrop over a static, token-coloured base. GPU work is bounded and only happens on input or resize.
import * as React from "react"
import { cn } from "../lib/utils"
import { moveMs, useMotionAllowed } from "../internal/motion"

const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`
const fragment = `#version 300 es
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

function drawSurface(canvas: HTMLCanvasElement, phase: number) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" })
  const program = gl?.createProgram()
  if (!gl || !program) return
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { gl.deleteProgram(program); return }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return }
  const position = gl.getUniformLocation(program, "phase")
  let current = phase
  function resize() {
    const scale = Math.min(1.5, 960 / Math.max(1, canvas.clientWidth, canvas.clientHeight))
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale))
    paint(current)
  }
  function paint(value: number) {
    if (!gl || !program || gl.isContextLost()) return
    current = value
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.useProgram(program)
    gl.uniform1f(position, value)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return { paint, dispose() { observer.disconnect(); gl.deleteProgram(program) } }
}

export type MaterialSurfaceProps = {
  texture?: "paper" | "mesh" | "silk"
  /** Enable the optional WebGL silk layer. No graphics context is created by default. */
  shader?: boolean
  /** A stationary input from 0 to 1. */
  level?: number
  children?: React.ReactNode
  animated?: boolean
}

function MaterialSurface({ texture = "mesh", shader = false, level = 0, children, animated }: MaterialSurfaceProps) {
  const allowed = useMotionAllowed(animated)
  const ref = React.useRef<HTMLCanvasElement>(null)
  const surface = React.useRef<ReturnType<typeof drawSurface>>(undefined)
  const phase = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  const previous = React.useRef(phase)
  const gpu = shader && texture === "silk"
  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reset = () => {
      surface.current?.dispose()
      surface.current = drawSurface(canvas, previous.current)
    }
    const lost = (event: Event) => event.preventDefault()
    reset()
    canvas.addEventListener("webglcontextlost", lost)
    canvas.addEventListener("webglcontextrestored", reset)
    return () => {
      canvas.removeEventListener("webglcontextlost", lost)
      canvas.removeEventListener("webglcontextrestored", reset)
      surface.current?.dispose()
      surface.current = undefined
    }
  }, [gpu])
  React.useEffect(() => {
    const duration = allowed ? moveMs("live") : 0
    const start = performance.now()
    const from = previous.current
    let frame = 0
    function render(now: number) {
      const t = duration && surface.current && from !== phase ? Math.min(1, (now - start) / duration) : 1
      previous.current = from + (phase - from) * t
      surface.current?.paint(previous.current)
      if (t < 1) frame = requestAnimationFrame(render)
    }
    render(start)
    return () => cancelAnimationFrame(frame)
  }, [allowed, phase])
  return (
    <div data-slot="material-surface" data-texture={texture}
      className={cn("relative isolate size-full min-h-32 overflow-hidden rounded-lg bg-paper",
        texture === "paper" ? "[background-image:radial-gradient(var(--color-line)_1px,transparent_1px)] [background-size:6px_6px]" :
        "bg-[radial-gradient(ellipse_at_18%_20%,var(--color-accent-mark),transparent_65%),radial-gradient(ellipse_at_90%_85%,var(--color-ink-soft),transparent_62%)]")}>
      {gpu && <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />}
      {children != null && <div className="relative rounded-md bg-paper p-3 text-ink">{children}</div>}
    </div>
  )
}

export type VoiceOrbProps = {
  /** Description of the current state, also shown below the orb. */
  label: string
  level: number
  animated?: boolean
}

/** A voice level, driven by the host. A static label still communicates the current state. */
function VoiceOrb({ label, level, animated }: VoiceOrbProps) {
  const allowed = useMotionAllowed(animated)
  const amount = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  return (
    <div data-slot="voice-orb" className="grid justify-items-center gap-2">
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(amount * 100)}
        className="grid aspect-square w-32 max-w-full place-items-center rounded-full bg-selected">
        <span className="size-full rounded-full bg-[radial-gradient(circle_at_34%_24%,var(--color-paper),var(--color-accent-mark)_44%,var(--color-ink)_98%)]"
          style={{ transform: `scale(${0.42 + amount * 0.58})`, transition: allowed ? `transform ${moveMs("live")}ms linear` : undefined }} />
      </div>
      <span role="status" className="text-sm text-ink-soft">{label}</span>
    </div>
  )
}

export { MaterialSurface, VoiceOrb }
