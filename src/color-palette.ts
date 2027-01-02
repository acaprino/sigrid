// An OKLCH colour palette from one seed colour, an optional wheel harmony (`monochromatic`, `complementary`, `analogous`,
// `tetradic`) and an optional custom spot colour: the seed sets primary controls, links and focus ring; the active harmony
// derives the remaining semantic CSS tokens (selection, spot, marks and `--color-harmony-1..4`) on the OKLCH wheel,
// and all chromatic roles — including the spot — scale together across the three vividness presets (`calm`, `balanced`,
// `vivid`) while holding WCAG/APCA contrast.
import { warnDevOnce } from './internal/dev-warn'
import { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, isActionDisplay, isColorHarmony, isSidebarKind, isThemeCharts, isThemeChrome, isThemeElevation, isThemeNavCounts, isThemeNavMark, isThemeRowActions, isThemeSummaryWhen, isThemeRadii, isThemeRoom, isThemeShape, isThemeTypeScale, type ColorHarmony, type SidebarKind, type Surfaces, type ThemeDef } from './theme-catalog'
import { fit, fromHex, harmonyColors, isAccentColor, spotFor, toHex } from './theme-engine'

export { COLOR_HARMONIES, DEFAULT_COLOR_HARMONY, harmonyColors, isColorHarmony, spotFor, type ColorHarmony }

/** Below this the seed colour is a gray and has no hue to start from. */
const GRAY = 0.02
const GRAY_HUE = 190

/** What an OKLCH colour palette (and optional surface/look dials) is built from. */
export interface ColorPalettePick {
  readonly id: string
  readonly label: string
  /** The brand seed colour, `#rrggbb`. */
  readonly color: string
  /** Preferred fill for labelled actions when the raw seed is meant for graphics. Contrast still applies. */
  readonly primaryFill?: string | undefined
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
  /** Optional colours of code, by role and scheme (`ThemeDef.syntax`): absent, the toolkit's from the theme. */
  readonly syntax?: ThemeDef['syntax'] | undefined
  /** Optional form of the pass of light of `Attention` (`sheen` or `laser`). */
  readonly attention?: ThemeDef['attention'] | undefined
  /** Optional surface elevation & control bevel recipe (`layered`, `hairline`, `soft`, `anodized`, `flat`). */
  readonly elevation?: ThemeDef['elevation'] | undefined
  /** Optional inner room of pages, cards and panels (`tight`, `snug`, `compact`, `regular`, `airy`). */
  readonly room?: ThemeDef['room'] | undefined
  /** Optional typographic hierarchy preset. */
  readonly typeScale?: ThemeDef['typeScale'] | undefined
  /** Prefer grayscale text in desktop panes at low pixel densities. */
  readonly textSmoothing?: ThemeDef['textSmoothing'] | undefined
  /** Optional interactive control and selection chrome family. */
  readonly chrome?: ThemeDef['chrome'] | undefined
  /** Optional default chart chrome (`grid` or `minimal`). */
  readonly charts?: ThemeDef['charts'] | undefined
  /** Optional active navigation mark (`bar`, `edge`, or `none`). */
  readonly navMark?: ThemeDef['navMark'] | undefined
  /** Optional navigation count presentation (`pill` or `plain`). */
  readonly navCounts?: ThemeDef['navCounts'] | undefined
  /** Default visibility of secondary commands on list, navigation and board rows. */
  readonly rowActions?: ThemeDef['rowActions'] | undefined
  /** Default summary visibility on Disclosure, ToolCall and ToolCallCard. */
  readonly summaryWhen?: ThemeDef['summaryWhen'] | undefined
  /** Default display mode for action buttons declaring a semantic icon (`'icons'`, `'both'`, or `'labels'`). */
  readonly actionDisplay?: ThemeDef['actionDisplay'] | undefined
  /** Optional per-scheme surface ladder overrides merged over the computed grounds; the engine still enforces contrast. */
  readonly surfaces?: { readonly light?: Partial<Surfaces> | undefined; readonly dark?: Partial<Surfaces> | undefined } | undefined
}

const gray = (L: number) => toHex({ L, C: 0, h: 0 })

