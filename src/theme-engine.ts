/**
 * The theme engine: a theme definition (its shape is in theme-catalog.ts; the app brings its own themes), in light or in
 * dark, gives the values of all the `--color-*` tokens and of the shape variables. The starting lightness values are those of the approved sketch
 * (design/bozzetti/lista-attivita.html, `coloriDi`), the same for every theme: that is why every theme reads the same. The colors
 * are computed in OKLCH, brought back to sRGB by reducing chroma, and the contrast is guaranteed in the computation, on the final
 * hex values: a color below the threshold is darkened on light backgrounds and lightened on dark ones until
 * it gets there. Fixed, never from the theme: the destructive red and the status colours.
 * The solid button (`primary`) is the accent as a fill: in light it coincides with the accent as text, in dark it is a
 * solid and deeper tone of the accent with light text, while the accent as text (`accent`) stays light.
 * A theme with a strong accent (`fill` in its definition) has a fill of its own, vivid, in both schemes: its label is the
 * light or the dark one, whichever reads better on it, and the accent as text stays a separate, readable tone.
 */
import { COLORS } from './colors'
import { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, DEFAULT_DARK_DEPTH, DEFAULT_DARK_TINT, DEFAULT_SHAPE, SHAPE_RADII, isColorHarmony, isThemeCharts, isThemeChrome, isThemeElevation, isThemeRadii, isThemeRoom, isThemeShape, isThemeTypeScale, themeDark, type ColorHarmony, type DarkDepth, type GlassLevels, type SidebarKind, type Surfaces, type ThemeDef, SYNTAX_ROLES } from './theme-catalog'

export interface Oklch {
  readonly L: number
  readonly C: number
  readonly h: number
}

/* ———— Color ———— */

function toLinear({ L, C, h }: Oklch): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180)
  const b = C * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}

const inGamut = (c: Oklch) => toLinear(c).every((v) => v >= -1e-4 && v <= 1 + 1e-4)

/** Reduces chroma until the color exists in sRGB, with the same lightness and the same hue. */
export function fit(c: Oklch): Oklch {
  const L = Math.min(1, Math.max(0, c.L))
  if (inGamut({ ...c, L })) return { ...c, L }
  let lo = 0
  let hi = c.C
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (inGamut({ ...c, L, C: mid })) lo = mid
    else hi = mid
  }
  return { L, C: lo, h: c.h }
}

const gamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

export function toHex(c: Oklch): string {
  return '#' + toLinear(fit(c)).map((v) => Math.round(Math.min(1, Math.max(0, gamma(v))) * 255).toString(16).padStart(2, '0')).join('')
}

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
/** WCAG relative luminance of a `#rrggbb`. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio between two `#rrggbb`. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
/**
 * How well a text reads on a background, as the eye judges it: APCA's lightness contrast (APCA-W3 0.1.9), as |Lc|,
 * from 0 to about 106. It is here beside the WCAG ratio because the ratio alone misleads on a fill: it rates dark
 * words on a saturated mid tone above white ones (black on a violet 5.5:1, white on an orange 4.6:1) where the eye
 * says the opposite (|Lc| 40 against 76). The ratio stays the floor the norm asks for; this is the second reading.
 */
export function apca(text: string, bg: string): number {
  const y = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
    const v = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4
    return v < 0.022 ? v + (0.022 - v) ** 1.414 : v
  }
  const t = y(text)
  const g = y(bg)
  if (Math.abs(g - t) < 0.0005) return 0
  if (g > t) {
    const s = (g ** 0.56 - t ** 0.57) * 1.14
    return s < 0.1 ? 0 : (s - 0.027) * 100
  }
  const s = (g ** 0.65 - t ** 0.62) * 1.14
  return s > -0.1 ? 0 : -(s + 0.027) * 100
}
/**
 * The perceptual contrast floor (APCA |Lc|) for any label on a filled surface (buttons, badges, spots, active steps,
 * hue fills). Paired with WCAG 1.4.11 (`LABEL_WCAG` = 3:1) in `labelReads` (owner, 2026-12-02: Apple/Radix standard
 * so saturated blues, greens and oranges read crisply without being forced muddy). Text on page surfaces (`ink`,
 * `accent`, `spot-ink`, status text) continues to hold full WCAG AA 4.5:1 / AAA 7:1.
 */
export const LABEL_LC = 65
/** Minimum WCAG ratio paired with `LABEL_LC` for labels on filled surfaces (WCAG 1.4.11 / large UI floor). */
export const LABEL_WCAG = 3
export const PRIMARY_TEXT_WCAG = 4.5
/**
 * Universal polarity rule (owner, 2026-12-02): a filled surface takes dark ink if and only if the colour as given
 * already holds at least `DARK_POLARITY_LC` (|Lc| 60) with dark ink. Every other colour takes light ink.
 * Result: luminous brands (yellow, lime, mint, ice sky, peach, amber) stay true to their colour with dark ink in
 * both schemes, while saturated mid-tones (emerald, violet, azure spot, rose) never wash out into chalky pastels.
 */
export const DARK_POLARITY_LC = 60
/** Whether a label meets the APCA floor and the minimum WCAG ratio for its role. */
export function labelReads(label: string, fill: string, minimum = LABEL_WCAG): boolean {
  return apca(label, fill) >= LABEL_LC && contrast(label, fill) >= minimum + MARGIN
}
/**
 * Universal label polarity for any filled surface: dark ink iff `start` already reads with dark ink (`DARK_POLARITY_LC`),
 * otherwise `lightLabel`. Same rule in light and dark, for primaries, spots, scales and per-component colours.
 */
export function fillLabel(fill: Oklch, lightLabel: Oklch = ok(1, 0, 0)): Oklch {
  const darkLabel = ok(0.13, fill.C < 0.01 ? 0 : 0.02, fill.h)
  return apca(toHex(darkLabel), toHex(fill)) >= DARK_POLARITY_LC ? darkLabel : lightLabel
}
/**
 * Solves a filled surface with a label using the universal polarity rule (`fillLabel`) and `labelReads`.
 * Moves away from the chosen label only as far as rest (and optionally hover) needs; never pushes a fill towards its
 * own label. When `darkGrounds` are provided (dark scheme), lifts very dark fills just enough to clear 3:1 against
 * those surfaces while preserving `labelReads`.
 */
export function solveFill(
  start: Oklch,
  opts: { readonly lightLabel?: Oklch; readonly darkGrounds?: readonly string[]; readonly hover?: boolean; readonly minimum?: number } = {},
): { readonly c: Oklch; readonly on: string; readonly moved: boolean } {
  const lightLabel = opts.lightLabel ?? ok(1, 0, 0)
  const on = toHex(fillLabel(start, lightLabel))
  const reads = (h: string, c: Oklch) => labelReads(on, h, opts.minimum) && (!opts.hover || labelReads(on, toHex(hoverOf(c)), opts.minimum))
  const first = settle(start, awayFrom(on), reads)
  let c = first.c
  let moved = first.moved
  if (opts.darkGrounds && opts.darkGrounds.length > 0) {
    const seen = atLeast(opts.darkGrounds, 3)
    if (!seen(toHex(c))) {
      c = push(c, 1, reads, seen).c
      moved = true
    }
  }
  return { c, on, moved }
}
/**
 * Solves a borderless accent graphic (`accent-mark`, own-color marks) that must stand out at >= 3:1 against every
 * background AND carry a readable checkmark or switch thumb (`on`, >= 3:1 on the mark) using `fillLabel`.
 */
export function solveMark(
  start: Oklch,
  dir: -1 | 1,
  backgrounds: readonly string[],
  lightLabel: Oklch = ok(1, 0, 0),
): { readonly c: Oklch; readonly on: string; readonly moved: boolean } {
  const seen = (h: string) => atLeast(backgrounds, 3)(h) && (dir < 0 || backgrounds.every((bg) => apca(h, bg) >= 34))
  const first = settle(start, dir, seen)
  let c = first.c
  let moved = first.moved
  const on = toHex(fillLabel(c, lightLabel))
  const iconReads = (h: string) => contrast(on, h) >= LABEL_WCAG + MARGIN
  if (!iconReads(toHex(c))) {
    const pushed = push(c, awayFrom(on), seen, iconReads)
    if (pushed.met) {
      c = pushed.c
      moved = true
    } else {
      const alt = toHex(luminance(on) > 0.5 ? ok(0.13, c.C < 0.01 ? 0 : 0.02, c.h) : lightLabel)
      const altReads = (h: string) => contrast(alt, h) >= LABEL_WCAG + MARGIN
      const altPushed = push(c, awayFrom(alt), seen, altReads)
      if (altPushed.met) return { c: altPushed.c, on: alt, moved: true }
      c = pushed.c
      moved = true
    }
  }
  return { c, on, moved }
}
/** `fg` with opacity `alpha` over `bg`, like a class with `/50`. */
export function over(fg: string, bg: string, alpha: number): string {
  const c = [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * alpha + parseInt(bg.slice(i, i + 2), 16) * (1 - alpha)))
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')
}

/** A small margin above every threshold: rounded values and browsers must not fall below it. */
export const MARGIN = 0.03
/** Under this lightness a fill is nearly black: its hover lightens, a darker step would not be seen. */
const NEAR_BLACK = 0.3
/**
 * A fill under the pointer: a step darker. A fill that is nearly black has no room to darken (a step down from it
 * cannot be seen): it lightens instead, by a step that can (the owner, 2026-11-23: the solid button must answer the
 * pointer in every theme).
 */
export const hoverOf = (c: Oklch): Oklch => fit({ ...c, L: c.L < NEAR_BLACK ? c.L + 0.07 : c.L - 0.045 })

/**
 * A fill while pressed: one clear tactile step beyond `hoverOf`, so touchdown is immediate and opaque instead of
 * fading through `opacity-90`. Near-black fills lighten further so the press still reads.
 */
export const activeOf = (c: Oklch): Oklch => fit({ ...c, L: c.L < NEAR_BLACK ? c.L + 0.12 : c.L - 0.085 })

/**
 * Choose the requested state if it reads, then try distinct steps from the previous state in either direction.
 */
function stateStep(previous: Oklch, desired: Oklch, dir: -1 | 1, reads: (hex: string) => boolean, used: readonly string[]): Oklch {
  const distinct = (hex: string) => !used.includes(hex)
  const okay = (hex: string) => reads(hex) && distinct(hex)
  if (okay(toHex(desired))) return desired
  for (const sign of [dir, -dir] as const) {
    const stepped = fit({ ...previous, L: Math.max(0, Math.min(1, previous.L + sign * 0.045)) })
    if (okay(toHex(stepped))) return stepped
    const reachable = push(previous, sign as -1 | 1, reads, (hex, candidate) => distinct(hex) && Math.abs(candidate.L - previous.L) >= 0.045).c
    if (okay(toHex(reachable))) return reachable
  }
  if (reads(toHex(previous))) return previous
  return settle(desired, dir, okay).c
}

/** Hover and pressed fills keep the same readable label as their resting fill. */
export function fillStatesOf(c: Oklch, on: string, reads = (hex: string) => labelReads(on, hex)): { hover: Oklch; active: Oklch } {
  const dir = awayFrom(on)
  const rest = toHex(c)
  const hover = stateStep(c, hoverOf(c), dir, reads, [rest])
  const active = stateStep(hover, activeOf(c), dir, reads, [rest, toHex(hover)])
  return { hover, active }
}

/**
 * Hover and active steps for a borderless graphic mark (`accent-mark`), keeping >= 3:1 against every background
 * (WCAG 1.4.11) and >= 3:1 foreground contrast on both states. When darkening would sink a dark-mode mark below 3:1,
 * states step lighter within the valid contrast band instead.
 */
export function markStatesOf(c: Oklch, backgrounds: readonly string[], on: string): { hover: Oklch; active: Oklch } {
  const groundOk = atLeast(backgrounds, 3)
  const ok = (h: string) => groundOk(h) && contrast(on, h) >= 3 + MARGIN
  const dir = awayFrom(backgrounds[0] ?? '#ffffff')
  const rest = toHex(c)
  const hover = stateStep(c, hoverOf(c), dir, ok, [rest])
  const active = stateStep(hover, activeOf(c), dir, ok, [rest, toHex(hover)])
  return { hover, active }
}

/**
 * Moves the lightness of `c` in direction `dir` (−1 darker, +1 lighter) until `ok` is true on its hex value.
 * It also returns whether it had to move it.
 */
function settle(c: Oklch, dir: -1 | 1, ok: (hex: string, c: Oklch) => boolean): { c: Oklch; moved: boolean } {
  let x = fit(c)
  let moved = false
  // It stops at the end of the scale in the direction it moves, not where it starts: black can still be lightened.
  while (!ok(toHex(x), x) && (dir > 0 ? x.L < 1 : x.L > 0)) {
    x = fit({ ...x, L: Math.min(1, Math.max(0, x.L + dir * 0.004)) })
    moved = true
  }
  return { c: x, moved }
}
/**
 * Moves the lightness of `c` in direction `dir`, in fine steps, until `want` is true, but never beyond the last point where `keep`
 * still holds: hue and chroma stay (at most reduced to fit in sRGB). If `want` is not reached before `keep`
 * breaks, it returns the last color that respects `keep` (the closest to `want`) with `met` false.
 */
