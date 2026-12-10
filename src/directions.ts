// Style directions: pure declarative presets built exclusively from Sigrid's base engine.
// Every direction bundles four base-engine choices with zero custom CSS and zero component branches:
//   1. Look & feel: generic base-engine dials (`colorTheme` options: surfaces, elevation, room, typeScale, chrome, charts, corners, controls, keys, tabs, statusStrip, density, typography, icons, sounds, motion).
//   2. Preferred navigation pattern: a base `FrameDef` consumed by `DirectionShell` / `AmbientShell`.
//   3. Preset themes: curated seed colours compiled by the base colour engine (`directionThemes`).
//   4. Reference prototypes: showcase apps composed strictly from base parts.
// Any app can assemble the exact same look and feel natively using `colorTheme`, `applyTheme`, `applyDensity`,
// `applyFont`, `applyMotionFeel` and `AppShell` without calling `applyDirection`.
import { profileTone, type ProfileId } from './profiles'
import { type AmbientIconPackId, type FrameDef } from './ambients'
import { colorTheme, type ColorThemePick } from './color-theme'
import { applyDensity, DEFAULT_DENSITY, densityById, densityWith, isDensityId, type DensityDef, type DensityId } from './density'
import { applyMotionFeel, DEFAULT_MOTION_FEEL, type MotionFeel } from './internal/motion'
import { INTERACTION_SOUND_PACKS, type InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { InteractionSoundMap } from './internal/interaction-sound'
import type { FontId, Surfaces, ThemeDef } from './theme-catalog'
import { isAccentColor, presetTone, type ThemeScheme, type ThemeTone, type TonePreset } from './theme-engine'
import { SYSTEM_FONT } from './theme-catalog'
import { applyFont, applyHeadingFont, applyNumericFont, applyTheme, fontById, MONO_FONT_VARIABLE, type HeadingWeight } from './themes'

/** Official Sigrid icon pack id paired with a direction (kept as data so core imports no optional packs). */
export type DirectionIconPackId = AmbientIconPackId

/** The five style directions offered by Sigrid. */
export const DIRECTION_IDS = ['dreamdiver', 'neotokyo', 'desk', 'kinetic', 'clean'] as const
export type DirectionId = (typeof DIRECTION_IDS)[number]

/** A curated preset colour seed bundled with a direction and built by the base colour engine (`directionThemes`). */
export interface DirectionThemePreset {
  readonly id: string
  readonly label: string
  readonly color: string
}

/**
 * Pure base-engine look-and-feel recipe passed straight to `colorTheme`. Every field is a public dial of Sigrid's
 * base theme engine (`ColorThemePick`). `ownAccent` optionally tunes light/dark accent & fill when using the
 * direction's default seed colour while letting any custom app seed be computed freely by the engine.
 */
export interface DirectionLook extends Omit<ColorThemePick, 'id' | 'label' | 'color'> {
  readonly ownAccent?: {
    readonly light?: Pick<Surfaces, 'accent' | 'fill'> | undefined
    readonly dark?: Pick<Surfaces, 'accent' | 'fill'> | undefined
  } | undefined
}

/** One style direction: a declarative bundle of base-engine look dials, navigation frame, and curated theme presets. */
export interface DirectionDef {
  readonly id: DirectionId
  readonly label: string
  /** What it is for, in a line: shown beside the choice. */
  readonly description: string
  /** Recommended seed colour (`#rrggbb`) used when an app does not supply its own brand colour. */
  readonly color: string
  /** Base-engine look-and-feel dials forwarded verbatim to `colorTheme`. */
  readonly look: DirectionLook
  /** Curated theme presets suited to this direction, each compiled by `directionTheme` / `colorTheme`. */
  readonly themes: readonly DirectionThemePreset[]
  /** The tone of the colours (`calm`, `balanced`, `vivid`). */
  readonly tone: TonePreset
  /** The measures of controls and rows (`applyDensity`). */
  readonly density: DensityDef
  /** The interface font, and the titles', figures' and code's where they have another. */
  readonly font: FontId
  readonly heading: { readonly font: FontId; readonly weight: HeadingWeight } | null
  readonly numeric: { readonly font: FontId } | null
  readonly monoFont: FontId | null
  /** The icon pack for `<IconProvider pack={…}>`, by its id (core imports no optional pack). */
  readonly iconPack: DirectionIconPackId
  /** The sound pack for `<InteractionSound pack={…}>` and `<SoundSettings pack={…}>`; `null`, the toolkit's own sounds. */
  readonly soundPack: InteractionSoundPackId | null
  /** The curve and the pace of motion (`applyMotionFeel`, or `MotionProvider`'s `ease` and `pace`). */
  readonly motion: MotionFeel
  /** Preferred navigation frame (`FrameDef`) for `<DirectionShell>` / `<AmbientShell>`. */
  readonly frame: FrameDef
}

/**
 * The five built-in style directions. Each is purely data composed from Sigrid's base-engine dials and `FrameDef`
 * options — an app with no direction keeps the toolkit's neutral base, and any new direction can be built out of the
 * same base APIs without touching CSS or core components.
 */
export const DIRECTIONS: readonly DirectionDef[] = [
  {
    id: 'dreamdiver',
    label: 'Dreamdiver',
    description: 'Native desktop suite: slate sheet frame, bold tabs, compact density, boxed keys',
    // design-check-ignore-next-line color-value: recommended seed colour for the Dreamdiver direction
    color: '#006398',
    look: {
      accentAt: 'scheme',
      // design-check-ignore-next-line color-value: slate ground hue for the Dreamdiver suite direction
      ground: '#1a202c',
      harmony: 'complementary',
      material: 'solid',
      shape: 'soft',
      radii: { sm: 4, md: 6, lg: 10, xl: 10, chip: 4 },
      controls: 'divider',
      keys: 'boxed',
      tabs: 'bold',
      statusStrip: 'tall',
      room: 'compact',
    },
    themes: [
      // design-check-ignore-next-line color-value: Dreamdiver cobalt theme preset seed
      { id: 'cobalt', label: 'Cobalt', color: '#006398' },
      // design-check-ignore-next-line color-value: Dreamdiver amber theme preset seed
      { id: 'amber', label: 'Amber', color: '#844c00' },
      // design-check-ignore-next-line color-value: Dreamdiver emerald theme preset seed
      { id: 'emerald', label: 'Emerald', color: '#00714f' },
      // design-check-ignore-next-line color-value: Dreamdiver rose theme preset seed
      { id: 'rose', label: 'Rose', color: '#90355e' },
      // design-check-ignore-next-line color-value: Dreamdiver violet theme preset seed
      { id: 'violet', label: 'Violet', color: '#674698' },
    ],
    tone: 'balanced',
    density: densityById('compact'),
    font: SYSTEM_FONT.id,
    heading: null,
    numeric: null,
    monoFont: null,
    iconPack: 'dreamdiver',
    soundPack: 'corporate',
    motion: { ease: 'fluent', pace: 0.9 },
    frame: {
      id: 'workspace',
      shell: 'sheet',
      top: 'bar',
      nav: 'tabs',
      statusBar: true,
      ground: 'paper',
      measure: 'full',
      secondaryDock: 'sidebar',
      tabSeparator: false,
      tabIcons: false,
    },
  },
  {
    id: 'neotokyo',
    label: 'Neo-Tokyo',
    description: 'Industrial AI & DevOps HUD: matte obsidian/ceramic surfaces, 2px machined edges, IBM Plex + JetBrains Mono',
    // design-check-ignore-next-line color-value: recommended seed colour for the Neo-Tokyo industrial HUD direction
    color: '#0099c6',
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
      surfaces: {
        // design-check-ignore-next-line color-value: laboratory ceramic light surface ladder for Neo-Tokyo
        light: { paper: '#f4f5f2', sidebar: '#e8eae6', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d3d7d1', input: '#9aa29d', ink: '#111418', mute: '#505761' },
        // design-check-ignore-next-line color-value: matte obsidian dark surface ladder for Neo-Tokyo
        dark: { paper: '#0b0d11', sidebar: '#06080b', raised: '#12161e', overlay: '#161b24', popover: '#1b212c', line: '#232938', input: '#333b4e', ink: '#eef1f6', mute: '#8c95a6' },
      },
    },
    themes: [
      // design-check-ignore-next-line color-value: Neo-Tokyo electric cyan theme preset seed
      { id: 'cyber', label: 'Electric Cyan', color: '#0099c6' },
      // design-check-ignore-next-line color-value: Neo-Tokyo amber HUD theme preset seed
      { id: 'amber', label: 'Amber HUD', color: '#d97706' },
      // design-check-ignore-next-line color-value: Neo-Tokyo phosphor green theme preset seed
      { id: 'phosphor', label: 'Phosphor', color: '#10b981' },
      // design-check-ignore-next-line color-value: Neo-Tokyo plasma violet theme preset seed
      { id: 'plasma', label: 'Plasma', color: '#8b5cf6' },
      // design-check-ignore-next-line color-value: Neo-Tokyo signal red theme preset seed
      { id: 'signal', label: 'Signal Red', color: '#dc2626' },
    ],
    tone: 'vivid',
    density: densityById('compact'),
    font: 'plex',
    heading: { font: 'plex', weight: 600 },
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'neotokyo',
    soundPack: 'neotokyo',
    motion: { ease: 'ease-out', pace: 0.75 },
    frame: { id: 'hud', shell: 'line', top: 'bar', nav: 'rail', statusBar: true, ground: 'paper', measure: 'full', bar: 'low', window: 'square', foot: 'both' },
  },
  {
    id: 'desk',
    label: 'Margin',
    description: 'Trading terminals and dense dashboards: modular docked panes, low menu+tabs bar, 22px rows, monospaced figures',
    // design-check-ignore-next-line color-value: recommended seed colour for the Margin (desk) direction
    color: '#b86a00',
    look: {
      spot: null,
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
        // design-check-ignore-next-line color-value: warm paper light surface ladder for Margin (desk)
        light: { paper: '#fdfdfc', sidebar: '#f1eee9', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#d6d1c9', ink: '#1f1e19', mute: '#5f5b4e' },
        // design-check-ignore-next-line color-value: terminal black dark surface ladder for Margin (desk)
        dark: { paper: '#0a0a0a', sidebar: '#000000', raised: '#121211', overlay: '#171716', popover: '#1e1d1b', line: '#2e2c28', ink: '#f3f0e8', mute: '#a39d8f' },
      },
    },
    themes: [
      // design-check-ignore-next-line color-value: Margin terminal amber theme preset seed
      { id: 'amber', label: 'Terminal Amber', color: '#b86a00' },
      // design-check-ignore-next-line color-value: Margin desk blue theme preset seed
      { id: 'cobalt', label: 'Desk Blue', color: '#0b62c4' },
      // design-check-ignore-next-line color-value: Margin phosphor green theme preset seed
      { id: 'green', label: 'Phosphor Green', color: '#1f7a4d' },
      // design-check-ignore-next-line color-value: Margin violet theme preset seed
      { id: 'violet', label: 'Violet', color: '#6a4bc4' },
    ],
    tone: 'balanced',
    density: densityWith('compact', { control: { md: 26, sm: 24, xs: 22 }, pad: { md: 8, sm: 6, xs: 4 }, row: { height: 22, pad: 2 } }),
    font: 'plex',
    heading: null,
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'lucide',
    soundPack: 'desk',
    motion: { ease: 'ease-out', pace: 0.7 },
    frame: { id: 'workstation', shell: 'sheet', top: 'menu', nav: 'tabs', statusBar: true, ground: 'paper', measure: 'full', bar: 'low', window: 'soft', foot: 'both' },
  },
  {
    id: 'kinetic',
    label: 'Kinetic',
    description: 'Calm consumer apps on a phone: white cards, graphite selection',
    // design-check-ignore-next-line color-value: recommended seed colour for the Kinetic direction
    color: '#d14500',
    look: {
      material: 'solid',
      selection: 'neutral',
      controls: 'divider',
      keys: 'plain',
      radii: { sm: 8, md: 12, lg: 20, xl: 20, button: 12, chip: 9999 },
      elevation: 'soft',
      room: 'compact',
      typeScale: 'expressive',
      chrome: 'tactile',
      charts: 'minimal',
      surfaces: {
        // design-check-ignore-next-line color-value: cool near-white light surface ladder for Kinetic
        light: { paper: '#f4f5f7', sidebar: '#e9ecef', raised: '#ffffff', line: '#e1e4e8', ink: '#212529', mute: '#5c636a', input: '#adb1b7' },
        // design-check-ignore-next-line color-value: charcoal dark surface ladder for Kinetic
        dark: { paper: '#161719', sidebar: '#111214', raised: '#212224', overlay: '#212224', popover: '#2b2d30', line: '#3a3d42', ink: '#f1f3f5', mute: '#b3b8be', input: '#777c83' },
      },
      ownAccent: {
        // design-check-ignore-next-line color-value: curated default light accent and fill for Kinetic
        light: { accent: '#b83a00', fill: '#d14500' },
        // design-check-ignore-next-line color-value: curated default dark accent and fill for Kinetic
        dark: { accent: '#ffa476', fill: '#ffa476' },
      },
    },
    themes: [
      // design-check-ignore-next-line color-value: Kinetic nitro orange theme preset seed
      { id: 'nitro', label: 'Nitro', color: '#d14500' },
      // design-check-ignore-next-line color-value: Kinetic ocean blue theme preset seed
      { id: 'ocean', label: 'Ocean', color: '#0284c7' },
      // design-check-ignore-next-line color-value: Kinetic emerald theme preset seed
      { id: 'emerald', label: 'Emerald', color: '#059669' },
      // design-check-ignore-next-line color-value: Kinetic berry violet theme preset seed
      { id: 'berry', label: 'Berry', color: '#9333ea' },
      // design-check-ignore-next-line color-value: Kinetic teal theme preset seed
      { id: 'teal', label: 'Teal', color: '#00857a' },
    ],
    tone: 'balanced',
    density: densityWith('large', { control: { md: 44, sm: 36, xs: 28 }, row: { height: 52, pad: 14 } }),
    font: 'figtree',
    heading: null,
    numeric: null,
    monoFont: null,
    iconPack: 'phosphor',
    soundPack: 'kinetic',
    motion: { ease: 'ease-out', pace: 1 },
    frame: { id: 'feed', shell: 'line', top: 'none', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full' },
  },
  {
    id: 'clean',
    label: 'Ashfall',
    description: 'Quiet office workspace: pure white/charcoal canvas, a low menu bar over the sidebar, sharp 3/4/6px corners, Inter, Lucide',
    // design-check-ignore-next-line color-value: recommended seed colour for the Ashfall (clean) direction
    color: '#3b6ef5',
    look: {
      spot: null,
      harmony: 'monochromatic',
      sidebar: 'tenue',
      ground: 'neutral',
      material: 'solid',
      controls: 'divider',
      keys: 'plain',
      radii: { sm: 3, md: 4, lg: 6, xl: 8, button: 4, chip: 4 },
      elevation: 'hairline',
      room: 'airy',
      typeScale: 'editorial',
      chrome: 'quiet',
      surfaces: {
        // design-check-ignore-next-line color-value: pure white corporate light surface ladder for Ashfall (clean)
        light: { paper: '#ffffff', sidebar: '#f7f8fa', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#eceef2', ink: '#18191c', mute: '#636873' },
        // design-check-ignore-next-line color-value: charcoal dark surface ladder for Ashfall (clean)
        dark: { paper: '#111214', sidebar: '#0c0d0f', raised: '#18191d', overlay: '#18191d', popover: '#1e2025', line: '#23252a', ink: '#f4f5f7', mute: '#9ca0ab' },
      },
    },
    themes: [
      // design-check-ignore-next-line color-value: Ashfall corporate blue theme preset seed
      { id: 'blue', label: 'Cobalt', color: '#3b6ef5' },
      // design-check-ignore-next-line color-value: Ashfall emerald theme preset seed
      { id: 'emerald', label: 'Emerald', color: '#16a34a' },
      // design-check-ignore-next-line color-value: Ashfall indigo theme preset seed
      { id: 'indigo', label: 'Indigo', color: '#4f46e5' },
      // design-check-ignore-next-line color-value: Ashfall teal theme preset seed
      { id: 'teal', label: 'Teal', color: '#00857a' },
      // design-check-ignore-next-line color-value: Ashfall obsidian theme preset seed
      { id: 'obsidian', label: 'Obsidian', color: '#18181b' },
    ],
    tone: 'balanced',
    density: densityById(DEFAULT_DENSITY),
    font: 'inter',
    heading: { font: 'inter', weight: 600 },
    numeric: null,
    monoFont: null,
    iconPack: 'lucide',
    soundPack: 'focus',
    motion: { ease: 'ease-out', pace: 1.05 },
    frame: { id: 'workspace', shell: 'line', top: 'menu', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full', bar: 'low' },
  },
]

/** True when `value` is one of Sigrid's style direction ids. */
export function isDirectionId(value: unknown): value is DirectionId {
  return (DIRECTION_IDS as readonly unknown[]).includes(value)
}

/** Looks up a direction by id; an unknown id is the first one. */
export function directionById(id: DirectionId): DirectionDef {
  return DIRECTIONS.find((d) => d.id === id) ?? DIRECTIONS[0]!
}

/** The `ThemeTone` of a direction (`null` for `balanced`), ready for `applyTheme` or `applyKeptScheme`. */
export function directionTone(id: DirectionId): ThemeTone | null {
  return presetTone(directionById(id).tone)
}

/** The recommended structural `FrameDef` of a direction, ready for `DirectionShell` / `AmbientShell`. */
export function directionFrame(id: DirectionId): FrameDef {
  return directionById(id).frame
}

/** The seven-cue procedural sound map of a direction, ready for `InteractionSound`. */
export function directionSounds(id: DirectionId): InteractionSoundMap | null {
  const pack = directionById(id).soundPack
  return pack ? INTERACTION_SOUND_PACKS[pack] : null
}

/** What a direction's theme is made from: the direction, and the app's own colour. */
export interface DirectionThemePick {
  readonly direction: DirectionId
  readonly id?: string | undefined
  readonly label?: string | undefined
  /** Brand seed colour (`#rrggbb`). Absent, or not a colour: the direction's recommended one. */
  readonly color?: string | undefined
  /** A custom spot colour (`#rrggbb`), `null` for none, or omitted to follow the direction. */
  readonly spot?: string | null | undefined
}

/**
 * Builds the contrast-safe `ThemeDef` of a direction purely through Sigrid's base `colorTheme` engine: the
 * direction's surfaces, look dials, corners, borders, material and harmony around the app's brand colour. Give it to
 * `applyKeptScheme` and `useSchemeCommands` as `theme`, with `directionTone(direction)` as `tone`.
 */
export function directionTheme(pick: DirectionThemePick): ThemeDef {
  const def = directionById(pick.direction)
  const color = isAccentColor(pick.color) ? pick.color.toLowerCase() : def.color
  const ownColor = color === def.color
  const { ownAccent, surfaces: baseSurfaces, spot: defaultSpot, ...dials } = def.look
  const spot =
    pick.spot === null
      ? null
      : isAccentColor(pick.spot)
        ? pick.spot
        : defaultSpot
  const surfaces =
    baseSurfaces || (ownColor && ownAccent)
      ? {
          ...(baseSurfaces?.light || (ownColor && ownAccent?.light)
            ? { light: { ...baseSurfaces?.light, ...(ownColor ? ownAccent?.light : undefined) } }
            : {}),
          ...(baseSurfaces?.dark || (ownColor && ownAccent?.dark)
            ? { dark: { ...baseSurfaces?.dark, ...(ownColor ? ownAccent?.dark : undefined) } }
            : {}),
        }
      : undefined
  return colorTheme({
    id: pick.id ?? def.id,
    label: pick.label ?? def.label,
    color,
    ...dials,
    ...(spot !== undefined ? { spot } : {}),
    ...(surfaces ? { surfaces } : {}),
  })
}

/** Builds all curated preset `ThemeDef`s bundled with a direction through the base colour engine. */
export function directionThemes(id: DirectionId): readonly ThemeDef[] {
  const def = directionById(id)
  return def.themes.map((preset) =>
    directionTheme({ direction: def.id, id: `${def.id}-${preset.id}`, label: preset.label, color: preset.color }),
  )
}

/**
 * What `applyDirection` may be told beside the direction: a direction is a preset with app-level overrides for brand
 * `color`, `spot`, `profile`, `density` and optional `scheme` to apply theme tokens in the same call.
 */
export interface ApplyDirectionOptions extends Omit<DirectionThemePick, 'direction'> {
  /** When given, also calls `applyTheme` with `directionTheme` and the direction's tone. */
  readonly scheme?: ThemeScheme | undefined
  /** Another profile of the dials than the direction's own (`directionProfile`): here it changes the tone of the colours. */
  readonly profile?: ProfileId | undefined
  /** Optional app-level density exception (`compact`, `normal`, `large` or custom `DensityDef`). Absent: the direction's density. */
  readonly density?: DensityId | DensityDef | undefined
}

/** Metadata attribute recording which direction preset was applied (`applyDirection`); zero CSS rules depend on it. */
export const DIRECTION_ATTRIBUTE = 'data-direction'

const DIRECTION_DIAL_ATTRIBUTES = ['data-elevation', 'data-room', 'data-type-scale', 'data-chrome', 'data-charts'] as const

function syncLookDialAttributes(el: HTMLElement, look: DirectionLook | null): void {
  const pairs: readonly (readonly [typeof DIRECTION_DIAL_ATTRIBUTES[number], string | undefined, string])[] = [
    ['data-elevation', look?.elevation, 'layered'],
    ['data-room', look?.room, 'regular'],
    ['data-type-scale', look?.typeScale, 'default'],
    ['data-chrome', look?.chrome, 'standard'],
    ['data-charts', look?.charts, 'grid'],
  ]
  for (const [attr, value, fallback] of pairs) {
    if (value && value !== fallback) el.setAttribute(attr, value)
    else el.removeAttribute(attr)
  }
}

/**
 * Applies a direction preset onto an element using Sigrid's base engine APIs: `applyFont`, `applyHeadingFont`,
 * `applyNumericFont`, `applyDensity`, `applyMotionFeel`, base look-dial attributes and (when `options.scheme` is
 * given) `applyTheme`. Writes `data-direction` strictly as metadata — every visual and behavioral trait comes from
 * base-engine tokens and attributes. Passing `null` clears the direction and restores the base defaults.
 */
export function applyDirection(el: HTMLElement, direction: DirectionId | null, options: ApplyDirectionOptions = {}): void {
  const root = el === el.ownerDocument.documentElement
  if (direction === null) {
    el.removeAttribute(DIRECTION_ATTRIBUTE)
    syncLookDialAttributes(el, null)
    el.style.removeProperty(MONO_FONT_VARIABLE)
    applyFont(el, 'instrument')
    applyHeadingFont(el, null)
    applyNumericFont(el, null)
    applyDensity(el, DEFAULT_DENSITY)
    if (root) applyMotionFeel(DEFAULT_MOTION_FEEL, el)
    return
  }
  const def = directionById(direction)
  el.setAttribute(DIRECTION_ATTRIBUTE, def.id)
  applyFont(el, def.font)
  applyHeadingFont(el, def.heading ? def.heading.font : null, def.heading?.weight)
  applyNumericFont(el, def.numeric ? def.numeric.font : null)
  if (def.monoFont) el.style.setProperty(MONO_FONT_VARIABLE, fontById(def.monoFont).stack)
  else el.style.removeProperty(MONO_FONT_VARIABLE)
  const chosenDensity =
    options.density === undefined
      ? def.density
      : typeof options.density === 'string'
        ? isDensityId(options.density)
          ? densityById(options.density)
          : def.density
        : options.density
  applyDensity(el, chosenDensity)
  if (root) applyMotionFeel(def.motion, el)
  if (options.scheme) {
    applyTheme(el, {
      theme: directionTheme({ ...options, direction: def.id }),
      scheme: options.scheme,
      tone: options.profile ? profileTone(options.profile) : presetTone(def.tone),
    })
  } else {
    syncLookDialAttributes(el, def.look)
  }
}

/** The profile of the dials a direction starts from: the one whose tone is the direction's. */
export function directionProfile(id: DirectionId): ProfileId {
  return directionById(id).tone
}