/** The accent of a hue in each scheme, for `accentAt: 'scheme'`: where it reads best as text and as a fill there. */
const SCHEME_ACCENT = { light: { L: 0.47, C: 0.13 }, dark: { L: 0.82, C: 0.12 } } as const
/**
 * The glass of a palette, read only under `material: 'glass'`: the ground, the work area and what floats, each its own
 * gray at this opacity. The engine raises one where its text would fall short.
 */
const GLASS_ALPHA = { light: { ground: 'e0', sheet: 'f2', float: 'f7' }, dark: { ground: 'cc', sheet: 'f0', float: 'f5' } } as const
const glassOf = (scheme: 'light' | 'dark', ground: string, sheet: string, float: string) => ({ ground: ground + GLASS_ALPHA[scheme].ground, sheet: sheet + GLASS_ALPHA[scheme].sheet, float: float + GLASS_ALPHA[scheme].float })

/**
 * The most a ground's hue tints the grays, in each scheme: a breath, never a colour of its own. In dark a warm hue
 * takes less than a cool one, because at the same chroma a dark yellow or red already reads as brown.
 */
const GROUND_TINT = { light: 0.006, dark: { warm: 0.007, cool: 0.013 } } as const
const isWarmHue = (h: number) => h <= 110 || h >= 325
/** A seed this dark and this close to gray is an ink. In dark its action turns to a light sheet, as `BASE_THEME`'s does. */
const INK_SEED = { L: 0.45, C: 0.04 } as const
/** The lightness a deep seed's fill reaches in dark, where a white label and the page both read against it. */
const DARK_FILL_L = 0.54
/** The most chroma sRGB shows at this lightness and hue. */
const peakChroma = (L: number, h: number) => fit({ L, C: 0.4, h }).C
/** Fallback neutral slate hue when the seed colour itself has no hue. */
const NEUTRAL_SLATE_HUE = 248

/** The spot colour a pick resolves to, as `#rrggbb`, or `undefined` when none (monochromatic or `spot: null`). */
export function spotOf(pick: Pick<ColorPalettePick, 'color' | 'harmony' | 'spot'>): string | undefined {
  if (pick.spot === null) return undefined
  if (isAccentColor(pick.spot)) return pick.spot.toLowerCase()
  const base = isAccentColor(pick.color) ? fromHex(pick.color) : { L: 0.5, C: 0, h: GRAY_HUE }
  const hue = base.C < GRAY ? GRAY_HUE : base.h
  return spotFor(hue, isColorHarmony(pick.harmony) ? pick.harmony : DEFAULT_COLOR_HARMONY) ?? undefined
}

/**
 * Builds the neutral surface ladder (page, sidebar, raised, line, ink, dark muted ink and glass) for a scheme from a
 * theme hue and optional ground override (`undefined`/`null`/`'neutral'` for pure neutral grays, `#rrggbb` for an
 * explicit ground tint). Shared by `colorPalette` and `ThemePick.ground` so presets and custom themes converge on the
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
  const warmNeutral = isWarmHue(neutralHue)
  const tinted = (scheme: 'light' | 'dark') => (L: number, strength = 1) => {
    if (pureNeutral) return gray(L)
    if (g && g.C >= 0.002) return toHex(fit({ L, C: Math.min(g.C, scheme === 'light' ? GROUND_TINT.light : GROUND_TINT.dark[isWarmHue(g.h) ? 'warm' : 'cool']), h: g.h }))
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

/**
 * Builds a contrast-verified OKLCH `ThemeDef` from one brand seed colour on neutral gray surfaces (or an optional
 * tinted ground / surface ladder), with optional wheel harmony, spot, sidebar style and look dials.
 */