function push(c: Oklch, dir: -1 | 1, keep: (hex: string, c: Oklch) => boolean, want: (hex: string, c: Oklch) => boolean): { c: Oklch; met: boolean } {
  let x = c
  for (let L = c.L + dir * 0.001; L >= 0 && L <= 1; L += dir * 0.001) {
    const y = fit({ ...c, L })
    const h = toHex(y)
    if (!keep(h, y)) break
    x = y
    if (want(h, y)) return { c: x, met: true }
  }
  return { c: x, met: false }
}
/**
 * The rule of the 12-step palettes (Park UI, Radix Colors) for text in a colour (R9): step 11, or step 12 where step 11
 * falls short of `ok`. It returns the step taken; when neither holds it returns step 12, the closer one, and the
 * caller moves it until it holds.
 */
export function pickTextStep(step11: Oklch, step12: Oklch, ok: (hex: string) => boolean): { c: Oklch; step: 11 | 12 } {
  const eleven = fit(step11)
  return ok(toHex(eleven)) ? { c: eleven, step: 11 } : { c: fit(step12), step: 12 }
}

const atLeast = (bgs: readonly string[], min: number | ((bg: string) => number)) => (hex: string) => bgs.every((bg) => contrast(hex, bg) >= (typeof min === 'number' ? min : min(bg)) + MARGIN)
/** The direction that moves a color away from this background: lighter on dark backgrounds, darker on light ones. */
const awayFrom = (bg: string): -1 | 1 => (luminance(bg) < 0.18 ? 1 : -1)

/* ———— The destructive red and the status colours: the same for every theme of the same scheme ———— */

export const FIXED = {
  light: { destructive: '#ad2a1e', 'destructive-soft': '#fef1ef' },
  dark: { destructive: '#ff8a7b', 'destructive-soft': '#3d2420' },
} as const

/**
 * The status colours, beside the red: `success`, `warning` and `info` are text colours, each with a soft background of its own;
 * `highlight` is a background for a match inside a text (a search hit), with the ink on it. They are meanings, not
 * accents: always with a word or an icon, never the only signal. The same for every theme of the same scheme; a
 * theme whose surfaces would sink one moves its lightness just enough to hold (4.5:1 for the text colours on every
 * background and on their soft one; 7:1 for the ink on the highlight).
 */
export const STATUS = {
  light: { success: '#1c6b3f', 'success-foreground': '#ffffff', 'success-soft': '#eef8f1', warning: '#855000', 'warning-soft': '#fdf4e3', info: '#2b4a80', 'info-soft': '#e1e6ed', highlight: '#ffe38a' },
  dark: { success: '#8de0ae', 'success-foreground': '#101010', 'success-soft': '#1c3326', warning: '#f0b85a', 'warning-soft': '#3a2c12', info: '#9db8ea', 'info-soft': '#2c3547', highlight: '#4f3f08' },
} as const

export type ThemeScheme = 'light' | 'dark'

export interface ThemeTokens {
  /** The id of the theme definition. */
  readonly theme: string
  readonly scheme: ThemeScheme
  /** The color tokens, without `--color-`, as `#rrggbb`. */
  readonly colors: Readonly<Record<string, string>>
  /** The shape variables, with their full name (`--radius-md`). */
  readonly shape: Readonly<Record<string, string>>
  /**
   * The root attributes that state the choices that are not numbers: `data-sidebar` always; `data-material="glass"` by
   * default (unless `material: 'solid'` or `'clear'`); `data-keys="boxed"`, `data-controls="strong"`, `data-tabs="bold"`
   * `data-status-strip="tall"` and `data-attention="laser"` only when the theme asks for them (`ThemeDef.keys`, `controls`,
   * `tabs`, `statusStrip`, `attention`, `material`).
   */
  readonly attributes: Readonly<Record<string, string>>
  /** The roles that the computation had to move to reach the contrast. */
  readonly corrected: readonly string[]
}

const ok = (L: number, C: number, h: number): Oklch => ({ L, C, h })

export function fromHex(hex: string): Oklch {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { L, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }
}

/** How intense the colors are, from washed out to as saturated as the screen allows; `theme` is as the theme was designed. */
export const TONE_INTENSITIES = ['faded', 'soft', 'theme', 'bright', 'vivid'] as const
/** How light the colors are; `theme` is as the theme was designed. */
export const TONE_LIGHTS = ['lighter', 'theme', 'darker'] as const
/**
 * The tone when the user chose none (R11): Balanced (`theme`), keeping the brand colour calm and true to its seed
 * without multiplying chroma by 1.55× by default. `Calm` softens chroma further; `Vivid` boosts it on opt-in.
 */
export const DEFAULT_TONE_INTENSITY: (typeof TONE_INTENSITIES)[number] = 'theme'
export const DEFAULT_TONE_LIGHT: (typeof TONE_LIGHTS)[number] = 'theme'

/**
 * The three tones the settings offer: Calm, Balanced (the default, R11 — as the theme was designed) and Vivid. Each one
 * moves the accents, the selection and the data colours, so the three read apart at a glance. No tone moves a surface:
 * the page, the sidebar, the lanes and the sheets are the theme's grays in every tone, as the text and the lines are.
 */
export const TONE_PRESETS = ['calm', 'balanced', 'vivid'] as const
export type TonePreset = (typeof TONE_PRESETS)[number]
/** The tone a preset saves; Balanced is the default, so it saves none. */
export function presetTone(preset: TonePreset): ThemeTone | null {
  return preset === 'calm' ? { intensity: 'soft', light: 'theme' } : preset === 'vivid' ? { intensity: 'vivid', light: 'theme' } : null
}
/** The preset closest to a saved tone, a finer choice saved by an older version included. */
export function tonePresetOf(tone: ThemeTone | null): TonePreset {
  if (typeof tone?.saturation === 'number' && Number.isFinite(tone.saturation)) {
    return tone.saturation <= 0.85 ? 'calm' : tone.saturation >= 1.18 ? 'vivid' : 'balanced'
  }
  const intensity = tone?.intensity ?? DEFAULT_TONE_INTENSITY
  return intensity === 'faded' || intensity === 'soft' ? 'calm' : intensity === 'theme' ? 'balanced' : 'vivid'
}

/** How much a preset multiplies the chroma of the accents: the scales of a tint (hues.ts) share the number with the engine. */
export function toneChroma(preset: TonePreset): number {
  return shiftOf(presetTone(preset)).k
}

/**
 * The tone of the colors, on any theme: the same hues, more or less saturated and lighter or darker. It applies to the
 * accent, the filled button, the selected item and the eighteen free colors; the page and the text stay as they are.
 */
export const TONE_SATURATION_RANGE = [0.4, 1.6] as const
export const TONE_GRADE_RANGE = [-0.1, 0.1] as const

export interface ThemeTone {
  /** Absent: `DEFAULT_TONE_INTENSITY`. `theme` is a choice of its own: as the theme was designed. */
  readonly intensity?: (typeof TONE_INTENSITIES)[number]
  /** Absent: `DEFAULT_TONE_LIGHT`. `theme` is a choice of its own: as the theme was designed. */
  readonly light?: (typeof TONE_LIGHTS)[number]
  /** Continuous OKLCH chroma multiplier (`0.4`..`1.6`, `1` = 100% as designed). Overrides `intensity` when finite. */
  readonly saturation?: number
  /** Continuous OKLCH lightness shift (`-0.1`..`0.1`, `0` = as designed). Overrides `light` when finite. */
  readonly grade?: number
}

function clampRange(value: number, [min, max]: readonly [number, number]): number {
  return Math.min(max, Math.max(min, Math.round(value * 1000) / 1000))
}

/** Resolves any `ThemeTone` (preset, named steps, or continuous numbers) into exact `{ saturation, grade }` OKLCH dials. */
export function toneValues(tone: ThemeTone | null | undefined): { readonly saturation: number; readonly grade: number } {
  const shift = shiftOf(tone ?? null)
  return { saturation: Math.round(shift.k * 1000) / 1000, grade: Math.round(shift.d * 1000) / 1000 }
}

/** A tone read from anywhere (a saved value): only what is valid stays; with nothing chosen, there is none (the default tone). */
export function themeTone(value: unknown): ThemeTone | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  const intensity = (TONE_INTENSITIES as readonly unknown[]).includes(v['intensity']) ? (v['intensity'] as ThemeTone['intensity']) : undefined
  const light = (TONE_LIGHTS as readonly unknown[]).includes(v['light']) ? (v['light'] as ThemeTone['light']) : undefined
  const rawSat = typeof v['saturation'] === 'number' && Number.isFinite(v['saturation']) ? clampRange(v['saturation'], TONE_SATURATION_RANGE) : undefined
  const rawGrade = typeof v['grade'] === 'number' && Number.isFinite(v['grade']) ? clampRange(v['grade'], TONE_GRADE_RANGE) : undefined
  const saturation = rawSat !== undefined && Math.abs(rawSat - 1) >= 1e-3 ? rawSat : undefined
  const grade = rawGrade !== undefined && Math.abs(rawGrade) >= 1e-3 ? rawGrade : undefined
  if (!intensity && !light && saturation === undefined && grade === undefined) return null
  return {
    ...(intensity ? { intensity } : {}),
    ...(light ? { light } : {}),
    ...(saturation !== undefined ? { saturation } : {}),
    ...(grade !== undefined ? { grade } : {}),
  }
}

/**
 * A tone as numbers: `k` multiplies the chroma, `d` moves the lightness, `lift` raises a fill that gets more saturated,
 * `depth` is how far the selected item sits from the surface under it. The surfaces themselves are not a tone's.
 */
interface Shift {
  readonly on: boolean
  readonly k: number
  readonly d: number
  readonly lift: number
  readonly depth: number
}
const NO_SHIFT: Shift = { on: false, k: 1, d: 0, lift: 0, depth: 1 }
const INTENSITY = { faded: [0.45, 0, 0.3], soft: [0.7, 0, 0.6], bright: [1.3, 0.03, 1.15], vivid: [1.55, 0.05, 1.35] } as const
function shiftOf(tone: ThemeTone | null): Shift {
  if (!tone) return NO_SHIFT
  const light = tone.light ?? DEFAULT_TONE_LIGHT
  const intensity = tone.intensity ?? DEFAULT_TONE_INTENSITY
  const hasSat = typeof tone.saturation === 'number' && Number.isFinite(tone.saturation)
  const hasGrade = typeof tone.grade === 'number' && Number.isFinite(tone.grade)
  const [baseK, baseLift, baseDepth] = intensity === 'theme' ? [1, 0, 1] : INTENSITY[intensity]
  const k = hasSat ? clampRange(tone.saturation!, TONE_SATURATION_RANGE) : baseK
  const lift = hasSat ? (k > 1 ? (k - 1) * 0.09 : 0) : baseLift
  const depth = hasSat ? Math.min(1.45, Math.max(0.25, 1 + (k - 1) * 0.65)) : baseDepth
  const d = hasGrade ? clampRange(tone.grade!, TONE_GRADE_RANGE) : (light === 'lighter' ? 0.06 : light === 'darker' ? -0.07 : 0)
  if (!hasSat && !hasGrade && intensity === 'theme' && light === 'theme') return NO_SHIFT
  if (Math.abs(k - 1) < 1e-3 && Math.abs(d) < 1e-3) return NO_SHIFT
  return { on: true, k, lift, depth, d }
}

/**
 * The page of the light scheme, in every theme: a calm light neutral (`#f4f4f4`, `L 0.967`), a clear step above the
 * sunken ground (`#e9e9e9`, `L 0.934`) and a clear step below raised cards (`#fdfefe`, `L 0.996`) so depth reads in
 * light mode without glare (owner revision of 2026-11-30).
 */
const PAPER_LIGHT: Oklch = fromHex('#f4f4f4')
const PAGE_LIGHT = toHex(PAPER_LIGHT)

/** Adapts one of the 18 user colors to the theme's profile and to the scheme, as a dot that holds 3:1 on every background. */
function adaptMarkColor(raw: string, t: ThemeDef, backgrounds: readonly string[], scheme: ThemeScheme, bar: readonly string[] = [], tone: Shift = NO_SHIFT): string {
  const { C: c0, h: h0 } = fromHex(raw)
  const dark = scheme === 'dark'
  const delta = ((t.hue - h0 + 540) % 360) - 180
  const h = t.palette === 'mono' ? h0 : (h0 + delta * 0.06 + 360) % 360
  let L: number
  let C: number
  if (t.palette === 'mono') {
    L = dark ? 0.68 : 0.46
    C = Math.min(c0 * 0.1, 0.015)
  } else if (t.palette === 'calm') {
    L = dark ? 0.69 : 0.54
    C = Math.min(Math.max(c0 * 0.78, 0.05), 0.125)
  } else if (t.palette === 'soft') {
    L = dark ? 0.7 : 0.55
    C = Math.min(Math.max(c0 * 0.84, 0.055), 0.145)
  } else {
    L = dark ? 0.7 : 0.55
    C = Math.min(Math.max(c0 * 0.9, 0.06), 0.17)
  }
  // The chosen tone: the same hue, more or less saturated, lighter or darker (then corrected like any other).
  C *= tone.k
  // «Ink» keeps its colors almost gray whatever the tone: its character is the ink, not the color.
  if (t.palette === 'mono') C = Math.min(C, 0.015)
  L += tone.d
  const min = 3
  // The closest lightness that holds on every background, first in the scheme's direction: with a dark sidebar (`bar`)
  // beside a light page the color must stay between the two, so darkening alone would crush it to black. The search
  // stays near the color (it must remain that color); if there is no room for both, the content wins over the sidebar.
  const everywhere = atLeast([...backgrounds, ...bar], min)
  const dir = dark ? 1 : -1
  for (let k = 0; k <= 70; k++) {
    for (const d of k === 0 ? [0] : [dir * k, -dir * k]) {
      const c = fit(ok(L + d * 0.004, C, h))
      if (c.L > 0 && c.L < 1 && everywhere(toHex(c))) return toHex(c)
    }
  }
  return toHex(settle(ok(L, C, h), dir, atLeast(backgrounds, min)).c)
}

