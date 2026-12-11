// URL address parsing, curated colour palettes, and minimal query serialization for the Sigrid showcase.
import {
  BASE_THEME,
  COLORS,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_MOTION_FEEL,
  DEFAULT_MOTION_SETTINGS,
  DEFAULT_SHAPE,
  WORDS_BY_LANGUAGE,
  colorPalette,
  isAccentColor,
  isColorHarmony,
  isDensityId,
  isSidebarKind,
  isThemePresetId,
  isThemeRadii,
  isThemeShape,
  presetTone,
  themePresetById,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type MotionEase,
  type MotionSettings,
  type SidebarKind,
  type SigridLanguage,
  type ThemeDef,
  type ThemePresetId,
  type ThemeRadii,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
} from '../src/index'

export const initialParams = new URLSearchParams(
  location.search || (window as { SIGRID_SHOWCASE_DEFAULTS?: string }).SIGRID_SHOWCASE_DEFAULTS || '',
)

export const isOpenDemo = (name: string) =>
  (new URLSearchParams(location.search || initialParams).get('open') ?? '').split(',').includes(name)

/** Six seed colours spaced evenly around the hue wheel (kept for preset themes and tests). */
export const SEEDS = COLORS.filter((_, i) => i % 3 === 1)

/** Default single-accent seed for the showcase: crisp Ashfall Cobalt on pure white/charcoal surfaces. */
// design-check-ignore-next-line color-value: showcase default brand seed colour
export const DEFAULT_SHOWCASE_SEED = '#3b6ef5'

/** Default corner shape for the showcase: crisp architectural 2/4/6 px corners. */
export const DEFAULT_SHOWCASE_SHAPE: ThemeShape = 'sharp'

/** Default surface material for the showcase: pure solid white/charcoal without muddy glass wash. */
export const DEFAULT_SHOWCASE_GLASS = false

