// Style directions: closed presets one level under the ambients. An ambient pairs the dials a theme already has
// (colour, corners, font, density); a direction also chooses the physics those dials cannot reach: the ladder of the
// surfaces in light and in dark, how an edge is drawn (a flat hairline, a soft drop, a hard line), the room inside a
// card and a page, the size of a card's title, the pace of motion, the icon and sound packs and the frame. An app
// chooses one direction and its own colour: `directionTheme` builds the theme, `applyDirection` puts the rest on the
// page and writes `data-direction`, which `styles/theme.css` reads for the physics. With no direction the toolkit draws
// as it always has (the suite's desktop apps). `neotokyo` is a square HUD; `kinetic` is the calm look of a consumer
// app on a phone; `clean` is the quiet professional one. The same components, props and contrast floors in all three.
import { profileTone, type ProfileId } from './profiles'
import { ambientById, ambientTheme, type AmbientIconPackId, type FrameDef } from './ambients'
import { colorTheme } from './color-theme'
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
export const DIRECTION_IDS = ['dreamdiver', 'neotokyo', 'desk', 'workbench', 'kinetic', 'clean'] as const
export type DirectionId = (typeof DIRECTION_IDS)[number]

/** One style direction: everything an app does not choose once it has chosen the direction and its colour. */
export interface DirectionDef {
  readonly id: DirectionId
  readonly label: string
  /** What it is for, in a line: shown beside the choice. */
  readonly description: string
  /** Recommended seed colour (`#rrggbb`) used when an app does not supply its own brand colour. */
  readonly color: string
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
  /** The frame of the app (its form, where its places sit, its ground and measure), for `<AmbientShell frame={…}>`. */
  readonly frame: FrameDef
}

/**
 * The five directions. An app that names none keeps the toolkit as it draws by itself: neutral grays, machined bevels
 * on controls, layered shadows, 36px controls, 4/6/10px corners.
 * - `dreamdiver`: the native desktop suite (formerly Imago — Xiox, Muro, Mukade, Shinatama, Daodan). Slate-tinted
 *   ground carrying a rounded work sheet (`frame="sheet"`), bold 700 top tabs, boxed key hints, 4px chips,
 *   tall status strip, machined bevels and layered shadows, compact 32px controls, system UI font and fluent 0.9 pace.
 * - `neotokyo`: a technical HUD. The `neotokyo` ambient's colours and fonts with square corners, flat controls, a
 *   strong 1px edge in place of every shadow, 32px controls and a quick pace.
 * - `desk`: a trading terminal or a dense operations dashboard, after Jupiter's desktop. Warm paper grays in light
 *   and a blue-slate near-black in dark under the one blue, every corner square, flat controls, a hard 1px edge in
 *   place of every shadow, 28px controls and 24px rows, 8px inside a panel, IBM Plex with every figure monospaced, a
 *   sidebar, docked panels and a status row at the foot, and an instant pace.
 * - `kinetic`: a calm consumer app on a phone, after Phazly's Calm look. A cool near-white page under white cards (a
 *   charcoal one under lighter cards in dark), 20px corners on a card with a hairline at its top and one soft drop,
 *   flat 12px buttons, pill chips, a graphite selection that leaves the accent to the one action and to the data.
 * - `clean`: a professional tool for long, quiet work (mail, records, a back office). The toolkit's neutral grays as
 *   its apps wear them, with everything loud taken away: flat controls, a 1px hairline around a card in place of its
 *   shadow, the calm tone, one colour and no second one, more room inside a card, an unhurried pace.
 */