/**
 * The dark ladder of each depth (`ThemeDark.depth`), as OKLCH lightness across five depth levels: sunken chrome and
 * lanes (`sidebar`, `paper-2`), base page (`page`), raised cards (`raised`), modal overlays (`overlay`) and floating
 * popovers/menus (`popover`), plus dividers, soft accent fill, selected item and solid-bar selected row.
 *
 * Every depth caps `popover` at or below `0.285`, preserving 3:1 graphic contrast for fills with light labels and user
 * marks across all five surfaces (owner revision of 2026-11-30). `standard` spans `0.164 -> 0.285` (`+0.025..0.035` per
 * step); `deep` shifts darker with wider lower steps; `soft` lifts the page toward `0.222` while keeping the `0.285`
 * ceiling.
 */
const DARK_LADDER: Readonly<Record<DarkDepth, { readonly page: number; readonly sidebar: number; readonly solid: number; readonly raised: number; readonly overlay: number; readonly popover: number; readonly line: number; readonly soft: number; readonly selected: number; readonly row: number }>> = {
  deep: { page: 0.172, sidebar: 0.146, solid: 0.144, raised: 0.206, overlay: 0.228, popover: 0.25, line: 0.284, soft: 0.224, selected: 0.236, row: 0.234 },
  standard: { page: 0.196, sidebar: 0.164, solid: 0.15, raised: 0.231, overlay: 0.26, popover: 0.285, line: 0.318, soft: 0.265, selected: 0.26, row: 0.275 },
  soft: { page: 0.222, sidebar: 0.19, solid: 0.175, raised: 0.246, overlay: 0.266, popover: 0.285, line: 0.33, soft: 0.275, selected: 0.275, row: 0.285 },
}

/**
 * The starting lightness values of a theme, before any correction. Three distinct levels in both schemes: sidebar and lanes
 * (`sidebar-paper`, `paper-2`), page (`paper`) and raised sheets (`raised`, like "Now" and panels). In dark the backgrounds
 * are anthracite, neutral, unless the theme sets its dark parameters (`ThemeDef.dark`): another depth, or its own hue at
 * a low chroma, so as not to turn muddy on warm tones nor tire those who have ADHD.
 */
function startOf(t: ThemeDef, scheme: ThemeScheme, tone: Shift = NO_SHIFT, harmony: ColorHarmony = DEFAULT_COLOR_HARMONY) {
  const [ac0, ah] = t.accent
  // The chosen tone multiplies the chroma of the accents and moves the lightness of the fills.
  const ac = ac0 * tone.k
  const full = t.sidebar === 'piena'
  // The dark column (`scura`): near-black and almost neutral in both schemes, whatever the theme.
  const column = t.sidebar === 'scura'
  // Without chroma ("Ink") the accent is the ink itself.
  const mono = ac === 0
  // A strong accent: the fill has its own lightness and chroma, and its label is the light or the dark one, whichever
  // reads better on it (a vivid orange or green takes dark text, a blue or a magenta takes white).
  const strong = t.fill ? ok(t.fill[0] + tone.d, t.fill[1] * tone.k, ah) : undefined
  // Selection stays anchored on the brand hue `H` across all four harmonies so one view never splits row selection and
  // accent onto clashing hues (R1/R2); a theme's legacy `second` colour applies only when no harmony was set explicitly.
  const explicitHarmony = isColorHarmony(t.harmony)
  const neutralSel = mono || t.selection === 'neutral'
  const [sc, sh] = !explicitHarmony && t.second ? [t.second[0] * tone.k, t.second[1]] : [ac, ah]
  const softH = ah
  // The tints of the selection follow the tone, without ever vanishing.
  const tint = (c: number) => Math.max(c * tone.k, Math.min(c, 0.016))
  const labelOn = (fill: Oklch, lightLabel: Oklch): Oklch => fillLabel(fill, lightLabel)
  if (t.surfaces) {
    // A curated palette: its own surfaces, ink and accents. The levels of text and the tints of the selection follow
    // from them; everything is then corrected to the thresholds like in any other theme.
    const s = t.surfaces[scheme]
    const light = scheme === 'light'
    const paper = fromHex(s.paper)
    const ink = fromHex(s.ink)
    const accent0 = fromHex(s.accent)
    const accent = tone.on ? fit({ L: Math.min(0.92, Math.max(0.18, accent0.L + tone.d * 0.65)), C: accent0.C * tone.k, h: accent0.h }) : { ...accent0, C: accent0.C * tone.k }
    const fill0 = fromHex(s.fill)
    // A saturated fill (`tone.k > 1`) can already sit at the edge of sRGB: move its lightness as well so
    // vivid still separates from balanced after gamut and contrast correction; lowering chroma (`tone.k < 1`)
    // stays inside gamut and keeps its lightness so calm never washes out into chalky pastels.
    const darkScale = light ? 1 : 0.85
    const depth = tone.k > 1 ? (tone.k - 1) * (light ? -0.12 : 0.065) : 0
    const fill = tone.on ? fit({ L: fill0.L + tone.d + depth, C: fill0.C * tone.k * darkScale, h: fill0.h }) : light ? fill0 : fit({ ...fill0, C: fill0.C * darkScale })
    const side = fromHex(s.sidebar)
    // Selection stays on the brand hue `H` across all four harmonies (R1/R2); legacy `second` applies only without explicit harmony.
    const [selC, selH] = !explicitHarmony && t.second ? [t.second[0] * tone.k, t.second[1]] : [accent.C, accent.h]
    const surfSoftH = accent.h
    const raised = fromHex(s.raised)
    // Curated palettes can state overlay/popover directly; absent, light shares `raised` (shadow separates layers) and
    // dark steps slightly lighter up to the 0.285 contrast ceiling (never pushing a palette already at or above it).
    const cap = Math.max(raised.L, 0.285)
    const overlay = isAccentColor(s.overlay) ? fromHex(s.overlay) : light ? raised : fit({ ...raised, L: Math.min(raised.L + 0.024, cap) })
    const popover = isAccentColor(s.popover) ? fromHex(s.popover) : light ? raised : fit({ ...raised, L: Math.min(raised.L + 0.046, cap) })
    // Solid (`piena`) sidebar carries a restrained brand tint in BOTH light and dark schemes; dark column (`scura`)
    // stays a sober near-black below the page in both schemes; subtle (`tenue`) uses the palette's own `sidebar`.
    const barHue = accent.C >= GRAY_CHROMA ? accent.h : paper.h
    const solidSidebar = light
      ? ok(0.215, accent.C >= GRAY_CHROMA ? Math.min(Math.max(paper.C * 2.4, accent.C * 0.2, 0.022), 0.042) : 0.012, barHue)
      : ok(Math.max(Math.min(side.L - 0.008, 0.155), 0.14), accent.C >= GRAY_CHROMA ? Math.min(Math.max(paper.C * 2.0, accent.C * 0.18, 0.022), 0.036) : 0.01, barHue)
    const darkColumn = light
      ? ok(0.205, paper.C > 0 ? 0.006 : 0, paper.h)
      : ok(Math.min(side.L - 0.022, 0.13), 0, 0)
    return {
      // The control border: the palette's own when it states one (`Surfaces.input`), or a crisp machined hairline derived from its dividers.
      raised, overlay, popover, paper, paper2: side, line: fromHex(s.line), input: isAccentColor(s.input) ? fromHex(s.input.toLowerCase()) : { ...fromHex(s.line), L: light ? 0.815 : 0.38 },
      ink: { ...ink, L: light ? Math.min(ink.L, 0.22) : ink.L }, inkSoft: { ...ink, L: light ? 0.355 : Math.min(ink.L - 0.1, 0.85) }, inkMute: isAccentColor(s.mute) ? fromHex(s.mute.toLowerCase()) : { ...ink, L: light ? 0.515 : 0.77 },
      accent, accentStrong: light ? ok(0.39, accent.C, accent.h) : ok(0.92, Math.min(accent.C * 0.4, 0.06), accent.h),
      fill, onFill: labelOn(fill, ok(1, 0, 0)),
      accentSoft: ok(light ? paper.L - 0.035 : paper.L + 0.08, tint(0.032), surfSoftH),
      selected: neutralSel ? ok(light ? Math.min(paper.L - 0.045, side.L - 0.028) : paper.L + 0.064, 0, 0) : ok(light ? Math.min(paper.L - 0.045, side.L - 0.028) : paper.L + 0.064, light ? Math.min(tint(0.015), 0.018) : Math.min(Math.max(selC * 0.11, tint(0.014)), 0.022), selH),
      selectedInk: neutralSel ? ok(light ? 0.2 : 0.95, 0, 0) : light ? ok(0.39, selC, selH) : ok(0.94, selC * 0.14, selH),
      sidebar: column ? darkColumn : full ? solidSidebar : side,
      barInk: column ? ok(0.87, 0.006, paper.h) : light ? ok(0.95, 0.008, barHue) : { ...ink, L: 0.9 },
      barMute: column ? ok(0.71, 0.01, paper.h) : light ? ok(0.77, 0.012, barHue) : { ...ink, L: 0.68 },
      barSelected: column
        ? ok(light ? 0.29 : 0.255, 0.012, paper.h)
        : ok(light ? 0.32 : Math.min(solidSidebar.L + 0.09, 0.255), accent.C >= GRAY_CHROMA ? Math.min(Math.max(accent.C * 0.28, 0.028), 0.05) : 0.014, barHue),
      barSelectedInk: column ? ok(1, 0, 0) : ok(0.97, 0.008, barHue),
      barAccent: ok(0.8, Math.min(accent.C * 1.2, 0.13), accent.h), barAccentInk: ok(0.22, 0.03, accent.h),
    }
  }
  if (scheme === 'light') {
    const g = (L: number, k = 1) => ok(L, t.chroma * k, t.hue)
    const accent = mono ? ok(0.24, 0, 0) : ok(0.49, ac, ah)
    const bar = (L: number, c: number) => ok(L, mono ? 0 : c, t.hue)
    // Without a strong fill the button is the accent as text; a lighter, darker or brighter tone gives it a fill of its own.
    const toned = !mono && !strong && (tone.d !== 0 || tone.lift !== 0) ? ok(0.49 + tone.d + tone.lift, ac, ah) : undefined
    const plain = strong ?? toned
    // A more tinted sidebar can read as light as the page: it then goes down until it is a clear step below it.
    const belowPage = (side: Oklch): Oklch => {
      let c = side
      for (let i = 0; i < 20 && contrast(toHex(fit(c)), PAGE_LIGHT) < 1.125; i++) c = { ...c, L: c.L - 0.002 }
      return c
    }
    // The bright ladder (`ThemeDef.light`): the one `colorTheme` states for its surfaces (color-theme.ts), so a theme
    // with no colour of its own (the baseline) stands on the same ground as the apps' colour themes: a near-white page
    // (L 0.988), the sidebar a small step under it (L 0.965, about 1.07:1), white sheets and lighter lines; the soft
    // background of the accent and the chosen row sit where that ladder puts them (the page less 0.035, the sidebar less 0.04).
    const bright = t.light === 'bright'
    const sheet = bright ? ok(1, 0, 0) : fromHex('#fdfefe')
    return {
      // Five depth levels in light: sunken ground (`paper2`/`sidebar`, L 0.934), base canvas (`paper`, L 0.967), and
      // glare-free raised/overlay/popover (`#fdfefe`, L 0.996), separated above L2 by layered shadows (2026-11-30).
      raised: sheet, overlay: sheet, popover: sheet,
      // On the bright ladder carry a subtle whisper of the theme's neutral tint (if any) rather than C=0 dead gray,
      // and keep the sidebar calm rather than jumping to a bright pastel fill.
      paper: bright ? (t.chroma > 0 ? ok(0.986, Math.min(t.chroma * 0.35, 0.004), t.hue) : ok(0.986, 0, 0)) : PAPER_LIGHT,
      paper2: bright ? (t.chroma > 0 ? ok(0.962, Math.min(t.chroma * 0.65, 0.007), t.hue) : ok(0.962, 0, 0)) : g(0.934, 1.3),
      line: g(bright ? 0.908 : 0.875), input: g(0.815),
      ink: g(0.175, 1.5), inkSoft: g(0.355, 1.5), inkMute: g(0.515, 1.2),
      // The accent as text is step 11 of the palette; step 12 is the stronger text step, taken where 11 falls short.
      accent, accentStrong: mono ? ok(0.2, 0, 0) : ok(0.39, ac, ah), fill: plain ?? accent, onFill: plain ? labelOn(plain, ok(1, 0, 0)) : ok(1, 0, 0), accentSoft: ok(bright ? 0.953 : 0.92, mono ? 0 : tint(strong ? 0.034 : 0.024), softH),
      selected: neutralSel ? ok(bright ? 0.935 : 0.905, 0, 0) : ok(bright ? 0.944 : 0.924, Math.min(tint(strong ? 0.015 : 0.014), 0.018), sh), selectedInk: neutralSel ? ok(0.2, 0, 0) : ok(0.39, sc, sh),
      // The solid sidebar is dark enough for the user's colors to hold 3:1 on it and on the light page at once.
      // The sidebar is one of the theme's grays, gently tinted: no tone moves it.
      sidebar: column ? bar(0.205, 0.008) : full ? ok(0.215, Math.max(t.chroma * 2.4, 0.018), mono ? t.hue : ah) : bright ? ok(0.965, Math.min(t.chroma * 0.75, 0.009), t.hue) : belowPage(g(0.932, 1.1)),
      barInk: column ? bar(0.87, 0.008) : ok(0.95, 0.008, mono ? t.hue : ah), barMute: column ? bar(0.71, 0.012) : ok(0.77, 0.012, mono ? t.hue : ah),
      barSelected: column ? bar(0.29, 0.012) : ok(0.35, 0.036, mono ? t.hue : ah), barSelectedInk: ok(1, 0, 0),
      barAccent: mono ? ok(0.93, 0, 0) : ok(0.8, Math.min(ac * 1.2, 0.13), ah), barAccentInk: ok(0.22, mono ? 0 : 0.03, ah),
    }
  }
  const warm = t.hue <= 110 || t.hue >= 325
  // The tint of the dark backgrounds does not follow a stronger tint of the light ones: beyond this it turns muddy.
  const tc = mono ? 0 : warm ? 0.005 : Math.max(Math.min(t.chroma, 0.006) * 1.4, 0.0045)
  const f = (L: number, k = 1) => ok(L, tc * k, t.hue)
  // The dark parameters of the theme: the ladder of its depth, and the chroma of its backgrounds. None unless the theme
  // asks for its own hue and its grays have one; a warm hue takes the soft strength, since it turns muddy sooner.
  const dark = themeDark(t.dark)
  const d = DARK_LADDER[dark?.depth ?? DEFAULT_DARK_DEPTH]
  const bc = (dark?.tint ?? DEFAULT_DARK_TINT) === 'theme' && !mono && t.chroma > 0 ? TINT_CHROMA[warm ? 'soft' : 'medium'][1] : 0
  const n = (L: number, k = 1): Oklch => {
    if (!bc) return ok(L, 0, 0)
    // A tinted background is never lighter than its gray: the ladder sits at the thresholds measured on the grays (the
    // fill at 3:1 on the sheets), and at the same lightness a hue can weigh a little more than the gray.
    const most = luminance(toHex(ok(L, 0, 0)))
    let c = ok(L, bc * k, t.hue)
    while (luminance(toHex(c)) > most && c.L > 0) c = { ...c, L: c.L - 0.001 }
    return c
  }
  // The deeper tone of the accent that fills the button in dark, calmed ~20% in chroma so it does not glow against dark surfaces.
  const darkStrong = strong ? ok(strong.L, strong.C * 0.78, strong.h) : undefined
  const darkFill = ok(0.52 + tone.d + tone.lift, Math.max(ac0 * 0.72, 0.065) * tone.k, ah)
  return {
    // In dark the backgrounds are a neutral anthracite unless the theme says otherwise, as light has its base white (the
    // owner's decision of 2026-11-19): the theme's character is its accent, and in light the tint of its sidebar. Since
    // 2026-11-23 that is the default of a parameter (`ThemeDef.dark`): the depth picks the ladder, the tint its chroma,
    // spread as on a page the user derives (`surfacesFrom`: the sidebar and the sheets as the page, the lines a little less).
    raised: n(d.raised), overlay: n(d.overlay), popover: n(d.popover), paper: n(d.page), paper2: n(d.sidebar), line: n(d.line, 0.9), input: n(0.38, 0.9),
    // Distinct obsidian dark hierarchy: crisp primary ink (0.95), stepped secondary (0.85) and APCA >= 60 muted (0.77 on raised cards).
    ink: f(0.95, 0.35), inkSoft: f(0.85, 0.45), inkMute: f(0.77, 0.5),
    // The accent as text is light, to be readable on the dark background; the button fill is a solid and deeper tone,
    // with light text on it. In "Ink" the button stays light with dark text.
    accent: mono ? ok(0.9, 0, 0) : strong ? ok(0.8, Math.min(ac * 0.82, tone.k > 1 ? 0.16 : 0.14), ah) : ok(0.78, Math.min(ac * 0.72, tone.k > 1 ? 0.14 : 0.115), ah),
    accentStrong: mono ? ok(0.96, 0, 0) : ok(0.92, Math.min(ac * 0.4, 0.06), ah),
    fill: mono ? ok(0.9, 0, 0) : (darkStrong ?? darkFill),
    onFill: mono ? ok(0.16, 0, 0) : darkStrong ? labelOn(darkStrong, ok(1, 0, 0)) : tone.on ? labelOn(darkFill, ok(1, 0, 0)) : ok(1, 0, 0),
    accentSoft: ok(d.soft, mono ? 0 : tint(0.036), softH),
    selected: neutralSel ? ok(d.selected + 0.01, 0, 0) : ok(d.selected, Math.min(Math.max(sc * 0.11, tint(0.014)), 0.022), sh), selectedInk: neutralSel ? ok(0.96, 0, 0) : ok(0.94, sc * 0.14, sh),
    // The dark column stays a sober near-black, whatever the tint of the page; solid (`piena`) keeps the brand hue.
    sidebar: full ? ok(d.solid, Math.max(tc * 1.1, bc, mono ? 0 : 0.018), mono ? t.hue : ah) : column ? ok(d.sidebar, 0, 0) : n(d.sidebar),
    barInk: f(0.9, 0.4), barMute: f(0.79, 0.45),
    barSelected: column ? f(d.row, 1) : ok(d.row, Math.max(ac * 0.45, 0.036), ah), barSelectedInk: column ? f(0.97, 0.3) : ok(0.95, ac * 0.25, ah),
    barAccent: mono ? ok(0.93, 0, 0) : ok(0.8, Math.min(ac * 1.2, 0.13), ah), barAccentInk: ok(0.22, mono ? 0 : 0.03, ah),
  }
}

export { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, isColorHarmony, type ColorHarmony }

/**
 * The error band: the hue of the fixed red (errors, deleting; the destructive fill is at about 29.7° in light and 28.5°
 * in dark) and the room around it, 3° to 51° on the OKLCH wheel. Nothing but the red takes a hue in it: the derived
 * spot and mark hues, so attention never reads as an error, and the action family (`actionOffError`), so a solid
 * button never reads as «Delete».
 */
const RED_HUE = 27
const RED_ROOM = 24
const turnHue = (h: number) => ((h % 360) + 360) % 360
const huesApart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
/** Which edge of the error band a hue is nearer to: +1 the orange one (51°), -1 the crimson one (3°). */
const redSide = (h: number): 1 | -1 => (turnHue(h - RED_HUE) < 180 ? 1 : -1)
/** A hue in the error band turned to the edge on `side`; a hue outside it as it is. */
const toBandEdge = (h: number, side: 1 | -1): number => (huesApart(h, RED_HUE) >= RED_ROOM ? h : turnHue(RED_HUE + side * RED_ROOM))
/** A hue moved out of the red's room, to the side it was already on: the nearer edge of the band, the least turn that clears it. */
export function awayFromRed(h: number): number {
  return toBandEdge(h, redSide(h))
}

/**
 * The action family kept clear of the error band (owner, 2026-12-11: R3, «a solid red only to delete», must hold
 * whatever the seed). `primary`, `accent`, `accent-mark`, `ring`, `selected*`, the solid sidebar's accents and the
 * harmony built on the accent all derive from the theme's accent hue (`ThemeDef.accent`, the `accent` and `fill` of
 * its `surfaces`) and from its selection colour (`second`). A hue of these that falls in the band (a red, a
 * red-orange, a rose seed) is turned to the edge nearer the accent's own hue (`awayFromRed`, the least turn that
 * clears it): 3°, a crimson, or 51°, an orange, at the same lightness and chroma (less only to stay in sRGB). Every
 * colour of the family takes the same edge, so a seed at the very middle of the band never splits its light and dark
 * accents. The edge is 24° from the error hue, so about 21° or more from the destructive fill's own hue in either
 * scheme (a degree less where `#rrggbb` rounds a turned colour). A hue outside the band, and a gray, is not touched.
 * The theme definition keeps the colour as it was given (the brand colour, the first chip of `harmonyColors`); the
 * destructive red stays red.
 */
function actionOffError(theme: ThemeDef): ThemeDef {
  const [ac, ah] = theme.accent
  const given = theme.surfaces?.light.accent
  const accentHue = ac >= GRAY_CHROMA || !isAccentColor(given) ? ah : fromHex(given).h
  // One edge for the family when the accent is in the band; otherwise each colour in it takes its nearer edge.
  const shared = huesApart(accentHue, RED_HUE) < RED_ROOM ? redSide(accentHue) : null
  const turn = (h: number) => toBandEdge(h, shared ?? redSide(h))
  const pair = (p: readonly [number, number]): readonly [number, number] => (p[0] < GRAY_CHROMA ? p : [p[0], turn(p[1])])
  const color = (hex: string): string => {
    if (!isAccentColor(hex)) return hex
    const c = fromHex(hex)
    const h = turn(c.h)
    return c.C < GRAY_CHROMA || h === c.h ? hex : toHex(fit({ ...c, h }))
  }
  const surfaces = (s: Surfaces): Surfaces => ({ ...s, accent: color(s.accent), fill: color(s.fill) })
  return {
    ...theme,
    accent: pair(theme.accent),
    ...(theme.primaryFill ? { primaryFill: color(theme.primaryFill) } : {}),
    ...(theme.second ? { second: pair(theme.second) } : {}),
    ...(theme.surfaces ? { surfaces: { light: surfaces(theme.surfaces.light), dark: surfaces(theme.surfaces.dark) } } : {}),
  }
}

interface HarmonyHues {
  readonly primary: number
  readonly secondary: number
  readonly spot: number | null
  readonly quaternary: number | null
}

/**
 * The OKLCH hues assigned to each semantic role for a base hue under one of the four colour-wheel harmonies.
 * Primary controls (`primary`, `accent`, `accent-mark`, `ring`) always keep `primary` (`H`): the base hue kept clear of
 * the error band, as `actionOffError` keeps the accent, so the wheel turns from the hue the actions really take.
 */
function harmonyHues(hue: number, harmony: ColorHarmony): HarmonyHues {
  const h = awayFromRed(turnHue(hue))
  switch (harmony) {
    case 'monochromatic':
      return { primary: h, secondary: h, spot: null, quaternary: null }
    case 'complementary': {
      const opposite = awayFromRed(turnHue(h + 180))
      return { primary: h, secondary: h, spot: opposite, quaternary: null }
    }
    case 'analogous':
      return { primary: h, secondary: awayFromRed(turnHue(h + 30)), spot: awayFromRed(turnHue(h - 30)), quaternary: null }
    case 'tetradic':
      return { primary: h, secondary: awayFromRed(turnHue(h + 90)), spot: awayFromRed(turnHue(h + 180)), quaternary: awayFromRed(turnHue(h + 270)) }
  }
}

/** The automatic spot colour for an accent hue under a harmony (`null` in `monochromatic`). */
export function spotFor(hue: number, harmony: ColorHarmony = DEFAULT_COLOR_HARMONY): string | null {
  const target = harmonyHues(hue, harmony).spot
  return target === null ? null : toHex(fit({ L: 0.66, C: 0.17, h: target }))
}

/** Below this chroma a colour is a gray and has no hue to turn on the wheel. */
const GRAY_CHROMA = 0.02
const FALLBACK_WHEEL_HUE = 190

/**
 * The 1, 2, 3 or 4 representative wheel colours of a base `#rrggbb` under a colour harmony: the colour as given first,
 * then the hues the harmony turns to from the hue the actions take (`harmonyHues`, clear of the error band).
 */
export function harmonyColors(color: string, harmony: ColorHarmony = DEFAULT_COLOR_HARMONY): readonly string[] {
  const valid = isAccentColor(color)
  const base = valid ? fromHex(color) : ok(0.55, 0, FALLBACK_WHEEL_HUE)
  const first = valid ? color.toLowerCase() : toHex(base)
  if (harmony === 'monochromatic' || base.C < GRAY_CHROMA) return [first]
  const hues = harmonyHues(base.h, harmony)
  const chip = (h: number) => toHex(fit({ L: 0.64, C: Math.max(base.C, 0.15), h }))
  if (harmony === 'complementary') return [first, spotFor(base.h, 'complementary')!]
  if (harmony === 'analogous') return [first, chip(hues.secondary), spotFor(base.h, 'analogous')!]
  return [first, chip(hues.secondary), spotFor(base.h, 'tetradic')!, chip(hues.quaternary!)]
}

