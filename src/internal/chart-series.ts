// Shared categorical series colour, harmony and non-colour differentiation helpers (WCAG 1.4.1), kept free of Recharts
// so lightweight DOM visualizations (`CategoryBar`, `BarList`) and statistical charts (`./chart`) share one engine.
import { hueColor, hueScale, type HueName } from '../hues'
import type { ColorHarmony } from '../theme-catalog'
import type { ThemeScheme, TonePreset } from '../theme-engine'

/** Default series hue order when a series omits `hue` (beyond series 0, which follows `--color-accent-mark`). */
export const DEFAULT_CHART_HUES: readonly HueName[] = ['blue', 'teal', 'amber', 'violet', 'coral', 'emerald', 'indigo', 'magenta']

/**
 * Picks `count` evenly spaced items from `items`, always including the first and last when `count >= 2`.
 * Useful for capping x-axis ticks on dense time series without clipping the range ends.
 */
export function selectEvenlySpacedItems<T>(items: readonly T[], count: number): T[] {
  if (items.length === 0 || count <= 0) return []
  if (items.length <= count) return [...items]
  if (count === 1) return [items[0]!]
  const out: T[] = []
  for (let i = 0; i < count; i++) {
    const index = Math.round((i * (items.length - 1)) / (count - 1))
    out.push(items[Math.max(0, Math.min(index, items.length - 1))]!)
  }
  return out
}

/** The hue angle of a `#rrggbb` colour in degrees, or null for a gray (too little colour to have one). */
function hueAngle(hex: string): number | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return null
  const [r, g, b] = [m[1]!, m[2]!, m[3]!].map((part) => parseInt(part, 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta < 0.08) return null
  const raw = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return (raw * 60 + 360) % 360
}

/** How far apart two hue angles are, in degrees (0 to 180). */
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

/** Under this gap a default hue reads as the accent's own colour, and two series would look the same. */
const ACCENT_HUE_GAP = 40

/**
 * The default hues that would be mistaken for `accent` (a `#rrggbb` colour): the ones `chartSeriesColors` leaves out
 * when the first series is drawn in the accent. None for a gray accent or a colour that is not hex.
 */
export function chartHuesNearAccent(accent: string | null | undefined): HueName[] {
  const at = accent ? hueAngle(accent) : null
  if (at === null) return []
  return DEFAULT_CHART_HUES.filter((hue) => {
    const angle = hueAngle(hueColor(hue))
    return angle !== null && hueGap(angle, at) < ACCENT_HUE_GAP
  })
}

/** Distinct non-colour marker shapes for categorical series (WCAG 1.4.1 Use of Color). */
export type ChartMarkerShape = 'circle' | 'square' | 'diamond' | 'triangle'
/** Distinct non-colour fill patterns for bars and slices when harmony restricts hues (monochromatic / complementary). */
export type ChartFillPattern = 'solid' | 'diagonal' | 'dots' | 'cross'

export type ChartSeriesStyle = {
  readonly dash?: string | undefined
  readonly shape: ChartMarkerShape
  readonly pattern: ChartFillPattern
}

const SERIES_SHAPES: readonly ChartMarkerShape[] = ['circle', 'square', 'diamond', 'triangle']
const SERIES_DASHES: readonly (string | undefined)[] = [undefined, '6 4', '2 3', '8 3 2 3']
const SERIES_PATTERNS: readonly ChartFillPattern[] = ['solid', 'diagonal', 'dots', 'cross']
const HARMONY_SLOTS: Readonly<Record<ColorHarmony, readonly string[]>> = {
  monochromatic: ['var(--color-harmony-1)', 'var(--color-harmony-2)'],
  complementary: ['var(--color-harmony-1)', 'var(--color-harmony-2)'],
  analogous: ['var(--color-harmony-1)', 'var(--color-harmony-2)', 'var(--color-harmony-3)'],
  tetradic: ['var(--color-harmony-1)', 'var(--color-harmony-2)', 'var(--color-harmony-3)', 'var(--color-harmony-4)'],
}

/**
 * Resolves non-colour differentiation (line dash, legend/tooltip marker shape, bar/slice texture) for series `index`
 * out of `total` under `harmony`. In `monochromatic` and `complementary` (when `total > 1`), series automatically gain
 * distinct dashes, shapes and fill textures so colour is never the sole differentiator (WCAG 1.4.1).
 */
export function chartSeriesStyle(
  series: { readonly dashed?: boolean | undefined },
  index: number,
  total: number,
  harmony?: ColorHarmony,
): ChartSeriesStyle {
  const reinforce = total > 1 && (harmony === 'monochromatic' || harmony === 'complementary')
  const dash = series.dashed === true ? '6 4' : series.dashed === false ? undefined : reinforce ? SERIES_DASHES[index % SERIES_DASHES.length] : undefined
  const shape = reinforce ? SERIES_SHAPES[index % SERIES_SHAPES.length]! : 'circle'
  const pattern = reinforce ? SERIES_PATTERNS[index % SERIES_PATTERNS.length]! : 'solid'
  return { ...(dash ? { dash } : {}), shape, pattern }
}

/**
 * Resolves each series to a concrete CSS colour from the active theme's resolved harmony roles (`--color-harmony-1..4`)
 * before drawing unused `DEFAULT_CHART_HUES` fallbacks in the active scheme and tone. Unnamed fallback hues avoid
 * colliding with explicitly chosen hues and with the resolved harmony slot hues already in use.
 */
export function chartSeriesColors(
  series: readonly { readonly hue?: HueName | undefined }[],
  scheme: ThemeScheme = 'light',
  tone: TonePreset = 'balanced',
  accent?: string | null,
  harmony?: ColorHarmony,
  harmonyPalette?: readonly (string | undefined)[],
): string[] {
  const taken = new Set<HueName>(series.flatMap((item) => (item.hue ? [item.hue] : [])))
  const roleTokens = harmony ? HARMONY_SLOTS[harmony] : ['var(--color-accent-mark)']
  const unnamedCount = series.filter((item) => !item.hue).length
  const usedRoleCount = Math.min(unnamedCount, roleTokens.length)
  if (usedRoleCount > 0) {
    const usedHexes = harmonyPalette && harmonyPalette.length > 0 ? harmonyPalette.slice(0, usedRoleCount) : [accent]
    for (const hex of usedHexes) {
      for (const hue of chartHuesNearAccent(hex)) taken.add(hue)
    }
  }
  const pool = DEFAULT_CHART_HUES.filter((h) => !taken.has(h))
  const available = pool.length > 0 ? pool : DEFAULT_CHART_HUES
  let slotIndex = 0
  let auto = 0
  return series.map((item) => {
    if (item.hue) return hueScale(item.hue, tone, scheme).mark
    if (slotIndex < roleTokens.length) {
      const token = roleTokens[slotIndex]!
      slotIndex += 1
      return token
    }
    const fallback = available[auto % available.length]!
    auto += 1
    return hueScale(fallback, tone, scheme).mark
  })
}