export const DIRECTIONS: readonly DirectionDef[] = [
  {
    id: 'dreamdiver',
    label: 'Dreamdiver',
    description: 'Native desktop suite: slate sheet frame, bold tabs, compact density, boxed keys',
    // design-check-ignore-next-line color-value: recommended seed colour for the Dreamdiver direction (Imago / Daodan blue)
    color: '#006398',
    tone: 'balanced',
    density: densityById('compact'),
    font: SYSTEM_FONT.id,
    heading: null,
    numeric: null,
    monoFont: null,
    iconPack: 'dreamdiver',
    soundPack: 'corporate',
    motion: { ease: 'fluent', pace: 0.9 },
    frame: { id: 'workspace', shell: 'sheet', top: 'bar', nav: 'tabs', statusBar: true, ground: 'paper', measure: 'full' },
  },
  {
    id: 'neotokyo',
    label: 'Neo-Tokyo',
    description: 'Square technical HUDs with hard edges',
    color: ambientById('neotokyo').color,
    tone: 'vivid',
    density: densityById('compact'),
    font: 'exo',
    heading: { font: 'chakra', weight: 600 },
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'neotokyo',
    soundPack: 'neotokyo',
    motion: { ease: 'ease-out', pace: 0.8 },
    frame: ambientById('neotokyo').frame,
  },
  {
    id: 'desk',
    label: 'Margin',
    description: 'Trading terminals and dense dashboards: square panels, 24px rows, monospaced figures',
    // design-check-ignore-next-line color-value: recommended seed colour for the Desk direction
    color: '#0b62c4',
    tone: 'balanced',
    density: densityWith('compact', { control: { md: 28, sm: 24, xs: 24 }, pad: { md: 10, sm: 8, xs: 6 }, row: { height: 24, pad: 2 } }),
    font: 'plex',
    heading: null,
    numeric: { font: 'mono' },
    monoFont: 'mono',
    iconPack: 'lucide',
    soundPack: 'desk',
    motion: { ease: 'ease-out', pace: 0.7 },
    frame: { id: 'workstation', shell: 'line', top: 'menu', nav: 'keys', statusBar: true, ground: 'paper', measure: 'full', bar: 'low', window: 'square', foot: 'both' },
  },
  {
    id: 'workbench',
    label: 'Workbench',
    description: 'Creation tools and file managers: gray editors parted by gaps, menus and workspace tabs in one low bar, 22px rows',
    // design-check-ignore-next-line color-value: recommended seed colour for the Workbench direction
    color: '#4772b3',
    tone: 'calm',
    density: densityWith('compact', { control: { md: 26, sm: 24, xs: 22 }, pad: { md: 8, sm: 6, xs: 4 }, row: { height: 22, pad: 2 } }),
    font: 'inter',
    heading: null,
    numeric: null,
    monoFont: 'mono',
    iconPack: 'tabler',
    soundPack: 'corporate',
    motion: { ease: 'ease-out', pace: 0.7 },
    frame: { id: 'workstation', shell: 'sheet', top: 'menu', nav: 'tabs', statusBar: false, ground: 'paper', measure: 'full', bar: 'low', window: 'soft', foot: 'both' },
  },
  {
    id: 'kinetic',
    label: 'Kinetic',
    description: 'Calm consumer apps on a phone: white cards, graphite selection',
    // design-check-ignore-next-line color-value: recommended seed colour for the Kinetic direction
    color: '#d14500',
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
    description: 'Sterile frameless workspace: pure white/charcoal canvas, sharp 3/4/6px corners, Inter, Lucide',
    // design-check-ignore-next-line color-value: recommended seed colour for the Professional (clean) direction (corporate blue)
    color: '#3b6ef5',
    tone: 'balanced',
    density: densityById(DEFAULT_DENSITY),
    font: 'inter',
    heading: { font: 'inter', weight: 600 },
    numeric: null,
    monoFont: null,
    iconPack: 'lucide',
    soundPack: 'focus',
    motion: { ease: 'ease-out', pace: 1.05 },
    frame: { id: 'workspace', shell: 'line', top: 'none', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full' },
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
 * The ladder of `kinetic`: a cool near-white page under white cards with graphite ink, and in dark a charcoal page with
 * each card a step lighter. With the direction's own colour the accent is stated too, as text and as a fill, in each
 * scheme; with an app's colour the engine works the accent out, and holds the contrast in either case.
 */
function kineticSurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }, own: boolean): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    // design-check-ignore-next-line color-value: the stated light ladder of the Kinetic direction
    light: { ...light, paper: '#f4f5f7', sidebar: '#e9ecef', raised: '#ffffff', line: '#e1e4e8', ink: '#212529', mute: '#5c636a', input: '#adb1b7', ...(own ? { accent: '#b83a00', fill: '#d14500' } : {}) },
    // design-check-ignore-next-line color-value: the stated dark ladder of the Kinetic direction
    dark: { ...dark, paper: '#161719', sidebar: '#111214', raised: '#212224', overlay: '#212224', popover: '#2b2d30', line: '#3a3d42', ink: '#f1f3f5', mute: '#b3b8be', input: '#777c83', ...(own ? { accent: '#ffa476', fill: '#ffa476' } : {}) },
  }
}

