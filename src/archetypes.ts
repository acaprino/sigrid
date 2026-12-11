// archetypes: pure declarative presets built exclusively from Sigrid's base engine.
// Every archetype bundles four base-engine choices with zero custom CSS and zero component branches:
//   1. Look & feel: generic base-engine dials (`colorTheme` options: surfaces, elevation, room, typeScale, chrome, charts, corners, controls, keys, tabs, statusStrip, density, typography, icons, sounds, motion).
//   2. Preferred navigation pattern: a base `FrameDef` consumed by `ArchetypeShell` / `AmbientShell`.
//   3. Preset themes: curated seed colours compiled by the base colour engine (`archetypeThemes`).
//   4. Reference prototypes: showcase apps composed strictly from base parts.
// Any app can assemble the exact same look and feel natively using `colorTheme`, `applyTheme`, `applyDensity`,
// `applyFont`, `applyMotionFeel` and `AppShell` without calling `applyArchetype`.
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

/** Official Sigrid icon pack id paired with an archetype (kept as data so core imports no optional packs). */
export type ArchetypeIconPackId = AmbientIconPackId

/** The five archetypes offered by Sigrid. */
export const ARCHETYPE_IDS = ['dreamdiver', 'neotokyo', 'desk', 'kinetic', 'clean'] as const
export type ArchetypeId = (typeof ARCHETYPE_IDS)[number]

/** A curated preset colour seed bundled with an archetype and built by the base colour engine (`archetypeThemes`). */
export interface ArchetypeThemePreset {
  readonly id: string
  readonly label: string
  readonly color: string
}

/**
 * Pure base-engine look-and-feel recipe passed straight to `colorTheme`. Every field is a public dial of Sigrid's
 * base theme engine (`ColorThemePick`). `ownAccent` optionally tunes light/dark accent & fill when using the
 * archetype's default seed colour while letting any custom app seed be computed freely by the engine.
 */
export interface ArchetypeLook extends Omit<ColorThemePick, 'id' | 'label' | 'color'> {
  readonly ownAccent?: {
    readonly light?: Pick<Surfaces, 'accent' | 'fill'> | undefined
    readonly dark?: Pick<Surfaces, 'accent' | 'fill'> | undefined
  } | undefined
}

/** One archetype: a declarative bundle of base-engine look dials, navigation frame, and curated theme presets. */
export interface ArchetypeDef {
  readonly id: ArchetypeId
  readonly label: string
  /** What it is for, in a line: shown beside the choice. */
  readonly description: string
  /** Recommended seed colour (`#rrggbb`) used when an app does not supply its own brand colour. */
  readonly color: string
  /** Base-engine look-and-feel dials forwarded verbatim to `colorTheme`. */
  readonly look: ArchetypeLook
  /** Curated theme presets suited to this archetype, each compiled by `archetypeTheme` / `colorTheme`. */
  readonly themes: readonly ArchetypeThemePreset[]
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
  readonly iconPack: ArchetypeIconPackId
  /** The sound pack for `<InteractionSound pack={…}>` and `<SoundSettings pack={…}>`; `null`, the toolkit's own sounds. */
  readonly soundPack: InteractionSoundPackId | null
  /** The curve and the pace of motion (`applyMotionFeel`, or `MotionProvider`'s `ease` and `pace`). */
  readonly motion: MotionFeel
  /** Preferred navigation frame (`FrameDef`) for `<ArchetypeShell>` / `<AmbientShell>`. */
  readonly frame: FrameDef
}

/**
 * The five built-in archetypes. Each is purely data composed from Sigrid's base-engine dials and `FrameDef`
 * options — an app with no archetype keeps the toolkit's neutral base, and any new archetype can be built out of the
 * same base APIs without touching CSS or core components.
 */
