// Pure rotational physics, equalizer noise and rubber-band math for TurntablePlayer.
// Adapted from Kokonut UI Now Playing 2.0.0 (MIT, https://kokonutui.com/r/liquid-glass-card.json), credited in THIRD_PARTY.md.
// Owns mutable frame state and writes transforms directly to DOM nodes so React never re-renders per frame.

/** 33⅓ rpm is 200°/s, one full turn every 1.8 seconds. */
export const TURNTABLE_CRUISE = 200
export const TURNTABLE_CRUISE_MS = 1800
/** Fastest a flick may spin the disc (6 turns/s). */
export const TURNTABLE_MAX_OMEGA = 2160
/** Time constants (s) for speed relaxing toward cruise (play/coast) or stop (pause). */
export const TURNTABLE_COAST_TAU = 0.45
export const TURNTABLE_SPIN_UP_TAU = 0.22
export const TURNTABLE_SPIN_DOWN_TAU = 0.2
export const TURNTABLE_SETTLE_EPSILON = 2
/** Pointer movement within this radius (px) of the spindle is ignored to prevent angle jumps. */
export const TURNTABLE_DEAD_ZONE = 10
export const TURNTABLE_VELOCITY_WINDOW_MS = 80
/** Releases longer than this after the last pointer move are treated as a release from rest. */
export const TURNTABLE_STALE_MOVE_MS = 60
/** A finger resting on the disc decays measured scrub speed toward zero within ~50ms. */
export const TURNTABLE_HOLD_SETTLE_S = 0.05
/** Level meter bars: count, resting scale, attack and linear decay times. */
export const TURNTABLE_BAR_COUNT = 5
export const TURNTABLE_BAR_REST = 0.14
export const TURNTABLE_BAR_DECAY_S = 0.3
export const TURNTABLE_BAR_ATTACK_S = 0.08
/** Scrubber: maximum rubber-band stretch past either rail end (px), keyboard steps and restart threshold (s). */
export const TURNTABLE_RUBBER_MAX = 18
export const TURNTABLE_SEEK_STEP = 5
export const TURNTABLE_PAGE_STEP = 30
export const TURNTABLE_RESTART_THRESHOLD = 3
export const TURNTABLE_MAX_DT = 0.05

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Exponentially damped overdrag distance: approaches `max` smoothly as the pointer pulls further past an end. */
export function dampOverdrag(distance: number, max: number): number {
  if (distance <= 0 || max <= 0) return 0
  return max * (1 - Math.exp(-distance / max))
}

// Deterministic 1D value noise: the equalizer is a function of track time, so scrubbing back replays the same levels.
function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43_758.5453
  return s - Math.floor(s)
}

function noise(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return hash(i) * (1 - u) + hash(i + 1) * u
}

/** Normalized level (0..1) for equalizer bar `index` at track time `seconds`. */
export function barLevel(index: number, seconds: number): number {
  return 0.6 * noise(seconds * 4.3 + index * 17.3) + 0.4 * noise(seconds * 9.1 + index * 31.7 + 100)
}

/** Up to cruise speed the disc maps 1:1 to track time; faster flicks accelerate nonlinearly across the song. */
export function scrubGain(speed: number): number {
  const excess = Math.max(0, Math.abs(speed) - TURNTABLE_CRUISE) / TURNTABLE_CRUISE
  return 1 + 1.5 * excess ** 1.5
}

/** Track seconds per real second at disc angular velocity `omega` (deg/s). */
export function trackRate(omega: number): number {
  return (omega / TURNTABLE_CRUISE) * scrubGain(omega)
}

export function formatDiscRotation(angle: number): string {
  return `rotate(${Math.round((angle % 360) * 100) / 100}deg)`
}

/** Raw RPM string (`33⅓` at steady cruise, signed integer otherwise) for formatting with localized words. */
export function formatRpmValue(engine: Pick<TurntableEngine, 'held' | 'scrubOmega' | 'omega'>): string {
  if (engine.held) return String(Math.round(engine.scrubOmega / 6))
  if (engine.omega === TURNTABLE_CRUISE) return '33⅓'
  return String(Math.round(engine.omega / 6))
}

export interface TurntableEngine {
  angle: number
  omega: number
  time: number
  duration: number
  playing: boolean
  held: boolean
  barDrag: boolean
  /** The single pointer driving the disc or scrubber; secondary touches are ignored. */
  pointerId: number | null
  visible: boolean
  /** True when animations are permitted (Sigrid motion enabled and OS does not prefer reduced motion). */
  moving: boolean
  /** Meter envelope, 0 (rest) to 1 (full). */
  env: number
  /** Smoothed angular velocity measured from the pointer while held (deg/s). */
  scrubOmega: number
  pointerAngle: number
  center: { x: number; y: number }
  lastMoveAt: number
  samples: { t: number; a: number }[]
  cruise: Animation | null
  cruiseAngle: number
}

