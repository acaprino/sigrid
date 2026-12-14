// A procedural backdrop over a static base. Only moving textures in view need a render loop.
import * as React from "react"
import { cn } from "../lib/utils"
import { moveMs, useMotionAllowed } from "../internal/motion"
import { pulseLinks, pulseNodes, pulseSteps } from "../internal/node-pulse"
import { drawSurface } from "../internal/surface-shaders"

export type MaterialSurfaceProps = {
  /** Node pulse is a decorative network. Use GraphCanvas for data. */
  texture?: "paper" | "mesh" | "silk" | "ember-glow" | "fibra" | "node-pulse"
  /** Enable WebGL 2 for silk, ember-glow, fibra or node-pulse. No graphics context is created by default. */
  shader?: boolean
  /** Silk position from 0 to 1. */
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
  const gpu = shader && texture !== "paper" && texture !== "mesh" ? texture : undefined
  const moving = allowed && gpu !== "silk"
  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas || !gpu) return
    const reset = () => {
      surface.current?.dispose()
      surface.current = drawSurface(canvas, gpu, previous.current, moving)
    }
    const lost = (event: Event) => {
      event.preventDefault()
      surface.current?.dispose()
      surface.current = undefined
    }
    reset()
    canvas.addEventListener("webglcontextlost", lost)
    canvas.addEventListener("webglcontextrestored", reset)
    return () => {
      canvas.removeEventListener("webglcontextlost", lost)
      canvas.removeEventListener("webglcontextrestored", reset)
      surface.current?.dispose()
      surface.current = undefined
    }
  }, [gpu, moving])
  React.useEffect(() => {
    if (gpu !== "silk") { previous.current = phase; return }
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
  }, [allowed, phase, gpu])
  return (
    <div data-slot="material-surface" data-texture={texture}
      className={cn("relative isolate size-full min-h-32 overflow-hidden rounded-lg bg-paper",
        texture === "ember-glow" ? "bg-[radial-gradient(ellipse_120%_86%_at_50%_108%,#ffcf5c,#e0421b_30%,#5a0d0d_65%,#0d0303)]" :
        texture === "node-pulse" ? "bg-[radial-gradient(circle_at_54%_48%,#ffdd8a_1px,#764417_5px,#091320_28px,#05080d)]" :
        texture === "fibra" ? "text-ink" :
        texture === "paper" ? "[background-image:radial-gradient(var(--color-line)_1px,transparent_1px)] [background-size:6px_6px]" :
        "bg-[radial-gradient(ellipse_at_18%_20%,var(--color-accent-mark),transparent_65%),radial-gradient(ellipse_at_90%_85%,var(--color-ink-soft),transparent_62%)]")}>
      {gpu && <canvas ref={ref} aria-hidden="true" className={cn(
        "peer pointer-events-none invisible absolute inset-0 -z-10 size-full data-[live]:visible",
        texture === "fibra" && "opacity-50 blur-[2px]",
      )} />}
      {texture === "node-pulse" && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full peer-data-[live]:hidden">
          {pulseLinks.map(([a, b], i) => (
            <line key={i} x1={pulseNodes[a]![0] + "%"} y1={pulseNodes[a]![1] + "%"}
              x2={pulseNodes[b]![0] + "%"} y2={pulseNodes[b]![1] + "%"}
              stroke={i >= 1 && i <= 3 ? "#ffc574" : "#71a6c8"} opacity={i < pulseSteps ? 0.6 : 0.25} />
          ))}
          {pulseNodes.map(([x, y], i) => (
            <circle key={i} cx={x + "%"} cy={y + "%"} r={i < pulseSteps ? 2 : 1}
              fill={i >= 1 && i <= 4 ? "#ffdc96" : "#86afc9"} />
          ))}
        </svg>
      )}
      {texture === "fibra" && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-20 blur-[2px] peer-data-[live]:hidden"
          style={{
            background: "radial-gradient(circle, currentColor 1.6px, transparent 2px) center / 8px 8px",
            mask: "radial-gradient(circle closest-side, transparent 96%, currentColor 112%) intersect, linear-gradient(170deg, transparent 20%, currentColor 50%, transparent 80%)",
          }} />
      )}
      {children != null && (texture === "fibra" || texture === "ember-glow" || texture === "node-pulse"
        ? children
        : <div className="relative rounded-md bg-paper p-3 text-ink">{children}</div>)}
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