export function colorPalette(pick: ColorPalettePick): ThemeDef {
  const validColor = isAccentColor(pick.color)
  if (!validColor) {
    warnDevOnce(`palette:color:${String(pick.color)}`, `[sigrid] Invalid color "${String(pick.color)}" in colorPalette("${pick.id}"); expected #rrggbb. Falling back to neutral gray.`)
  }
  const safeColor = validColor ? pick.color.toLowerCase() : toHex({ L: 0.5, C: 0, h: GRAY_HUE })
  const p = fromHex(safeColor)
  // Never exactly zero: zero chroma would be a theme whose accent is the ink itself.
  const chroma = Math.max(p.C, 0.001)
  if (pick.harmony !== undefined && !isColorHarmony(pick.harmony)) {
    warnDevOnce(`palette:harmony:${String(pick.harmony)}`, `[sigrid] Unknown harmony "${String(pick.harmony)}" in colorPalette("${pick.id}"); falling back to "${DEFAULT_COLOR_HARMONY}".`)
  }
  const harmony: ColorHarmony = isColorHarmony(pick.harmony) ? pick.harmony : pick.spot === null ? 'monochromatic' : DEFAULT_COLOR_HARMONY
  const customSpot = isAccentColor(pick.spot) ? pick.spot.toLowerCase() : undefined
  if (pick.sidebar !== undefined && !isSidebarKind(pick.sidebar)) {
    warnDevOnce(`palette:sidebar:${String(pick.sidebar)}`, `[sigrid] Unknown sidebar "${String(pick.sidebar)}" in colorPalette("${pick.id}"); falling back to "tenue".`)
  }
  const sidebar: SidebarKind = isSidebarKind(pick.sidebar) ? pick.sidebar : 'tenue'
  // The accent of each scheme: the colour as given in light, calmed ~20% in dark so saturated daylight brands do not
  // vibrate on dark surfaces (the engine still guarantees contrast and APCA 65), or its hue where each scheme reads best.
  const atScheme = pick.accentAt === 'scheme' && p.C >= 0.02
  const at = (scheme: 'light' | 'dark') => toHex(fit({ L: SCHEME_ACCENT[scheme].L, C: SCHEME_ACCENT[scheme].C, h: p.h }))
  const lightAccent = atScheme ? at('light') : safeColor
  const inkSeed = p.L < INK_SEED.L && p.C < INK_SEED.C
  const darkAccent = atScheme ? at('dark') : inkSeed ? toHex(fit({ L: 0.92, C: p.C * 0.5, h: p.h })) : toHex(fit({ L: Math.max(p.L, 0.8), C: Math.min(p.C * 0.82, 0.13), h: p.h }))
  // A deep seed is lifted before the contrast search, keeping its share of the chroma the screen can show: moving the
  // lightness alone turned a bordeaux or a pine into a dusty, washed-out button.
  const liftedC = p.L < DARK_FILL_L ? (p.C / peakChroma(p.L, p.h)) * peakChroma(DARK_FILL_L, p.h) : p.C
  const darkFill = atScheme || inkSeed ? darkAccent : toHex(fit({ L: Math.max(p.L, DARK_FILL_L), C: liftedC * 0.92, h: p.h }))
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
    ...(isAccentColor(pick.primaryFill) ? { primaryFill: pick.primaryFill } : {}),
    ...(pick.material ? { material: pick.material } : {}),
    ...(isThemeShape(pick.shape) ? { shape: pick.shape } : {}),
    ...(isThemeRadii(pick.radii) ? { radii: pick.radii } : {}),
    ...(pick.keys ? { keys: pick.keys } : {}),
    ...(pick.controls ? { controls: pick.controls } : {}),
    ...(pick.selection ? { selection: pick.selection } : {}),
    ...(pick.tabs ? { tabs: pick.tabs } : {}),
    ...(pick.statusStrip ? { statusStrip: pick.statusStrip } : {}),
    ...(pick.attention ? { attention: pick.attention } : {}),
    ...(pick.syntax ? { syntax: pick.syntax } : {}),
    ...(isThemeElevation(pick.elevation) ? { elevation: pick.elevation } : {}),
    ...(isThemeRoom(pick.room) ? { room: pick.room } : {}),
    ...(isThemeTypeScale(pick.typeScale) ? { typeScale: pick.typeScale } : {}),
    ...(pick.textSmoothing === 'grayscale' ? { textSmoothing: pick.textSmoothing } : {}),
    ...(isThemeChrome(pick.chrome) ? { chrome: pick.chrome } : {}),
    ...(isThemeCharts(pick.charts) ? { charts: pick.charts } : {}),
    ...(isThemeNavMark(pick.navMark) ? { navMark: pick.navMark } : {}),
    ...(isThemeNavCounts(pick.navCounts) ? { navCounts: pick.navCounts } : {}),
    ...(isThemeRowActions(pick.rowActions) ? { rowActions: pick.rowActions } : {}),
    ...(isThemeSummaryWhen(pick.summaryWhen) ? { summaryWhen: pick.summaryWhen } : {}),
    ...(isActionDisplay(pick.actionDisplay) ? { actionDisplay: pick.actionDisplay } : {}),
    // Keep auto spot unset on ThemeDef so switching `harmony` at runtime updates the derived spot dynamically.
    ...(customSpot ? { spot: customSpot } : pick.spot === null ? { spot: 'none' } : {}),
    surfaces,
  }
}

