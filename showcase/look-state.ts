// Showcase URL helpers, invariant neutral gray/anthracite shell baseline, and compiled `ThemeDef` wrappers over `@acaprino/sigrid`'s `PALETTE_PRESETS`.
import {
  ASHFALL_THEME,
  BASE_THEME,
  COLORS,
  DEFAULT_COLOR_HARMONY,
  DEFAULT_SHAPE,
  DEFAULT_THEME_TINTS,
  PALETTE_PRESETS as PACKAGE_PALETTE_PRESETS,
  THEME_TINT_REGIONS,
  WORDS_BY_LANGUAGE,
  colorPalette,
  isPalettePresetId,
  normalizeTint,
  paletteDef,
  readIconSettings,
  toneValues,
  type ColorHarmony,
  type ComponentTint,
  type DensityId,
  type IconPackId,
  type IconSettings,
  type PalettePreset,
  type PalettePresetGroup,
  type PalettePresetId,
  type SigridLanguage,
  type ThemeDef,
  type ThemePresetId,
  type ThemeRegionTints,
  type ThemeScheme,
  type ThemeShape,
  type ThemeTone,
} from '../src/index'
import { iconImport } from './icon-pack-imports'

export const initialParams = new URLSearchParams(
  location.search || (window as { SIGRID_SHOWCASE_DEFAULTS?: string }).SIGRID_SHOWCASE_DEFAULTS || '',
)

export const isOpenDemo = (name: string) =>
  (new URLSearchParams(location.search || initialParams).get('open') ?? '').split(',').includes(name)

/** Six seed colours spaced evenly around the hue wheel (kept for preset themes and tests). */
export const SEEDS = COLORS.filter((_, i) => i % 3 === 1)

/** Default single-accent seed used inside isolated colour/component generators (never applied to the outer showcase shell). */
// design-check-ignore-next-line color-value: default sample seed for isolated colour demos
export const DEFAULT_SHOWCASE_SEED = '#00857a'

/** Default corner shape for the showcase shell: Sigrid's standard 4/6/10 px corners (`DEFAULT_SHAPE`). */
export const DEFAULT_SHOWCASE_SHAPE: ThemeShape = DEFAULT_SHAPE

/**
 * Invariant outer showcase theme: pure neutral gray in light mode and crisp anthracite in dark mode,
 * keeping Sigrid's standard `BASE_THEME` geometry and chrome so the part demos render unmutated.
 * `palette` only says how far the colours a person gives to things follow the theme: `calm` keeps them apart from one
 * another in the demos of swatches, labels and charts, where the ink palette of Base would draw every one almost grey.
 */
export const SHOWCASE_BASE_THEME: ThemeDef = {
  ...BASE_THEME,
  palette: 'calm',
  material: 'solid',
  dark: { depth: 'standard', tint: 'neutral' },
}

/** Five calm, curated single-accent colours for quick switching inside isolated colour demos (capped at 5 for ADHD clarity). */
export const CURATED_ACCENTS = ['teal', 'blue', 'indigo', 'emerald', 'obsidian'].map((id) => {
  const { color, label } = ASHFALL_THEME.palettes.find((accent) => accent.id === id)!
  return { hex: color, label }
})

export type PresetPaletteGroup = PalettePresetGroup
export type PresetPaletteMeta = Omit<PalettePreset, 'color'> & { readonly seed: string }

const COMPILED_GLOBAL_PALETTES: readonly ThemeDef[] = PACKAGE_PALETTE_PRESETS.map((preset) =>
  paletteDef(preset, { material: 'glass' }),
)

/** Compiled `ThemeDef` catalog from `@acaprino/sigrid`'s global `PALETTE_PRESETS` plus `BASE_THEME`, ready for `ThemeGallery`. */
export const PALETTE_PRESETS: readonly ThemeDef[] = [...COMPILED_GLOBAL_PALETTES, BASE_THEME]

export type PaletteId = string
export const DEFAULT_SHOWCASE_PALETTE: PalettePresetId = 'sigrid-teal'
export const YOURS = 'yours'
export type Spot = string | null | undefined

/** Metadata map for every global `PalettePreset` exported by `@acaprino/sigrid`. */
export const PRESET_META: ReadonlyMap<PaletteId, PresetPaletteMeta> = new Map(
  PACKAGE_PALETTE_PRESETS.map(({ color, ...preset }) => [preset.id, { ...preset, seed: color }] as const),
)

