// A theme from two colours (owner, 2026-11-22: «due colori e poi un accento»): the theme colour sets the buttons, the
// selection, the links and the focus ring; the spot colour is the accent, the one loud colour, kept for the few things
// that ask for attention now. The grays of the page are the third, quiet colour. The spot is not picked from the whole
// wheel: three colours that go with the theme colour are proposed, from quiet to loud, and the engine then moves each
// one until its contrast thresholds hold.
import type { ThemeDef } from './theme-catalog'
import { SPOT_KINDS, fit, fromHex, isAccentColor, isSpotKind, spotFor, toHex, type SpotKind } from './theme-engine'

// The three kinds and their colorimetry are the engine's (`spotFor`), which also gives a spot to a theme that names none.
export { SPOT_KINDS, isSpotKind, type SpotKind }

/** Below this the theme colour is a gray and has no hue to start from: the proposals start from a blue-green. */
const GRAY = 0.02
const GRAY_HUE = 190

/** The three spot colours that go with a theme colour (`#rrggbb`), as `#rrggbb`. */
export function spotSuggestions(color: string): Record<SpotKind, string> {
  const base = isAccentColor(color) ? fromHex(color) : { L: 0.5, C: 0, h: GRAY_HUE }
  const hue = base.C < GRAY ? GRAY_HUE : base.h
  const one = (kind: SpotKind) => spotFor(hue, kind)
  return { quiet: one('quiet'), balanced: one('balanced'), loud: one('loud') }
}

/** What a colour theme is made from. */
export interface ColorThemePick {
  readonly id: string
  readonly label: string
  /** The theme colour, `#rrggbb`. */
  readonly color: string
  /**
   * The spot colour: one of the three proposals, or a colour of the user's own (`#rrggbb`). Absent: the engine works
   * one out from the theme colour (the split complement). `null`: no spot.
   */
  readonly spot?: SpotKind | string | null
  /**
   * How the colour becomes the accent. `given` (the default): as it is, in light, and lifted in dark; the engine then
   * only moves it as far as its contrast needs. `scheme`: only its hue and its saturation count, and the accent of each
   * scheme is that hue where it reads best there (a lightness of 0.47 in light, 0.82 in dark, the saturation held in
   * what a screen shows): the same accent comes from a pale or a deep shade of one colour, the way a suite of apps gives
   * each app one colour and has them all read alike.
   */
  readonly accentAt?: 'given' | 'scheme' | undefined
  /**
   * The colour of the grounds (`#rrggbb`): only its hue counts, as a breath of tint in the grays of the page, the
   * sidebar, the sheets and the lines, more in dark than in light. Absent: neutral grays.
   */
  readonly ground?: string | undefined
}

const gray = (L: number) => toHex({ L, C: 0, h: 0 })

/** The accent of a hue in each scheme, for `accentAt: 'scheme'`: where it reads best as text and as a fill there. */
const SCHEME_ACCENT = { light: { L: 0.47, C: 0.13 }, dark: { L: 0.82, C: 0.12 } } as const
/**
 * The glass of a colour theme, read only under `material: 'glass'`: the ground, the work area and what floats, each its own
 * gray at this opacity. The engine raises one where its text would fall short.
 */
const GLASS_ALPHA = { light: { ground: 'e0', sheet: 'f2', float: 'f7' }, dark: { ground: 'cc', sheet: 'f0', float: 'f5' } } as const
const glassOf = (scheme: 'light' | 'dark', ground: string, sheet: string, float: string) => ({ ground: ground + GLASS_ALPHA[scheme].ground, sheet: sheet + GLASS_ALPHA[scheme].sheet, float: float + GLASS_ALPHA[scheme].float })

/** The most a ground's hue tints the grays, in each scheme: a breath, never a colour of its own. */
const GROUND_TINT = { light: 0.004, dark: 0.02 } as const
/** Fallback neutral slate hue when the theme colour itself has no hue. */
const NEUTRAL_SLATE_HUE = 248

/** The spot colour a pick asks for, as `#rrggbb`, or nothing. */
export function spotOf(pick: Pick<ColorThemePick, 'color' | 'spot'>): string | undefined {
  if (isSpotKind(pick.spot)) return spotSuggestions(pick.color)[pick.spot]
  return isAccentColor(pick.spot) ? pick.spot.toLowerCase() : undefined
}

