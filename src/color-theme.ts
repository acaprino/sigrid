// A theme from one colour, an optional wheel harmony (`monochromatic`, `complementary`, `analogous`, `tetradic`) and
// an optional user-chosen spot colour: the theme colour sets the buttons, links and focus ring; the active harmony
// derives the remaining semantic CSS tokens (selection, spot, marks and `--color-harmony-1..4`) on the OKLCH wheel,
// and all chromatic roles — including the spot — scale together across the three vividness presets (`calm`, `balanced`,
// `vivid`) while holding WCAG/APCA contrast.
import { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, isColorHarmony, isSidebarKind, isThemeCharts, isThemeChrome, isThemeElevation, isThemeRadii, isThemeRoom, isThemeShape, isThemeTypeScale, type ColorHarmony, type SidebarKind, type Surfaces, type ThemeDef } from './theme-catalog'
import { fit, fromHex, harmonyColors, isAccentColor, spotFor, toHex } from './theme-engine'

export { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, harmonyColors, isColorHarmony, spotFor, type ColorHarmony }

/** Below this the theme colour is a gray and has no hue to start from. */
const GRAY = 0.02
const GRAY_HUE = 190

/** What a colour theme is made from. */
export interface ColorThemePick {
  readonly id: string
  readonly label: string
  /** The theme colour, `#rrggbb`. */
  readonly color: string
  /**
   * Colour-wheel harmony mode (`monochromatic`, `complementary`, `analogous`, `tetradic`). Controls how CSS tokens
   * (`--color-spot*`, `--color-harmony-1..4`) are derived from `color` while keeping primary controls and selection on
   * the brand hue. Absent: `monochromatic`.
   */
  readonly harmony?: ColorHarmony | undefined
  /**
   * The spot colour: a custom `#rrggbb` chosen by the app or person, `null` for no separate spot, or omitted to derive
   * it automatically from the active `harmony`.
   */
  readonly spot?: string | null | undefined
  /**
   * How the colour becomes the accent. `given` (the default): as it is, in light, and lifted in dark; the engine then
   * only moves it as far as its contrast needs. `scheme`: only its hue and its saturation count, and the accent of each
   * scheme is that hue where it reads best there (a lightness of 0.47 in light, 0.82 in dark, the saturation held in
   * what a screen shows): the same accent comes from a pale or a deep shade of one colour, the way a suite of apps gives
   * each app one colour and has them all read alike.
   */
  readonly accentAt?: 'given' | 'scheme' | undefined
  /**
   * The colour of the grounds (`#rrggbb`), or `'neutral'` / `null` / omitted for pure neutral grays (ADHD-first calm
   * default). Pass a `#rrggbb` to apply a restrained ground tint.
   */
  readonly ground?: string | null | undefined
  /**
   * Sidebar surface style: `'tenue'` (subtle ground step, default), `'piena'` (dark brand-tinted bar in both schemes)
   * or `'scura'` (sober near-black column in both schemes).
   */
  readonly sidebar?: SidebarKind | undefined
  /**
   * Surface material: `'glass'` (default, lets the host backdrop show through translucent `--glass-*` tokens),
   * `'solid'` (fully opaque surfaces) or `'clear'` (transparent document ground).
   */
  readonly material?: ThemeDef['material'] | undefined
  /** Optional corner shape preset (`square`, `sharp`, `soft`, `round`). */
  readonly shape?: ThemeDef['shape'] | undefined
  /** Optional explicit corner radii in px (`ThemeRadii`). */
  readonly radii?: ThemeDef['radii'] | undefined
  /** Optional key-hint presentation (`plain` or `boxed`). */
  readonly keys?: ThemeDef['keys'] | undefined
  /** Optional resting control border strength (`divider` or `strong`). */
  readonly controls?: ThemeDef['controls'] | undefined
  /** Optional selected-row hue treatment (`accent` or `neutral`). */
  readonly selection?: ThemeDef['selection'] | undefined
  /** Optional tab/segment emphasis (`plain` or `bold`). */
  readonly tabs?: ThemeDef['tabs'] | undefined
  /** Optional status strip height (`slim` or `tall`). */
  readonly statusStrip?: ThemeDef['statusStrip'] | undefined
  /** Optional surface elevation & control bevel recipe (`layered`, `hairline`, `soft`, `anodized`, `flat`). */
  readonly elevation?: ThemeDef['elevation'] | undefined
  /** Optional inner room of pages, cards and panels (`tight`, `snug`, `compact`, `regular`, `airy`). */
  readonly room?: ThemeDef['room'] | undefined
  /** Optional typographic hierarchy preset (`default`, `dense`, `editorial`, `telemetry`, `expressive`). */
  readonly typeScale?: ThemeDef['typeScale'] | undefined
  /** Optional interactive control & selection chrome family (`standard`, `quiet`, `instrument`, `tactile`). */
  readonly chrome?: ThemeDef['chrome'] | undefined
  /** Optional default chart chrome (`grid` or `minimal`). */
  readonly charts?: ThemeDef['charts'] | undefined
  /** Optional per-scheme surface ladder overrides merged over the computed grounds; the engine still enforces contrast. */
  readonly surfaces?: { readonly light?: Partial<Surfaces> | undefined; readonly dark?: Partial<Surfaces> | undefined } | undefined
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

/** The spot colour a pick resolves to, as `#rrggbb`, or `undefined` when none (monochromatic or `spot: null`). */
export function spotOf(pick: Pick<ColorThemePick, 'color' | 'harmony' | 'spot'>): string | undefined {
  if (pick.spot === null) return undefined
  if (isAccentColor(pick.spot)) return pick.spot.toLowerCase()
  const base = isAccentColor(pick.color) ? fromHex(pick.color) : { L: 0.5, C: 0, h: GRAY_HUE }
  const hue = base.C < GRAY ? GRAY_HUE : base.h
  return spotFor(hue, isColorHarmony(pick.harmony) ? pick.harmony : DEFAULT_COLOR_HARMONY) ?? undefined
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
/**
 * Builds the neutral surface ladder (page, sidebar, raised, line, ink, dark muted ink and glass) for a scheme from a
 * theme hue and optional ground override (`undefined`/`null`/`'neutral'` for pure neutral grays, `#rrggbb` for an
 * explicit ground tint). Shared by `colorTheme` and `ThemePick.ground` so presets and custom themes converge on the
 * same surface calculation.
 */
export function groundSurfacesFor(
  accentHue: number,
  hasAccentHue: boolean,
  ground: string | null | undefined,
  accents: { readonly light: { readonly accent: string; readonly fill: string }; readonly dark: { readonly accent: string; readonly fill: string } },
): { readonly light: Surfaces; readonly dark: Surfaces } {
  const pureNeutral = ground === undefined || ground === null || ground === 'neutral'
  const g = !pureNeutral && isAccentColor(ground) ? fromHex(ground) : null
  const neutralHue = hasAccentHue ? accentHue : NEUTRAL_SLATE_HUE
  const warmNeutral = neutralHue <= 110 || neutralHue >= 325
  const tinted = (scheme: 'light' | 'dark') => (L: number, strength = 1) => {
    if (pureNeutral) return gray(L)
    if (g && g.C >= 0.002) return toHex(fit({ L, C: Math.min(g.C, GROUND_TINT[scheme]), h: g.h }))
    const baseC = scheme === 'light' ? 0.004 : warmNeutral ? 0.0035 : 0.0055
    return toHex(fit({ L, C: baseC * strength, h: neutralHue }))
  }
  const lightGray = tinted('light')
  const darkGray = tinted('dark')
  return {
    light: {
      paper: lightGray(0.986, 0.75),
      sidebar: lightGray(0.962, 1.1),
      raised: gray(1),
      line: lightGray(0.908, 1.05),
      ink: lightGray(0.175, 1.2),
      mute: lightGray(0.515, 0.9),
      accent: accents.light.accent,
      fill: accents.light.fill,
      glass: glassOf('light', lightGray(0.962, 1.1), lightGray(0.986, 0.75), gray(1)),
    },
    dark: {
      paper: darkGray(0.176, 1),
      sidebar: darkGray(0.152, 1.1),
      raised: darkGray(0.208, 0.95),
      overlay: darkGray(0.23, 0.95),
      popover: darkGray(0.252, 0.95),
      line: darkGray(0.285, 1.05),
      ink: darkGray(0.95, 0.55),
      mute: darkGray(0.77, 0.65),
      accent: accents.dark.accent,
      fill: accents.dark.fill,
      glass: glassOf('dark', darkGray(0.152, 1.1), darkGray(0.176, 1), darkGray(0.208, 0.95)),
    },
  }
}

export function colorTheme(pick: ColorThemePick): ThemeDef {
  const safeColor = isAccentColor(pick.color) ? pick.color.toLowerCase() : toHex({ L: 0.5, C: 0, h: GRAY_HUE })
  const p = fromHex(safeColor)
  // Never exactly zero: zero chroma would be a theme whose accent is the ink itself.
  const chroma = Math.max(p.C, 0.001)
  const harmony: ColorHarmony = isColorHarmony(pick.harmony) ? pick.harmony : pick.spot === null ? 'monochromatic' : DEFAULT_COLOR_HARMONY
  const customSpot = isAccentColor(pick.spot) ? pick.spot.toLowerCase() : undefined
  const sidebar: SidebarKind = isSidebarKind(pick.sidebar) ? pick.sidebar : 'tenue'
  // The accent of each scheme: the colour as given in light, calmed ~20% in dark so saturated daylight brands do not
  // vibrate on dark surfaces (the engine still guarantees contrast and APCA 65), or its hue where each scheme reads best.
  const atScheme = pick.accentAt === 'scheme' && p.C >= 0.02
  const at = (scheme: 'light' | 'dark') => toHex(fit({ L: SCHEME_ACCENT[scheme].L, C: SCHEME_ACCENT[scheme].C, h: p.h }))
  const lightAccent = atScheme ? at('light') : safeColor
  const darkAccent = atScheme ? at('dark') : toHex(fit({ L: Math.max(p.L, 0.8), C: Math.min(p.C * 0.82, 0.13), h: p.h }))
  const darkFill = atScheme ? darkAccent : toHex(fit({ L: p.L, C: p.C * 0.8, h: p.h }))
  const baseSurfaces = groundSurfacesFor(p.h, p.C >= GRAY, pick.ground, {
    light: { accent: lightAccent, fill: lightAccent },
    dark: { accent: darkAccent, fill: darkFill },
  })
  const mergeScheme = (base: Surfaces, extra?: Partial<Surfaces>): Surfaces => {
    if (!extra) return base
    const merged: Surfaces = { ...base, ...extra }
    if (pick.material === 'solid' && extra.glass === undefined) {
      const { glass: _glass, ...opaque } = merged
      return opaque
    }
    return merged
  }
  const surfaces = pick.surfaces
    ? { light: mergeScheme(baseSurfaces.light, pick.surfaces.light), dark: mergeScheme(baseSurfaces.dark, pick.surfaces.dark) }
    : baseSurfaces
  return {
    id: pick.id, label: pick.label, hue: p.C >= GRAY ? p.h : NEUTRAL_SLATE_HUE, chroma: 0, accent: [chroma, p.h], sidebar, palette: 'crisp', harmony,
    ...(pick.material ? { material: pick.material } : {}),
    ...(isThemeShape(pick.shape) ? { shape: pick.shape } : {}),
    ...(isThemeRadii(pick.radii) ? { radii: pick.radii } : {}),
    ...(pick.keys ? { keys: pick.keys } : {}),
    ...(pick.controls ? { controls: pick.controls } : {}),
    ...(pick.selection ? { selection: pick.selection } : {}),
    ...(pick.tabs ? { tabs: pick.tabs } : {}),
    ...(pick.statusStrip ? { statusStrip: pick.statusStrip } : {}),
    ...(isThemeElevation(pick.elevation) ? { elevation: pick.elevation } : {}),
    ...(isThemeRoom(pick.room) ? { room: pick.room } : {}),
    ...(isThemeTypeScale(pick.typeScale) ? { typeScale: pick.typeScale } : {}),
    ...(isThemeChrome(pick.chrome) ? { chrome: pick.chrome } : {}),
    ...(isThemeCharts(pick.charts) ? { charts: pick.charts } : {}),
    // Keep auto spot unset on ThemeDef so switching `harmony` at runtime updates the derived spot dynamically.
    ...(customSpot ? { spot: customSpot } : pick.spot === null ? { spot: 'none' } : {}),
    surfaces,
  }
}