const LEGACY_PALETTE_ALIASES: Readonly<Record<string, PaletteId>> = {
  'ashfall-clean': 'sigrid-teal',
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
  if (value === BASE_THEME.id || isPalettePresetId(value)) return value
  return LEGACY_PALETTE_ALIASES[value] ?? null
}

export const isPaletteId = (value: unknown): value is PaletteId =>
  typeof value === 'string' && resolvePaletteId(value) !== null

export const paletteById = (id: PaletteId): ThemeDef => {
  const resolved = resolvePaletteId(id)
  return PALETTE_PRESETS.find((t) => t.id === resolved) ?? BASE_THEME
}

/** Three spaced palettes used by the isolated Palettes comparison strip. */
export const STRIP: PaletteId[] = [BASE_THEME.id, 'royal-blue', 'redline']

/** The colours are the ones chosen: the engine's tone does not move them. */
export const AS_CHOSEN: ThemeTone = { intensity: 'theme', light: 'theme' }

const isLanguage = (value: string | null): value is SigridLanguage =>
  value !== null && Object.keys(WORDS_BY_LANGUAGE).includes(value)

/** The key the person's light, dark or system choice is kept under (`useSchemeCommands`, `applyKeptScheme`). */
export const SCHEME_STORAGE_KEY = 'sigrid.showcase.scheme'

export const INITIAL_LOOK = {
  /** A link's `?scheme=`: it overrides the kept choice until the person chooses one from Search. */
  scheme: (initialParams.get('scheme') === 'dark' ? 'dark' : initialParams.get('scheme') === 'light' ? 'light' : null) as ThemeScheme | null,
  language: (isLanguage(initialParams.get('lang')) ? initialParams.get('lang') : 'en') as SigridLanguage,
  animated: initialParams.get('animated') !== '0',
}

/**
 * Serializes only the outer showcase's neutral shell flags (`scheme` while a link asks for one, `animated`, `lang`) into the URL search string,
 * removing any legacy global `?theme=` / `?color=` params so the showcase shell stays strictly neutral gray/anthracite.
 */
