// Accent colour suggestions paired with a page base colour on the OKLCH wheel:
// - The base is the page. Whatever colour is chosen, only its hue stays: it is brought to a very light tone (OKLCH
//   lightness 0.985 and chroma 0.018 at most), so the page stays calm and readable.
// - Accent candidates come from classical wheel relationships (split complement 150°, complement 180°, triad 120°,
//   analogous 30°, same hue 0°), ranked away from error red, status hues and olive-yellow mud.
import { FIXED, STATUS, fit, fromHex, isAccentColor, toHex } from './theme-engine'

/** The wheel relationship an accent suggestion comes from (`spread` when the base has no hue). */
export type AccentSuggestionHarmony = 'split' | 'complement' | 'triad' | 'analogous' | 'mono' | 'spread'

export interface AccentSuggestion {
  /** Stable for a base: `split+150`, `mono`, `spread-264`. */
  readonly id: string
  readonly harmony: AccentSuggestionHarmony
  /** How far round the wheel from the base's hue, in degrees. Zero for `mono` and for `spread`. */
  readonly turn: number
  /** The accent, `#rrggbb`. */
  readonly color: string
  /** The first of the list: what the toolkit would choose. */
  readonly recommended: boolean
  /** The hue fell in the red of errors and was moved out of it. */
  readonly moved: boolean
}

/** Below this chroma a colour is a gray and has no hue to build on. */
const GRAY = 0.02
/** The page in light: almost white, with at most this much of the base's colour. */
const PAGE_L = 0.985
const PAGE_C = 0.018
/** An accent as a button: mid lightness, where a hue is most itself, and as saturated as a screen allows up to this. */
const ACCENT_L = 0.56
const ACCENT_C = 0.17

const turned = (h: number) => ((h % 360) + 360) % 360
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const hueOf = (hex: string) => fromHex(hex).h
const RED = hueOf(FIXED.light.destructive)
const RED_ROOM = 24
const STATUS_HUES = [hueOf(STATUS.light.success), hueOf(STATUS.light.warning)]
/** The hues that are olive, not yellow, at the lightness of a button. */
const OLIVE = [85, 120] as const

/** A hue moved out of the red's room, to the side it was already on. */
function awayFromRed(h: number): { h: number; moved: boolean } {
  if (apart(h, RED) >= RED_ROOM) return { h, moved: false }
  const side = turned(h - RED) < 180 ? 1 : -1
  return { h: turned(RED + side * RED_ROOM), moved: true }
}

const accentAt = (h: number) => toHex(fit({ L: ACCENT_L, C: ACCENT_C, h }))

/** How much a wheel relationship is worth before penalties: the order proposals come in when nothing else speaks. */
const WORTH: Record<AccentSuggestionHarmony, number> = { split: 5, complement: 4, triad: 3, analogous: 2, mono: 1, spread: 0 }
const TURNS: readonly (readonly [AccentSuggestionHarmony, number])[] = [['split', 150], ['split', -150], ['complement', 180], ['triad', 120], ['triad', -120], ['analogous', 30], ['analogous', -30], ['mono', 0]]
/** For a base with no hue: blue first, then round the wheel, the red left out. */
const SPREAD = [264, 293, 200, 160, 75, 50, 340, 135]

/** The hue of a base colour, or nothing if there is no base or it is a gray. */
function baseHue(base: string | null | undefined): number | null {
  if (!isAccentColor(base)) return null
  const c = fromHex(base)
  return c.C < GRAY ? null : c.h
}

/**
 * The page a base colour gives, in light, as `#rrggbb`: its hue at a very light tone. A colour as saturated as a
 * button leaves a breath of itself on the page; a pale one leaves less; white, a gray or no base is the neutral white.
 */
export function pageTint(base: string | null | undefined): string {
  if (!isAccentColor(base)) return toHex({ L: PAGE_L, C: 0, h: 0 })
  const c = fromHex(base)
  if (c.C < GRAY) return toHex({ L: PAGE_L, C: 0, h: 0 })
  return toHex(fit({ L: PAGE_L, C: Math.min(c.C * 0.12, PAGE_C), h: c.h }))
}

/**
 * The accents that go with a base colour, the best first. Eight at most, none two of which are the same hue to the
 * eye. `recommended` marks the first.
 */
export function accentSuggestions(base: string | null | undefined): AccentSuggestion[] {
  const hue = baseHue(base)
  const drafts =
    hue === null
      ? SPREAD.map((h, i) => ({ id: `spread-${h}`, harmony: 'spread' as AccentSuggestionHarmony, turn: 0, h, moved: false, score: -i }))
      : TURNS.map(([harmony, turn]) => {
          const { h, moved } = awayFromRed(turned(hue + turn))
          const nearStatus = STATUS_HUES.some((status) => apart(h, status) < 25)
          const olive = h >= OLIVE[0] && h <= OLIVE[1]
          const score = WORTH[harmony] - (moved ? 2.5 : 0) - (nearStatus ? 0.5 : 0) - (olive ? 2 : 0)
          return { id: turn === 0 ? 'mono' : `${harmony}${turn > 0 ? '+' : ''}${turn}`, harmony, turn, h, moved, score }
        })
  // The best first; among equals, the order of the list (a stable sort).
  const ranked = [...drafts].sort((a, b) => b.score - a.score)
  const kept: typeof ranked = []
  for (const draft of ranked) if (!kept.some((other) => apart(other.h, draft.h) < 12)) kept.push(draft)
  return kept.map(({ id, harmony, turn, h, moved }, i) => ({ id, harmony, turn, color: accentAt(h), recommended: i === 0, moved }))
}