/** Built-in global Sigrid colour palette ids, usable standalone on Base or as a palette override on any `ThemePreset`. */
export const PALETTE_PRESET_IDS = [
  'sigrid-teal',
  'matcha-moss',
  'redline',
  'fusion',
  'orchid',
  'wine-ash',
  'royal-black',
  'cosmic-latte',
  'laser-lemon',
  'tokyo-indigo',
  'royal-blue',
  'nitro-orange',
  'citrus',
  'mulberry',
  'night-swim',
  'etna',
  'blacklight',
  'salt-flats',
  'cathedral-pine',
  'pink-noise',
  'blue-hour',
  'saffron',
  'amarena',
  'aurora',
] as const
export type PalettePresetId = (typeof PALETTE_PRESET_IDS)[number]
export type PalettePresetGroup = 'calm' | 'signature' | 'editorial'

/** One curated global OKLCH colour palette recipe exported by `@acaprino/sigrid`. */
export interface PalettePreset {
  readonly id: PalettePresetId
  readonly label: string
  readonly group: PalettePresetGroup
  /** Descriptive subtitle naming the curated colour pair (e.g. "Espresso + Cosmic Latte"). */
  readonly pair: string
  /** Primary seed colour (`#rrggbb`). */
  readonly color: string
  /** Optional starting fill for controls with text in both schemes. */
  readonly primaryFill?: string | undefined
  readonly harmony: ColorHarmony
  readonly spot?: string | null | undefined
  readonly ground?: string | undefined
  /** Optional named companion colour shown in palette swatch strips. */
  readonly companion?: { readonly label: string; readonly hex: string } | undefined
}

// design-check-ignore-next-line color-value: Cosmic Latte, the published average colour of the universe
const COSMIC_LATTE = '#fff8e7'
// design-check-ignore-next-line color-value: Citrus paint from the supplied dyslove.design swatch
const CITRUS = '#e4fd97'
// design-check-ignore-next-line color-value: Mulberry from the supplied dyslove.design swatch, also Glacier's ground
const MULBERRY = '#32292f'

// In these three-colour palettes the named companion tints the surfaces, with a separate spot for emphasis.
function trio({ groundName, ...preset }: Omit<PalettePreset, 'pair' | 'companion'> & {
  groundName: string
  ground: string
  spot: string
}): PalettePreset {
  return {
    ...preset,
    pair: `${preset.label} + ${groundName}`,
    companion: { label: groundName, hex: preset.ground },
  }
}