/** The engine selects a scheme's recipes in theme.css. The CSS resolves their colours in the painted scope. */
const ELEVATIONS = ['xs', 'sm', 'md', 'lg', 'float'] as const

/**
 * The shape of a theme: its corners (`ThemeDef.shape`: three nested levels l1/l2/l3 as `sm`, `md`, `lg`; `xl` is l3
 * too, buttons and labels take l2). Checkboxes take l1 or a separate radius. Keep the legacy round `--radius-check`
 * token for callers. The other defaults are 1.5 stroke, rows in the open without a card around the group, and elevation in
 * place of borders. Without a shape the theme is `soft` (4/6/10px). With the scheme only the elevation changes.
 */
function shapeOf(theme: ThemeDef, scheme: ThemeScheme): Record<string, string> {
  const [l1, l2, l3] = SHAPE_RADII[isThemeShape(theme.shape) ? theme.shape : DEFAULT_SHAPE]
  // An app's own radii (`ThemeDef.radii`) replace the shape's.
  const own = isThemeRadii(theme.radii) ? theme.radii : null
  const sm = own?.sm ?? l1, md = own?.md ?? l2, lg = own?.lg ?? l3, xl = own?.xl ?? l3
  return {
    '--radius-sm': `${sm}px`, '--radius-md': `${md}px`, '--radius-lg': `${lg}px`, '--radius-xl': `${xl}px`,
    // What a padded surface may add to l3 around its controls (theme.css, the concentric corner): nothing when the
    // theme has no corner at all, so a dialog of a square theme is square too.
    '--radius-nest': md === 0 && lg === 0 ? '0px' : '6px',
    '--radius-button': `${own?.button ?? md}px`, '--radius-check': '9999px', '--radius-chip': `${own?.chip ?? md}px`,
    '--radius-checkbox': `${own?.checkbox ?? (theme.chrome === 'tactile' ? 9999 : sm)}px`,
    '--icon-stroke': '1.5', '--icon-cap': 'round', '--icon-join': 'round',
    '--border-width': '1px',
    ...Object.fromEntries(ELEVATIONS.map((level) => [`--elevation-${level}`, `var(--elevation-${scheme}-${level})`])),
  }
}

/** A color the user may choose as accent: `#rrggbb`. */
export function isAccentColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

/** How the page and the sidebar of the user's own theme are chosen: the theme's, or from the accent, or a gray. */
export const OWN_BACKGROUNDS = ['theme', 'match', 'complement', 'neutral'] as const
/** How strong the tint of a page derived from the accent is. */
export const OWN_TINTS = ['soft', 'medium', 'strong'] as const
/** The color of the selected item: the accent's, its complement, a neighbor of it. */
export const OWN_SECONDS = ['accent', 'complement', 'analogous'] as const
/** The sidebar: the theme's, light like the page, or dark with the selected item filled. */
export const OWN_SIDEBARS = ['theme', 'light', 'dark'] as const

/**
 * The user's own theme: an accent, and how everything else follows from it. Each choice is a rule the engine applies
 * ("match the page to my color") or a color that forces the result (a `#rrggbb`).
 */
export interface OwnTheme {
  /** The accent: the filled button, "today", the bars; its hue goes to the accent as text. */
  readonly accent: string
  /** The page and the sidebar: a rule, or a color that becomes the page. Default: the theme's. */
  readonly background?: (typeof OWN_BACKGROUNDS)[number] | string
  /** The strength of a derived tint (`match`, `complement`). Default: medium. */
  readonly tint?: (typeof OWN_TINTS)[number]
  /** The selected item: a rule, or a color. Default: the accent's. */
  readonly second?: (typeof OWN_SECONDS)[number] | string
  /** The sidebar. Default: the theme's. */
  readonly sidebar?: (typeof OWN_SIDEBARS)[number]
}

/** The user's own theme read from anywhere (a saved value): only what is valid stays, and without an accent there is none. */
export function ownTheme(value: unknown): OwnTheme | null {
  if (isAccentColor(value)) return { accent: value.toLowerCase() }
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  if (!isAccentColor(v['accent'])) return null
  const pick = <T extends string>(x: unknown, allowed: readonly T[], color: boolean): T | string | undefined =>
    (allowed as readonly unknown[]).includes(x) ? (x as T) : color && isAccentColor(x) ? x.toLowerCase() : undefined
  const background = pick(v['background'], OWN_BACKGROUNDS, true)
  const tint = pick(v['tint'], OWN_TINTS, false) as OwnTheme['tint']
  const second = pick(v['second'], OWN_SECONDS, true)
  const sidebar = pick(v['sidebar'], OWN_SIDEBARS, false) as OwnTheme['sidebar']
  return {
    accent: v['accent'].toLowerCase(),
    ...(background && background !== 'theme' ? { background } : {}),
    ...(tint && tint !== 'medium' ? { tint } : {}),
    ...(second && second !== 'accent' ? { second } : {}),
    ...(sidebar && sidebar !== 'theme' ? { sidebar } : {}),
  }
}

/** The chroma of a derived page, in light and in dark, for each strength. */
const TINT_CHROMA = { soft: [0.006, 0.008], medium: [0.012, 0.016], strong: [0.024, 0.028] } as const

/** The surfaces, in a scheme, that follow from a page color: the sidebar a step away, the sheets above, the ink in its hue. */
function surfacesFrom(p: Oklch, scheme: ThemeScheme, accent: string): Surfaces {
  const tinted = p.C > 0.0005
  const c = (k: number, plus = 0) => (tinted ? p.C * k + plus : 0)
  if (scheme === 'light') {
    const raised = toHex(ok(Math.min(0.996, p.L + 0.03), c(0.3), p.h))
    return {
      paper: toHex(p), sidebar: toHex(ok(p.L - 0.04, c(1.6, 0.004), p.h)), raised, overlay: raised, popover: raised,
      line: toHex(ok(p.L - 0.09, c(1.2), p.h)), ink: toHex(ok(0.2, Math.min(c(1.5, 0.004), 0.03), p.h)), accent, fill: accent,
    }
  }
  return {
    paper: toHex(p), sidebar: toHex(ok(p.L - 0.032, c(1), p.h)),
    raised: toHex(ok(p.L + 0.035, c(1), p.h)), overlay: toHex(ok(p.L + 0.064, c(1), p.h)), popover: toHex(ok(p.L + 0.089, c(1), p.h)),
    line: toHex(ok(p.L + 0.115, c(0.9), p.h)), ink: toHex(ok(0.92, Math.min(c(0.4), 0.012), p.h)), accent, fill: accent,
  }
}

/**
 * A theme with the user's own choices in place of its own. The accent is the fill and gives its hue to the accent as
 * text; the selected item, the page and the sidebar follow the rules chosen (or the colors forced). With the page left
 * to the theme, only the accent changes.
 */
function withOwn(t: ThemeDef, own: OwnTheme): ThemeDef {
  const color = own.accent.toLowerCase()
  const a = fromHex(color)
  // Never exactly zero: zero chroma means "Ink", whose accent is the ink itself.
  const c = Math.max(a.C, 0.001)
  const sidebar: SidebarKind = own.sidebar === 'light' ? 'tenue' : own.sidebar === 'dark' ? 'piena' : t.sidebar
  const sec = own.second ?? 'accent'
  const forcedSecond = isAccentColor(sec) ? fromHex(sec.toLowerCase()) : undefined
  const second: readonly [number, number] | undefined =
    forcedSecond ? [Math.max(forcedSecond.C, 0.001), forcedSecond.h]
    : sec === 'complement' ? [Math.max(c, 0.08), (a.h + 180) % 360]
    : sec === 'analogous' ? [c, (a.h + 40) % 360]
    : undefined
  const bg = own.background ?? 'theme'
  const { second: _second, ...rest } = t
  if (bg === 'theme') {
    if (t.surfaces) {
      const mine = (s: Surfaces): Surfaces => ({ ...s, accent: color, fill: color })
      return { ...rest, sidebar, accent: [c, a.h], ...(second ? { second } : {}), surfaces: { light: mine(t.surfaces.light), dark: mine(t.surfaces.dark) } }
    }
    return { ...rest, sidebar, accent: [c, a.h], fill: [a.L, c], ...(second ? { second } : {}) }
  }
  // The page follows from the accent (its hue, or the opposite one), is a gray, or is the color the user forces.
  let lightPaper: Oklch
  let darkPaper: Oklch
  if (isAccentColor(bg)) {
    const p = fromHex(bg.toLowerCase())
    // A light color is the page in light, a dark one the page in dark; the other scheme takes its hue. Mid tones
    // are brought to the nearest end: a page must leave room for the text.
    if (p.L > 0.6) {
      lightPaper = fit({ ...p, L: Math.max(p.L, 0.9) })
      darkPaper = ok(0.21, Math.min(Math.max(p.C, 0.004) * 1.4, 0.035), p.h)
    } else {
      darkPaper = fit({ ...p, L: Math.min(p.L, 0.26) })
      lightPaper = ok(0.98, Math.min(p.C, 0.02), p.h)
    }
  } else if (bg === 'neutral' || a.C < 0.02) {
    lightPaper = ok(0.967, 0, 0)
    darkPaper = ok(0.196, 0, 0)
  } else {
    const h = bg === 'complement' ? (a.h + 180) % 360 : a.h
    const [cl, cd] = TINT_CHROMA[own.tint ?? 'medium']
    lightPaper = ok(own.tint === 'strong' ? 0.96 : 0.967, cl, h)
    darkPaper = ok(0.196, cd, h)
  }
  return {
    ...rest, hue: lightPaper.h, chroma: lightPaper.C, accent: [c, a.h], sidebar, ...(second ? { second } : {}),
    surfaces: { light: surfacesFrom(lightPaper, 'light', color), dark: surfacesFrom(darkPaper, 'dark', color) },
  }
}

/**
 * The colors and the shape of a theme in a scheme, as the theme is or with the user's own choices on top (`own`: an
 * `OwnTheme`, or just an accent as `#rrggbb`; anything else is ignored) and in the tone they chose (`tone`: more or
 * less saturated, lighter or darker). Pure: same arguments, same result.
 */
export function themeTokens(theme: ThemeDef, scheme: ThemeScheme, own?: OwnTheme | string | null, tone?: ThemeTone | null): ThemeTokens {
  if (scheme !== 'light' && scheme !== 'dark') throw new Error(`unknown scheme: ${scheme}`)
  const mine = ownTheme(own)
  return tokensFor(mine ? withOwn(theme, mine) : theme, scheme, tone, mine !== null)
}

/**
 * The computation behind `themeTokens`, for any theme definition as it is, without the user's own colors merged in:
 * any of the three sidebars, the light one (`tenue`), the dark column (`scura`) or the solid one (`piena`).
 * `custom`: the definition already carries the user's own colors. Exported by the package, for an app that builds its
 * theme definitions itself (a palette from one colour does, in `applyTheme`).
 */