/**
 * The ladder of `clean` (Professional): pure white work canvas, whisper cool-gray sidebar, ultra-quiet hairlines and
 * crisp near-black ink in light; crisp charcoal canvas with deeper sidebar and quiet hairline cards in dark — modern
 * corporate cleanliness with zero chrome clutter.
 */
function professionalSurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    // design-check-ignore-next-line color-value: the stated pure white corporate light ladder of the Professional (clean) direction
    light: { ...light, paper: '#ffffff', sidebar: '#f7f8fa', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#eceef2', ink: '#18191c', mute: '#636873' },
    // design-check-ignore-next-line color-value: the stated charcoal dark ladder of the Professional (clean) direction
    dark: { ...dark, paper: '#111214', sidebar: '#0c0d0f', raised: '#18191d', overlay: '#18191d', popover: '#1e2025', line: '#23252a', ink: '#f4f5f7', mute: '#9ca0ab' },
  }
}

/**
 * The ladder of `desk`: warm paper grays under white panels in light, and in dark a blue-slate near-black with each
 * panel a step lighter. The accent stays the engine's, from the app's colour.
 */
function deskSurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    // design-check-ignore-next-line color-value: the stated warm paper light ladder of the Desk direction
    light: { ...light, paper: '#fdfdfc', sidebar: '#f7f5f3', raised: '#ffffff', overlay: '#ffffff', popover: '#ffffff', line: '#dddad5', ink: '#1f1e19', mute: '#5f5b4e' },
    // design-check-ignore-next-line color-value: the stated blue-slate dark ladder of the Desk direction
    dark: { ...dark, paper: '#0d1117', sidebar: '#090c10', raised: '#161b22', overlay: '#161b22', popover: '#23282f', line: '#323943', ink: '#eceff4', mute: '#8b97a7' },
  }
}

/**
 * The ladder of `workbench`: neutral mid grays, the window darker than its editors, a menu darker still in dark. The
 * accent stays the engine's, from the app's colour.
 */
function workbenchSurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    // design-check-ignore-next-line color-value: the stated neutral light ladder of the Workbench direction
    light: { ...light, paper: '#e4e4e4', sidebar: '#c9c9c9', raised: '#f0f0f0', overlay: '#f0f0f0', popover: '#f7f7f7', line: '#b0b0b0', ink: '#1a1a1a', mute: '#4a4a4a' },
    // design-check-ignore-next-line color-value: the stated neutral dark ladder of the Workbench direction
    dark: { ...dark, paper: '#303030', sidebar: '#1d1d1d', raised: '#3d3d3d', overlay: '#3d3d3d', popover: '#181818', line: '#4a4a4a', ink: '#e6e6e6', mute: '#a8a8a8' },
  }
}

/**
 * Builds the contrast-safe `ThemeDef` of a direction from the app's own colour: the direction's surfaces, corners,
 * borders, material, harmony and dark ladder around that one colour. Give it to `applyKeptScheme` and
 * `useSchemeCommands` as `theme`, with `directionTone(direction)` as `tone`.
 */