/** Global curated OKLCH colour palettes usable standalone (`paletteDef`) or over any `ThemePreset` (`extendTheme(id, { palette })`). */
export const PALETTE_PRESETS: readonly PalettePreset[] = [
  {
    id: 'sigrid-teal',
    label: 'Tidal Teal',
    group: 'calm',
    pair: 'Pure Neutral + Tidal Teal',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#00857a',
    harmony: DEFAULT_COLOR_HARMONY,
  },
  {
    id: 'matcha-moss',
    label: 'Alpine Moss',
    group: 'calm',
    pair: 'Soft Sage + Alpine Moss',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#3b7a57',
    // design-check-ignore-next-line color-value: curated global palette ground
    ground: '#eef5f0',
    harmony: 'analogous',
    // design-check-ignore-next-line color-value: dry lichen in place of the derived acid green
    spot: '#8e751f',
    // design-check-ignore-next-line color-value: curated global palette companion
    companion: { label: 'Soft Sage', hex: '#eef5f0' },
  },
  {
    id: 'redline',
    label: 'Pulse Red',
    group: 'editorial',
    pair: 'Pulse Red + Petrol',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#c22630',
    harmony: 'complementary',
    // design-check-ignore-next-line color-value: a deep petrol (oklch 0.50 0.09 205) instead of the derived light cyan
    spot: '#00717c',
  },
  {
    id: 'fusion',
    label: 'Polar Blue',
    group: 'editorial',
    pair: 'Polar Blue + Copper',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#1f6a96',
    harmony: 'complementary',
    // design-check-ignore-next-line color-value: brushed copper beside the cold blue
    spot: '#c67f4d',
  },
  {
    id: 'orchid',
    label: 'Silk Orchid',
    group: 'editorial',
    pair: 'Silk Orchid analogous',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#894488',
    harmony: 'analogous',
  },
  {
    id: 'wine-ash',
    label: 'Glacier',
    group: 'editorial',
    pair: 'Wine Ash + Glacier',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#1d666d',
    ground: MULBERRY,
    harmony: 'complementary',
    // design-check-ignore-next-line color-value: a muted wine from the same bottle as the ground
    spot: '#b24866',
    companion: { label: 'Wine Ash', hex: MULBERRY },
  },
  {
    id: 'royal-black',
    label: 'Velvet Black',
    group: 'editorial',
    pair: 'Velvet Black Monochrome',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#121212',
    harmony: 'monochromatic',
  },
  {
    id: 'cosmic-latte',
    label: 'Cosmic Latte',
    group: 'signature',
    pair: 'Espresso + Cosmic Latte',
    // design-check-ignore-next-line color-value: espresso carries the actions, latte is the paper under them
    color: '#4a3528',
    ground: COSMIC_LATTE,
    harmony: 'analogous',
    // design-check-ignore-next-line color-value: caramel
    spot: '#c67f4d',
    companion: { label: 'Cosmic Latte', hex: COSMIC_LATTE },
  },
  {
    id: 'laser-lemon',
    label: 'Antique Brass',
    group: 'signature',
    pair: 'Antique Brass + Iris',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#8e751f',
    harmony: 'complementary',
    // design-check-ignore-next-line color-value: a dusk iris instead of the derived bright violet
    spot: '#4256a6',
  },
  {
    id: 'tokyo-indigo',
    label: 'Tokyo Indigo',
    group: 'signature',
    pair: 'Tokyo Indigo + Amber',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#4841af',
    harmony: 'complementary',
    // design-check-ignore-next-line color-value: amber glass
    spot: '#d99e4d',
  },
  {
    id: 'royal-blue',
    label: 'Voltage Blue',
    group: 'signature',
    pair: 'Voltage Blue Monochrome',
    // design-check-ignore-next-line color-value: curated global palette seed
    color: '#215cd0',
    harmony: 'monochromatic',
  },
  {
    id: 'nitro-orange',
    label: 'Nitro Orange',
    group: 'signature',
    pair: 'Nitro Orange + Graphite',
    // design-check-ignore-next-line color-value: saturated sports and training accent
    color: '#ff6a00',
    // design-check-ignore-next-line color-value: brighter orange for dark lettering
    primaryFill: '#ffa300',
    // design-check-ignore-next-line color-value: companion graphite for sports interfaces
    companion: { label: 'Graphite', hex: '#212529' },
    harmony: 'monochromatic',
  },
  trio({
    id: 'citrus', label: 'Citrus', group: 'signature', harmony: 'complementary',
    color: CITRUS, primaryFill: CITRUS,
    // design-check-ignore-next-line color-value: carbon bodywork and red tail lights
    groundName: 'Carbon', ground: '#111114', spot: '#ff3927',
  }),
  trio({
    id: 'mulberry', label: 'Mulberry', group: 'calm', harmony: 'analogous',
    // design-check-ignore-next-line color-value: mulberry ink, currant skin and crushed berry
    color: MULBERRY, groundName: 'Blackcurrant', ground: '#2a1f28', spot: '#b24866',
  }),
  trio({
    id: 'night-swim', label: 'Night Swim', group: 'signature', harmony: 'complementary',
    // design-check-ignore-next-line color-value: pool lights, deep water and a coral buoy
    color: '#16748e', groundName: 'Abyss', ground: '#071a3a', spot: '#d87658',
  }),
  trio({
    id: 'etna', label: 'Etna', group: 'editorial', harmony: 'analogous',
    // design-check-ignore-next-line color-value: iron oxide, basalt and molten rock
    color: '#a8462c', groundName: 'Basalt', ground: '#29242a', spot: '#d99e4d',
  }),
  trio({
    id: 'blacklight', label: 'Blacklight', group: 'signature', harmony: 'analogous',
    // design-check-ignore-next-line color-value: ultraviolet light on white fabric and a soft lime glow
    color: '#6337c8', groundName: 'Optic White', ground: '#edeaff', spot: '#b0cb67',
  }),
  trio({
    id: 'salt-flats', label: 'Salt Flats', group: 'calm', harmony: 'complementary',
    // design-check-ignore-next-line color-value: rose clay, warm chalk and a brine pool
    color: '#a25a55', groundName: 'Chalk', ground: '#fff2de', spot: '#157079',
  }),
  trio({
    id: 'cathedral-pine', label: 'Cathedral Pine', group: 'calm', harmony: 'analogous',
    // design-check-ignore-next-line color-value: pine needles, limestone and old brass
    color: '#155343', groundName: 'Limestone', ground: '#dddcca', spot: '#b89b51',
  }),
  trio({
    id: 'pink-noise', label: 'Pink Noise', group: 'editorial', harmony: 'complementary',
    // design-check-ignore-next-line color-value: raspberry, dark plum and verdigris
    color: '#b9276f', groundName: 'Plum Ink', ground: '#2c1037', spot: '#46987e',
  }),
  trio({
    id: 'blue-hour', label: 'Blue Hour', group: 'calm', harmony: 'complementary',
    // design-check-ignore-next-line color-value: dusk, silvery mist and the last copper light
    color: '#375c8c', groundName: 'Silver Mist', ground: '#d4e0ed', spot: '#c67f4d',
  }),
  trio({
    id: 'saffron', label: 'Saffron', group: 'editorial', harmony: 'complementary',
    // design-check-ignore-next-line color-value: saffron, indigo dye and glazed cobalt
    color: '#a56d0f', groundName: 'Indigo Ink', ground: '#1e2146', spot: '#4256a6',
  }),
  trio({
    id: 'amarena', label: 'Amarena', group: 'editorial', harmony: 'complementary',
    // design-check-ignore-next-line color-value: sour cherry syrup, cream and pistachio
    color: '#920f38', groundName: 'Vanilla', ground: '#ffebca', spot: '#92b074',
  }),
  trio({
    id: 'aurora', label: 'Aurora', group: 'signature', harmony: 'analogous',
    // design-check-ignore-next-line color-value: green and violet auroral bands in a polar sky
    color: '#0c794f', groundName: 'Polar Night', ground: '#082731', spot: '#7f5bb6',
  }),
]

