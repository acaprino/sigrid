// Style directions: closed presets one level under the ambients. An ambient pairs the dials a theme already has
// (colour, corners, font, density); a direction also chooses the physics those dials cannot reach: the ladder of the
// surfaces in light and in dark, how an edge is drawn (a machined bevel, a flat hairline, a soft drop), the room inside
// a card and a page, the size of a card's title, the pace of motion, the icon and sound packs and the frame. An app
// chooses one direction and its own colour: `directionTheme` builds the theme, `applyDirection` puts the rest on the
// page and writes `data-direction`, which `styles/theme.css` reads for the physics. `imago` is the toolkit as it is
// without a direction (the suite's desktop apps); `clean` is flat and airy on white and near-black; `phazly` is the
// calm look of a consumer app on a phone; `neotokyo` is a square HUD. The same components, props and contrast floors in all four.
import { ambientById, ambientTheme, type AmbientIconPackId, type FrameDef } from './ambients'
import { colorTheme } from './color-theme'
import { applyDensity, DEFAULT_DENSITY, densityById, densityWith, type DensityDef } from './density'
import { applyMotionFeel, DEFAULT_MOTION_FEEL, type MotionFeel } from './internal/motion'
import type { InteractionSoundPackId } from './internal/interaction-sound-bank'
import type { FontId, Surfaces, ThemeDef } from './theme-catalog'
import { fit, fromHex, isAccentColor, presetTone, toHex, type Oklch, type ThemeScheme, type ThemeTone, type TonePreset } from './theme-engine'
import { applyFont, applyHeadingFont, applyNumericFont, applyTheme, fontById, MONO_FONT_VARIABLE, type HeadingWeight } from './themes'

/** The four style directions offered by Sigrid. */
export const DIRECTION_IDS = ['imago', 'clean', 'phazly', 'neotokyo'] as const
export type DirectionId = (typeof DIRECTION_IDS)[number]

/** The direction of an app that names none: the toolkit as it has always drawn. */
export const DEFAULT_DIRECTION: DirectionId = 'imago'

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
  readonly iconPack: AmbientIconPackId
  /** The sound pack for `<InteractionSound pack={…}>` and `<SoundSettings pack={…}>`; `null`, the toolkit's own sounds. */
  readonly soundPack: InteractionSoundPackId | null
  /** The curve and the pace of motion (`applyMotionFeel`, or `MotionProvider`'s `ease` and `pace`). */
  readonly motion: MotionFeel
  /** The frame of the app (its form, where its places sit, its ground and measure), for `<AmbientShell frame={…}>`. */
  readonly frame: FrameDef
}

/**
 * The four directions:
 * - `imago`: the suite's desktop apps (Muro, Mukade, Xiox, Shinatama, Daodan). The catalogue's gray ladder, machined
 *   bevels on controls, layered shadows, 36px controls, 4/6/10px corners, 16px inside a card. What the toolkit draws
 *   with no direction at all, so `data-direction="imago"` changes nothing.
 * - `clean`: a web app or a SaaS. A white page and a zinc near-black one, flat controls, a 1px hairline around a card in
 *   place of its shadow, 40px controls, 6/8/12px corners, 24px inside a card under an 18px title, quiet secondary text.
 * - `phazly`: a calm consumer app on a phone, after Phazly's Calm look. A cool near-white page under white cards (a
 *   charcoal one under lighter cards in dark), 20px corners on a card with a hairline at its top and one soft drop,
 *   flat 12px buttons, pill chips, a graphite selection that leaves the accent to the one action and to the data.
 * - `neotokyo`: a technical HUD. The `neotokyo` ambient's colours and fonts with square corners, flat controls, a
 *   strong 1px edge in place of every shadow, 32px controls and a quick pace.
 */
