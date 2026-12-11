// Curated look directions ("ambients") that pair Sigrid's existing theme, typography, corner, border, material,
// harmony, tone and density dials into seven distinct, contrast-verified presets (`neotokyo`, `desk`, `corporate`,
// `warm`, `focus`, `editorial`, `kinetic`). Each ambient carries a recommended seed colour and icon pack id while
// letting any app override its brand colour, icon pack or individual dials without writing custom CSS.
import { INTERACTION_SOUND_PACKS, type InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { InteractionSoundMap } from './internal/interaction-sound'
import { applyDensity, DEFAULT_DENSITY, isDensityId, type DensityId } from './density'
import {
  isColorHarmony,
  isSidebarKind,
  isThemeRadii,
  isThemeShape,
  type ColorHarmony,
  type FontId,
  type PaletteProfile,
  type SidebarKind,
  type ThemeDark,
  type ThemeDef,
  type ThemeRadii,
  type ThemeShape,
} from './theme-catalog'
import { fromHex, isAccentColor, presetTone, type ThemeScheme, type ThemeTone, type TonePreset } from './theme-engine'
import { applyFont, applyHeadingFont, applyNumericFont, applyTheme, fontById, MONO_FONT_VARIABLE, type HeadingWeight } from './themes'

/** @deprecated Use `ARCHETYPE_IDS` and `ARCHETYPES`. Ambients are folded into archetypes (D1). */
export const AMBIENT_IDS = ['neotokyo', 'desk', 'corporate', 'warm', 'focus', 'editorial', 'kinetic'] as const
/** @deprecated Use `ArchetypeId`. */
export type AmbientId = (typeof AMBIENT_IDS)[number]

/** The seven curated frame ids paired with `AMBIENT_IDS`. */
export const FRAME_IDS = ['hud', 'workstation', 'workspace', 'feed', 'focus', 'reading', 'scoreboard'] as const
export type FrameId = (typeof FRAME_IDS)[number]

/** Outer `AppShell` form: hairlines on paper (`'line'`) or a work sheet on the window ground (`'sheet'`). */
export type FrameShell = 'line' | 'sheet'
/**
 * Top bar form: standard `TitleBar` (`'bar'`), single top row on a sheet frame (`'unified'`), frameless full-height
 * columns (`'none'`), or the low bar of a classic desktop program with the app's menus flush in it (`'menu'`).
 */
export type FrameTop = 'bar' | 'unified' | 'none' | 'menu'
/**
 * Where primary destinations sit on wide frames (`sidebar !== 'drawer'`). `'keys'`: a row of labelled keys under the
 * title bar (an icon over its word), with no sidebar, so the whole width is the work area's.
 */
export type FrameNav = 'sidebar' | 'rail' | 'tabs' | 'drawer' | 'keys'
/** Content surface: base page (`'paper'`) or sunken ground under a card feed (`'quiet'`). */
export type FrameGround = 'paper' | 'quiet'
/** Horizontal content measure, matching `Column`'s widths (`'page'`, `'prose'`) or full width (`'full'`). */
export type FrameMeasure = 'full' | 'page' | 'prose'

/** The height of the title bar: the thin caption of a classic desktop program (`'low'`), the toolkit's own (`'regular'`) or a roomy one (`'tall'`). */
export type FrameBar = 'low' | 'regular' | 'tall'
/** The corners of the window the frame fills: `'square'` 0px, `'soft'` 8px or `'round'` 14px. Only a host that clips the page to the window shows them. */
export type FrameWindow = 'square' | 'soft' | 'round'
/** What the foot of the window holds on wide frames: nothing, the app's status, the keys that work now, or both. */
export type FrameFoot = 'none' | 'status' | 'keys' | 'both'

/** Recommended structural frame carried by each Sigrid ambient and consumed by `AmbientShell`. */
export interface FrameDef {
  readonly id: FrameId
  readonly shell: FrameShell
  readonly top: FrameTop
  readonly nav: FrameNav
  readonly statusBar: boolean
  readonly ground: FrameGround
  readonly measure: FrameMeasure
  /** Absent: `'low'` where `top` is `'menu'`, else `'regular'`. */
  readonly bar?: FrameBar | undefined
  /** Absent: the host's own corners. */
  readonly window?: FrameWindow | undefined
  /** Absent: `'both'` (whatever the app gives the foot is drawn). */
  readonly foot?: FrameFoot | undefined
  /** Where secondary navigation (`sidebarHeader`/`sidebarExtra`) lives on wide frames when primary `nav` is `'tabs'`: `'drawer'` (default) or docked collapsible `'sidebar'`. */
  readonly secondaryDock?: 'drawer' | 'sidebar' | undefined
  /** Whether wide `ToolbarTabs` show a vertical separator after the brand. Default `true`. */
  readonly tabSeparator?: boolean | undefined
  /** Whether wide `ToolbarTabs` show icons beside place labels (narrow `BottomTabs` always show icons). Default `true`. */
  readonly tabIcons?: boolean | undefined
  /** How `ArchetypeShell`'s `search` sits in wide title bars: `'inset'` (centered expanding inset search bar) or `'icon'` (default compact button). */
  readonly searchBar?: 'icon' | 'inset' | undefined
}

/** Recommended official Sigrid icon pack id paired with an ambient (kept as data so core imports no optional packs). */
export type AmbientIconPackId = 'neotokyo' | 'tabler' | 'lucide' | 'phosphor' | 'dreamdiver' | 'xiox' | 'remix'

/** @deprecated Use `ArchetypeDef`. */
export interface AmbientDef {
  readonly id: AmbientId
  readonly label: string
  /** Recommended seed colour (`#rrggbb`) used when an app does not supply its own brand colour. */
  readonly color: string
  /** Keep the seed colour's lightness and chroma on primary fills (`ThemeDef.fill`) instead of pulling them to the standard text-accent lightness. */
  readonly strongFill?: boolean | undefined
  /** Optional fixed OKLCH ground hue (degrees); absent derives the subtle ground tint from the brand colour. */
  readonly groundHue?: number | undefined
  /** OKLCH chroma of the ground ladder (0 for pure neutral grays, up to 0.02 for warm paper or tinted glass). */
  readonly chroma: number
  readonly sidebar: SidebarKind
  readonly palette: PaletteProfile
  readonly harmony: ColorHarmony
  readonly tone: TonePreset
  readonly shape?: ThemeShape | undefined
  readonly radii?: ThemeRadii | undefined
  readonly controls: 'divider' | 'strong'
  readonly selection?: 'accent' | 'neutral' | undefined
  readonly keys: 'plain' | 'boxed'
  readonly material: 'solid' | 'glass'
  readonly light?: 'bright' | undefined
  readonly dark: ThemeDark
  readonly density: DensityId
  readonly font: FontId
  readonly heading: { readonly font: FontId; readonly weight: HeadingWeight; readonly stretch?: string | undefined } | null
  /** Optional dedicated font for numeric figures (`applyNumericFont`), separate from prose and code (`--font-mono`). */
  readonly numeric?: { readonly font: FontId; readonly stretch?: string | undefined } | null | undefined
  /** Optional monospace font id override (e.g. `'mono'` for JetBrains Mono HUD telemetry). */
  readonly monoFont?: FontId | undefined
  /** Optional standard icon stroke in px. */
  readonly iconStroke?: number | undefined
  /** Recommended icon pack id for `<IconProvider pack={…}>`. */
  readonly iconPack: AmbientIconPackId
  /** Recommended interaction sound pack id for `<InteractionSound pack={…}>` and `<SoundSettings pack={…}>`. */
  readonly soundPack: InteractionSoundPackId
  /** Recommended shell frame (`AppShell` form, top row, navigation, status strip, ground and content measure). */
  readonly frame: FrameDef
}

/**
 * @deprecated Use `ARCHETYPES` (`neotokyo`, `kinetic`, `clean`). Ambients are consolidated into archetypes (D1).
 * The seven curated Sigrid ambient directions:
 * - `neotokyo`: futuristic 2000s HUD (`Chakra Petch` titles, `Exo 2` UI, `JetBrains Mono` figures/code, `square` 0px, `strong` borders, `boxed` keys, `glass`, `compact`, `vivid`, `tetradic`, `deep` tinted dark, `NEOTOKYO_ICONS`);
 * - `desk`: trading terminal / dense multi-panel workstation (`IBM Plex Sans` UI + `JetBrains Mono` figures/code, signal amber on neutral deep black, `square` 0px, `strong` borders, `boxed` keys, `scura` sidebar, `solid`, `compact`, `vivid`, `complementary`, `TABLER_ICONS`);
 * - `corporate`: clean executive workspace (`Instrument Sans`, `sharp` 2/4/6px, `piena` brand sidebar, `solid`, `normal`, `balanced`, `monochromatic`, neutral dark, `LUCIDE_ICONS`);
 * - `warm`: soft personal app (`Nunito`, plush 18px cards + `9999px` pill buttons/chips, `glass`, `analogous`, `vivid`, warm tinted ground, `PHOSPHOR_ICONS`);
 * - `focus`: ADHD-calm zero-noise flow (`Lexend`, `soft` 4/6/10px, `large` 48px rows, `calm`, `monochromatic`, `solid`, `soft` neutral dark, `DREAMDIVER_ICONS`);
 * - `editorial`: long-form reading & notes (`Atkinson Hyperlegible Next` UI, `Source Serif 4` headings, warm ivory paper, `soft`, `calm`, `tetradic`, `XIOX_ICONS`);
 * - `kinetic`: sport, fitness & nutrition (`Figtree` across UI, titles and tabular figures, Nitro orange with true seed fill on cool off-white light surfaces and neutral charcoal dark surfaces, `14px` cards, `10px` buttons + `9999px` pill chips, `strong` borders, `solid`, `monochromatic`, `vivid`, `PHOSPHOR_ICONS`).
 */
export const AMBIENTS: readonly AmbientDef[] = [
  {
    id: 'neotokyo',
    label: 'Neo-Tokyo',
    // design-check-ignore-next-line color-value: recommended seed colour for the Neo-Tokyo ambient direction
    color: '#0294d8',
    chroma: 0.018,
    sidebar: 'tenue',
    palette: 'crisp',
    harmony: 'tetradic',
    tone: 'vivid',
    shape: 'square',
    controls: 'strong',
    keys: 'boxed',
    material: 'glass',
    light: 'bright',
    dark: { depth: 'deep', tint: 'theme' },
    density: 'compact',
    font: 'exo',
    heading: { font: 'chakra', weight: 600 },
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'neotokyo',
    soundPack: 'neotokyo',
    frame: { id: 'hud', shell: 'line', top: 'bar', nav: 'rail', statusBar: true, ground: 'paper', measure: 'full' },
  },
  {
    id: 'desk',
    label: 'Desk',
    // design-check-ignore-next-line color-value: recommended seed colour for the Desk trading workstation ambient
    color: '#d97706',
    chroma: 0,
    sidebar: 'scura',
    palette: 'crisp',
    harmony: 'complementary',
    tone: 'vivid',
    shape: 'square',
    controls: 'strong',
    keys: 'boxed',
    material: 'solid',
    dark: { depth: 'deep', tint: 'neutral' },
    density: 'compact',
    font: 'plex',
    heading: null,
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'tabler',
    soundPack: 'desk',
    frame: { id: 'workstation', shell: 'line', top: 'bar', nav: 'tabs', statusBar: true, ground: 'paper', measure: 'full' },
  },
  {
    id: 'corporate',
    label: 'Corporate',
    // design-check-ignore-next-line color-value: recommended seed colour for the Corporate ambient direction
    color: '#2454d6',
    chroma: 0.004,
    sidebar: 'piena',
    palette: 'crisp',
    harmony: 'monochromatic',
    tone: 'balanced',
    shape: 'sharp',
    controls: 'divider',
    keys: 'plain',
    material: 'solid',
    light: 'bright',
    dark: { depth: 'standard', tint: 'neutral' },
    density: 'normal',
    font: 'instrument',
    heading: null,
    iconPack: 'lucide',
    soundPack: 'corporate',
    frame: { id: 'workspace', shell: 'sheet', top: 'bar', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full' },
  },
  {
    id: 'warm',
    label: 'Warm',
    // design-check-ignore-next-line color-value: recommended seed colour for the Warm ambient direction
    color: '#d45d2a',
    groundHue: 52,
    chroma: 0.02,
    sidebar: 'tenue',
    palette: 'soft',
    harmony: 'analogous',
    tone: 'vivid',
    radii: { sm: 8, md: 12, lg: 18, xl: 24, button: 9999, chip: 9999 },
    controls: 'divider',
    keys: 'plain',
    material: 'glass',
    light: 'bright',
    dark: { depth: 'soft', tint: 'theme' },
    density: 'normal',
    font: 'nunito',
    heading: null,
    iconPack: 'phosphor',
    soundPack: 'warm',
    frame: { id: 'feed', shell: 'sheet', top: 'bar', nav: 'tabs', statusBar: false, ground: 'quiet', measure: 'prose' },
  },
  {
    id: 'focus',
    label: 'Focus',
    // design-check-ignore-next-line color-value: recommended seed colour for the Focus ambient direction
    color: '#2f7d6d',
    groundHue: 165,
    chroma: 0.012,
    sidebar: 'tenue',
    palette: 'calm',
    harmony: 'monochromatic',
    tone: 'calm',
    shape: 'soft',
    controls: 'divider',
    keys: 'plain',
    material: 'solid',
    light: 'bright',
    dark: { depth: 'soft', tint: 'neutral' },
    density: 'large',
    font: 'lexend',
    heading: null,
    iconPack: 'dreamdiver',
    soundPack: 'focus',
    frame: { id: 'focus', shell: 'sheet', top: 'bar', nav: 'drawer', statusBar: false, ground: 'paper', measure: 'prose' },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    // design-check-ignore-next-line color-value: recommended seed colour for the Editorial ambient direction
    color: '#8e2c52',
    groundHue: 78,
    chroma: 0.016,
    sidebar: 'tenue',
    palette: 'calm',
    harmony: 'tetradic',
    tone: 'calm',
    shape: 'soft',
    controls: 'divider',
    keys: 'plain',
    material: 'solid',
    dark: { depth: 'soft', tint: 'theme' },
    density: 'normal',
    font: 'atkinson',
    heading: { font: 'serif', weight: 600 },
    iconPack: 'xiox',
    soundPack: 'editorial',
    frame: { id: 'reading', shell: 'sheet', top: 'unified', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'prose' },
  },
  {
    id: 'kinetic',
    label: 'Kinetic',
    // design-check-ignore-next-line color-value: recommended seed colour for the Kinetic athletic and nutrition ambient direction
    color: '#d14500',
    strongFill: true,
    groundHue: 256,
    chroma: 0.004,
    sidebar: 'tenue',
    palette: 'crisp',
    harmony: 'monochromatic',
    tone: 'balanced',
    selection: 'neutral',
    radii: { sm: 6, md: 10, lg: 14, xl: 18, button: 10, chip: 9999 },
    controls: 'divider',
    keys: 'plain',
    material: 'solid',
    light: 'bright',
    dark: { depth: 'deep', tint: 'neutral' },
    density: 'normal',
    font: 'figtree',
    heading: null,
    numeric: null,
    iconPack: 'phosphor',
    soundPack: 'kinetic',
    frame: { id: 'scoreboard', shell: 'line', top: 'bar', nav: 'rail', statusBar: false, ground: 'paper', measure: 'page' },
  },
] as const

const GRAY = 0.02
const NEUTRAL_SLATE_HUE = 248

/** @deprecated Use `isArchetypeId`. True when `value` is one of the curated Sigrid ambient ids. */
export function isAmbientId(value: unknown): value is AmbientId {
  return (AMBIENT_IDS as readonly unknown[]).includes(value)
}

/** True when `value` is one of the curated Sigrid frame ids. */
export function isFrameId(value: unknown): value is FrameId {
  return (FRAME_IDS as readonly unknown[]).includes(value)
}

/** @deprecated Use `archetypeById`. Looks up an ambient definition by id. */
export function ambientById(id: AmbientId): AmbientDef {
  return AMBIENTS.find((a) => a.id === id) ?? AMBIENTS[0]!
}

/** @deprecated Use `archetypeFrame`. Returns the recommended structural `FrameDef` paired with an ambient, ready for `ArchetypeShell` / `AmbientShell`. */
export function ambientFrame(id: AmbientId): FrameDef {
  return ambientById(id).frame
}

/** @deprecated Use `archetypeTone`. Returns the `ThemeTone` preset recommended by an ambient (`null` for `balanced`), ready to pass to `applyTheme` or `applyKeptScheme`. */
export function ambientTone(id: AmbientId): ThemeTone | null {
  return presetTone(ambientById(id).tone)
}

/** @deprecated Use `archetypeSounds`. Returns the seven-cue procedural sound map recommended for an ambient, ready to merge into `InteractionSound` or inspect. */
export function ambientSounds(id: AmbientId): InteractionSoundMap {
  return INTERACTION_SOUND_PACKS[ambientById(id).soundPack]
}

/** @deprecated Use `ArchetypeThemePick`. Inputs to build a `ThemeDef` from a Sigrid ambient, with optional per-app overrides. */
export interface AmbientThemePick {
  readonly ambient: AmbientId
  readonly id?: string | undefined
  readonly label?: string | undefined
  /** Brand seed colour (`#rrggbb`). Absent: the ambient's recommended seed colour. */
  readonly color?: string | undefined
  /** Optional custom spot colour (`#rrggbb`), `null` to turn spot off, or omitted to follow `harmony`. */
  readonly spot?: string | null | undefined
  readonly harmony?: ColorHarmony | undefined
  readonly sidebar?: SidebarKind | undefined
  readonly material?: 'solid' | 'glass' | undefined
  readonly shape?: ThemeShape | undefined
  readonly radii?: ThemeRadii | undefined
  readonly controls?: 'divider' | 'strong' | undefined
  readonly selection?: 'accent' | 'neutral' | undefined
  readonly keys?: 'plain' | 'boxed' | undefined
  readonly dark?: ThemeDark | undefined
}

/**
 * @deprecated Use `archetypeTheme`.
 * Builds a contrast-safe `ThemeDef` from one of Sigrid's curated ambients. Pass `color` to vest the app's own brand
 * colour in that ambient's surfaces, corners, borders, material, harmony and dark ladder, or omit it to use the
 * ambient's recommended colour.
 */
export function ambientTheme(pick: AmbientThemePick): ThemeDef {
  const def = ambientById(pick.ambient)
  const safeColor = isAccentColor(pick.color) ? pick.color.toLowerCase() : def.color
  const parsed = fromHex(safeColor)
  const hasHue = parsed.C >= GRAY
  const hue = def.groundHue ?? (hasHue ? parsed.h : NEUTRAL_SLATE_HUE)
  const chroma = Math.max(parsed.C, 0.001)
  const harmony: ColorHarmony = isColorHarmony(pick.harmony) ? pick.harmony : pick.spot === null ? 'monochromatic' : def.harmony
  const sidebar: SidebarKind = isSidebarKind(pick.sidebar) ? pick.sidebar : def.sidebar
  const customSpot = isAccentColor(pick.spot) ? pick.spot.toLowerCase() : undefined
  const radii = isThemeRadii(pick.radii) ? pick.radii : pick.shape === undefined ? def.radii : undefined
  const shape = isThemeShape(pick.shape) ? pick.shape : radii ? undefined : def.shape

  return {
    id: pick.id ?? def.id,
    label: pick.label ?? def.label,
    hue,
    chroma: def.chroma,
    accent: [chroma, parsed.h],
    ...(def.strongFill && hasHue ? { fill: [parsed.L, chroma] as const } : {}),
    sidebar,
    palette: def.palette,
    harmony,
    ...(customSpot ? { spot: customSpot } : pick.spot === null ? { spot: 'none' } : {}),
    ...(shape ? { shape } : {}),
    ...(radii ? { radii } : {}),
    controls: pick.controls ?? def.controls,
    ...(pick.selection ?? def.selection ? { selection: pick.selection ?? def.selection } : {}),
    keys: pick.keys ?? def.keys,
    material: pick.material ?? def.material,
    ...(def.light ? { light: def.light } : {}),
    dark: pick.dark ?? def.dark,
  }
}

/** @deprecated Use `ApplyArchetypeOptions`. Optional overrides when calling `applyAmbient`. Pass `scheme` to apply the theme tokens in the same call. */
export interface ApplyAmbientOptions extends Omit<AmbientThemePick, 'ambient'> {
  /** When given, also calls `applyTheme` with `ambientTheme` and the ambient's recommended `tone`. */
  readonly scheme?: ThemeScheme | undefined
  /** Tone override when `scheme` is passed. Absent: `ambientTone(ambient)`. */
  readonly tone?: ThemeTone | null | undefined
  readonly density?: DensityId | undefined
  readonly iconStroke?: number | undefined
}

/**
 * @deprecated Use `applyArchetype`.
 * Applies an ambient's typography (`applyFont`, `applyHeadingFont`, optional `--font-mono`), `applyDensity`, and
 * `data-ambient` on `el`. When `options.scheme` is provided, also applies the ambient's `ThemeDef` and `tone`.
 * Passing `null` clears the ambient attribute, monospace override, heading font, font and density back to defaults.
 */
export function applyAmbient(el: HTMLElement, ambient: AmbientId | null, options: ApplyAmbientOptions = {}): void {
  if (ambient === null) {
    el.removeAttribute('data-ambient')
    el.style.removeProperty(MONO_FONT_VARIABLE)
    applyFont(el, 'instrument')
    applyHeadingFont(el, null)
    applyNumericFont(el, null)
    applyDensity(el, DEFAULT_DENSITY)
    return
  }
  const def = ambientById(ambient)
  el.setAttribute('data-ambient', def.id)
  applyFont(el, def.font, { iconStroke: options.iconStroke ?? def.iconStroke })
  applyHeadingFont(el, def.heading ? def.heading.font : null, def.heading?.weight, def.heading?.stretch)
  applyNumericFont(el, def.numeric ? def.numeric.font : null, def.numeric ? { stretch: def.numeric.stretch } : undefined)
  if (def.monoFont) el.style.setProperty(MONO_FONT_VARIABLE, fontById(def.monoFont).stack)
  else el.style.removeProperty(MONO_FONT_VARIABLE)
  applyDensity(el, isDensityId(options.density) ? options.density : def.density)

  if (options.scheme) {
    applyTheme(el, {
      theme: ambientTheme({ ...options, ambient: def.id }),
      scheme: options.scheme,
      tone: options.tone === undefined ? presetTone(def.tone) : options.tone,
    })
  }
}