export const ARCHETYPES: readonly ArchetypeDef[] = [
  {
    id: 'dreamdiver',
    label: 'Dreamdiver',
    description: 'Native desktop suite: slate sheet frame, bold tabs, compact density, boxed keys',
    // design-check-ignore-next-line color-value: recommended seed colour for the Dreamdiver archetype
    color: '#006398',
    look: {
      accentAt: 'scheme',
      // design-check-ignore-next-line color-value: slate ground hue for the Dreamdiver suite archetype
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
    description: 'Section 9 industrial AI & DevOps HUD: abyssal obsidian/ice-titanium surfaces, 45° chamfers, Chakra Petch + Exo 2 + JetBrains Mono',
    // design-check-ignore-next-line color-value: recommended seed colour for the Neo-Tokyo Section 9 HUD archetype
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
      surfaces: {
        // design-check-ignore-next-line color-value: clinical ice-titanium light surface ladder for Neo-Tokyo Section 9
        light: { paper: '#edf2f7', sidebar: '#e2eaf2', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#c4d3e2', input: '#7b93ad', ink: '#0d1622', mute: '#495d75' },
        // design-check-ignore-next-line color-value: abyssal blue-obsidian dark surface ladder for Neo-Tokyo Section 9
        dark: { paper: '#090e18', sidebar: '#05080f', raised: '#0e1625', overlay: '#121c2f', popover: '#162238', line: '#1d3048', input: '#324e70', ink: '#edf4fc', mute: '#859cb7' },
      },
    },
    themes: [
      // design-check-ignore-next-line color-value: Neo-Tokyo electric cyan theme preset seed
      { id: 'cyber', label: 'Electric Cyan', color: '#00b4e6' },
      // design-check-ignore-next-line color-value: Neo-Tokyo Ghost Ice blue theme preset seed
      { id: 'ghost', label: 'Ghost Ice', color: '#3b82f6' },
      // design-check-ignore-next-line color-value: Neo-Tokyo Amber 2049 HUD theme preset seed
      { id: 'amber', label: 'Amber 2049', color: '#d97706' },
      // design-check-ignore-next-line color-value: Neo-Tokyo phosphor green theme preset seed
      { id: 'phosphor', label: 'Phosphor', color: '#10b981' },
      // design-check-ignore-next-line color-value: Neo-Tokyo signal red theme preset seed
      { id: 'signal', label: 'Signal Red', color: '#dc2626' },
    ],
    tone: 'vivid',
    density: densityById('compact'),
    font: 'exo',
    heading: { font: 'chakra', weight: 600 },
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
    // design-check-ignore-next-line color-value: recommended seed colour for the Margin (desk) archetype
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
    // design-check-ignore-next-line color-value: recommended seed colour for the Kinetic archetype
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
    description: 'Quiet office workspace: pure white/charcoal canvas, regular menu bar with inset search over the sidebar, sharp 3/4/6px corners, Inter, Lucide',
    // design-check-ignore-next-line color-value: recommended seed colour for the Ashfall (clean) archetype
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
    frame: { id: 'workspace', shell: 'line', top: 'menu', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full', bar: 'regular', searchBar: 'inset' },
  },
]

/** True when `value` is one of Sigrid's archetype ids. */
export function isArchetypeId(value: unknown): value is ArchetypeId {
  return (ARCHETYPE_IDS as readonly unknown[]).includes(value)
}

/** Looks up an archetype by id; an unknown id is the first one. */
export function archetypeById(id: ArchetypeId): ArchetypeDef {
  return ARCHETYPES.find((d) => d.id === id) ?? ARCHETYPES[0]!
}

/** The `ThemeTone` of an archetype (`null` for `balanced`), ready for `applyTheme` or `applyKeptScheme`. */
export function archetypeTone(id: ArchetypeId): ThemeTone | null {
  return presetTone(archetypeById(id).tone)
}

/** The recommended structural `FrameDef` of an archetype, ready for `ArchetypeShell` / `AmbientShell`. */
export function archetypeFrame(id: ArchetypeId): FrameDef {
  return archetypeById(id).frame
}

/** The seven-cue procedural sound map of an archetype, ready for `InteractionSound`. */
export function archetypeSounds(id: ArchetypeId): InteractionSoundMap | null {
  const pack = archetypeById(id).soundPack
  return pack ? INTERACTION_SOUND_PACKS[pack] : null
}

/** What an archetype's theme is made from: the archetype, and the app's own colour. */
export interface ArchetypeThemePick {
  readonly archetype?: ArchetypeId | undefined
  /** @deprecated Use `archetype`. */
  readonly direction?: ArchetypeId | undefined
  readonly id?: string | undefined
  readonly label?: string | undefined
  /** Brand seed colour (`#rrggbb`). Absent, or not a colour: the archetype's recommended one. */
  readonly color?: string | undefined
  /** A custom spot colour (`#rrggbb`), `null` for none, or omitted to follow the archetype. */
  readonly spot?: string | null | undefined
}

/**
 * Builds the contrast-safe `ThemeDef` of an archetype purely through Sigrid's base `colorTheme` engine: the
 * archetype's surfaces, look dials, corners, borders, material and harmony around the app's brand colour. Give it to
 * `applyKeptScheme` and `useSchemeCommands` as `theme`, with `archetypeTone(archetype)` as `tone`.
 */
export function archetypeTheme(pick: ArchetypeThemePick): ThemeDef {
  const def = archetypeById(pick.archetype ?? pick.direction ?? ARCHETYPE_IDS[0])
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

/** Builds all curated preset `ThemeDef`s bundled with an archetype through the base colour engine. */
export function archetypeThemes(id: ArchetypeId): readonly ThemeDef[] {
  const def = archetypeById(id)
  return def.themes.map((preset) =>
    archetypeTheme({ archetype: def.id, id: `${def.id}-${preset.id}`, label: preset.label, color: preset.color }),
  )
}

/**
 * What `applyArchetype` may be told beside the archetype: an archetype is a preset with app-level overrides for brand
 * `color`, `spot`, `profile`, `density` and optional `scheme` to apply theme tokens in the same call.
 */
export interface ApplyArchetypeOptions extends Omit<ArchetypeThemePick, 'archetype' | 'direction'> {
  /** When given, also calls `applyTheme` with `archetypeTheme` and the archetype's tone. */
  readonly scheme?: ThemeScheme | undefined
  /** Another profile of the dials than the archetype's own (`archetypeProfile`): here it changes the tone of the colours. */
  readonly profile?: ProfileId | undefined
  /** Optional app-level density exception (`compact`, `normal`, `large` or custom `DensityDef`). Absent: the archetype's density. */
  readonly density?: DensityId | DensityDef | undefined
}

/** Metadata attribute recording which archetype preset was applied (`applyArchetype`); zero CSS rules depend on it. */
export const ARCHETYPE_ATTRIBUTE = 'data-archetype'

const ARCHETYPE_DIAL_ATTRIBUTES = ['data-elevation', 'data-room', 'data-type-scale', 'data-chrome', 'data-charts'] as const

function syncLookDialAttributes(el: HTMLElement, look: ArchetypeLook | null): void {
  const pairs: readonly (readonly [typeof ARCHETYPE_DIAL_ATTRIBUTES[number], string | undefined, string])[] = [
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
 * Applies an archetype preset onto an element using Sigrid's base engine APIs: `applyFont`, `applyHeadingFont`,
 * `applyNumericFont`, `applyDensity`, `applyMotionFeel`, base look-dial attributes and (when `options.scheme` is
 * given) `applyTheme`. Writes `data-archetype` strictly as metadata — every visual and behavioral trait comes from
 * base-engine tokens and attributes. Passing `null` clears the archetype and restores the base defaults.
 */
export function applyArchetype(el: HTMLElement, archetype: ArchetypeId | null, options: ApplyArchetypeOptions = {}): void {
  const root = el === el.ownerDocument.documentElement
  if (archetype === null) {
    el.removeAttribute(ARCHETYPE_ATTRIBUTE)
    syncLookDialAttributes(el, null)
    el.style.removeProperty(MONO_FONT_VARIABLE)
    applyFont(el, 'instrument')
    applyHeadingFont(el, null)
    applyNumericFont(el, null)
    applyDensity(el, DEFAULT_DENSITY)
    if (root) applyMotionFeel(DEFAULT_MOTION_FEEL, el)
    return
  }
  const def = archetypeById(archetype)
  el.setAttribute(ARCHETYPE_ATTRIBUTE, def.id)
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
      theme: archetypeTheme({ ...options, archetype: def.id }),
      scheme: options.scheme,
      tone: options.profile ? profileTone(options.profile) : presetTone(def.tone),
    })
  } else {
    syncLookDialAttributes(el, def.look)
  }
}

/** The profile of the dials an archetype starts from: the one whose tone is the archetype's. */
export function archetypeProfile(id: ArchetypeId): ProfileId {
  return archetypeById(id).tone
}

// The former names (owner, 2026-12-10: a «direction» is an archetype). Kept for one version.
/** @deprecated Use `ARCHETYPES`. */
export const DIRECTIONS = ARCHETYPES
/** @deprecated Use `ARCHETYPE_IDS`. */
export const DIRECTION_IDS = ARCHETYPE_IDS
/** @deprecated Use `ARCHETYPE_ATTRIBUTE`. */
export const DIRECTION_ATTRIBUTE = ARCHETYPE_ATTRIBUTE
/** @deprecated Use `ArchetypeId`. */
export type DirectionId = ArchetypeId
/** @deprecated Use `ArchetypeDef`. */
export type DirectionDef = ArchetypeDef
/** @deprecated Use `ArchetypeThemePick`. */
export type DirectionThemePick = ArchetypeThemePick
/** @deprecated Use `ApplyArchetypeOptions`. */
export type ApplyDirectionOptions = ApplyArchetypeOptions
/** @deprecated Use `isArchetypeId`. */
export const isDirectionId = isArchetypeId
/** @deprecated Use `archetypeById`. */
export const directionById = archetypeById
/** @deprecated Use `archetypeTheme`. */
export const directionTheme = archetypeTheme
/** @deprecated Use `archetypeThemes`. */
export const directionThemes = archetypeThemes
/** @deprecated Use `archetypeTone`. */
export const directionTone = archetypeTone
/** @deprecated Use `archetypeFrame`. */
export const directionFrame = archetypeFrame
/** @deprecated Use `archetypeSounds`. */
export const directionSounds = archetypeSounds
/** @deprecated Use `archetypeProfile`. */
export const directionProfile = archetypeProfile
/** @deprecated Use `applyArchetype`. */
export const applyDirection = applyArchetype