export const DIRECTIONS: readonly DirectionDef[] = [
  {
    id: 'imago',
    label: 'Imago',
    description: 'Dense desktop tools with a tactile, machined finish',
    // design-check-ignore-next-line color-value: recommended seed colour for the Imago direction
    color: '#3f6dd7',
    tone: 'balanced',
    density: densityById(DEFAULT_DENSITY),
    font: 'instrument',
    heading: null,
    numeric: null,
    monoFont: null,
    iconPack: 'dreamdiver',
    soundPack: null,
    motion: DEFAULT_MOTION_FEEL,
    frame: { id: 'workspace', shell: 'sheet', top: 'bar', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full' },
  },
  {
    id: 'clean',
    label: 'Clean',
    description: 'Flat, airy web apps on white and near-black',
    // design-check-ignore-next-line color-value: recommended seed colour for the Clean direction
    color: '#2563eb',
    tone: 'balanced',
    density: densityWith('large', { row: { height: 44, pad: 10 } }),
    font: 'inter',
    heading: null,
    numeric: null,
    monoFont: null,
    iconPack: 'lucide',
    soundPack: 'corporate',
    motion: { ease: 'ease-out', pace: 0.9 },
    frame: { id: 'workspace', shell: 'line', top: 'bar', nav: 'sidebar', statusBar: false, ground: 'paper', measure: 'full' },
  },
  {
    id: 'phazly',
    label: 'Phazly',
    description: 'Calm consumer apps on a phone: white cards, graphite selection',
    // design-check-ignore-next-line color-value: recommended seed colour for the Phazly direction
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
    frame: { id: 'feed', shell: 'line', top: 'bar', nav: 'tabs', statusBar: false, ground: 'paper', measure: 'prose' },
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
]

/** True when `value` is one of Sigrid's style direction ids. */
export function isDirectionId(value: unknown): value is DirectionId {
  return (DIRECTION_IDS as readonly unknown[]).includes(value)
}

/** Looks up a direction by id; an unknown id is `imago`. */
export function directionById(id: DirectionId): DirectionDef {
  return DIRECTIONS.find((d) => d.id === id) ?? DIRECTIONS[0]!
}

/** The `ThemeTone` of a direction (`null` for `balanced`), ready for `applyTheme` or `applyKeptScheme`. */
export function directionTone(id: DirectionId): ThemeTone | null {
  return presetTone(directionById(id).tone)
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

const GRAY = 0.02
const NEUTRAL_SLATE_HUE = 248
/** The hue of zinc, the gray of `clean`: a breath of violet, as in the palette it is named after. */
const ZINC = 286
const zinc = (L: number, C: number) => toHex(fit({ L, C, h: ZINC }))

/**
 * The ladder of `clean`: a pure white page with its sheets on it (told apart by a hairline, not by a step), a sidebar
 * one small step under; in dark a zinc near-black with each level a small step above the last. The muted text starts
 * at zinc's quiet gray, and the engine moves it only as far as 4.5:1 asks on every surface.
 */
function cleanSurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    light: { ...light, paper: zinc(1, 0), sidebar: zinc(0.985, 0), raised: zinc(1, 0), line: zinc(0.92, 0.004), ink: zinc(0.141, 0.005), mute: zinc(0.552, 0.016) },
    dark: { ...dark, paper: zinc(0.141, 0.005), sidebar: zinc(0.12, 0.004), raised: zinc(0.158, 0.005), overlay: zinc(0.178, 0.005), popover: zinc(0.198, 0.006), line: zinc(0.274, 0.006), ink: zinc(0.985, 0), mute: zinc(0.705, 0.015) },
  }
}

/**
 * The ladder of `phazly`: a cool near-white page under white cards with graphite ink, and in dark a charcoal page with
 * each card a step lighter. With the direction's own colour the accent is stated too, as text and as a fill, in each
 * scheme; with an app's colour the engine works the accent out, and holds the contrast in either case.
 */
function phazlySurfaces(from: { readonly light: Surfaces; readonly dark: Surfaces }, own: boolean): { readonly light: Surfaces; readonly dark: Surfaces } {
  const { glass: _light, ...light } = from.light
  const { glass: _dark, ...dark } = from.dark
  return {
    // design-check-ignore-next-line color-value: the stated light ladder of the Phazly direction
    light: { ...light, paper: '#f4f5f7', sidebar: '#e9ecef', raised: '#ffffff', line: '#e1e4e8', ink: '#212529', mute: '#5c636a', input: '#adb1b7', ...(own ? { accent: '#b83a00', fill: '#d14500' } : {}) },
    // design-check-ignore-next-line color-value: the stated dark ladder of the Phazly direction
    dark: { ...dark, paper: '#161719', sidebar: '#111214', raised: '#212224', overlay: '#212224', popover: '#2b2d30', line: '#3a3d42', ink: '#f1f3f5', mute: '#b3b8be', input: '#777c83', ...(own ? { accent: '#ffa476', fill: '#ffa476' } : {}) },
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
  const parsed: Oklch = fromHex(color)
  const hasHue = parsed.C >= GRAY
  const hue = hasHue ? parsed.h : NEUTRAL_SLATE_HUE
  const accent = [Math.max(parsed.C, 0.001), parsed.h] as const
  const spot = isAccentColor(pick.spot) ? { spot: pick.spot.toLowerCase() } : pick.spot === null ? { spot: 'none' } : {}

  if (def.id === 'neotokyo') return ambientTheme({ ambient: 'neotokyo', id, label, color, spot: pick.spot })
  if (def.id === 'clean') {
    const base = colorTheme({ id, label, color, spot: pick.spot, material: 'solid' })
    return { ...base, radii: { sm: 6, md: 8, lg: 12, xl: 12 }, surfaces: cleanSurfaces(base.surfaces!) }
  }
  if (def.id === 'phazly') {
    const base = colorTheme({ id, label, color, spot: pick.spot, material: 'solid' })
    return { ...base, selection: 'neutral', controls: 'divider', keys: 'plain', radii: { sm: 8, md: 12, lg: 20, xl: 20, button: 12, chip: 9999 }, surfaces: phazlySurfaces(base.surfaces!, color === def.color) }
  }
  // `imago`: the catalogue's own ladder (a gray page a clear step over the sunken ground, under white sheets; the deep
  // neutral dark), the default corners and the window's material, exactly as a theme with no direction.
  return { id, label, hue, chroma: 0, accent, sidebar: 'tenue', palette: 'crisp', harmony: 'monochromatic', ...spot, dark: { depth: 'deep', tint: 'neutral' } }
}

/** What `applyDirection` may be told beside the direction. Pass `scheme` to apply the theme in the same call. */
export interface ApplyDirectionOptions extends Omit<DirectionThemePick, 'direction'> {
  /** When given, also calls `applyTheme` with `directionTheme` and the direction's tone. */
  readonly scheme?: ThemeScheme | undefined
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
  applyDensity(el, def.density)
  if (root) applyMotionFeel(def.motion, el)
  if (options.scheme) applyTheme(el, { theme: directionTheme({ ...options, direction: def.id }), scheme: options.scheme, tone: presetTone(def.tone) })
}