export function buildShowcaseSearch(
  input: { scheme: ThemeScheme | null; animated: boolean; language: SigridLanguage },
  currentSearch = location.search || initialParams.toString(),
): string {
  const search = new URLSearchParams(currentSearch)
  const entries: Record<string, string | null> = {
    direction: null,
    theme: null,
    palette: null,
    tone: null,
    harmony: null,
    sidebar: null,
    ground: null,
    shape: null,
    radii: null,
    density: null,
    keys: null,
    controls: null,
    tabs: null,
    strip: null,
    material: null,
    font: null,
    color: null,
    spot: null,
    scheme: input.scheme,
    animated: !input.animated ? '0' : null,
    lang: input.language !== 'en' ? input.language : null,
  }
  for (const [name, value] of Object.entries(entries)) {
    if (value === null) search.delete(name)
    else search.set(name, value)
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function formatTintLiteral(tint: ComponentTint | null | undefined): string {
  const resolved = normalizeTint(tint)
  if (!resolved || resolved.mode === 'classic') return `'classic'`
  if (resolved.material) {
    const { material, role, grade, saturation } = resolved
    if (role === 'surface' && grade === 0 && saturation === 100) return `'${material}'`
    return `{ role: '${role}', grade: ${grade}, saturation: ${saturation}, material: '${material}' }`
  }
  if (resolved.role === 'surface' && resolved.shade === 'lighter' && resolved.grade === 42 && resolved.saturation === 95) return `'lighter'`
  if (resolved.role === 'surface' && resolved.shade === 'darker' && resolved.grade === -76 && resolved.saturation === 120) return `'darker'`
  if (resolved.role === 'primary' && resolved.shade === 'soft' && resolved.grade === -16 && resolved.saturation === 105) return `'soft'`
  if (resolved.role !== 'surface' && resolved.grade === 0 && resolved.saturation === 100) return `'${resolved.role}'`
  const fields: string[] = []
  if (resolved.role !== 'surface') fields.push(`role: '${resolved.role}'`)
  fields.push(`grade: ${resolved.grade}`)
  if (resolved.saturation !== 100) fields.push(`saturation: ${resolved.saturation}`)
  return `{ ${fields.join(', ')} }`
}

export function tintsEqual(a: ComponentTint | null | undefined, b: ComponentTint | null | undefined): boolean {
  const na = normalizeTint(a) ?? normalizeTint('classic')!
  const nb = normalizeTint(b) ?? normalizeTint('classic')!
  return na.material === nb.material && na.mode === nb.mode && na.role === nb.role && na.grade === nb.grade && na.saturation === nb.saturation
}

function formatToneLiteral(tone: ThemeTone | null | undefined, defaultTone: ThemeTone | null = null): string | null {
  const a = toneValues(tone)
  const b = toneValues(defaultTone)
  const satDiff = Math.abs(a.saturation - b.saturation) >= 0.005
  const gradeDiff = Math.abs(a.grade - b.grade) >= 0.005
  if (!satDiff && !gradeDiff) return null
  if (a.grade === 0) {
    if (Math.abs(a.saturation - 0.7) < 0.005) return `'calm'`
    if (Math.abs(a.saturation - 1) < 0.005) return `'balanced'`
    if (Math.abs(a.saturation - 1.55) < 0.005) return `'vivid'`
  }
  const fields: string[] = []
  if (Math.abs(a.saturation - 1) >= 0.005) fields.push(`saturation: ${a.saturation}`)
  if (Math.abs(a.grade) >= 0.005) fields.push(`grade: ${a.grade}`)
  return fields.length > 0 ? `{ ${fields.join(', ')} }` : `'balanced'`
}

/** Generates copyable `src/look.ts` setup code for an isolated Theme or standalone OKLCH Palette recipe. */
export function lookConfigSnippet(input: {
  themePreset?: ThemePresetId | null
  iconVariant?: string | undefined
  iconPack?: IconPackId | undefined
  defaultIconPack?: IconPackId | undefined
  iconSettings?: IconSettings | undefined
  palette?: PaletteId
  paletteOverride?: PalettePresetId | null
  color: string
  defaultThemeColor?: string
  harmony: ColorHarmony
  defaultHarmony?: ColorHarmony
  spot: Spot
  tone: ThemeTone | null
  defaultTone?: ThemeTone | null
  shape?: ThemeShape
  density?: DensityId
  soundPack?: string | null
  defaultSoundPack?: string | null
  tints?: Partial<ThemeRegionTints>
  defaultTints?: ThemeRegionTints
  glass?: boolean
}): string {
  if (input.themePreset) {
    const overrides: string[] = []
    const needsPackExport = Boolean(input.iconPack && (input.iconPack !== 'dreamdiver' || input.iconVariant))
    const icons = needsPackExport && input.iconPack ? iconImport(input.iconPack, input.iconVariant) : null
    const iconSettings = readIconSettings(input.iconSettings)
    if (input.iconPack && input.iconPack !== input.defaultIconPack) {
      overrides.push(`  iconPack: '${input.iconPack}',`)
    }
    if (iconSettings) {
      const entries = Object.entries(iconSettings).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : String(v)}`)
      overrides.push(`  iconSettings: { ${entries.join(', ')} },`)
    }
    if (input.paletteOverride) {
      overrides.push(`  palette: '${input.paletteOverride}',`)
    } else if (!input.defaultThemeColor || input.color.toLowerCase() !== input.defaultThemeColor.toLowerCase()) {
      overrides.push(`  // design-check-ignore-next-line color-value: brand seed colour`)
      overrides.push(`  color: '${input.color}',`)
    }
    const baseHarmony =
      (input.paletteOverride ? PRESET_META.get(input.paletteOverride)?.harmony : undefined) ??
      input.defaultHarmony ??
      DEFAULT_COLOR_HARMONY
    if (input.harmony !== baseHarmony) overrides.push(`  harmony: '${input.harmony}',`)
    if (input.spot === null) overrides.push(`  spot: null,`)
    else if (typeof input.spot === 'string') overrides.push(`  spot: '${input.spot}',`)
    const toneLit = formatToneLiteral(input.tone, input.defaultTone ?? null)
    if (toneLit) overrides.push(`  tone: ${toneLit},`)
    if (input.soundPack && input.soundPack !== input.defaultSoundPack) {
      overrides.push(`  soundPack: '${input.soundPack}',`)
    }
    if (input.tints) {
      const baseTints = input.defaultTints ?? DEFAULT_THEME_TINTS
      const tintLines: string[] = []
      for (const region of THEME_TINT_REGIONS) {
        const candidate = input.tints[region]
        if (candidate !== undefined && !tintsEqual(candidate, baseTints[region])) {
          tintLines.push(`    ${region}: ${formatTintLiteral(candidate)},`)
        }
      }
      if (tintLines.length > 0) {
        overrides.push(`  tints: {`, ...tintLines, `  },`)
      }
    }
    const iconHeader = icons ? [
      `// Use this pack at the app root in main.tsx.`,
      `// import { ICONS } from './look'`,
      `// import { IconProvider } from '@acaprino/sigrid'`,
      `// <IconProvider pack={ICONS}><App /></IconProvider>`,
      `export { ${icons.symbol} as ICONS } from '${icons.entry}'`,
    ] : []
    if (overrides.length === 0) {
      return [
        `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
        ...(iconHeader.length > 0 ? [``, ...iconHeader] : []),
        ``,
        `applyKeptScheme({ theme: '${input.themePreset}', storageKey: 'app.scheme' })`,
      ].join('\n')
    }
    return [
      `import { extendTheme } from '@acaprino/sigrid'`,
      `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
      ...(iconHeader.length > 0 ? [``, ...iconHeader] : []),
      ``,
      `export const THEME = extendTheme('${input.themePreset}', {`,
      `  id: 'my-app',`,
      `  label: 'My app',`,
      ...overrides,
      `})`,
      ``,
      `applyKeptScheme({ theme: THEME, storageKey: 'app.scheme' })`,
    ].join('\n')
  }

  const standaloneToneLit = formatToneLiteral(input.tone, null)
  const standaloneToneProp = standaloneToneLit
    ? standaloneToneLit.startsWith("'")
      ? `, tone: presetTone(${standaloneToneLit})`
      : `, tone: ${standaloneToneLit}`
    : ''
  const needsPresetTone = standaloneToneLit?.startsWith("'") ?? false

  if (input.palette && isPalettePresetId(input.palette)) {
    const presetHarmony = PRESET_META.get(input.palette)?.harmony ?? DEFAULT_COLOR_HARMONY
    const palOverrides: string[] = []
    if (input.harmony !== presetHarmony) palOverrides.push(`harmony: '${input.harmony}'`)
    if (input.spot === null) palOverrides.push(`spot: null`)
    else if (typeof input.spot === 'string') palOverrides.push(`spot: '${input.spot}'`)
    if (input.glass === false) palOverrides.push(`material: 'solid'`)
    const overrideArg = palOverrides.length > 0 ? `, { ${palOverrides.join(', ')} }` : ''
    return [
      `import { ${needsPresetTone ? 'paletteDef, presetTone' : 'paletteDef'} } from '@acaprino/sigrid'`,
      `import { applyKeptScheme } from '@acaprino/sigrid/assemblies'`,
      ``,
      `export const PALETTE = paletteDef('${input.palette}'${overrideArg})`,
      `applyKeptScheme({ theme: PALETTE${standaloneToneProp}, storageKey: 'app.scheme' })`,
    ].join('\n')
  }

  const opts: string[] = [
    `  id: 'my-app',`,
    `  label: 'My app',`,
    `  color: '${input.color}',`,
  ]
  if (input.harmony !== DEFAULT_COLOR_HARMONY) opts.push(`  harmony: '${input.harmony}',`)
  if (input.spot === null) opts.push(`  spot: null,`)
  else if (typeof input.spot === 'string') opts.push(`  spot: '${input.spot}',`)
  if (input.glass === false) opts.push(`  material: 'solid',`)
  if (input.shape && input.shape !== DEFAULT_SHAPE) opts.push(`  shape: '${input.shape}',`)
  const density = input.density ?? 'normal'
  const imports = [
    ...(density !== 'normal' ? ['applyDensity'] : []),
    'applyTheme',
    'colorPalette',
    ...(needsPresetTone ? ['presetTone'] : []),
  ]
  const lines = [
    `import { ${imports.join(', ')} } from '@acaprino/sigrid'`,
    ``,
    `const palette = colorPalette({`,
    ...opts,
    `})`,
    ``,
    `applyTheme(document.documentElement, { theme: palette, scheme: 'light'${standaloneToneProp} })`,
  ]
  if (density !== 'normal') {
    lines.push(`applyDensity(document.documentElement, '${density}')`)
  }
  return lines.join('\n')
}
export { colorPalette }