/**
 * The theme the engine builds a colour theme's tokens from: neutral grays in both schemes and in every tone (the theme
 * has no chroma of its own, and no tone moves a surface; `hue` only turns the user's colours, as in every theme). The
 * sidebar is the ground, a step below the page in both schemes (about 1.07:1 in light and 1.09:1 in dark with the tone as designed); the
 * sheets are a step above the page: pure white in light, and only there, on a near-white page about as light as the
 * catalog's, which does not glare; in dark the catalog's anthracite. The colour is in the buttons and the selection,
 * the spot in what asks for attention; in dark it is lifted to stay brilliant.
 *
 * The lightness values are bound by what the engine derives from them (`startOf` and `tokensFor` in theme-engine.ts).
 * In dark, muted text must hold 4.5:1 on both the raised surfaces and the selection tint. In light the soft background of the accent is the page
 * minus 0.035, and the picked colour must hold 4.5:1 on it to stay the accent as text: a darker page turns more picks
 * to the darker step. A light sidebar below 0.964 turns the label of some mid-tone fills in the default tone.
 */
export function colorTheme(pick: ColorThemePick): ThemeDef {
  const p = fromHex(pick.color)
  // Never exactly zero: zero chroma would be a theme whose accent is the ink itself.
  const chroma = Math.max(p.C, 0.001)
  const spot = spotOf(pick)
  // The grays: tinted by an explicit ground hue when given, otherwise a restrained breath of the theme colour's hue
  // (or calm cool slate for neutral picks) so light and dark surfaces avoid sterile C=0 dead gray.
  const g = isAccentColor(pick.ground) ? fromHex(pick.ground) : null
  const neutralHue = p.C >= GRAY ? p.h : NEUTRAL_SLATE_HUE
  const warmNeutral = neutralHue <= 110 || neutralHue >= 325
  const tinted = (scheme: 'light' | 'dark') => (L: number, strength = 1) => {
    if (g && g.C >= 0.002) return toHex(fit({ L, C: Math.min(g.C, GROUND_TINT[scheme]), h: g.h }))
    const baseC = scheme === 'light' ? 0.004 : warmNeutral ? 0.0035 : 0.0055
    return toHex(fit({ L, C: baseC * strength, h: neutralHue }))
  }
  const lightGray = tinted('light')
  const darkGray = tinted('dark')
  // The accent of each scheme: the colour as given in light, calmed ~20% in dark so saturated daylight brands do not
  // vibrate on dark surfaces (the engine still guarantees contrast and APCA 65), or its hue where each scheme reads best.
  const atScheme = pick.accentAt === 'scheme' && p.C >= 0.02
  const at = (scheme: 'light' | 'dark') => toHex(fit({ L: SCHEME_ACCENT[scheme].L, C: SCHEME_ACCENT[scheme].C, h: p.h }))
  const lightAccent = atScheme ? at('light') : pick.color
  const darkAccent = atScheme ? at('dark') : toHex(fit({ L: Math.max(p.L, 0.8), C: Math.min(p.C * 0.82, 0.13), h: p.h }))
  const darkFill = atScheme ? darkAccent : toHex(fit({ L: p.L, C: p.C * 0.8, h: p.h }))
  return {
    id: pick.id, label: pick.label, hue: 80, chroma: 0, accent: [chroma, p.h], sidebar: 'tenue', palette: 'crisp',
    // No spot asked for by name (`null`) is said to the engine, which would otherwise work one out.
    ...(spot ? { spot } : pick.spot === null ? { spot: 'none' } : {}),
    surfaces: {
      light: { paper: lightGray(0.988, 0.85), sidebar: lightGray(0.965, 1.35), raised: gray(1), line: lightGray(0.9, 1.2), ink: lightGray(0.2, 1.4), accent: lightAccent, fill: lightAccent, glass: glassOf('light', lightGray(0.965, 1.35), lightGray(0.988, 0.85), gray(1)) },
      dark: {
        paper: darkGray(0.235, 1), sidebar: darkGray(0.195, 1.15), raised: darkGray(0.285, 0.9), line: darkGray(0.33, 1.1), ink: darkGray(0.92, 0.7), mute: darkGray(0.70, 0.7),
        accent: darkAccent, fill: darkFill, glass: glassOf('dark', darkGray(0.165, 1.15), darkGray(0.235, 1), darkGray(0.285, 0.9)),
      },
    },
  }
}
