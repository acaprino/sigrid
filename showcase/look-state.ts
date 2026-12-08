// URL address parsing, preset themes, and minimal query serialization for the Sigrid showcase.
import {
  BASE_THEME,
  COLORS,
  COLOR_NAMES,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_MOTION_FEEL,
  DEFAULT_MOTION_SETTINGS,
  DEFAULT_SHAPE,
  PALETTE_COMBOS,
  WORDS_BY_LANGUAGE,
  isAccentColor,
  isColorHarmony,
  isDensityId,
  isSidebarKind,
  isThemeRadii,
  isThemeShape,
  colorTheme,
  paletteTheme,
  presetTone,
  tonePresetOf,
  type ColorHarmony,
  type DensityId,
  type MotionEase,
  type MotionSettings,
  type SidebarKind,
  type SigridLanguage,
  type ThemeDef,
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

/** Default single-accent seed for the showcase: deep teal on pure neutral gray surfaces. */
export const DEFAULT_SHOWCASE_SEED = '#00857a'

/** Five calm, curated single-accent colours for quick switching (capped at 5 for ADHD clarity). */
export const CURATED_ACCENTS = [
  { hex: '#00857a', label: 'Teal' },
  { hex: '#4452c4', label: 'Indigo' },
  { hex: '#297abc', label: 'Blue' },
  { hex: '#2f9e6e', label: 'Emerald' },
  { hex: '#6b7a8f', label: 'Slate' },
] as const

const SHOWCASE_DEFAULT_DEF: ThemeDef = colorTheme({
  id: 'sigrid-teal',
  label: 'Teal (neutral)',
  color: DEFAULT_SHOWCASE_SEED,
  harmony: DEFAULT_COLOR_HARMONY,
})

/** Default neutral single-accent theme, gray baseline, plus preset palette styles. */
export const THEMES: readonly ThemeDef[] = [
  SHOWCASE_DEFAULT_DEF,
  BASE_THEME,
  ...SEEDS.flatMap((seed) =>
    PALETTE_COMBOS.map((combo) => ({
      ...paletteTheme({ seed, combo }),
      id: `${COLOR_NAMES[seed].toLowerCase()}-${combo}`,
      label: `${COLOR_NAMES[seed]}, ${combo}`,
    })),
  ),
]

export type ThemeId = string
export const DEFAULT_SHOWCASE_THEME = SHOWCASE_DEFAULT_DEF.id
export const YOURS = 'yours'
export type Spot = string | null | undefined

export type PresetThemeMeta = {
  readonly id: ThemeId
  readonly seed: string
  readonly combo: (typeof PALETTE_COMBOS)[number]
  readonly label: string
}

/** Seed and combination metadata for every generated preset theme in `THEMES`. */
export const PRESET_META: ReadonlyMap<ThemeId, PresetThemeMeta> = new Map(
  SEEDS.flatMap((seed) =>
    PALETTE_COMBOS.map((combo) => {
      const id = `${COLOR_NAMES[seed].toLowerCase()}-${combo}`
      return [id, { id, seed, combo, label: `${COLOR_NAMES[seed]}, ${combo}` }] as const
    }),
  ),
)

export const isThemeId = (value: unknown): value is ThemeId => THEMES.some((t) => t.id === value)
export const themeById = (id: ThemeId): ThemeDef => THEMES.find((t) => t.id === id) ?? BASE_THEME

/** Three spaced themes used by the Palettes comparison strip. */
export const STRIP: ThemeId[] = [BASE_THEME.id, 'blue-clean', 'amber-bold']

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

const givenTheme = initialParams.get('theme')
const givenColor = hexParam('color')
const givenSpot = initialParams.get('spot')
const givenHarmony = initialParams.get('harmony')
const givenSidebar = initialParams.get('sidebar')
const givenGround = initialParams.get('ground')
const givenLanguage = initialParams.get('lang')
const givenDensity = initialParams.get('density')
const givenTone = initialParams.get('tone')

export const INITIAL_LOOK = {
  theme: givenTheme === YOURS
    ? YOURS
    : isThemeId(givenTheme)
      ? (givenTheme as ThemeId)
      : givenColor
        ? YOURS
        : DEFAULT_SHOWCASE_THEME,
  color: givenColor ?? DEFAULT_SHOWCASE_SEED,
  harmony: (isColorHarmony(givenHarmony) ? givenHarmony : DEFAULT_COLOR_HARMONY) as ColorHarmony,
  spot: (givenSpot === 'none' ? null : (hexParam('spot') ?? undefined)) as Spot,
  sidebar: (isSidebarKind(givenSidebar) ? givenSidebar : null) as SidebarKind | null,
  ground: (givenGround === 'neutral' ? 'neutral' : hexParam('ground')) as string | null,
  scheme: (initialParams.get('scheme') === 'dark' ? 'dark' : 'light') as ThemeScheme,
  language: (isLanguage(givenLanguage) ? givenLanguage : 'en') as SigridLanguage,
  density: (isDensityId(givenDensity) ? givenDensity : 'normal') as DensityId,
  shape: (isThemeShape(initialParams.get('shape')) ? initialParams.get('shape') : DEFAULT_SHAPE) as ThemeShape,
  radii: parseRadiiParam(initialParams.get('radii')),
  tone: presetTone(givenTone === 'calm' || givenTone === 'vivid' ? givenTone : 'balanced'),
  animated: initialParams.get('animated') !== '0',
  boxedKeys: initialParams.get('keys') === 'boxed',
  strongControls: initialParams.get('controls') === 'strong',
  boldTabs: initialParams.get('tabs') === 'bold',
  tallStrip: initialParams.get('strip') === 'tall',
  systemFont: initialParams.get('font') === 'system',
  glass: initialParams.get('material') !== 'solid',
}

export type LookQueryInput = {
  theme: ThemeId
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
 * while customized schemes, themes, and test query flags persist across navigation and reload.
 */
export function buildLookSearch(input: LookQueryInput, currentSearch = location.search || initialParams.toString()): string {
  const search = new URLSearchParams(currentSearch)
  const yours = input.theme === YOURS
  const toneName = tonePresetOf(input.tone)
  const entries: Record<string, string | null> = {
    theme: input.theme !== DEFAULT_SHOWCASE_THEME ? input.theme : null,
    scheme: input.scheme !== 'light' ? input.scheme : null,
    tone: toneName !== 'balanced' ? toneName : null,
    harmony: input.harmony !== DEFAULT_COLOR_HARMONY ? input.harmony : null,
    sidebar: input.sidebar,
    ground: input.ground === 'neutral' ? 'neutral' : input.ground ? input.ground.replace('#', '') : null,
    shape: input.shape !== DEFAULT_SHAPE ? input.shape : null,
    radii: formatRadiiParam(input.radii),
    density: input.density !== 'normal' ? input.density : null,
    animated: !input.animated ? '0' : null,
    keys: input.boxedKeys ? 'boxed' : null,
    controls: input.strongControls ? 'strong' : null,
    tabs: input.boldTabs ? 'bold' : null,
    strip: input.tallStrip ? 'tall' : null,
    material: !input.glass ? 'solid' : null,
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
    input.theme !== DEFAULT_SHOWCASE_THEME ||
    input.scheme !== 'light' ||
    tonePresetOf(input.tone) !== 'balanced' ||
    input.harmony !== DEFAULT_COLOR_HARMONY ||
    input.sidebar !== null ||
    input.ground !== null ||
    input.density !== 'normal' ||
    input.shape !== DEFAULT_SHAPE ||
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
    !input.glass ||
    input.language !== 'en'
  )
}

/** Generates copyable theme setup code matching the user's current Look choices. */
export function lookConfigSnippet(input: {
  theme: ThemeId
  color: string
  harmony: ColorHarmony
  spot: Spot
  sidebar: SidebarKind | null
  ground: string | null
  tone: ThemeTone | null
  shape: ThemeShape
  density: DensityId
}): string {
  const toneName = tonePresetOf(input.tone)
  const opts: string[] = [
    `  id: 'my-app',`,
    `  label: 'My app',`,
    `  color: '${input.color}',`,
  ]
  if (input.harmony !== DEFAULT_COLOR_HARMONY) opts.push(`  harmony: '${input.harmony}',`)
  if (input.spot === null) opts.push(`  spot: null,`)
  else if (typeof input.spot === 'string') opts.push(`  spot: '${input.spot}',`)
  if (input.sidebar) opts.push(`  sidebar: '${input.sidebar}',`)
  if (input.ground) opts.push(`  ground: '${input.ground}',`)
  if (input.shape !== DEFAULT_SHAPE) opts.push(`  shape: '${input.shape}',`)
  const imports = [
    ...(input.density !== 'normal' ? ['applyDensity'] : []),
    'applyTheme',
    'colorTheme',
    ...(toneName !== 'balanced' ? ['presetTone'] : []),
  ]
  const lines = [
    `import { ${imports.join(', ')} } from '@acaprino/sigrid'`,
    ``,
    `const theme = colorTheme({`,
    ...opts,
    `})`,
    ``,
    `applyTheme(document.documentElement, { theme${toneName !== 'balanced' ? `, tone: presetTone('${toneName}')` : ''} })`,
  ]
  if (input.density !== 'normal') {
    lines.push(`applyDensity(document.documentElement, '${input.density}')`)
  }
  return lines.join('\n')
}