export function createTurntableEngine(duration: number, playing: boolean, moving: boolean): TurntableEngine {
  return {
    angle: 0,
    omega: playing ? TURNTABLE_CRUISE : 0,
    time: 0,
    duration,
    playing,
    held: false,
    barDrag: false,
    pointerId: null,
    visible: true,
    moving,
    env: playing ? 1 : 0,
    scrubOmega: 0,
    pointerAngle: 0,
    center: { x: 0, y: 0 },
    lastMoveAt: 0,
    samples: [],
    cruise: null,
    cruiseAngle: 0,
  }
}

export function readDiscAngle(engine: TurntableEngine): number {
  if (engine.cruise && engine.cruise.currentTime !== null) {
    return engine.cruiseAngle + (Number(engine.cruise.currentTime) / TURNTABLE_CRUISE_MS) * 360
  }
  return engine.angle
}

export function stopCruise(engine: TurntableEngine, disc: HTMLElement | null): void {
  if (!engine.cruise) return
  engine.angle = readDiscAngle(engine)
  // Pin the angle inline before cancelling so the disc never flashes back.
  if (disc) disc.style.transform = formatDiscRotation(engine.angle)
  engine.cruise.cancel()
  engine.cruise = null
}

/** Runs steady 33⅓ rpm rotation on the compositor via WAAPI so the platter stays smooth under main-thread work. */
export function startCruise(engine: TurntableEngine, disc: HTMLElement | null): void {
  if (engine.cruise || !engine.moving || !disc || typeof disc.animate !== 'function') return
  engine.angle %= 360
  engine.cruiseAngle = engine.angle
  engine.cruise = disc.animate(
    [{ transform: `rotate(${engine.angle}deg)` }, { transform: `rotate(${engine.angle + 360}deg)` }],
    { duration: TURNTABLE_CRUISE_MS, iterations: Number.POSITIVE_INFINITY },
  )
  if (!engine.visible) engine.cruise.pause()
}

/**
 * Advances free-disc physics by `dt` seconds. When `drivenByAudio` is true and the disc is playing at steady cruise,
 * `engine.time` is left for the host `<audio>` element to supply so visual time and audio never drift apart.
 */
export function integrateDisc(engine: TurntableEngine, dt: number, disc: HTMLElement | null, drivenByAudio = false): void {
  const target = engine.playing ? TURNTABLE_CRUISE : 0
  if (!engine.moving) {
    engine.omega = target
    if (!drivenByAudio) engine.time += engine.playing ? dt : 0
    return
  }
  if (engine.cruise) {
    engine.omega = TURNTABLE_CRUISE
    if (!drivenByAudio) engine.time += dt
    return
  }
  let tau = TURNTABLE_SPIN_UP_TAU
  if (Math.abs(engine.omega) > Math.abs(target)) {
    tau = engine.playing ? TURNTABLE_COAST_TAU : TURNTABLE_SPIN_DOWN_TAU
  }
  engine.omega = target + (engine.omega - target) * Math.exp(-dt / tau)
  if (Math.abs(engine.omega - target) < TURNTABLE_SETTLE_EPSILON) {
    engine.omega = target
  }
  engine.angle += engine.omega * dt
  if (!drivenByAudio || !engine.playing) {
    engine.time += trackRate(engine.omega) * dt
  }
  if (engine.playing && engine.omega === TURNTABLE_CRUISE) {
    startCruise(engine, disc)
  }
}

function meterTarget(engine: TurntableEngine): number {
  if (engine.held) return clamp(Math.abs(engine.scrubOmega) / TURNTABLE_CRUISE, 0, 1)
  return clamp(Math.abs(engine.omega) / TURNTABLE_CRUISE, 0, 1)
}

export function updateMeter(engine: TurntableEngine, dt: number, bars: (HTMLElement | null)[]): void {
  const target = meterTarget(engine)
  if (!engine.moving) {
    engine.env = engine.playing ? 1 : 0
  } else if (target > engine.env) {
    engine.env = Math.min(target, engine.env + dt / TURNTABLE_BAR_ATTACK_S)
  } else {
    engine.env = Math.max(target, engine.env - dt / TURNTABLE_BAR_DECAY_S)
  }
  // Static motion renders one calm representative frame while playing.
  const t = engine.moving ? engine.time : 0.37
  for (let i = 0; i < bars.length; i += 1) {
    const bar = bars[i]
    if (!bar) continue
    const level = TURNTABLE_BAR_REST + (1 - TURNTABLE_BAR_REST) * barLevel(i, t) * engine.env
    bar.style.transform = `scaleY(${level.toFixed(3)})`
  }
}
