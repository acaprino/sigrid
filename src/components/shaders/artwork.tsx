// The React boundary for a Sigrid study. No WebGPU code runs on import or on the server.
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useMotionAllowed, useMotionFeel, useMotionSettings } from '../../internal/motion'
import { movementPlays } from '../../internal/motion-registry'

// A named multiplier starts at 100%. Counts use their own starting value and limits.
export type ShaderControl = string | readonly [label: string, initial: number, min: number, max: number]
export type ShaderPreset = {
  name: string
  controls: Record<string, ShaderControl>
  motion: Record<string, string>
  /** Focal point for a cropped still, in CSS object-position coordinates. */
  posterPosition?: string
  grain?: number
  paint?: string
  filter?: string
  contain?: boolean
}
export type ShaderTuning = {
  values: Record<string, number>
  shadows: string
  highlights: string
  speed: number
  playback: 'Forward' | 'Reverse' | 'Bounce'
  path: 'Original' | 'Slide' | 'Rise' | 'Orbit' | 'Swing' | 'Pulse' | 'Spin'
  travel: number
}
export type ShaderAdjustments = { strength: number; zoom: number; panX: number; panY: number }

export type ShaderArtworkProps = {
  /** A named Sigrid study. Keep the preset stable and make edits through tuning. */
  preset: ShaderPreset
  /** Optional six-digit shadow and highlight colours, effect controls, composition and playback. */
  tuning?: Partial<ShaderTuning>
  /** Supply a local image URL for a filter or to light a photo with a procedural study. */
  photo?: string
  settings?: Partial<ShaderAdjustments>
  /** Static fallback. Defaults to the source photo. Pass false when the parent already shows a still. */
  poster?: string | false
  /** Hold the current frame. Control changes still repaint it. */
  paused?: boolean
  /** Optional rendering cap in frames per second, from 10 to 60. Leaves playback speed and detail intact. */
  maxFps?: number
  /** Normalised pointer coordinates for Dot ripple. */
  spot?: { x: number; y: number }
  /** Content above the backdrop, such as a card title or a sign-in form. */
  children?: ReactNode
  /** Omit for a decorative background. */
  'aria-label'?: string
  onReady?: () => void
  onUnavailable?: () => void
}

/** The same live and continuous motion switches as a MaterialSurface backdrop. */
export function useShaderRate() {
  const allowed = useMotionAllowed()
  const settings = useMotionSettings(allowed)
  const { pace } = useMotionFeel()
  if (!allowed || !movementPlays('live', settings) || !movementPlays('loop', settings)) return 0
  return 1 / (pace * (settings.speed.loop ?? 1))
}

export type ShaderFrame = Pick<ShaderArtworkProps, 'tuning' | 'settings' | 'spot' | 'maxFps'> & { speed: number }
type Surface = ReturnType<typeof import('./renderer').mountShader>

/** Defer even the renderer import until the first visible frame. Retain the clock while out of view. */
function Canvas({ preset, photo, onReady, onUnavailable, frame }: Pick<ShaderArtworkProps, 'preset' | 'photo' | 'onReady' | 'onUnavailable'> & { frame: ShaderFrame }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const surface = useRef<Surface | undefined>(undefined)
  const latest = useRef({ onReady, onUnavailable, frame })
  useEffect(() => {
    if (frame !== latest.current.frame) surface.current?.update(frame)
    latest.current = { onReady, onUnavailable, frame }
  }, [onReady, onUnavailable, frame])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (!('gpu' in navigator)) {
      latest.current.onUnavailable?.()
      return
    }
    const doc = canvas.ownerDocument
    let disposed = false
    let loading = false
    let inView = false
    const visible = () => inView && !doc.hidden
    function unavailable() {
      if (!disposed) latest.current.onUnavailable?.()
    }
    const sync = () => {
      if (disposed) return
      if (surface.current) {
        surface.current.show(visible())
      } else if (visible() && !loading) {
        loading = true
        void import('./renderer').then(({ mountShader }) => {
          if (disposed) return
          loading = false
          if (!visible()) return
          surface.current = mountShader(canvas, preset, photo, latest.current.frame, () => {
            if (!disposed) latest.current.onReady?.()
          }, unavailable)
        }).catch(unavailable)
      }
    }
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      inView = Boolean(entry?.isIntersecting && entry.intersectionRect.width && entry.intersectionRect.height)
      sync()
    })
    observer.observe(canvas)
    doc.addEventListener('visibilitychange', sync)
    return () => {
      disposed = true
      observer.disconnect()
      doc.removeEventListener('visibilitychange', sync)
      surface.current?.dispose()
      surface.current = undefined
    }
  }, [preset, photo])
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 size-full" />
}

/** Fill a sized parent with an original Sigrid study. Needs the optional shaders peer for live rendering. */
export function ShaderArtwork({ preset, photo, poster, tuning, settings, spot, maxFps, paused, onReady, onUnavailable, children, 'aria-label': label }: ShaderArtworkProps) {
  const rate = useShaderRate()
  const speed = paused ? 0 : (tuning?.speed ?? 1) * rate
  const frame = useMemo(() => ({ tuning, settings, spot, maxFps, speed }), [tuning, settings, spot, maxFps, speed])
  const still = poster ?? photo
  // An unmodified background with its own poster needs no GPU when motion is disabled.
  const usePoster = rate === 0 && poster && !photo && !tuning
  const draw = !usePoster && (photo || 'paint' in preset)
  return (
    <div data-slot="shader-artwork" className="relative isolate size-full overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10"
        role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}>
        {still && <img alt="" draggable={false} src={still} className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: photo ? undefined : preset.posterPosition }} />}
        {draw ? <Canvas key={preset.name + ':' + (photo ?? '')} preset={preset} photo={photo} onReady={onReady} onUnavailable={onUnavailable}
          frame={frame} /> : null}
      </div>
      {children}
    </div>
  )
}