/** True when `value` is one of Sigrid's built-in global colour palette preset ids. */
export function isPalettePresetId(value: unknown): value is PalettePresetId {
  return (PALETTE_PRESET_IDS as readonly unknown[]).includes(value)
}

/** Looks up a built-in global `PalettePreset` by id; an unknown id warns once in dev and falls back to `'sigrid-teal'`. */
export function palettePresetById(id: PalettePresetId): PalettePreset {
  const found = PALETTE_PRESETS.find((preset) => preset.id === id)
  if (!found) {
    warnDevOnce(`palette-preset:id:${String(id)}`, `[sigrid] Unknown palette preset "${String(id)}" in palettePresetById(); falling back to "sigrid-teal".`)
    return PALETTE_PRESETS[0]!
  }
  return found
}

/** Compiles a global `PalettePreset` (by id or object) into a contrast-verified OKLCH `ThemeDef`. */
export function paletteDef(
  preset: PalettePresetId | PalettePreset,
  overrides: Partial<Omit<ColorPalettePick, 'id' | 'label' | 'color'>> & { id?: string; label?: string; color?: string } = {},
): ThemeDef {
  const resolved = typeof preset === 'string' ? palettePresetById(preset) : preset
  const { id, label, color, primaryFill, harmony, spot, ground, ...rest } = overrides
  return colorPalette({
    ...rest,
    id: id ?? resolved.id,
    label: label ?? resolved.label,
    color: color ?? resolved.color,
    primaryFill: primaryFill ?? (color === undefined || (isAccentColor(color) && color.toLowerCase() === resolved.color.toLowerCase()) ? resolved.primaryFill : undefined),
    harmony: harmony ?? resolved.harmony,
    ...(spot !== undefined ? { spot } : resolved.spot !== undefined ? { spot: resolved.spot } : {}),
    ...(ground !== undefined ? { ground } : resolved.ground !== undefined ? { ground: resolved.ground } : {}),
  })
}