export function directionTheme(pick: DirectionThemePick): ThemeDef {
  const def = directionById(pick.direction)
  const color = isAccentColor(pick.color) ? pick.color.toLowerCase() : def.color
  const id = pick.id ?? def.id
  const label = pick.label ?? def.label

  if (def.id === 'dreamdiver') {
    // design-check-ignore-next-line color-value: the slate ground hue of the suite (Imago / Xiox), turned into grays by the engine
    const base = colorTheme({ id, label, color, accentAt: 'scheme', ground: '#1a202c', harmony: 'complementary', spot: pick.spot, material: 'solid' })
    return { ...base, shape: 'soft', radii: { sm: 4, md: 6, lg: 10, xl: 10, chip: 4 }, controls: 'divider', keys: 'boxed', tabs: 'bold', statusStrip: 'tall' }
  }
  if (def.id === 'neotokyo') return ambientTheme({ ambient: 'neotokyo', id, label, color, spot: pick.spot })
  if (def.id === 'desk') {
    const base = colorTheme({ id, label, color, spot: isAccentColor(pick.spot) ? pick.spot : null, harmony: 'monochromatic', sidebar: 'tenue', material: 'solid' })
    return { ...base, shape: 'square', controls: 'strong', keys: 'boxed', surfaces: deskSurfaces(base.surfaces!) }
  }
  if (def.id === 'workbench') {
    const base = colorTheme({ id, label, color, spot: isAccentColor(pick.spot) ? pick.spot : null, harmony: 'monochromatic', sidebar: 'tenue', ground: 'neutral', material: 'solid' })
    return { ...base, shape: 'sharp', controls: 'divider', keys: 'boxed', surfaces: workbenchSurfaces(base.surfaces!) }
  }
  if (def.id === 'kinetic') {
    const base = colorTheme({ id, label, color, spot: pick.spot, material: 'solid' })
    return { ...base, selection: 'neutral', controls: 'divider', keys: 'plain', radii: { sm: 8, md: 12, lg: 20, xl: 20, button: 12, chip: 9999 }, surfaces: kineticSurfaces(base.surfaces!, color === def.color) }
  }
  // `clean` (Professional): crisp white/charcoal corporate surfaces with sharp 3/4/6px architectural corners and one accent.
  const base = colorTheme({ id, label, color, spot: isAccentColor(pick.spot) ? pick.spot : null, harmony: 'monochromatic', sidebar: 'tenue', ground: 'neutral', material: 'solid' })
  return {
    ...base,
    controls: 'divider',
    keys: 'plain',
    radii: { sm: 3, md: 4, lg: 6, xl: 8, button: 4, chip: 4 },
    surfaces: professionalSurfaces(base.surfaces!),
  }
}

/**
 * What `applyDirection` may be told beside the direction: a direction is closed with two app-level exceptions — the
 * brand seed `color` and an optional `density` override (e.g. `compact` on `clean` for dense mail/workbenches). Pass
 * `scheme` to apply the theme in the same call.
 */
export interface ApplyDirectionOptions extends Omit<DirectionThemePick, 'direction'> {
  /** When given, also calls `applyTheme` with `directionTheme` and the direction's tone. */
  readonly scheme?: ThemeScheme | undefined
  /** Another profile of the dials than the direction's own (`directionProfile`): here it changes the tone of the colours. */
  readonly profile?: ProfileId | undefined
  /** Optional app-level density exception (`compact`, `normal`, `large` or custom `DensityDef`). Absent: the direction's density. */
  readonly density?: DensityId | DensityDef | undefined
}

/** The attribute a direction is written as: `styles/theme.css` reads it for the physics of edges, cards and pages. */
export const DIRECTION_ATTRIBUTE = 'data-direction'

/**
 * Puts a direction on an element: `data-direction` (the physics of the stylesheet), its fonts, its density and, on the
 * document's root, its motion feel. With `options.scheme` also its theme and tone. It turns neither motion nor sound
 * on, chooses no icons and draws no frame: those are `MotionProvider`, `InteractionSound`, `IconProvider` and
 * `AmbientShell` at the app's root, given `directionById(id).motion`, `.soundPack`, the pack named by `.iconPack` and
 * `.frame`. `null` clears the direction and puts
 * the fonts, the density and the motion feel back to the toolkit's own.
 */
export function applyDirection(el: HTMLElement, direction: DirectionId | null, options: ApplyDirectionOptions = {}): void {
  const root = el === el.ownerDocument.documentElement
  if (direction === null) {
    el.removeAttribute(DIRECTION_ATTRIBUTE)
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
  if (options.scheme) applyTheme(el, { theme: directionTheme({ ...options, direction: def.id }), scheme: options.scheme, tone: options.profile ? profileTone(options.profile) : presetTone(def.tone) })
}

/** The profile of the dials a direction starts from: the one whose tone is the direction's. */
export function directionProfile(id: DirectionId): ProfileId {
  return directionById(id).tone
}