export function tokensFor(theme: ThemeDef, scheme: ThemeScheme, tone?: ThemeTone | null, custom = false): ThemeTokens {
  // The actions never take the error's hue: a red seed's accent is turned out of the band before anything derives from it.
  theme = actionOffError(theme)
  const light = scheme === 'light'
  const dir: -1 | 1 = light ? -1 : 1
  const column = theme.sidebar === 'scura'
  // The sidebar with its own colors: the solid one in the theme's color, or the dark column.
  const full = theme.sidebar === 'piena' || column
  // The default tone (R11) moves the theme's accent, never the user's own: the color they picked is the fill.
  const chosen = themeTone(tone)
  // The depth of the selection follows the tone in any case: with the user's own colour, the rest of the tone is the theme's.
  const shift = custom ? { ...shiftOf({ intensity: chosen?.intensity ?? 'theme', light: chosen?.light ?? 'theme' }), depth: shiftOf(chosen).depth } : shiftOf(chosen)
  const hasHue = theme.accent[0] >= GRAY_CHROMA || (theme.surfaces ? fromHex(theme.surfaces[scheme].accent).C >= GRAY_CHROMA : false)
  const harmony: ColorHarmony = isColorHarmony(theme.harmony)
    ? theme.harmony
    : theme.spot === 'none' || !hasHue
      ? 'monochromatic'
      : DEFAULT_COLOR_HARMONY
  const s = startOf(theme, scheme, shift, harmony)
  // The surfaces are the theme's in every tone. A stronger tone sets the selected item further from the surface under
  // it; a calmer one fades its colour and leaves it where it is in light, so it never rises to the sidebar's level.
  if (theme.accent[0] > 0 && theme.selection !== 'neutral') {
    const darkStep = 0.02
    const darkOffset = darkStep * (shift.depth - INTENSITY.faded[2])
    const darkBase = Math.max(s.selected.L - darkStep * (INTENSITY.vivid[2] - INTENSITY.faded[2]), s.paper.L + 0.024)
    const darkStart = light ? darkBase : settle({ ...s.selected, L: darkBase }, 1, (h) => contrast(h, toHex(s.paper)) >= 1.04).c.L
    s.selected = { ...s.selected, L: light ? s.selected.L - 0.016 * Math.max(shift.depth - 1, 0) : darkStart + darkOffset }
  }
  const corrected = new Set<string>()
  const hex = (c: Oklch) => toHex(c)

  const paper = hex(s.paper)
  const paper2 = hex(s.paper2)
  const raised = hex(s.raised)
  const overlay = hex(s.overlay)
  const popover = hex(s.popover)
  const sidebar = hex(s.sidebar)
  // The solid sidebar has its own inks: the content text does not sit on it. The light sidebar uses the content's.
  const backgrounds = full ? [paper, paper2, raised, overlay, popover] : [paper, paper2, raised, overlay, popover, sidebar]

  const take = (role: string, start: Oklch, d: -1 | 1, okay: (h: string, c: Oklch) => boolean): Oklch => {
    const r = settle(start, d, okay)
    if (r.moved) corrected.add(role)
    return r.c
  }

  // The text, from the faintest to the strongest: each level stands out from the previous one (1.5 points, then 3).
  const selected = hex(s.selected)
  const inkMute = hex(take('inkMute', s.inkMute, dir, (h) => atLeast([...backgrounds, selected], 4.5)(h) && (light || (apca(h, paper) >= 60 && apca(h, raised) >= 60))))
  const inkSoft = hex(take('inkSoft', s.inkSoft, dir, atLeast(backgrounds, (bg) => Math.max(4.5, contrast(inkMute, bg) + 1.5))))
  // The ink also reaches 3:1 at half strength (it was the focus ring before R8): kept, so the ink keeps its values.
  const ringOk = (h: string) => backgrounds.every((bg) => contrast(over(h, bg, 0.5), bg) >= 3 + MARGIN)
  const ink = hex(take('ink', s.ink, dir, (h) => atLeast(backgrounds, (bg) => Math.max(7, contrast(inkSoft, bg) + 3))(h) && ringOk(h)))
  const selectedInk = hex(
    take('selectedInk', s.selectedInk, awayFrom(selected), (h) => contrast(h, selected) >= 4.5 + MARGIN && contrast(over(h, selected, 0.8), selected) >= 4.5 + MARGIN),
  )

  // Dividers stay quiet (< 3:1). Resting field borders use a sleek machined hairline (~1.65:1 on surfaces) that sharpens
  // on hover and snaps to `ring` (>= 3:1) on focus; themes with `controls: 'strong'` enforce full 3:1 at rest.
  const line = hex(take('line', s.line, (-dir) as -1 | 1, (h) => backgrounds.every((bg) => contrast(h, bg) < 3 - MARGIN)))
  // The identifying edge of a checkbox, a radio, a switch's track and a slider's track (`control-edge`; owner,
  // 2026-12-11, WCAG 1.4.11): nothing else names these controls or their state (no label inside, no placeholder), so
  // their boundary holds 3:1 on every surface they sit on (every background, `raised` among them, which is also a light
  // switch's thumb, and the chosen row), in light and dark, whatever the seed, harmony, tone or ground; a dark switch's
  // thumb is the ink, far above it (test/contrast.test.ts). On a toned surface `tint.ts` mixes its own. It starts from the
  // field hairline and moves only as far as that needs (in dark also APCA >= 30 on the page and the sheets). Fields,
  // selects and outline buttons keep the hairline (`input`): their label or placeholder identifies them. Under
  // `controls: 'strong'` the hairline is held by the same rule, so the two are one colour.
  const edgeOk = (h: string) => atLeast([...backgrounds, selected], 3)(h) && (light || (apca(h, paper) >= 30 && apca(h, raised) >= 30))
  const input = hex(take('input', s.input, dir, theme.controls === 'strong' ? edgeOk : atLeast([paper, raised], 1.65)))
  const controlEdge = theme.controls === 'strong' ? input : hex(settle(s.input, dir, edgeOk).c)

  // Two separated roles for the accent (owner, 2026-12-02):
  // 1. `primary` (fill WITH text: solid button, solid badge, active step): solved by the universal polarity rule
  //    (`solveFill`: dark ink iff the colour already holds APCA >= 60 with dark ink, else light ink; |Lc| >= 65 and
  //    4.5:1 on every state). In light a luminous brand colour (yellow, lime, mint, sky) stays true to itself with
  //    dark ink and gets a subtle inset hairline (`--primary-edge`) when under 3:1 against light surfaces. In dark,
  //    very dark brands lift just enough to clear 3:1 against dark surfaces.
  // 2. `accent-mark` (graphic WITHOUT text: checkbox, switch, progress, slider, active bars, dots, chart series 0):
  //    always holds >= 3:1 against every background (WCAG 1.4.11), with its own readable `accent-mark-foreground`
  //    for checkmarks and switch thumbs.
  const graphicOnBackgrounds = atLeast(backgrounds, 3)
  const fillLightLabel = ok(1, 0, 0)
  // A palette can pair a saturated mark with a lighter button. Keep its resting colour if it reads.
  // fillStatesOf can then lighten on hover instead of washing out the resting colour to allow a darker hover.
  const preferred = !custom && isAccentColor(theme.primaryFill) ? fromHex(theme.primaryFill) : undefined
  const solved = solveFill(preferred ?? s.fill, { lightLabel: fillLightLabel, darkGrounds: light ? undefined : backgrounds, hover: !preferred, minimum: PRIMARY_TEXT_WCAG })
  if (solved.moved) corrected.add('primary')
  const fill = solved.c
  const onFill = solved.on
  const primary = hex(fill)
  const fillStates = fillStatesOf(fill, onFill, (h) => labelReads(onFill, h, PRIMARY_TEXT_WCAG))
  const accentHover = hex(fillStates.hover)
  const accentActive = hex(fillStates.active)
  const accentBaseHue = theme.surfaces ? fromHex(theme.surfaces[scheme].accent).h : theme.accent[1]
  const activeHues = hasHue ? harmonyHues(accentBaseHue, harmony) : null
  // `accent-mark` always derives from `primary.mark` (same brand hue `H`, adapted to >= 3:1 non-text contrast across
  // every actual surface so CTA, Checkbox, Switch, Radio, Slider and Progress share the brand identity).
  const markSolved = solveMark(s.fill, dir, backgrounds, ok(1, 0, 0))
  if (markSolved.moved) corrected.add('accent-mark')
  const accentMark = hex(markSolved.c)
  const markStates = markStatesOf(markSolved.c, backgrounds, markSolved.on)
  const accentMarkHover = hex(markStates.hover)
  const accentMarkActive = hex(markStates.active)
  const accentMarkForeground = markSolved.on
  // The accent as text (R9): 4.5:1 on every background and on its soft background. It is also the focus ring (R8),
  // which must reach 3:1 on the selection tint of a row too. The rule of the 12-step palettes: step 11, or step 12
  // where step 11 falls short; then, as the last guarantee, the step is moved until it holds.
  const accentSoft = hex(s.accentSoft)
  const accentOk = (h: string) => atLeast([...backgrounds, accentSoft, selected], 4.5)(h)
  const statedAccent = theme.surfaces?.[scheme].accent !== undefined
  const accentStep = statedAccent ? { c: s.accent, step: 11 as const } : pickTextStep(s.accent, s.accentStrong, accentOk)
  if (accentStep.step === 12) corrected.add('accent')
  const accent = hex(take('accent', accentStep.c, dir, accentOk))

  // The spot role: a user-chosen `#rrggbb` or the active harmony's derived spot (`null` in `monochromatic` or
  // `none`), scaled in vividness/lightness by the active tone (`calm` / `balanced` / `vivid`) while holding WCAG/APCA
  // contrast on every actual surface. `spotMark` (`--color-spot-mark`) is the >= 3:1 non-text mark for dots, today
  // dashes, now-lines and charts.
  let spotMark = accentMark
  let spotHue = accentBaseHue
  let spot: Record<string, string> = {
    spot: primary,
    'spot-foreground': onFill,
    'spot-hover': accentHover,
    'spot-active': accentActive,
    'spot-mark': spotMark,
    'spot-mark-hover': accentMarkHover,
    'spot-mark-active': accentMarkActive,
    'spot-mark-foreground': accentMarkForeground,
    'spot-soft': accentSoft,
    'spot-ink': accent,
  }
  const spotColor = isAccentColor(theme.spot) ? theme.spot : theme.spot === 'none' || !hasHue ? null : spotFor(accentBaseHue, harmony)
  if (spotColor) {
    const rawSpot = fromHex(spotColor)
    spotHue = rawSpot.h
    const darkScale = light ? 1 : 0.82
    const spotDepth = shift.k > 1 ? (shift.k - 1) * (light ? -0.06 : 0.04) : 0
    const base = shift.on
      ? fit({ L: Math.min(0.92, Math.max(0.22, rawSpot.L + shift.d + spotDepth)), C: rawSpot.C * shift.k * darkScale, h: rawSpot.h })
      : fit({ ...rawSpot, C: rawSpot.C * darkScale })
    const spotTaken = solveFill(base, { lightLabel: ok(1, 0, 0), darkGrounds: light ? undefined : backgrounds, hover: true, minimum: PRIMARY_TEXT_WCAG })
    if (spotTaken.moved) corrected.add('spot')
    const spotStates = fillStatesOf(spotTaken.c, spotTaken.on, (h) => labelReads(spotTaken.on, h, PRIMARY_TEXT_WCAG))
    const spotMarkSolved = solveMark(spotTaken.c, dir, backgrounds)
    spotMark = hex(spotMarkSolved.c)
    const spotMarkStates = markStatesOf(spotMarkSolved.c, backgrounds, spotMarkSolved.on)
    const soft = hex(ok(light ? s.paper.L - 0.035 : s.paper.L + 0.08, Math.min(base.C, 0.045 * Math.max(shift.k, 0.5)), base.h))
    const inkStart = light ? ok(0.47, base.C, base.h) : ok(0.8, Math.min(base.C, 0.15), base.h)
    const spotInk = hex(take('spotInk', inkStart, dir, atLeast([...backgrounds, soft], 4.5)))
    spot = {
      spot: hex(spotTaken.c),
      'spot-foreground': spotTaken.on,
      'spot-hover': hex(spotStates.hover),
      'spot-active': hex(spotStates.active),
      'spot-mark': spotMark,
      'spot-mark-hover': hex(spotMarkStates.hover),
      'spot-mark-active': hex(spotMarkStates.active),
      'spot-mark-foreground': spotMarkSolved.on,
      'spot-soft': soft,
      'spot-ink': spotInk,
    }
  }

  // Resolved harmony role marks (`--color-harmony-1..4`) plus full contrast-verified control fills, foregrounds, soft
  // washes and text inks (`--color-harmony-1..4-fill`, `-foreground`, `-hover`, `-active`, `-soft`, `-ink`) so any
  // component or control can target a palette/harmony slot directly without breaking WCAG/APCA contrast.
  const roleMark = (hue: number) =>
    hex(solveMark(fit({ L: Math.max(0.22, Math.min(0.86, (light ? 0.54 : 0.72) + shift.d * 0.65)), C: Math.max(s.fill.C, 0.12 * Math.max(shift.k, 0.45)), h: hue }), dir, backgrounds).c)
  const secondaryMark = activeHues && (harmony === 'analogous' || harmony === 'tetradic') ? roleMark(activeHues.secondary) : accentMark
  const quaternaryMark = activeHues && harmony === 'tetradic' && activeHues.quaternary !== null ? roleMark(activeHues.quaternary) : accentMark
  const monoSecond =
    accent !== accentMark
      ? accent
      : hex(settle(fit({ ...markSolved.c, L: Math.max(0.18, Math.min(0.88, markSolved.c.L + dir * 0.14)) }), dir, graphicOnBackgrounds).c)
  const harmonyMarks: readonly [string, string, string, string] =
    harmony === 'monochromatic'
      ? [accentMark, monoSecond, accentMark, monoSecond]
      : harmony === 'complementary'
        ? [accentMark, spotMark, accent, spot['spot-ink']!]
        : harmony === 'analogous'
          ? [accentMark, secondaryMark, spotMark, accent]
          : [accentMark, secondaryMark, spotMark, quaternaryMark]

  const solveHarmonyRole = (slotIndex: 1 | 2 | 3 | 4, roleHue: number, markHex: string): Record<string, string> => {
    const prefix = `harmony-${slotIndex}`
    if (!hasHue || slotIndex === 1 || (harmony === 'monochromatic' && slotIndex === 3)) {
      return {
        [prefix]: markHex,
        [`${prefix}-fill`]: primary,
        [`${prefix}-foreground`]: onFill,
        [`${prefix}-hover`]: accentHover,
        [`${prefix}-active`]: accentActive,
        [`${prefix}-mark-hover`]: accentMarkHover,
        [`${prefix}-mark-active`]: accentMarkActive,
        [`${prefix}-mark-foreground`]: accentMarkForeground,
        [`${prefix}-soft`]: accentSoft,
        [`${prefix}-ink`]: accent,
      }
    }
    if ((harmony === 'complementary' && (slotIndex === 2 || slotIndex === 4)) || ((harmony === 'analogous' || harmony === 'tetradic') && slotIndex === 3)) {
      return {
        [prefix]: markHex,
        [`${prefix}-fill`]: spot['spot']!,
        [`${prefix}-foreground`]: spot['spot-foreground']!,
        [`${prefix}-hover`]: spot['spot-hover']!,
        [`${prefix}-active`]: spot['spot-active']!,
        [`${prefix}-mark-hover`]: spot['spot-mark-hover']!,
        [`${prefix}-mark-active`]: spot['spot-mark-active']!,
        [`${prefix}-mark-foreground`]: spot['spot-mark-foreground']!,
        [`${prefix}-soft`]: spot['spot-soft']!,
        [`${prefix}-ink`]: spot['spot-ink']!,
      }
    }
    const seed = fit({
      L: Math.max(0.22, Math.min(0.86, (light ? 0.5 : 0.56) + shift.d)),
      C: Math.max(s.fill.C, 0.13 * Math.max(shift.k, 0.45)),
      h: roleHue,
    })
    const roleFill = solveFill(seed, { lightLabel: ok(1, 0, 0), darkGrounds: light ? undefined : backgrounds, hover: true, minimum: PRIMARY_TEXT_WCAG })
    const roleStates = fillStatesOf(roleFill.c, roleFill.on, (h) => labelReads(roleFill.on, h, PRIMARY_TEXT_WCAG))
    const markObj = fromHex(markHex)
    const markOn = hex(fillLabel(markObj, ok(1, 0, 0)))
    const roleMarkStates = markStatesOf(markObj, backgrounds, markOn)
    const roleSoft = hex(ok(light ? s.paper.L - 0.035 : s.paper.L + 0.08, Math.min(seed.C, 0.042 * Math.max(shift.k, 0.5)), roleHue))
    const roleInkStart = light ? ok(0.45, seed.C, roleHue) : ok(0.8, Math.min(seed.C, 0.15), roleHue)
    const roleInk = hex(settle(roleInkStart, dir, atLeast([...backgrounds, roleSoft], 4.5)).c)
    return {
      [prefix]: markHex,
      [`${prefix}-fill`]: hex(roleFill.c),
      [`${prefix}-foreground`]: roleFill.on,
      [`${prefix}-hover`]: hex(roleStates.hover),
      [`${prefix}-active`]: hex(roleStates.active),
      [`${prefix}-mark-hover`]: hex(roleMarkStates.hover),
      [`${prefix}-mark-active`]: hex(roleMarkStates.active),
      [`${prefix}-mark-foreground`]: markOn,
      [`${prefix}-soft`]: roleSoft,
      [`${prefix}-ink`]: roleInk,
    }
  }

  const h2Hue = harmony === 'complementary' ? spotHue : activeHues ? activeHues.secondary : accentBaseHue
  const h3Hue = harmony === 'analogous' || harmony === 'tetradic' ? spotHue : accentBaseHue
  const h4Hue =
    harmony === 'tetradic' && activeHues?.quaternary !== null && activeHues
      ? activeHues.quaternary
      : harmony === 'complementary'
        ? spotHue
        : accentBaseHue
  const harmonySlots: Record<string, string> = {
    ...solveHarmonyRole(1, accentBaseHue, harmonyMarks[0]),
    ...solveHarmonyRole(2, h2Hue, harmonyMarks[1]),
    ...solveHarmonyRole(3, h3Hue, harmonyMarks[2]),
    ...solveHarmonyRole(4, h4Hue, harmonyMarks[3]),
  }

  // Polarity-safe surface tint seeds (`--color-tint-<role>-light` at exact OKLCH L=0.912 and `--color-tint-<role>-dark`
  // at exact OKLCH L=0.215) plus cross-polarity readable accents for component `tint` variants (`src/internal/tint.ts`).
  const surfaceHasTint = s.paper.C > 0.002 || theme.chroma > 0
  const surfaceHue = s.paper.C > 0.002 ? s.paper.h : theme.chroma > 0 ? theme.hue : accentBaseHue
  const tintScale = Math.max(shift.k, 0.55)
  const makeTintPair = (roleName: string, hue: number, active: boolean, chromaScale = 1): Record<string, string> => ({
    [`tint-${roleName}-light`]: hex(fit(ok(0.912, active ? 0.088 * chromaScale * tintScale : 0, hue))),
    [`tint-${roleName}-dark`]: hex(fit(ok(0.215, active ? 0.072 * chromaScale * tintScale : 0, hue))),
  })
  const darkTintAnchor = hex(ok(0.265, 0, 0))
  const lightTintAnchor = hex(ok(0.895, 0, 0))
  const tintMarkDark = hasHue ? solveMark(ok(0.75, Math.max(s.fill.C, 0.13) * tintScale, accentBaseHue), 1, [darkTintAnchor]) : null
  const tintMarkLight = hasHue ? solveMark(ok(0.48, Math.max(s.fill.C, 0.13) * tintScale, accentBaseHue), -1, [lightTintAnchor]) : null
  // The place mark on a toned surface: the tint mark turned to the harmony's spot (the brand's own hue in `monochromatic`).
  const tintPlaceDark = hasHue ? solveMark(ok(0.75, Math.max(s.fill.C, 0.13) * tintScale, spotHue), 1, [darkTintAnchor]) : null
  const tintPlaceLight = hasHue ? solveMark(ok(0.48, Math.max(s.fill.C, 0.13) * tintScale, spotHue), -1, [lightTintAnchor]) : null
  const tintTokens: Record<string, string> = {
    'tint-place-on-dark': tintPlaceDark ? hex(tintPlaceDark.c) : hex(ok(0.88, 0, 0)),
    'tint-place-on-light': tintPlaceLight ? hex(tintPlaceLight.c) : hex(ok(0.22, 0, 0)),
    'base-paper': paper,
    'base-paper-2': paper2,
    'base-sidebar': sidebar,
    'base-raised': raised,
    ...makeTintPair('surface', surfaceHue, surfaceHasTint || hasHue, surfaceHasTint ? 0.5 : 0.35),
    ...makeTintPair('primary', accentBaseHue, hasHue),
    ...makeTintPair('spot', spotHue, Boolean(spotColor) || hasHue),
    ...makeTintPair('harmony-1', accentBaseHue, hasHue),
    ...makeTintPair('harmony-2', h2Hue, hasHue),
    ...makeTintPair('harmony-3', h3Hue, hasHue),
    ...makeTintPair('harmony-4', h4Hue, hasHue),
    'tint-accent-on-dark': hasHue
      ? hex(settle(ok(0.8, Math.min(Math.max(s.fill.C, 0.11) * tintScale, 0.145), accentBaseHue), 1, atLeast([darkTintAnchor], 4.5)).c)
      : hex(ok(0.92, 0, 0)),
    'tint-mark-on-dark': tintMarkDark ? hex(tintMarkDark.c) : hex(ok(0.88, 0, 0)),
    'tint-mark-on-dark-fg': tintMarkDark ? tintMarkDark.on : hex(ok(0.17, 0, 0)),
    'tint-accent-on-light': hasHue
      ? hex(settle(ok(0.42, Math.max(s.fill.C, 0.12) * tintScale, accentBaseHue), -1, atLeast([lightTintAnchor], 4.5)).c)
      : hex(ok(0.2, 0, 0)),
    'tint-mark-on-light': tintMarkLight ? hex(tintMarkLight.c) : hex(ok(0.22, 0, 0)),
    'tint-mark-on-light-fg': tintMarkLight ? tintMarkLight.on : '#ffffff',
  }

  // The place mark (`--color-place-mark`): the slim bar of the current place and the line under the current tab. It says
  // where one is, never what to do, so it takes the harmony's spot (the brand's own mark in `monochromatic`): every
  // screen with a navigation shows the harmony, and the actions and the selection stay on the brand hue (R1/R2).
  const placeHolds = atLeast([...backgrounds, selected], 3)
  const placeMark = placeHolds(spotMark) ? spotMark : hex(settle(fromHex(spotMark), dir, placeHolds).c)

  // The sidebar: with its own colors (solid) or the content's (light).
  let bar: Record<string, string>
  if (full) {
    // Keep the active row on a calm elevated tint (never a second solid primary fill competing with the screen's CTA, R1/R3).
    const barSelected = hex(s.barSelected)
    const barInk = hex(take('barInk', s.barInk, awayFrom(sidebar), atLeast([sidebar], 7)))
    const barMute = hex(take('barMute', s.barMute, awayFrom(sidebar), atLeast([sidebar], 4.5)))
    const barSelectedInk = hex(take('barSelectedInk', s.barSelectedInk, awayFrom(barSelected), atLeast([barSelected], 4.5)))
    // Choose a mark that reads on the sidebar and on the selected row when their contrast ranges overlap.
    const sideReads = atLeast([sidebar], 4.5)
    const selectionMarkReads = atLeast([barSelected], 3)
    const both = (h: string) => sideReads(h) && selectionMarkReads(h)
    const sideDir = awayFrom(sidebar)
    const nearer = settle(s.barAccent, sideDir, both)
    const other = both(hex(nearer.c)) ? nearer : settle(s.barAccent, sideDir === 1 ? -1 : 1, both)
    const barAccentC = both(hex(other.c)) ? other.c : take('barAccent', s.barAccent, sideDir, sideReads)
    if (other.moved && both(hex(other.c))) corrected.add('barAccent')
    const barAccent = hex(barAccentC)
    const barAccentInk = hex(take('barAccentInk', s.barAccentInk, awayFrom(barAccent), atLeast([barAccent], 4.5)))
    // A very bright filled row can require a dark mark that is unreadable on the dark sidebar.
    const selectionAccent = selectionMarkReads(barAccent) ? barAccent : barSelectedInk
    const selectionAccentInk = selectionAccent === barAccent ? barAccentInk
      : hex(take('barSelectedAccentInk', s.barAccentInk, awayFrom(selectionAccent), atLeast([selectionAccent], 4.5)))
    // The place mark on a solid bar: the harmony's spot where it reads on the bar and on its chosen row, the bar's accent otherwise.
    const spotOnBar = spotColor ? settle(fromHex(spotMark), sideDir, both) : null
    const barPlaceMark = spotOnBar && both(hex(spotOnBar.c)) ? hex(spotOnBar.c) : selectionAccent
    bar = {
      'sidebar-ink': barInk, 'sidebar-mute': barMute, 'sidebar-selected': barSelected, 'sidebar-selected-ink': barSelectedInk,
      'sidebar-accent': barAccent, 'sidebar-accent-ink': barAccentInk,
      'sidebar-selected-accent': selectionAccent, 'sidebar-selected-accent-ink': selectionAccentInk,
      'sidebar-place-mark': barPlaceMark, 'sidebar-place-count': selectionAccent, 'sidebar-place-count-ink': selectionAccentInk,
    }
  } else {
    bar = {
      'sidebar-ink': inkSoft, 'sidebar-mute': inkMute, 'sidebar-selected': selected, 'sidebar-selected-ink': selectedInk,
      'sidebar-accent': accent, 'sidebar-accent-ink': paper,
      'sidebar-selected-accent': accent, 'sidebar-selected-accent-ink': paper,
      'sidebar-place-mark': placeMark, 'sidebar-place-count': spot['spot']!, 'sidebar-place-count-ink': spot['spot-foreground']!,
    }
  }

  // The color of the elevation's drop (`elevationOf`): the ink in light; in dark a near-black in the theme's gray, since a
  // drop of the light ink would be a glow.
  const drop = light ? ink : hex(ok(0.12, Math.min(theme.chroma, 0.004), theme.hue))

  const white = '#ffffff'
  const fixed = light ? FIXED.light : FIXED.dark
  // Fixed status red: keeps its hue on every theme and adapts lightness whenever any actual surface needs it for 4.5:1.
  const redHolds = (h: string) =>
    contrast(h, fixed['destructive-soft']) >= 4.5 + MARGIN &&
    backgrounds.every((bg) => contrast(h, bg) >= 4.5 + MARGIN && contrast(h, over(fixed['destructive-soft'], bg, 0.8)) >= 4.5 + MARGIN && contrast(h, over(h, bg, 0.1)) >= 4.5 + MARGIN)
  const destructive = !redHolds(fixed.destructive) ? hex(settle(fromHex(fixed.destructive), dir, redHolds).c) : fixed.destructive
  const onDestructive = [white, '#17161a', paper].sort((a, b) => contrast(b, destructive) - contrast(a, destructive))[0]!
  const destHolds = (h: string) => contrast(onDestructive, h) >= 4.5 + MARGIN && labelReads(onDestructive, h)
  const destStates = fillStatesOf(fromHex(destructive), onDestructive, destHolds)
  const destructiveHover = hex(destStates.hover)
  const destructiveActive = hex(destStates.active)

  // The status colours: fixed, moved only where a theme's surfaces would sink them.
  const status = light ? STATUS.light : STATUS.dark
  const statusText = (name: 'success' | 'warning' | 'info') => {
    const soft = status[`${name}-soft`]
    const holds = (h: string) => contrast(h, soft) >= 4.5 + MARGIN && backgrounds.every((bg) => contrast(h, bg) >= 4.5 + MARGIN)
    return holds(status[name]) ? status[name] : hex(settle(fromHex(status[name]), dir, holds).c)
  }
  // The highlight moves away from the ink (lighter in light, darker in dark) until the ink reads on it.
  const inkHolds = (h: string) => contrast(ink, h) >= 7 + MARGIN
  const highlight = inkHolds(status.highlight) ? status.highlight : hex(settle(fromHex(status.highlight), light ? 1 : -1, inkHolds).c)

  // The theme's own colours of code, where it gives them: each moved until it reads on the grounds code is drawn on.
  // A role it leaves out is not written, so it stays the toolkit's colour from the theme (`--color-syntax-*` unset).
  const syntax: Record<string, string> = {}
  const ownSyntax = theme.syntax?.[scheme]
  if (ownSyntax) {
    const codeHolds = (h: string) => [paper, paper2, raised].every((bg) => contrast(h, bg) >= 4.5 + MARGIN)
    for (const role of SYNTAX_ROLES) {
      const given = ownSyntax[role]
      if (typeof given !== 'string' || !/^#[0-9a-f]{6}$/i.test(given)) continue
      const color = given.toLowerCase()
      syntax[`syntax-${role}`] = codeHolds(color) ? color : hex(settle(fromHex(color), dir, codeHolds).c)
    }
  }

  // The user's colors on the content backgrounds; beside a solid bar they also hold on it.
  const marks: Record<string, string> = {}
  const solidBar = theme.sidebar === 'piena' ? [sidebar] : []
  for (let i = 0; i < COLORS.length; i++) {
    marks[`mark-${i + 1}`] = adaptMarkColor(COLORS[i]!, theme, backgrounds, scheme, solidBar, shift)
  }

  const colors: Record<string, string> = {
    paper, 'paper-2': paper2, 'sidebar-paper': sidebar, ink, 'ink-soft': inkSoft, 'ink-mute': inkMute, line,
    accent, 'accent-hover': accentHover, 'accent-active': accentActive, 'accent-soft': accentSoft, raised, overlay, drop,
    background: paper, foreground: ink, popover, 'popover-foreground': ink,
    primary, 'primary-foreground': onFill, 'accent-mark': accentMark, 'accent-mark-foreground': accentMarkForeground, 'accent-mark-hover': accentMarkHover, 'accent-mark-active': accentMarkActive, 'muted-foreground': inkMute,
    // The focus ring is the accent as text (R8): 2px, offset 2px, at least 3:1 on every background and on the selection.
    ...fixed, destructive, 'destructive-hover': destructiveHover, 'destructive-active': destructiveActive, 'destructive-foreground': onDestructive, ...status, success: statusText('success'), warning: statusText('warning'), info: statusText('info'), highlight, border: line, input, 'control-edge': controlEdge, ring: accent,
    selected, 'selected-ink': selectedInk, 'place-mark': placeMark, ...spot, ...harmonySlots, ...tintTokens, ...bar, ...marks, ...syntax,
  }
  const attributes: Record<string, string> = {
    // The solid sidebar has its own colors: the CSS redefines the ink there.
    'data-sidebar': full ? 'own' : 'shared',
    'data-harmony': harmony,
    'data-tone': tonePresetOf(chosen),
  }
  // Optional base-engine look dials. Defaults write no attribute.
  if (theme.keys === 'boxed') attributes['data-keys'] = 'boxed'
  if (theme.controls === 'strong') attributes['data-controls'] = 'strong'
  if (theme.selection === 'neutral') attributes['data-selection'] = 'neutral'
  if (theme.tabs === 'bold') attributes['data-tabs'] = 'bold'
  if (theme.statusStrip === 'tall') attributes['data-status-strip'] = 'tall'
  if (theme.attention === 'laser') attributes['data-attention'] = 'laser'
  if (isThemeElevation(theme.elevation) && theme.elevation !== 'layered') attributes['data-elevation'] = theme.elevation
  if (isThemeRoom(theme.room) && theme.room !== 'regular') attributes['data-room'] = theme.room
  if (isThemeTypeScale(theme.typeScale) && theme.typeScale !== 'default') attributes['data-type-scale'] = theme.typeScale
  if (isThemeChrome(theme.chrome) && theme.chrome !== 'standard') attributes['data-chrome'] = theme.chrome
  if (isThemeCharts(theme.charts) && theme.charts !== 'grid') attributes['data-charts'] = theme.charts
  const shape = shapeOf(theme, scheme)
  // Subtle inset edge whenever a filled button sits under 3:1 against its surfaces (luminous fills on light paper, or
  // rare saturated red/magenta on lighter-charcoal dark cards like Nord/Everforest) so the button stays crisply framed
  // without darkening the brand colour or sacrificing APCA 65 label readability.
  shape['--primary-edge'] = !graphicOnBackgrounds(primary)
    ? `inset 0 0 0 1px color-mix(in srgb, var(--color-ink) ${light ? 14 : 22}%, transparent)`
    : '0 0 0 0 transparent'
  const material = theme.material ?? 'glass'
  if (material === 'clear') attributes['data-material'] = 'clear'
  if (material === 'glass') {
    attributes['data-material'] = 'glass'
    const levels = glassLevels(colors, backgrounds, theme.surfaces?.[scheme].glass)
    shape[GLASS_GROUND] = levels.ground
    if (levels.sheet) shape[GLASS_SHEET] = levels.sheet
    if (levels.float) {
      shape[GLASS_FLOAT] = levels.float
      // What opens over the page takes its glass only under this attribute: without it no rule names a menu or a dialog.
      attributes['data-float'] = 'glass'
    }
    for (const name of levels.raised) corrected.add(name)
  }
  return { theme: theme.id, scheme, colors, shape, attributes, corrected: [...corrected] }
}

/* ———— Glass ———— */

/** The variable that carries the ground of a glass page (`ThemeDef.material`): written only under glass. */
export const GLASS_GROUND = '--glass-ground'
/** The work area of a glass page, written only when the palette states it (`Surfaces.glass.sheet`). */
export const GLASS_SHEET = '--glass-sheet'
/** What opens over a glass page (menus, popovers, dialogs), written only when the palette states it (`Surfaces.glass.float`). */
export const GLASS_FLOAT = '--glass-float'
/** The variables only a glass theme writes: the ground always, the other two when stated. */
export const GLASS_VARIABLES = [GLASS_GROUND, GLASS_SHEET, GLASS_FLOAT] as const
/** The share of the desktop a window's acrylic lets through, in the worst case the glass is measured for. */
export const ACRYLIC_KEEPS = 0.5
/** The text colours that may sit on the ground of the frame: each holds 4.5:1 there. */
export const GLASS_TEXT = ['ink', 'ink-soft', 'ink-mute', 'accent', 'spot-ink', 'destructive', 'success', 'warning', 'info'] as const

/**
 * What is behind a glass page at its worst: a white desktop and a black one, each through an acrylic that keeps
 * `ACRYLIC_KEEPS` of it and gives the rest its own colour, the theme's paper.
 */
export function glassBackdrops(paper: string): readonly string[] {
  return ['#ffffff', '#000000'].map((desktop) => over(desktop, paper, ACRYLIC_KEEPS))
}

/**
 * The colours that must hold on the ground of a glass page, each with its ratio: the text (4.5:1), the field hairline
 * (1.65:1), the identifying edge of a checkbox, radio, switch or slider (3:1) and the user's colours (marks, 3:1).
 */
export function glassHeld(colors: Readonly<Record<string, string>>): readonly (readonly [name: string, min: number])[] {
  return [...GLASS_TEXT.map((name) => [name, 4.5] as const), ['input', 1.65] as const, ['control-edge', 3] as const, ...Object.keys(colors).filter((name) => name.startsWith('mark-')).map((name) => [name, 3] as const)]
}

/**
 * The ground of a glass page, as `#rrggbbaa`: one of the theme's backgrounds (`grounds`), as thin as it can be while
 * every colour of `glassHeld` keeps its ratio on it over both of `glassBackdrops`. A colour that falls short on the
 * opaque background itself (a theme at the end of its scale) is held where it was: glass never lowers it. Measured on
 * the final values, like every contrast of the engine; the background that can be thinnest is taken.
 */
export function glassGround(colors: Readonly<Record<string, string>>, grounds: readonly string[]): string {
  const backdrops = glassBackdrops(colors['paper']!)
  let best = { tint: grounds[0]!, byte: 255 }
  for (const tint of grounds) {
    const holds = glassHolds(colors, tint, backdrops)
    let byte = 255
    while (byte > 0 && holds(byte - 1)) byte--
    if (byte < best.byte) best = { tint, byte }
  }
  return best.tint + best.byte.toString(16).padStart(2, '0')
}

/** Whether every colour of `glassHeld` keeps its ratio on `tint` at an opacity (a byte), over each of `backdrops`. */
function glassHolds(colors: Readonly<Record<string, string>>, tint: string, backdrops: readonly string[]): (byte: number) => boolean {
  const held = glassHeld(colors).map(([name, min]) => [colors[name]!, Math.min(min, contrast(colors[name]!, tint))] as const)
  return (byte) => backdrops.every((backdrop) => {
    const ground = over(tint, backdrop, byte / 255)
    return held.every(([color, min]) => contrast(color, ground) >= min)
  })
}

/** A glass level a palette may state: `#rrggbbaa`. Anything else counts as absent. */
export function isGlassColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{8}$/i.test(value)
}