/** Ashfall-inspired pure white/charcoal surface ladder shared by the showcase's clean default and custom accents. */
export const CLEAN_SURFACES = {
  // design-check-ignore-next-line color-value: pure white light surface ladder for the showcase
  light: { paper: '#ffffff', sidebar: '#f7f8fa', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#eceef2', ink: '#18191c', mute: '#636873' },
  // design-check-ignore-next-line color-value: crisp charcoal dark surface ladder for the showcase
  dark: { paper: '#111214', sidebar: '#0c0d0f', raised: '#18191d', overlay: '#18191d', popover: '#1e2025', line: '#23252a', ink: '#f4f5f7', mute: '#9ca0ab' },
} as const

/** Five calm, curated single-accent colours for quick switching (capped at 5 for ADHD clarity). */
export const CURATED_ACCENTS = [
  // design-check-ignore-next-line color-value: curated showcase accent swatch
  { hex: '#3b6ef5', label: 'Cobalt' },
  // design-check-ignore-next-line color-value: curated showcase accent swatch
  { hex: '#00857a', label: 'Teal' },
  // design-check-ignore-next-line color-value: curated showcase accent swatch
  { hex: '#4f46e5', label: 'Indigo' },
  // design-check-ignore-next-line color-value: curated showcase accent swatch
  { hex: '#16a34a', label: 'Emerald' },
  // design-check-ignore-next-line color-value: curated showcase accent swatch
  { hex: '#18181b', label: 'Obsidian' },
] as const

export type PresetPaletteGroup = 'editorial' | 'signature' | 'calm'

export type PresetPaletteMeta = {
  readonly id: PaletteId
  readonly label: string
  readonly group: PresetPaletteGroup
  readonly seed: string
  readonly harmony: ColorHarmony
  readonly sidebar: SidebarKind
  readonly ground?: string | undefined
  /** Descriptive subtitle naming the curated colour pair (e.g. "Royal Black + Redline"). */
  readonly pair: string
  /** Optional named companion colour (e.g. Royal Black, Cosmic Latte) shown in the palette swatch strip. */
  readonly companion?: { readonly label: string; readonly hex: string } | undefined
}

const CURATED_PRESETS: readonly PresetPaletteMeta[] = [
  {
    id: 'ashfall-clean',
    label: 'Ashfall Clean',
    group: 'calm',
    seed: DEFAULT_SHOWCASE_SEED,
    harmony: DEFAULT_COLOR_HARMONY,
    sidebar: 'tenue',
    pair: 'Pure white + Ashfall Cobalt',
  },
  {
    id: 'sigrid-teal',
    label: 'Sigrid Teal',
    group: 'calm',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#00857a',
    harmony: DEFAULT_COLOR_HARMONY,
    sidebar: 'tenue',
    pair: 'Pure neutral + Sigrid Teal',
  },
  {
    id: 'redline',
    label: 'Redline',
    group: 'editorial',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#e61e32',
    harmony: 'complementary',
    sidebar: 'scura',
    pair: 'Royal Black + Redline',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Royal Black', hex: '#121212' },
  },
  {
    id: 'fusion',
    label: 'Fusion',
    group: 'editorial',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#d7efff',
    harmony: 'tetradic',
    sidebar: 'scura',
    pair: 'Blacktop + Fusion',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Blacktop', hex: '#0a0a0a' },
  },
  {
    id: 'orchid',
    label: 'Orchid',
    group: 'editorial',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#e5bddf',
    harmony: 'analogous',
    sidebar: 'scura',
    pair: 'Jet Black + Orchid',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Jet Black', hex: '#1d1d1d' },
  },
  {
    id: 'wine-ash',
    label: 'Wine Ash',
    group: 'editorial',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#99e1d9',
    // design-check-ignore-next-line color-value: curated preset ground
    ground: '#32292f',
    harmony: 'complementary',
    sidebar: 'scura',
    pair: 'Wine Ash + Turquoise',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Wine Ash', hex: '#32292f' },
  },
  {
    id: 'cosmic-latte',
    label: 'Cosmic Latte',
    group: 'signature',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#9a6532',
    // design-check-ignore-next-line color-value: curated preset ground
    ground: '#fff8e7',
    harmony: 'analogous',
    sidebar: 'tenue',
    pair: 'Cosmic Latte + Espresso',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Cosmic Latte', hex: '#fff8e7' },
  },
  {
    id: 'laser-lemon',
    label: 'Laser Lemon',
    group: 'signature',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#f5e81d',
    harmony: 'complementary',
    sidebar: 'scura',
    pair: 'Obsidian + Laser Lemon',
  },
  {
    id: 'tokyo-indigo',
    label: 'Tokyo Indigo',
    group: 'signature',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#4338ca',
    harmony: 'complementary',
    sidebar: 'scura',
    pair: 'Midnight + Tokyo Indigo',
  },
  {
    id: 'royal-blue',
    label: 'Royal Blue',
    group: 'signature',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#2563eb',
    harmony: 'monochromatic',
    sidebar: 'piena',
    pair: 'Royal Blue Solid',
  },
  {
    id: 'royal-black',
    label: 'Royal Black',
    group: 'editorial',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#121212',
    harmony: 'monochromatic',
    sidebar: 'scura',
    pair: 'Royal Black Monochrome',
  },
  {
    id: 'matcha-moss',
    label: 'Matcha Moss',
    group: 'calm',
    // design-check-ignore-next-line color-value: curated preset seed
    seed: '#3b7a57',
    // design-check-ignore-next-line color-value: curated preset ground
    ground: '#eef5f0',
    harmony: 'analogous',
    sidebar: 'tenue',
    pair: 'Soft Sage + Matcha Moss',
    // design-check-ignore-next-line color-value: curated preset companion
    companion: { label: 'Soft Sage', hex: '#eef5f0' },
  },
]

const CURATED_THEME_DEFS: readonly ThemeDef[] = CURATED_PRESETS.map((preset) =>
  colorPalette({
    id: preset.id,
    label: preset.label,
    color: preset.seed,
    harmony: preset.harmony,
    sidebar: preset.sidebar,
    ground: preset.ground,
    ...(preset.id === 'ashfall-clean'
      ? {
          spot: null,
          material: 'solid' as const,
          shape: DEFAULT_SHOWCASE_SHAPE,
          elevation: 'hairline' as const,
          room: 'airy' as const,
          chrome: 'quiet' as const,
          surfaces: CLEAN_SURFACES,
        }
      : { material: 'glass' as const }),
  }),
)

/** Curated OKLCH colour palette presets plus the neutral gray baseline (`BASE_THEME`). */
export const PALETTE_PRESETS: readonly ThemeDef[] = [...CURATED_THEME_DEFS, BASE_THEME]

export type PaletteId = string
export const DEFAULT_SHOWCASE_PALETTE = CURATED_PRESETS[0]!.id
export const YOURS = 'yours'
export type Spot = string | null | undefined

/** Metadata for every curated palette preset in `PALETTE_PRESETS`. */
export const PRESET_META: ReadonlyMap<PaletteId, PresetPaletteMeta> = new Map(
  CURATED_PRESETS.map((preset) => [preset.id, preset] as const),
)

/** Preserves existing `?palette=` / `?theme=` bookmarks from the former generated combo list. */
const LEGACY_PALETTE_ALIASES: Readonly<Record<string, PaletteId>> = {
  'blue-clean': 'royal-blue',
  'blue-bold': 'tokyo-indigo',
  'blue-soft': 'fusion',
  'amber-clean': 'cosmic-latte',
  'amber-bold': 'laser-lemon',
  'amber-soft': 'cosmic-latte',
  'coral-clean': 'redline',
  'coral-bold': 'redline',
  'coral-soft': 'orchid',
  'emerald-clean': 'matcha-moss',
  'emerald-bold': 'sigrid-teal',
  'emerald-soft': 'wine-ash',
  'violet-clean': 'tokyo-indigo',
  'violet-bold': 'tokyo-indigo',
  'violet-soft': 'orchid',
  'pink-clean': 'orchid',
  'pink-bold': 'redline',
  'pink-soft': 'orchid',
}

export function resolvePaletteId(value: string | null | undefined): PaletteId | null {
  if (!value) return null
  if (PALETTE_PRESETS.some((t) => t.id === value)) return value
  return LEGACY_PALETTE_ALIASES[value] ?? null
}

export const isPaletteId = (value: unknown): value is PaletteId =>
  typeof value === 'string' && resolvePaletteId(value) !== null
export const paletteById = (id: PaletteId): ThemeDef => {
  const resolved = resolvePaletteId(id)
  return PALETTE_PRESETS.find((t) => t.id === resolved) ?? BASE_THEME
}

/** Three spaced palettes used by the Palettes comparison strip. */
export const STRIP: PaletteId[] = [BASE_THEME.id, 'royal-blue', 'redline']

/** The colours are the ones chosen: the engine's tone does not move them. */
export const AS_CHOSEN: ThemeTone = { intensity: 'theme', light: 'theme' }

const hexParam = (name: string) => {
  const value = `#${initialParams.get(name) ?? ''}`
  return isAccentColor(value) ? value.toLowerCase() : null
}

export function parseRadiiParam(raw: string | null): ThemeRadii | null {
  if (!raw) return null
  const parts = raw.split(',').map((n) => (n === '' ? undefined : Number(n)))
  const candidate = {
    sm: parts[0],
    md: parts[1],
    lg: parts[2],
    xl: parts[2],
    ...(parts[3] !== undefined ? { button: parts[3] } : {}),
    ...(parts[4] !== undefined ? { chip: parts[4] } : {}),
  }
  return isThemeRadii(candidate) ? candidate : null
}

export function formatRadiiParam(radii: ThemeRadii | null): string | null {
  if (!radii) return null
  const out = [radii.sm, radii.md, radii.lg]
  if (radii.button !== undefined || radii.chip !== undefined) {
    out.push(radii.button ?? radii.md)
    if (radii.chip !== undefined) out.push(radii.chip)
  }
  return out.join(',')
}

const isLanguage = (value: string | null): value is SigridLanguage =>
  value !== null && Object.keys(WORDS_BY_LANGUAGE).includes(value)

function resolveThemePresetParam(raw: string | null): ThemePresetId | null {
  if (!raw) return null
  if (isThemePresetId(raw)) return raw
  if (raw === 'desk') return 'margin'
  if (raw === 'clean') return 'ashfall'
  return null
}

const givenTheme = initialParams.get('theme')
const givenPalette = initialParams.get('palette')
const givenColor = hexParam('color')
const givenSpot = initialParams.get('spot')
const givenHarmony = initialParams.get('harmony')
const givenSidebar = initialParams.get('sidebar')
const givenGround = initialParams.get('ground')
const givenLanguage = initialParams.get('lang')
const givenDensity = initialParams.get('density')
const givenTone = initialParams.get('tone')
const givenLegacyDirection = initialParams.get('direction')

const resolvedGivenPreset = resolveThemePresetParam(givenTheme) ?? resolveThemePresetParam(givenLegacyDirection)
const resolvedGivenPalette = resolvePaletteId(givenPalette ?? (resolvedGivenPreset ? null : givenTheme))

export const INITIAL_LOOK = {
  themePreset: resolvedGivenPreset as ThemePresetId | null,
  palette: (givenPalette === YOURS || (!resolvedGivenPreset && givenTheme === YOURS))
    ? YOURS
    : resolvedGivenPalette
      ? resolvedGivenPalette
      : givenColor
        ? YOURS
        : DEFAULT_SHOWCASE_PALETTE,
  color: givenColor ?? DEFAULT_SHOWCASE_SEED,
  harmony: (
    isColorHarmony(givenHarmony)
      ? givenHarmony
      : (resolvedGivenPalette ? PRESET_META.get(resolvedGivenPalette)?.harmony : undefined) ?? DEFAULT_COLOR_HARMONY
  ) as ColorHarmony,
  spot: (givenSpot === 'none' ? null : (hexParam('spot') ?? undefined)) as Spot,
  sidebar: (isSidebarKind(givenSidebar) ? givenSidebar : null) as SidebarKind | null,
  ground: (givenGround === 'neutral' ? 'neutral' : hexParam('ground')) as string | null,
  scheme: (initialParams.get('scheme') === 'dark' ? 'dark' : 'light') as ThemeScheme,
  language: (isLanguage(givenLanguage) ? givenLanguage : 'en') as SigridLanguage,
  density: (isDensityId(givenDensity) ? givenDensity : 'normal') as DensityId,
  shape: (isThemeShape(initialParams.get('shape')) ? initialParams.get('shape') : DEFAULT_SHOWCASE_SHAPE) as ThemeShape,
  radii: parseRadiiParam(initialParams.get('radii')),
  tone: presetTone(givenTone === 'calm' || givenTone === 'vivid' ? givenTone : 'balanced'),
  animated: initialParams.get('animated') !== '0',
  boxedKeys: initialParams.get('keys') === 'boxed',
  strongControls: initialParams.get('controls') === 'strong',
  boldTabs: initialParams.get('tabs') === 'bold',
  tallStrip: initialParams.get('strip') === 'tall',
  systemFont: initialParams.get('font') === 'system',
  glass: initialParams.get('material') === 'glass' ? true : initialParams.get('material') === 'solid' ? false : DEFAULT_SHOWCASE_GLASS,
}

export type LookQueryInput = {
  themePreset?: ThemePresetId | null
  palette: PaletteId
  scheme: ThemeScheme
  tone: ThemeTone | null
  harmony: ColorHarmony
  sidebar: SidebarKind | null
  ground: string | null
  shape: ThemeShape
  radii: ThemeRadii | null
  density: DensityId
  animated: boolean
  boxedKeys: boolean
  strongControls: boolean
  boldTabs: boolean
  tallStrip: boolean
  systemFont: boolean
  glass: boolean
  color: string
  spot: Spot
  language: SigridLanguage
}

/**
 * Serializes only non-default look choices into the URL search string so landing on `/` stays clean
 * while customized schemes, themes, palettes, and test query flags persist across navigation and reload.
 */
export function buildLookSearch(input: LookQueryInput, currentSearch = location.search || initialParams.toString()): string {
  const search = new URLSearchParams(currentSearch)
  const yours = input.palette === YOURS
  const toneName = tonePresetOf(input.tone)
  const entries: Record<string, string | null> = {
    direction: null,
    theme: input.themePreset ?? null,
    palette: input.palette !== DEFAULT_SHOWCASE_PALETTE ? input.palette : null,
    scheme: input.scheme !== 'light' ? input.scheme : null,
    tone: toneName !== 'balanced' ? toneName : null,
    harmony: input.harmony !== DEFAULT_COLOR_HARMONY ? input.harmony : null,
    sidebar: input.sidebar,
    ground: input.ground === 'neutral' ? 'neutral' : input.ground ? input.ground.replace('#', '') : null,
    shape: input.shape !== DEFAULT_SHOWCASE_SHAPE ? input.shape : null,
    radii: formatRadiiParam(input.radii),
    density: input.density !== 'normal' ? input.density : null,
    animated: !input.animated ? '0' : null,
    keys: input.boxedKeys ? 'boxed' : null,
    controls: input.strongControls ? 'strong' : null,
    tabs: input.boldTabs ? 'bold' : null,
    strip: input.tallStrip ? 'tall' : null,
    material: input.glass !== DEFAULT_SHOWCASE_GLASS ? (input.glass ? 'glass' : 'solid') : null,
    font: input.systemFont ? 'system' : null,
    color: yours ? input.color.slice(1) : null,
    spot: yours ? (input.spot === null ? 'none' : input.spot ? input.spot.replace('#', '') : null) : null,
    lang: input.language !== 'en' ? input.language : null,
  }
  for (const [name, value] of Object.entries(entries)) {
    if (value === null) search.delete(name)
    else search.set(name, value)
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function isLookCustomized(
  input: LookQueryInput & { ease: MotionEase; pace: number; motionSettings: MotionSettings },
): boolean {
  return (
    Boolean(input.themePreset) ||
    input.palette !== DEFAULT_SHOWCASE_PALETTE ||
    input.scheme !== 'light' ||
    tonePresetOf(input.tone) !== 'balanced' ||
    input.harmony !== DEFAULT_COLOR_HARMONY ||
    input.sidebar !== null ||
    input.ground !== null ||
    input.density !== 'normal' ||
    input.shape !== DEFAULT_SHOWCASE_SHAPE ||
    input.radii !== null ||
    !input.animated ||
    input.ease !== DEFAULT_MOTION_FEEL.ease ||
    input.pace !== DEFAULT_MOTION_FEEL.pace ||
    input.motionSettings !== DEFAULT_MOTION_SETTINGS ||
    input.boxedKeys ||
    input.strongControls ||
    input.boldTabs ||
    input.tallStrip ||
    input.systemFont ||
    input.glass !== DEFAULT_SHOWCASE_GLASS ||
    input.language !== 'en'
  )
}

/** Generates copyable theme setup code matching the user's current Look choices. */
export function lookConfigSnippet(input: {
  themePreset?: ThemePresetId | null
  palette: PaletteId
  color: string
  harmony: ColorHarmony
  spot: Spot
  sidebar: SidebarKind | null
  ground: string | null
  tone: ThemeTone | null
  shape: ThemeShape
  density: DensityId
  glass?: boolean
}): string {
  if (input.themePreset) {
    const basePreset = themePresetById(input.themePreset)
    const toneName = tonePresetOf(input.tone)
    const overrides: string[] = [
      `  id: 'my-app',`,
      `  label: 'My app',`,
      `  // design-check-ignore-next-line color-value: brand seed colour`,
      `  color: '${input.color}',`,
    ]
    if (input.harmony !== DEFAULT_COLOR_HARMONY) overrides.push(`  harmony: '${input.harmony}',`)
    if (input.spot === null) overrides.push(`  spot: null,`)
    else if (typeof input.spot === 'string') {
      overrides.push(`  // design-check-ignore-next-line color-value: custom spot colour`)
      overrides.push(`  spot: '${input.spot}',`)
    }
    if (input.sidebar) overrides.push(`  sidebar: '${input.sidebar}',`)
    if (input.ground) {
      if (input.ground !== 'neutral') overrides.push(`  // design-check-ignore-next-line color-value: custom ground tint`)
      overrides.push(`  ground: '${input.ground}',`)
    }
    if (input.tone !== null && toneName !== basePreset.tone) overrides.push(`  tone: '${toneName}',`)
    if (input.density !== basePreset.density.id) overrides.push(`  density: '${input.density}',`)
    return [
      `import { extendTheme } from '@acaprino/sigrid'`,
      `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
      ``,
      `export const THEME = extendTheme('${input.themePreset}', {`,
      ...overrides,
      `})`,
      ``,
      `applyKeptScheme({ theme: THEME, storageKey: 'app.scheme' })`,
    ].join('\n')
  }
  const toneName = tonePresetOf(input.tone)
  const opts: string[] = [
    `  id: 'my-app',`,
    `  label: 'My app',`,
    `  // design-check-ignore-next-line color-value: brand seed colour`,
    `  color: '${input.color}',`,
  ]
  if (input.harmony !== DEFAULT_COLOR_HARMONY) opts.push(`  harmony: '${input.harmony}',`)
  if (input.spot === null) opts.push(`  spot: null,`)
  else if (typeof input.spot === 'string') {
    opts.push(`  // design-check-ignore-next-line color-value: custom spot colour`)
    opts.push(`  spot: '${input.spot}',`)
  }
  if (input.sidebar && input.sidebar !== 'tenue') opts.push(`  sidebar: '${input.sidebar}',`)
  if (input.ground && input.ground !== 'neutral') {
    opts.push(`  // design-check-ignore-next-line color-value: custom ground tint`)
    opts.push(`  ground: '${input.ground}',`)
  }
  if (input.glass === false) opts.push(`  material: 'solid',`)
  if (input.shape !== DEFAULT_SHAPE) opts.push(`  shape: '${input.shape}',`)
  const imports = [
    ...(input.density !== 'normal' ? ['applyDensity'] : []),
    'applyTheme',
    'colorPalette',
    ...(toneName !== 'balanced' ? ['presetTone'] : []),
  ]
  const lines = [
    `import { ${imports.join(', ')} } from '@acaprino/sigrid'`,
    ``,
    `const palette = colorPalette({`,
    ...opts,
    `})`,
    ``,
    `applyTheme(document.documentElement, { theme: palette, scheme: 'light'${toneName !== 'balanced' ? `, tone: presetTone('${toneName}')` : ''} })`,
  ]
  if (input.density !== 'normal') {
    lines.push(`applyDensity(document.documentElement, '${input.density}')`)
  }
  return lines.join('\n')
}
