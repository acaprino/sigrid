// Generic complete themes built exclusively from Sigrid's base engine.
// Every theme bundles base-engine dials with zero custom CSS and zero component branches:
//   1. Look & physics: base-engine dials (`colorPalette` options: surfaces, elevation, room, typeScale, chrome, charts, corners, controls, keys, tabs, statusStrip, attention).
//   2. Palette & harmony: default brand seed (`color`), wheel harmony, spot, sidebar style and curated palette seeds (`palettes`).
//   3. Typography, density, icons, sounds & motion.
// The window around an app (title bar, where the places stand, the foot) is the app's own: a `FrameDef` it gives
// `ThemeShell`, never part of a theme.
// Any app can pick a built-in theme, override its palette with `extendTheme`, or author a brand-new generic theme with `defineTheme`.
import { profileTone, type ProfileId } from './profiles'
import type { IconPackId } from './frame'
import { colorPalette, isPalettePresetId, palettePresetById, type ColorPalettePick, type PalettePreset, type PalettePresetId } from './color-palette'
import { applyDensity, DEFAULT_DENSITY, densityById, densityWith, isDensityId, type DensityDef, type DensityId } from './density'
import { syncThemeActionDisplay } from './internal/action-display'
import { warnDevOnce } from './internal/dev-warn'
import { applyIconSettings, readIconSettings, type IconSettings } from './internal/icon-pack'
import { applyMotionFeel, DEFAULT_MOTION_FEEL, type MotionFeel } from './internal/motion'
import { INTERACTION_SOUND_PACKS, type InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { InteractionSoundMap } from './internal/interaction-sound'
import { applyThemeRegionTints, DEFAULT_THEME_TINTS, type ThemeRegionTints } from './internal/tint'
import { DEFAULT_FONT, DEFAULT_ROW_ACTIONS, DEFAULT_SUMMARY_WHEN, type ColorHarmony, type FontId, type SidebarKind, type Surfaces, type ThemeDef } from './theme-catalog'
import { TONE_PRESETS, isAccentColor, presetTone, themeTone, tonePresetOf, type OwnTheme, type ThemeScheme, type ThemeTone, type TonePreset } from './theme-engine'
import { applyDisplayType, type DisplayType, applyFont, applyHeadingFont, applyNumericFont, applyTheme, type HeadingWeight } from './themes'

/** The built-in complete generic themes offered by Sigrid. */
export const THEME_PRESET_IDS = ['dreamdiver', 'neotokyo', 'margin', 'kinetic', 'ashfall', 'meridian', 'brera', 'andante', 'velina', 'lume', 'office-pro'] as const
export type ThemePresetId = (typeof THEME_PRESET_IDS)[number]
type PresetIdInput = ThemePresetId | 'corallo'

/** A curated seed colour bundled with a theme and compiled by the OKLCH colour engine (`themePalettes`). */
export interface ThemePalettePreset {
  readonly id: string
  readonly label: string
  readonly color: string
}

/**
 * Pure base-engine look-and-feel recipe passed straight to `colorPalette`. Every field is a public dial of Sigrid's
 * base theme engine (`ColorPalettePick`). `ownAccent` optionally tunes light/dark accent & fill when using the
 * theme's default seed colour while letting any custom app seed be computed freely by the engine.
 */
export interface ThemeLook extends Omit<ColorPalettePick, 'id' | 'label' | 'color'> {
  readonly ownAccent?: {
    readonly light?: Pick<Surfaces, 'accent' | 'fill'> | undefined
    readonly dark?: Pick<Surfaces, 'accent' | 'fill'> | undefined
  } | undefined
}

/** One complete generic Sigrid theme: base-engine look dials, typography, density, icons, sounds, motion and palette seeds. */
export interface ThemePreset {
  readonly id: string
  readonly label: string
  /** What it is for, in a line: shown beside the choice. */
  readonly description: string
  /** Default brand seed colour (`#rrggbb`) used when an app does not supply its own brand colour. */
  readonly color: string
  /** Base-engine look-and-feel dials forwarded verbatim to `colorPalette`. */
  readonly look: ThemeLook
  /** Curated palette seeds suited to this theme, each compiled by `themeSpec` / `colorPalette`. */
  readonly palettes: readonly ThemePalettePreset[]
  /** Default colour vividness tone (`calm`, `balanced`, `vivid`) and starting sensory profile. */
  readonly tone: TonePreset
  /** Optional continuous `{ saturation, grade }` tone override layered on top of the theme. */
  readonly customTone?: ThemeTone | null | undefined
  /** The measures of controls and rows (`applyDensity`). */
  readonly density: DensityDef
  /** The interface font, and the titles', figures' and code's where they have another. */
  readonly font: FontId
  readonly heading: { readonly font: FontId; readonly weight: HeadingWeight; readonly displayOnly?: boolean; readonly stretch?: string } | null
  readonly numeric: { readonly font: FontId; readonly displayOnly?: boolean; readonly stretch?: string } | null
  readonly display?: DisplayType | undefined
  readonly monoFont: FontId | null
  /** The icon pack for `<IconProvider pack={…}>`, by its id (core imports no optional pack). */
  readonly iconPack: IconPackId
  /** Optional shared icon rendering parameters (`strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone`). */
  readonly iconSettings?: IconSettings | undefined
  /** The sound pack for `<InteractionSound pack={…}>` and `<SoundSettings pack={…}>`; `null`, the toolkit's own sounds. */
  readonly soundPack: InteractionSoundPackId | null
  /** The curve, pace and default motion of figures. The app and system decide whether motion is enabled. */
  readonly motion: MotionFeel
  /** Predefined regional tonalities (`sidebar`, `titleBar`, `menu`, `toolbar`, `statusBar`, `card`) bound to the active Palette & Harmony. */
  readonly tints?: Partial<ThemeRegionTints> | undefined
}

/** Partial overrides accepted by `extendTheme` to customize a built-in or custom theme without cloning its boilerplate. */
export interface ThemePresetOverride {
  readonly id?: string | undefined
  readonly label?: string | undefined
  readonly description?: string | undefined
  /** Optional global Sigrid colour palette preset (`PALETTE_PRESETS`), applied before explicit `color`/`harmony`/`sidebar`/`ground`/`spot` overrides. */
  readonly palette?: PalettePresetId | PalettePreset | undefined
  readonly color?: string | undefined
  readonly spot?: string | null | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly sidebar?: SidebarKind | undefined
  readonly ground?: string | null | undefined
  readonly look?: Partial<ThemeLook> | undefined
  readonly palettes?: readonly ThemePalettePreset[] | undefined
  readonly tone?: TonePreset | ThemeTone | null | undefined
  readonly profile?: ProfileId | undefined
  readonly density?: DensityId | DensityDef | undefined
  readonly font?: FontId | undefined
  readonly heading?: { readonly font: FontId; readonly weight: HeadingWeight; readonly displayOnly?: boolean; readonly stretch?: string } | null | undefined
  readonly numeric?: { readonly font: FontId; readonly displayOnly?: boolean; readonly stretch?: string } | null | undefined
  readonly display?: DisplayType | undefined
  readonly monoFont?: FontId | null | undefined
  readonly iconPack?: IconPackId | undefined
  readonly iconSettings?: IconSettings | null | undefined
  readonly soundPack?: InteractionSoundPackId | null | undefined
  readonly motion?: Partial<MotionFeel> | undefined
  /** Regional chromatic tonalities (`sidebar`, `titleBar`, `menu`, `toolbar`, `statusBar`, `card`) derived strictly from the active Palette & Harmony. */
  readonly tints?: Partial<ThemeRegionTints> | undefined
}

export const DREAMDIVER_THEME: ThemePreset = {
  id: 'dreamdiver',
  label: 'Dreamdiver',
  description: 'Native desktop suite: slate ground, bold tabs, compact density, boxed keys',
  // design-check-ignore-next-line color-value: default seed colour for the Dreamdiver theme
  color: '#006398',
  look: {
    accentAt: 'scheme',
    // design-check-ignore-next-line color-value: slate ground hue for the Dreamdiver theme
    ground: '#1a202c',
    harmony: 'complementary',
    material: 'solid',
    shape: 'soft',
    radii: { sm: 4, md: 6, lg: 10, xl: 10, chip: 4 },
    controls: 'divider',
    keys: 'boxed',
    tabs: 'bold',
    statusStrip: 'tall',
    room: 'snug',
    surfaces: {
      // design-check-ignore-next-line color-value: slate light surface ladder for Dreamdiver, so the sheet reads on its window ground
      light: { paper: '#f3f5f7', sidebar: '#e4e8ed', raised: '#ffffff', line: '#d1d6de', ink: '#131823', mute: '#535f70' },
      // design-check-ignore-next-line color-value: slate depth behind the raised work surface at night
      dark: { paper: '#121923', sidebar: '#0d131c', raised: '#1e2836', overlay: '#232e3e', popover: '#283445', line: '#354153', ink: '#f0f4fb', mute: '#a3b2c7' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Dreamdiver cobalt palette seed
    { id: 'cobalt', label: 'Abyss Blue', color: '#006398' },
    // design-check-ignore-next-line color-value: Dreamdiver amber palette seed
    { id: 'amber', label: 'Smoked Amber', color: '#844c00' },
    // design-check-ignore-next-line color-value: Dreamdiver emerald palette seed
    { id: 'emerald', label: 'Deep Jade', color: '#00714f' },
    // design-check-ignore-next-line color-value: Dreamdiver rose palette seed
    { id: 'rose', label: 'Dusk Rose', color: '#90355e' },
    // design-check-ignore-next-line color-value: Dreamdiver violet palette seed
    { id: 'violet', label: 'Haze Violet', color: '#674698' },
  ],
  tone: 'balanced',
  density: densityById('compact'),
  font: 'system',
  heading: { font: 'system', weight: 600 },
  numeric: null,
  monoFont: null,
  iconPack: 'dreamdiver',
  soundPack: 'precision',
  motion: { ease: 'fluent', pace: 0.9, figures: 'fast' },
  tints: {
    sidebar: 'classic',
    titleBar: 'classic',
    menu: { role: 'primary', shade: 'soft', grade: -6, saturation: 55 },
    toolbar: 'classic',
    statusBar: { role: 'surface', shade: 'soft', grade: -6, saturation: 55 },
    card: 'classic',
  },
}

export const NEOTOKYO_THEME: ThemePreset = {
  id: 'neotokyo',
  label: 'Neo-Tokyo',
  description: 'Industrial HUD: obsidian/ice-titanium surfaces, 45° chamfers, Chakra Petch + IBM Plex Sans + JetBrains Mono',
  // design-check-ignore-next-line color-value: default seed colour for the Neo-Tokyo theme
  color: '#00b4e6',
  look: {
    harmony: 'complementary',
    sidebar: 'tenue',
    ground: 'neutral',
    material: 'solid',
    controls: 'divider',
    keys: 'boxed',
    radii: { sm: 0, md: 2, lg: 2, xl: 2, button: 2, chip: 2 },
    elevation: 'anodized',
    room: 'snug',
    typeScale: 'telemetry',
    chrome: 'instrument',
    attention: 'laser',
    surfaces: {
      // design-check-ignore-next-line color-value: clinical ice-titanium light surface ladder for Neo-Tokyo
      light: { paper: '#f1f4f6', sidebar: '#e7ecf0', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#c9d2db', input: '#7b93ad', ink: '#0d1622', mute: '#495d75' },
      // design-check-ignore-next-line color-value: abyssal blue-obsidian dark surface ladder for Neo-Tokyo
      dark: { paper: '#090e18', sidebar: '#05080f', raised: '#0e1625', overlay: '#121c2f', popover: '#162238', line: '#1d3048', input: '#324e70', ink: '#edf4fc', mute: '#859cb7' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Neo-Tokyo electric cyan palette seed
    { id: 'cyber', label: 'Electric Cyan', color: '#00b4e6' },
    // design-check-ignore-next-line color-value: Neo-Tokyo ghost blue palette seed
    { id: 'ghost', label: 'Ghost Blue', color: '#427fd8' },
    // design-check-ignore-next-line color-value: Neo-Tokyo solar amber palette seed
    { id: 'amber', label: 'Solar Amber', color: '#cf8020' },
    // design-check-ignore-next-line color-value: Neo-Tokyo phosphor green palette seed
    { id: 'phosphor', label: 'Neon Jade', color: '#2eaa79' },
    // design-check-ignore-next-line color-value: Neo-Tokyo signal red palette seed
    { id: 'signal', label: 'Signal Red', color: '#cc3336' },
  ],
  tone: 'vivid',
  density: densityById('compact'),
  font: 'plex',
  heading: { font: 'chakra', weight: 600 },
  numeric: { font: 'mono' },
  monoFont: 'mono',
  iconPack: 'coolicons',
  soundPack: 'telemetry',
  motion: { ease: 'ease-out', pace: 0.75, figures: 'fast' },
  tints: {
    sidebar: { role: 'primary', shade: 'soft', grade: -12, saturation: 45 },
    titleBar: 'classic',
    menu: { role: 'primary', shade: 'soft', grade: -8, saturation: 45 },
    toolbar: 'classic',
    statusBar: 'classic',
    card: 'classic',
  },
}

export const MARGIN_THEME: ThemePreset = {
  id: 'margin',
  label: 'Margin',
  description: 'High-density workstation: square flat panes, 22px rows, monospaced figures',
  // design-check-ignore-next-line color-value: default seed colour for the Margin theme
  color: '#b86a00',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    material: 'solid',
    shape: 'square',
    controls: 'strong',
    keys: 'boxed',
    elevation: 'flat',
    room: 'tight',
    typeScale: 'dense',
    surfaces: {
      // design-check-ignore-next-line color-value: warm paper light surface ladder for Margin
      light: { paper: '#fdfcf9', sidebar: '#f1eee9', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d6d1c9', ink: '#1f1e19', mute: '#5f5b4e' },
      // design-check-ignore-next-line color-value: terminal black dark surface ladder for Margin
      dark: { paper: '#0b0a08', sidebar: '#000000', raised: '#131210', overlay: '#181714', popover: '#1e1d1a', line: '#2e2c28', ink: '#f3f0e8', mute: '#a39d8f' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Margin terminal amber palette seed
    { id: 'amber', label: 'Terminal Amber', color: '#b86a00' },
    // design-check-ignore-next-line color-value: Margin cobalt palette seed
    { id: 'cobalt', label: 'Ion Blue', color: '#0b62c4' },
    // design-check-ignore-next-line color-value: Margin phosphor green palette seed
    { id: 'green', label: 'Phosphor Green', color: '#1f7a4d' },
    // design-check-ignore-next-line color-value: Margin violet palette seed
    { id: 'violet', label: 'Flux Violet', color: '#6a4bc4' },
  ],
  tone: 'balanced',
  density: densityWith('compact', { control: { md: 26, sm: 24, xs: 22 }, pad: { md: 8, sm: 6, xs: 4 }, row: { height: 22, pad: 2 } }),
  font: 'plex',
  heading: null,
  numeric: { font: 'plex-mono' },
  monoFont: 'plex-mono',
  iconPack: 'carbon',
  soundPack: 'mechanical',
  motion: { ease: 'ease-out', pace: 0.7, figures: 'still' },
  tints: {
    sidebar: 'classic',
    titleBar: { role: 'surface', shade: 'soft', grade: -6, saturation: 45 },
    menu: 'classic',
    toolbar: 'classic',
    statusBar: { role: 'surface', shade: 'soft', grade: -8, saturation: 45 },
    card: 'classic',
  },
}

// A shared colour keeps its global name and the theme's existing local id. The theme sets its own harmony.
function paletteSeed(id: string, palette: PalettePresetId): ThemePalettePreset {
  const { label, color } = palettePresetById(palette)
  return { id, label, color }
}

const nitro = paletteSeed('nitro', 'nitro-orange')
const teal = paletteSeed('teal', 'sigrid-teal')

export const KINETIC_THEME: ThemePreset = {
  id: 'kinetic',
  label: 'Kinetic',
  description: 'Tactile mobile theme for sport, activity and nutrition with Nitro Orange and graphite controls',
  color: nitro.color,
  look: {
    primaryFill: palettePresetById('nitro-orange').primaryFill,
    material: 'solid',
    selection: 'neutral',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 8, md: 11, lg: 18, xl: 18, button: 11, chip: 9999 },
    elevation: 'soft',
    room: 'compact',
    typeScale: 'expressive',
    chrome: 'tactile',
    charts: 'minimal',
    surfaces: {
      // design-check-ignore-next-line color-value: cool near-white light surface ladder with crisp 1.33:1/1.45:1 hairlines for Kinetic
      light: { paper: '#f4f5f7', sidebar: '#e9ecef', raised: '#ffffff', line: '#d2d7de', ink: '#212529', mute: '#555c63', input: '#adb1b7' },
      // design-check-ignore-next-line color-value: charcoal dark surface ladder for Kinetic
      dark: { paper: '#161719', sidebar: '#111214', raised: '#212224', overlay: '#262729', popover: '#2b2d30', line: '#3a3d42', ink: '#f1f3f5', mute: '#b3b8be', input: '#777c83' },
    },
    ownAccent: {
      light: { accent: nitro.color, fill: nitro.color },
      dark: { accent: nitro.color, fill: nitro.color },
    },
  },
  palettes: [
    nitro,
    // design-check-ignore-next-line color-value: Kinetic ocean blue palette seed
    { id: 'ocean', label: 'Surf Blue', color: '#1479b0' },
    // design-check-ignore-next-line color-value: Kinetic emerald palette seed
    { id: 'emerald', label: 'Sprint Green', color: '#158353' },
    // design-check-ignore-next-line color-value: Kinetic berry violet palette seed
    { id: 'berry', label: 'Ultra Violet', color: '#7c44c3' },
    teal,
  ],
  tone: 'balanced',
  density: densityWith('large', { control: { md: 44, sm: 36, xs: 28 }, row: { height: 52, pad: 14 } }),
  font: 'nunito',
  heading: null,
  numeric: { font: 'figtree' },
  monoFont: null,
  iconPack: 'phosphor',
  soundPack: 'chrono',
  motion: { ease: 'ease-out', pace: 1, figures: 'normal' },
  tints: {
    sidebar: { role: 'surface', shade: 'lighter', grade: 18, saturation: 45 },
    titleBar: 'classic',
    menu: 'classic',
    toolbar: 'classic',
    statusBar: 'classic',
    card: 'classic',
  },
}

export const ASHFALL_THEME: ThemePreset = {
  id: 'ashfall',
  label: 'Ashfall',
  description: 'Crisp native workspace: white/charcoal canvas, defined cool-gray sidebar & 1px hairlines, 6/8/10px corners, system type',
  // design-check-ignore-next-line color-value: default seed colour for the Ashfall theme
  color: '#3b6ef5',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    ground: 'neutral',
    material: 'solid',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 6, md: 8, lg: 10, xl: 12, button: 8, chip: 6 },
    elevation: 'hairline',
    room: 'airy',
    typeScale: 'editorial',
    textSmoothing: 'grayscale',
    chrome: 'quiet',
    navCounts: 'plain',
    rowActions: 'contextual',
    surfaces: {
      // design-check-ignore-next-line color-value: crisp white light surface ladder with defined sidebar and 1.43:1 hairline for Ashfall
      light: { paper: '#ffffff', sidebar: '#eef1f5', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d4d8df', ink: '#18191c', mute: '#595f6b' },
      // design-check-ignore-next-line color-value: crisp charcoal dark surface ladder with monotonic pane depth and 1.49:1 hairline for Ashfall
      dark: { paper: '#131518', sidebar: '#0b0c0f', raised: '#1a1d22', overlay: '#1f2228', popover: '#252930', line: '#31353e', ink: '#f4f5f7', mute: '#b1b7c2' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Ashfall cobalt palette seed
    { id: 'blue', label: 'Atlas Blue', color: '#3b6ef5' },
    // design-check-ignore-next-line color-value: Ashfall emerald palette seed
    { id: 'emerald', label: 'Fern Green', color: '#227c45' },
    // design-check-ignore-next-line color-value: Ashfall indigo palette seed
    { id: 'indigo', label: 'Ink Indigo', color: '#4a4cba' },
    teal,
    // design-check-ignore-next-line color-value: Ashfall obsidian palette seed
    { id: 'obsidian', label: 'Onyx Black', color: '#18181b' },
  ],
  tone: 'balanced',
  density: densityById(DEFAULT_DENSITY),
  font: 'system',
  heading: { font: 'system', weight: 600 },
  numeric: null,
  monoFont: null,
  iconPack: 'lucide',
  soundPack: 'felt',
  motion: { ease: 'ease-out', pace: 1.05, figures: 'faster' },
  tints: {
    sidebar: 'classic',
    titleBar: 'classic',
    menu: 'classic',
    toolbar: 'classic',
    statusBar: 'classic',
    card: 'classic',
  },
}

export const MERIDIAN_THEME: ThemePreset = {
  id: 'meridian',
  label: 'Meridian',
  description: 'Cool work surfaces, blue selection, compact tools, OS-hinted body with one-weight Swiss Geist titles and Geist Mono readings',
  // design-check-ignore-next-line color-value: Meridian's default signal blue
  color: '#086bff',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    ground: 'neutral',
    material: 'solid',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 5, md: 8, lg: 12, xl: 14, button: 9, chip: 9999 },
    elevation: 'soft',
    room: 'compact',
    typeScale: 'swiss',
    charts: 'minimal',
    navMark: 'edge',
    navCounts: 'plain',
    summaryWhen: 'closed',
    surfaces: {
      // design-check-ignore-next-line color-value: Meridian's cool porcelain panels and white work surfaces with crisp 1.41:1 hairlines
      light: { paper: '#fafbfd', sidebar: '#eaeef4', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#cfd6e0', ink: '#141c2b', mute: '#556072' },
      // design-check-ignore-next-line color-value: Meridian's graphite panels with cool, high-contrast type and 1.45:1 raised hairlines
      dark: { paper: '#161a21', sidebar: '#10141b', raised: '#20252e', overlay: '#252b35', popover: '#2a313c', line: '#373f4d', ink: '#f5f8ff', mute: '#b2bdd0' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Meridian blue palette seed
    { id: 'signal', label: 'Signal Blue', color: '#086bff' },
    // design-check-ignore-next-line color-value: Meridian green palette seed
    { id: 'lagoon', label: 'Reef Teal', color: '#007f82' },
    // design-check-ignore-next-line color-value: Meridian indigo palette seed
    { id: 'iris', label: 'Iris Violet', color: '#664ee8' },
    // design-check-ignore-next-line color-value: Meridian ochre palette seed
    { id: 'dune', label: 'Dune Ochre', color: '#aa6014' },
  ],
  tone: 'balanced',
  density: densityById('normal'),
  font: 'system',
  heading: { font: 'geist', weight: 400 },
  numeric: { font: 'geist-mono' },
  monoFont: 'geist-mono',
  iconPack: 'remix',
  soundPack: 'precision',
  motion: { ease: 'fluent', pace: 0.85, figures: 'faster' },
}

export const BRERA_THEME: ThemePreset = {
  id: 'brera',
  label: 'Brera',
  description: 'Boardroom report console: navy title bar, ivory paper, ruled cards, hinted IBM Plex Sans UI with Source Serif 4 titles and figures',
  // design-check-ignore-next-line color-value: default seed colour for the Brera theme
  color: '#17386b',
  look: {
    harmony: 'complementary',
    sidebar: 'piena',
    material: 'solid',
    controls: 'strong',
    keys: 'plain',
    tabs: 'bold',
    radii: { sm: 2, md: 3, lg: 4, xl: 6, button: 3, chip: 2 },
    elevation: 'flat',
    typeScale: 'editorial',
    room: 'airy',
    chrome: 'quiet',
    surfaces: {
      // design-check-ignore-next-line color-value: ivory paper light surface ladder for Brera, the page of a printed report with crisp 1.50:1 rules
      light: { paper: '#f6f2ea', sidebar: '#ece6da', raised: '#fffdf8', overlay: '#fffdf8', popover: '#fffdf8', line: '#d1c7b4', ink: '#161b26', mute: '#59564e' },
      // design-check-ignore-next-line color-value: deep navy dark surface ladder with ivory ink and 1.49:1 raised rules for Brera
      dark: { paper: '#0c111a', sidebar: '#080b12', raised: '#141925', overlay: '#191f2c', popover: '#1e2533', line: '#2f3848', ink: '#f2ede2', mute: '#aeb4c1' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Brera navy palette seed
    { id: 'navy', label: 'Midnight Navy', color: '#17386b' },
    // design-check-ignore-next-line color-value: Brera forest green palette seed
    { id: 'forest', label: 'Pine Green', color: '#1d5b45' },
    // design-check-ignore-next-line color-value: Brera bordeaux palette seed
    { id: 'bordeaux', label: 'Opera Wine', color: '#7c2740' },
    // design-check-ignore-next-line color-value: Brera graphite palette seed
    { id: 'graphite', label: 'Steel Grey', color: '#39424f' },
    // design-check-ignore-next-line color-value: Brera aubergine palette seed
    { id: 'aubergine', label: 'Regal Plum', color: '#53356f' },
  ],
  tone: 'balanced',
  density: densityById(DEFAULT_DENSITY),
  font: 'plex',
  heading: { font: 'serif', weight: 600 },
  numeric: { font: 'serif', displayOnly: true },
  monoFont: null,
  iconPack: 'tabler',
  soundPack: 'editorial',
  motion: { ease: 'ease-in-out', pace: 0.95, figures: 'normal' },
  tints: {
    sidebar: 'classic',
    titleBar: { role: 'primary', shade: 'darker' },
    menu: 'classic',
    toolbar: 'classic',
    statusBar: { role: 'primary', shade: 'darker' },
    card: 'classic',
  },
}

// Adapted from Todoist's Product Libraries colours and radii. A new brand replaces the preset's action colours.
export const ANDANTE_THEME: ThemePreset = {
  id: 'andante',
  label: 'Andante',
  description: 'A steady pace for everyday work, with a near-white sidebar, fine dividers, round checkboxes and native system type',
  // design-check-ignore-next-line color-value: Andante brand seed
  color: '#dc4c3e',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    material: 'solid',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 4, md: 6, lg: 10, xl: 12, button: 6, chip: 8, checkbox: 9999 },
    elevation: 'flat',
    charts: 'minimal',
    textSmoothing: 'grayscale',
    surfaces: {
      // design-check-ignore-next-line color-value: near-white navigation, white paper and a fine neutral divider (1.35:1)
      light: { paper: '#ffffff', sidebar: '#fafbfd', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#dcdde4', input: '#b6bac4', ink: '#202020', mute: '#5d606b' },
      // design-check-ignore-next-line color-value: charcoal page with raised graphite panels
      dark: { paper: '#1f1f1f', sidebar: '#262626', raised: '#282828', overlay: '#333333', popover: '#3d3d3d', line: '#3d3d3d', input: '#4a4a4a', ink: '#ffffff', mute: '#cccccc' },
    },
    ownAccent: {
      // design-check-ignore-next-line color-value: default text accent and primary action in light mode
      light: { accent: '#d33322', fill: '#d33322' },
      // design-check-ignore-next-line color-value: lighter text accent on graphite and deeper primary action
      dark: { accent: '#e26a60', fill: '#d04348' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Andante red seed
    { id: 'red', label: 'Lava Red', color: '#dc4c3e' },
    // design-check-ignore-next-line color-value: Andante blueberry seed
    { id: 'blueberry', label: 'Capri Blue', color: '#297abc' },
    // design-check-ignore-next-line color-value: Andante kale seed
    { id: 'kale', label: 'Wild Olive', color: '#4c7a45' },
    // design-check-ignore-next-line color-value: Andante lavender seed
    { id: 'lavender', label: 'Dusk Lilac', color: '#766bbd' },
    // design-check-ignore-next-line color-value: Andante gold seed
    { id: 'gold', label: 'Lido Gold', color: '#997800' },
    // design-check-ignore-next-line color-value: Andante moonstone seed
    { id: 'moonstone', label: 'Lunar Slate', color: '#39485e' },
    // design-check-ignore-next-line color-value: Andante raspberry seed
    { id: 'raspberry', label: 'Berry Rose', color: '#c5496c' },
    // design-check-ignore-next-line color-value: Andante tangerine seed
    { id: 'tangerine', label: 'Spritz Orange', color: '#d68400' },
  ],
  tone: 'balanced',
  density: densityById('normal'),
  font: 'system',
  heading: null,
  numeric: null,
  monoFont: null,
  iconPack: 'tabler',
  soundPack: 'felt',
  motion: { ease: 'ease-out', pace: 0.9, figures: 'fast' },
}

export const VELINA_THEME: ThemePreset = {
  id: 'velina',
  label: 'Velina',
  description: 'Warm paper, white work surfaces, hinted IBM Plex Sans UI with light Instrument Sans titles and IBM Plex Mono figures',
  // design-check-ignore-next-line color-value: Velina's malachite action colour
  color: '#006b56',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    material: 'solid',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 4, md: 8, lg: 12, xl: 16, button: 8, chip: 4 },
    elevation: 'hairline',
    room: 'airy',
    typeScale: 'swiss',
    chrome: 'quiet',
    charts: 'minimal',
    navCounts: 'plain',
    surfaces: {
      // design-check-ignore-next-line color-value: warm paper separates the white working surfaces with 1.43:1 warm hairlines
      light: { paper: '#f6f5f0', sidebar: '#eae9e0', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d0cfc6', ink: '#1c201c', mute: '#595c55' },
      // design-check-ignore-next-line color-value: warm graphite surfaces retain the same order in the dark
      dark: { paper: '#181917', sidebar: '#121311', raised: '#232421', overlay: '#2a2b28', popover: '#31322f', line: '#3e3f3b', ink: '#f5f4ec', mute: '#b5b9ad' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Velina malachite seed
    { id: 'malachite', label: 'Malachite', color: '#006b56' },
    // design-check-ignore-next-line color-value: Velina deep blue seed
    { id: 'lapis', label: 'Lapis', color: '#304bc2' },
    // design-check-ignore-next-line color-value: Velina burnt orange seed
    { id: 'sienna', label: 'Burnt Sienna', color: '#a53b19' },
    // design-check-ignore-next-line color-value: Velina deep rose seed
    { id: 'madder', label: 'Rose Madder', color: '#a02a53' },
  ],
  tone: 'balanced',
  density: densityById('normal'),
  font: 'plex',
  heading: { font: 'instrument', weight: 400 },
  numeric: { font: 'plex-mono' },
  monoFont: 'plex-mono',
  iconPack: 'lucide',
  soundPack: 'felt',
  motion: { ease: 'ease-out', pace: 1, figures: 'still' },
}

// The app owns the frame. Only the surfaces change depth here, independently of selection and tone.
export const LUME_THEME: ThemePreset = {
  id: 'lume',
  label: 'Lume',
  description: 'iOS-inspired grouped controls, system type and a blue accent on progressively lighter dark surfaces',
  // design-check-ignore-next-line color-value: Lume blue is a seed, with readable action and text colours derived by the engine
  color: '#007aff',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    material: 'solid',
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 8, md: 12, lg: 18, xl: 24, button: 9999, chip: 9999, checkbox: 9999 },
    elevation: 'hairline',
    room: 'compact',
    typeScale: 'expressive',
    chrome: 'tactile',
    charts: 'minimal',
    navCounts: 'plain',
    surfaces: {
      // design-check-ignore-next-line color-value: white groups and sheets on cool grey, with crisp 1.34:1/1.50:1 edges
      light: { sidebar: '#e6e6ec', paper: '#f2f2f7', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d2d2dc', ink: '#141416', mute: '#5b5b64' },
      // design-check-ignore-next-line color-value: black ground, near-black page, then increasingly light groups, sheets and menus
      dark: { sidebar: '#000000', paper: '#0c0c0e', raised: '#1c1c1e', overlay: '#262629', popover: '#303034', line: '#343438', ink: '#f7f7fa', mute: '#b3b3bd' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Lume blue
    { id: 'azure', label: 'Azure', color: '#007aff' },
    // design-check-ignore-next-line color-value: Lume indigo
    { id: 'indigo', label: 'Indigo', color: '#5856d6' },
    // design-check-ignore-next-line color-value: Lume sea green
    { id: 'lagoon', label: 'Lagoon', color: '#00897e' },
    // design-check-ignore-next-line color-value: Lume raspberry
    { id: 'raspberry', label: 'Raspberry', color: '#cf315a' },
  ],
  tone: 'balanced',
  density: densityWith('large', { control: { md: 44 }, pad: { sm: 16 }, row: { height: 52 } }),
  font: 'system',
  heading: { font: 'system', weight: 700 },
  numeric: null,
  monoFont: null,
  iconPack: 'lucide',
  soundPack: 'felt',
  motion: { ease: 'ease-out', pace: 0.9, figures: 'still' },
}

/** A compact, low-chroma working surface for document tools and editors. */
export const OFFICE_PRO_THEME: ThemePreset = {
  id: 'office-pro',
  label: 'Office Pro',
  description: 'Compact desktop controls, pale neutral panes, fine dividers and one indigo action',
  // design-check-ignore-next-line color-value: Office Pro indigo seed, the engine derives the readable action and ink
  color: '#5c5ce6',
  look: {
    harmony: 'monochromatic',
    sidebar: 'tenue',
    material: 'solid',
    controls: 'divider',
    keys: 'boxed',
    radii: { sm: 4, md: 6, lg: 8, xl: 12, button: 7, chip: 5 },
    elevation: 'hairline',
    room: 'snug',
    typeScale: 'desktop',
    textSmoothing: 'grayscale',
    chrome: 'minimal',
    navMark: 'edge',
    navCounts: 'plain',
    rowActions: 'contextual',
    summaryWhen: 'closed',
    surfaces: {
      // design-check-ignore-next-line color-value: near-white navigation and a crisp edge against the working surface
      light: { sidebar: '#f7f7f9', paper: '#ffffff', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#dcdce4', ink: '#21212b', mute: '#646473' },
      // design-check-ignore-next-line color-value: dark steps keep the editor above the navigation and below overlays
      dark: { sidebar: '#15151b', paper: '#1b1b22', raised: '#22222b', overlay: '#292933', popover: '#30303b', line: '#3a3b47', ink: '#f4f4fa', mute: '#b2b3c2' },
    },
  },
  palettes: [
    // design-check-ignore-next-line color-value: Office Pro indigo
    { id: 'indigo', label: 'Iris', color: '#5c5ce6' },
    // design-check-ignore-next-line color-value: Office Pro ink blue
    { id: 'ink', label: 'Ink Blue', color: '#3368c6' },
    // design-check-ignore-next-line color-value: Office Pro pine
    { id: 'pine', label: 'Pine', color: '#007568' },
    // design-check-ignore-next-line color-value: Office Pro plum
    { id: 'plum', label: 'Plum', color: '#92548a' },
  ],
  tone: 'balanced',
  density: densityWith('compact', { row: { height: 28, pad: 6 } }),
  font: 'inter',
  heading: { font: 'inter', weight: 600 },
  numeric: null,
  monoFont: null,
  iconPack: 'omakase',
  soundPack: 'precision',
  motion: { ease: 'ease-out', pace: 0.9, figures: 'still' },
}

/** @deprecated Use ANDANTE_THEME. */
export const CORALLO_THEME = ANDANTE_THEME

/**
 * The built-in complete generic themes. Each is purely data composed from Sigrid's base-engine dials — any app can pick one, customize its palette with `extendTheme`, or author a new theme with
 * `defineTheme` without touching CSS or core components.
 */
export const THEME_PRESETS: readonly ThemePreset[] = [
  DREAMDIVER_THEME,
  NEOTOKYO_THEME,
  MARGIN_THEME,
  KINETIC_THEME,
  ASHFALL_THEME,
  MERIDIAN_THEME,
  BRERA_THEME,
  ANDANTE_THEME,
  VELINA_THEME,
  LUME_THEME,
  OFFICE_PRO_THEME,
]

/** True when `value` is one of Sigrid's built-in theme preset ids. */
export function isThemePresetId(value: unknown): value is ThemePresetId {
  return (THEME_PRESET_IDS as readonly unknown[]).includes(value)
}

/** Read saved choices without adding old names to the picker. */
export function readThemePresetId(value: unknown): ThemePresetId | null {
  if (value === 'corallo') return 'andante'
  return isThemePresetId(value) ? value : null
}

/** True when `value` is a full `ThemePreset` object (as opposed to a low-level `ThemeDef`). */
export function isThemePreset(value: unknown): value is ThemePreset {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const v = value as Record<string, unknown>
  const look = v['look']
  const density = v['density']
  return (
    typeof v['id'] === 'string' &&
    typeof v['color'] === 'string' &&
    typeof look === 'object' && look !== null && !Array.isArray(look) &&
    typeof density === 'object' && density !== null && !Array.isArray(density) && typeof (density as Record<string, unknown>)['control'] === 'object' && (density as Record<string, unknown>)['control'] !== null
  )
}

/** Looks up a built-in theme preset by id; an unknown id falls back to the first one. */
export function themePresetById(id: PresetIdInput): ThemePreset {
  const canonical = readThemePresetId(id)
  const found = THEME_PRESETS.find((t) => t.id === canonical)
  if (found) return found
  warnDevOnce(`preset:${String(id)}`, `[sigrid] Unknown theme preset "${String(id)}"; falling back to "${THEME_PRESETS[0]!.id}". Expected: ${THEME_PRESET_IDS.join(', ')}.`)
  return THEME_PRESETS[0]!
}

function resolvePreset(theme: ThemePreset | PresetIdInput): ThemePreset {
  return typeof theme === 'string' ? themePresetById(theme) : theme
}

/** Identity helper for authoring a custom generic Sigrid theme with full type inference. */
export function defineTheme(preset: ThemePreset): ThemePreset {
  return preset
}

function resolvePaletteOverride(palette: PalettePresetId | PalettePreset | undefined, caller: string): PalettePreset | undefined {
  if (palette === undefined) return undefined
  if (typeof palette === 'string') {
    if (isPalettePresetId(palette)) return palettePresetById(palette)
    warnDevOnce(`${caller}:palette:${palette}`, `[sigrid] Unknown palette preset "${palette}" in ${caller}; ignoring palette override.`)
    return undefined
  }
  return palette
}

/** Derives a customized `ThemePreset` from a built-in id or existing `ThemePreset` (for example swapping only the brand colour or global palette). */
export function extendTheme(base: ThemePreset | PresetIdInput, overrides: ThemePresetOverride): ThemePreset {
  const source = resolvePreset(base)
  const pal = resolvePaletteOverride(overrides.palette, 'extendTheme')
  let density = source.density
  if (overrides.density !== undefined) {
    if (typeof overrides.density === 'string') {
      if (isDensityId(overrides.density)) {
        density = densityById(overrides.density)
      } else {
        warnDevOnce(`extend:density:${overrides.density}`, `[sigrid] Unknown density "${overrides.density}" in extendTheme; keeping "${source.density.id}".`)
      }
    } else {
      density = overrides.density
    }
  }
  let nextColor = pal ? pal.color.toLowerCase() : source.color
  if (overrides.color !== undefined) {
    if (isAccentColor(overrides.color)) {
      nextColor = overrides.color.toLowerCase()
    } else {
      warnDevOnce(`extend:color:${overrides.color}`, `[sigrid] Invalid color "${overrides.color}" in extendTheme; expected #rrggbb. Keeping "${nextColor}".`)
    }
  }
  const effectiveHarmony = overrides.harmony ?? pal?.harmony
  const harmonyChanged = effectiveHarmony !== undefined && effectiveHarmony !== source.look.harmony
  const effectiveSidebar = overrides.sidebar
  const effectiveGround = overrides.ground !== undefined ? overrides.ground : pal?.ground
  const colorChanged = nextColor !== source.color || Boolean(pal)
  const groundChanged = effectiveGround !== undefined
  const { ownAccent: sourceOwnAccent, primaryFill: sourceFill, surfaces: sourceSurfaces, spot: sourceSpot, ...restSourceLook } = source.look
  const primaryFill = pal && nextColor === pal.color.toLowerCase() ? pal.primaryFill : !colorChanged ? sourceFill : undefined
  const inheritedSpot = harmonyChanged && sourceSpot === null ? undefined : sourceSpot
  const effectiveSpot = overrides.spot !== undefined ? overrides.spot : (pal?.spot !== undefined ? pal.spot : inheritedSpot)
  const look: ThemeLook = {
    ...restSourceLook,
    // Drop preset-pinned accent overrides when the app swaps the brand seed, and pinned surface ladders when overriding ground/palette,
    // unless the caller explicitly provides replacement `look.ownAccent` or `look.surfaces`.
    ...(!colorChanged && sourceOwnAccent ? { ownAccent: sourceOwnAccent } : {}),
    ...(primaryFill ? { primaryFill } : {}),
    ...(!groundChanged && sourceSurfaces ? { surfaces: sourceSurfaces } : {}),
    ...overrides.look,
    ...(effectiveSpot !== undefined ? { spot: effectiveSpot } : {}),
    ...(effectiveHarmony !== undefined ? { harmony: effectiveHarmony } : {}),
    ...(effectiveSidebar !== undefined ? { sidebar: effectiveSidebar } : {}),
    ...(effectiveGround !== undefined ? { ground: effectiveGround } : {}),
  }
  let nextTone: TonePreset = source.tone
  let nextCustomTone: ThemeTone | null | undefined = source.customTone
  if (overrides.profile !== undefined) {
    nextTone = overrides.profile
    nextCustomTone = undefined
  } else if (overrides.tone !== undefined) {
    if (typeof overrides.tone === 'string' && (TONE_PRESETS as readonly string[]).includes(overrides.tone)) {
      nextTone = overrides.tone
      nextCustomTone = undefined
    } else {
      const parsed = themeTone(overrides.tone)
      nextTone = tonePresetOf(parsed)
      nextCustomTone = parsed
    }
  }
  return {
    ...source,
    ...(overrides.id !== undefined ? { id: overrides.id } : {}),
    ...(overrides.label !== undefined ? { label: overrides.label } : {}),
    ...(overrides.description !== undefined ? { description: overrides.description } : {}),
    color: nextColor,
    look,
    ...(overrides.palettes !== undefined ? { palettes: overrides.palettes } : {}),
    tone: nextTone,
    ...(nextCustomTone !== undefined ? { customTone: nextCustomTone } : {}),
    density,
    ...(overrides.font !== undefined ? { font: overrides.font } : {}),
    ...(overrides.display !== undefined ? { display: overrides.display } : {}),
    ...(overrides.heading !== undefined ? { heading: overrides.heading } : {}),
    ...(overrides.numeric !== undefined ? { numeric: overrides.numeric } : {}),
    ...(overrides.monoFont !== undefined ? { monoFont: overrides.monoFont } : {}),
    ...(overrides.iconPack !== undefined ? { iconPack: overrides.iconPack } : {}),
    ...(overrides.iconSettings === null
      ? { iconSettings: undefined }
      : overrides.iconSettings !== undefined
        ? { iconSettings: readIconSettings({ ...source.iconSettings, ...overrides.iconSettings }) }
        : {}),
    ...(overrides.soundPack !== undefined ? { soundPack: overrides.soundPack } : {}),
    ...(overrides.motion !== undefined ? { motion: { ...source.motion, ...overrides.motion } } : {}),
    ...(source.tints || overrides.tints ? { tints: { ...DEFAULT_THEME_TINTS, ...source.tints, ...overrides.tints } } : {}),
  }
}

/** The `ThemeTone` of a theme preset (`null` for `balanced`), ready for `applyTheme` or `applyKeptScheme`. */
export function themePresetTone(theme: ThemePreset | PresetIdInput): ThemeTone | null {
  const def = resolvePreset(theme)
  return def.customTone !== undefined ? def.customTone : presetTone(def.tone)
}

/** The starting sensory profile (`calm`, `balanced`, `vivid`) of a theme preset. */
export function themeProfile(theme: ThemePreset | PresetIdInput): ProfileId {
  return resolvePreset(theme).tone
}

/** The resolved regional chromatic tonalities (`sidebar`, `titleBar`, `menu`, `toolbar`, `statusBar`, `card`) of a theme preset. */
export function themeTints(theme: ThemePreset | PresetIdInput): ThemeRegionTints {
  return { ...DEFAULT_THEME_TINTS, ...resolvePreset(theme).tints }
}

/** The seven-cue procedural sound map of a theme preset, ready for `InteractionSound`. */
export function themeSounds(theme: ThemePreset | PresetIdInput): InteractionSoundMap | null {
  const pack = resolvePreset(theme).soundPack
  return pack ? INTERACTION_SOUND_PACKS[pack] : null
}

/** Inputs for compiling a `ThemePreset` into a contrast-verified `ThemeDef` with optional palette overrides. */
export interface ThemeSpecPick {
  readonly theme: ThemePreset | PresetIdInput
  readonly id?: string | undefined
  readonly label?: string | undefined
  /** Optional global Sigrid colour palette preset (`PALETTE_PRESETS`) applied over the theme's geometry. */
  readonly palette?: PalettePresetId | PalettePreset | undefined
  /** Brand seed colour (`#rrggbb`). Absent, or not a colour: the palette's or theme's default seed. */
  readonly color?: string | undefined
  /** A custom spot colour (`#rrggbb`), `null` for none, or omitted to follow the theme. */
  readonly spot?: string | null | undefined
  /** Optional colour-wheel harmony override (`monochromatic`, `complementary`, `analogous`, `tetradic`). */
  readonly harmony?: ColorHarmony | undefined
  /** Optional sidebar surface override (`tenue`, `piena`, `scura`). */
  readonly sidebar?: SidebarKind | undefined
  /** Optional ground surface tint override (`'neutral'` / `null` or `#rrggbb`). */
  readonly ground?: string | null | undefined
}

/**
 * Compiles a `ThemePreset` (or `{ theme, palette?, color?, spot?, harmony?, sidebar?, ground? }`) into a contrast-safe
 * `ThemeDef` purely through Sigrid's base `colorPalette` OKLCH engine.
 */
export function themeSpec(input: ThemeSpecPick | ThemePreset | PresetIdInput): ThemeDef {
  const pick: ThemeSpecPick =
    typeof input === 'string' || isThemePreset(input)
      ? { theme: input }
      : input
  const def = resolvePreset(pick.theme)
  const pal = resolvePaletteOverride(pick.palette, 'themeSpec')
  if (pick.color !== undefined && !isAccentColor(pick.color)) {
    warnDevOnce(`spec:color:${String(pick.color)}`, `[sigrid] Invalid color "${String(pick.color)}" in themeSpec("${def.id}"); expected #rrggbb. Keeping default seed.`)
  }
  if (pick.spot !== undefined && pick.spot !== null && !isAccentColor(pick.spot)) {
    warnDevOnce(`spec:spot:${String(pick.spot)}`, `[sigrid] Invalid spot "${String(pick.spot)}" in themeSpec("${def.id}"); expected #rrggbb or null. Keeping default spot.`)
  }
  const color = isAccentColor(pick.color) ? pick.color.toLowerCase() : pal ? pal.color.toLowerCase() : def.color
  const ownColor = color === def.color && !pal
  const { ownAccent, primaryFill, surfaces: baseSurfaces, spot: defaultSpot, harmony: defaultHarmony, sidebar: defaultSidebar, ground: defaultGround, ...dials } = def.look
  const harmony = pick.harmony ?? pal?.harmony ?? defaultHarmony
  const harmonyChanged = harmony !== undefined && harmony !== defaultHarmony
  const inheritedSpot = harmonyChanged && defaultSpot === null ? undefined : defaultSpot
  const spot =
    pick.spot === null
      ? null
      : isAccentColor(pick.spot)
        ? pick.spot
        : pal?.spot !== undefined
          ? pal.spot
          : inheritedSpot
  const sidebar = pick.sidebar ?? defaultSidebar
  const hasGroundOverride = pick.ground !== undefined || pal?.ground !== undefined
  const ground = pick.ground !== undefined ? pick.ground : (pal?.ground ?? defaultGround)
  // If the caller explicitly tints or neutralizes the ground, let `colorPalette` derive fresh surfaces instead of pinning the preset's fixed ladder.
  const effectiveBaseSurfaces = hasGroundOverride ? undefined : baseSurfaces
  const surfaces =
    effectiveBaseSurfaces || (ownColor && ownAccent)
      ? {
          ...(effectiveBaseSurfaces?.light || (ownColor && ownAccent?.light)
            ? { light: { ...effectiveBaseSurfaces?.light, ...(ownColor ? ownAccent?.light : undefined) } }
            : {}),
          ...(effectiveBaseSurfaces?.dark || (ownColor && ownAccent?.dark)
            ? { dark: { ...effectiveBaseSurfaces?.dark, ...(ownColor ? ownAccent?.dark : undefined) } }
            : {}),
        }
      : undefined
  return colorPalette({
    id: pick.id ?? def.id,
    label: pick.label ?? def.label,
    color,
    ...dials,
    primaryFill: ownColor ? primaryFill : pal && color === pal.color.toLowerCase() ? pal.primaryFill : undefined,
    ...(harmony !== undefined ? { harmony } : {}),
    ...(sidebar !== undefined ? { sidebar } : {}),
    ...(ground !== undefined ? { ground } : {}),
    ...(spot !== undefined ? { spot } : {}),
    ...(surfaces ? { surfaces } : {}),
  })
}

/** Compiles all curated palette presets bundled with a theme through the base OKLCH colour engine. */
export function themePalettes(theme: ThemePreset | PresetIdInput): readonly ThemeDef[] {
  const def = resolvePreset(theme)
  return def.palettes.map((preset) =>
    themeSpec({ theme: def, id: `${def.id}-${preset.id}`, label: preset.label, color: preset.color }),
  )
}

/**
 * Options for `applyThemePreset`: override palette (`color`, `spot`, `harmony`, `sidebar`, `ground`), sensory
 * `profile`, `density`, and pass `scheme` to write all colour & shape tokens in the same call.
 */
export interface ApplyThemePresetOptions extends Omit<ThemeSpecPick, 'theme'> {
  /** When given, also calls `applyTheme` with `themeSpec` and the active profile/tone. */
  readonly scheme?: ThemeScheme | undefined
  /** Optional user-chosen accent override layered via `applyTheme(..., { own })`. */
  readonly own?: OwnTheme | null | undefined
  /** Another sensory profile than the theme's own (`themeProfile`): adjusts colour vividness tone. */
  readonly profile?: ProfileId | undefined
  /** Explicit tone override; takes precedence over `profile` and the theme's default tone when passed. */
  readonly tone?: ThemeTone | null | undefined
  /** Optional app-level density override (`compact`, `normal`, `large` or custom `DensityDef`). Absent: the theme's density. */
  readonly density?: DensityId | DensityDef | undefined
  /** Optional regional chromatic tonality overrides layered over the theme's predefined `tints`. */
  readonly tints?: Partial<ThemeRegionTints> | undefined
  /** Optional shared icon rendering overrides (`strokeWidth`, `cap`, `join`, `secondaryOpacity`, `secondaryTone`). */
  readonly iconSettings?: IconSettings | null | undefined
}

const LOOK_DIAL_ATTRIBUTES = ['data-elevation', 'data-room', 'data-type-scale', 'data-text-smoothing', 'data-chrome', 'data-charts', 'data-nav-mark', 'data-nav-counts', 'data-row-actions', 'data-summary-when'] as const

function syncLookDialAttributes(el: HTMLElement, look: ThemeLook | null): void {
  const pairs: readonly (readonly [typeof LOOK_DIAL_ATTRIBUTES[number], string | undefined, string])[] = [
    ['data-elevation', look?.elevation, 'layered'],
    ['data-room', look?.room, 'regular'],
    ['data-type-scale', look?.typeScale, 'default'],
    ['data-text-smoothing', look?.textSmoothing, 'auto'],
    ['data-chrome', look?.chrome, 'standard'],
    ['data-charts', look?.charts, 'grid'],
    ['data-nav-mark', look?.navMark, 'bar'],
    ['data-nav-counts', look?.navCounts, 'pill'],
    ['data-row-actions', look?.rowActions, DEFAULT_ROW_ACTIONS],
    ['data-summary-when', look?.summaryWhen, DEFAULT_SUMMARY_WHEN],
  ]
  for (const [attr, value, fallback] of pairs) {
    if (value && value !== fallback) el.setAttribute(attr, value)
    else el.removeAttribute(attr)
  }
  syncThemeActionDisplay(el, look?.actionDisplay ?? null)
}

/**
 * Applies a complete generic Sigrid theme (`ThemePreset` or built-in `ThemePresetId`) onto an element using Sigrid's
 * base engine APIs: `applyFont`, `applyHeadingFont`, `applyNumericFont`, `applyDensity`, `applyMotionFeel`, base
 * look-dial attributes and (when `options.scheme` is given) `applyTheme`. Passing `null` clears typography, density,
 * motion feel and look-dial overrides back to Sigrid's neutral base defaults.
 */
export function applyThemePreset(el: HTMLElement, theme: ThemePreset | PresetIdInput | null, options: ApplyThemePresetOptions = {}): void {
  const root = el === el.ownerDocument.documentElement
  if (theme === null) {
    syncLookDialAttributes(el, null)
    applyThemeRegionTints(el, null)
    applyFont(el, DEFAULT_FONT, { monoFont: null })
    applyIconSettings(el, null)
    applyDisplayType(el, null)
    applyHeadingFont(el, null)
    applyNumericFont(el, null)
    applyDensity(el, DEFAULT_DENSITY)
    if (root) applyMotionFeel(DEFAULT_MOTION_FEEL, el)
    return
  }
  const def = resolvePreset(theme)
  applyFont(el, def.font, { monoFont: def.monoFont })
  const mergedIconSettings = options.iconSettings === null
    ? null
    : options.iconSettings !== undefined
      ? readIconSettings({ ...def.iconSettings, ...options.iconSettings }) ?? null
      : def.iconSettings ?? null
  applyIconSettings(el, mergedIconSettings)
  applyDisplayType(el, def.display ?? null)
  applyHeadingFont(el, def.heading?.font ?? null, def.heading?.weight, def.heading?.stretch, { displayOnly: def.heading?.displayOnly })
  applyNumericFont(el, def.numeric?.font ?? null, { displayOnly: def.numeric?.displayOnly, stretch: def.numeric?.stretch })
  let chosenDensity = def.density
  if (options.density !== undefined) {
    if (typeof options.density === 'string') {
      if (isDensityId(options.density)) {
        chosenDensity = densityById(options.density)
      } else {
        warnDevOnce(`apply:density:${options.density}`, `[sigrid] Unknown density "${options.density}" in applyThemePreset; keeping "${def.density.id}".`)
      }
    } else {
      chosenDensity = options.density
    }
  }
  applyDensity(el, chosenDensity)
  if (root) applyMotionFeel({ figures: 'still', ...def.motion }, el)
  if (options.scheme) {
    const resolvedTone =
      options.tone !== undefined
        ? options.tone
        : options.profile
          ? profileTone(options.profile)
          : themePresetTone(def)
    applyTheme(el, {
      theme: themeSpec({ ...options, theme: def }),
      scheme: options.scheme,
      tone: resolvedTone,
      ...(options.own !== undefined ? { own: options.own } : {}),
    })
  } else {
    el.setAttribute('data-theme', def.id)
    syncLookDialAttributes(el, def.look)
  }
  applyThemeRegionTints(el, { ...DEFAULT_THEME_TINTS, ...def.tints, ...options.tints })
}