/** A glass level (`#rrggbbaa`) drawn over each of `backdrops`: what is really behind the next surface, as `#rrggbb`. */
export function glassOver(level: string, backdrops: readonly string[]): readonly string[] {
  return backdrops.map((backdrop) => over(level.slice(0, 7), backdrop, parseInt(level.slice(7, 9), 16) / 255))
}

/**
 * A level the palette states (`#rrggbbaa`), kept as stated when every colour of `glassHeld` keeps its ratio on it over
 * each of `backdrops`; otherwise only its opacity is raised, a byte at a time, until they do. The colour never moves,
 * and a colour that falls short on the opaque colour itself is held where it is there (as in `glassGround`).
 */
export function glassLevel(colors: Readonly<Record<string, string>>, stated: string, backdrops: readonly string[]): string {
  const tint = stated.slice(0, 7).toLowerCase()
  const holds = glassHolds(colors, tint, backdrops)
  let byte = parseInt(stated.slice(7, 9), 16)
  while (byte < 255 && !holds(byte)) byte++
  return tint + byte.toString(16).padStart(2, '0')
}

/** What `glassLevels` gives: the three surfaces of a glass page, what is behind each at its worst, and what was raised. */
export interface GlassResult {
  /** The ground (`--glass-ground`): the palette's, or the computed one (`glassGround`). */
  readonly ground: string
  /** The work area (`--glass-sheet`): only when the palette states it. Absent: the paper, opaque. */
  readonly sheet?: string
  /** What opens over the page (`--glass-float`): only when the palette states it. Absent: opaque. */
  readonly float?: string
  /** The worst backdrops each surface was measured over. */
  readonly behind: { readonly ground: readonly string[]; readonly sheet: readonly string[]; readonly float: readonly string[] }
  /** The stated levels whose opacity was raised: `glass-ground`, `glass-sheet`, `glass-float`. The engine adds them to `corrected`. */
  readonly raised: readonly string[]
}

/**
 * The surfaces of a glass page. With nothing stated (`Surfaces.glass` absent): the computed ground, and the work area
 * and what opens over the page opaque. A stated level is kept, or raised in opacity only (`glassLevel`), over the worst
 * that can be behind it:
 * - the ground: `glassBackdrops` (a white and a black desktop through the acrylic);
 * - the sheet: the ground as written, over each of those;
 * - what floats: the work area as written over each of those, the ground over each of those, and the ink (a notice or
 *   a hint under a menu is a block of it).
 */
export function glassLevels(colors: Readonly<Record<string, string>>, grounds: readonly string[], stated?: GlassLevels | undefined): GlassResult {
  const raised: string[] = []
  const level = (name: string, value: string, backdrops: readonly string[]) => {
    const out = glassLevel(colors, value, backdrops)
    if (out !== value.toLowerCase()) raised.push(name)
    return out
  }
  const desktop = glassBackdrops(colors['paper']!)
  const statedGround = stated?.ground
  const statedSheet = stated?.sheet
  const statedFloat = stated?.float
  const ground = isGlassColor(statedGround) ? level('glass-ground', statedGround, desktop) : glassGround(colors, grounds)
  const underSheet = glassOver(ground, desktop)
  const sheet = isGlassColor(statedSheet) ? level('glass-sheet', statedSheet, underSheet) : undefined
  const underFloat = [...glassOver(sheet ?? colors['paper']! + 'ff', underSheet), ...underSheet, colors['ink']!]
  const float = isGlassColor(statedFloat) ? level('glass-float', statedFloat, underFloat) : undefined
  return { ground, ...(sheet ? { sheet } : {}), ...(float ? { float } : {}), behind: { ground: desktop, sheet: underSheet, float: underFloat }, raised }
}
